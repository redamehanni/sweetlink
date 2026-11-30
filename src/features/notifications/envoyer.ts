import "server-only";
import { messageClient, messageCommercant, type ContenuMessage } from "@/features/notifications/messages";
import { lireEnvironnementServeur } from "@/lib/env/server";
import { creerClientAdmin } from "@/lib/supabase/admin";

const TENTATIVES_MAX = 5;

type Notification = {
  id: string;
  order_id: string | null;
  recipient_type: "customer" | "merchant" | "admin";
  channel: "email" | "sms" | "push";
  to_address: string;
  template: string;
  payload: { public_token?: string };
  attempts: number;
};

function adresseApplication(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

async function expedier(destinataire: string, sujet: string, texte: string): Promise<string | null> {
  const env = lireEnvironnementServeur();
  if (env.BREVO_API_KEY) {
    const expediteur = env.EMAIL_FROM;
    if (!expediteur) throw new Error("expediteur_absent");
    const correspondance = /^(.*)<([^>]+)>$/.exec(expediteur);
    const reponse = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: correspondance
          ? { name: correspondance[1].trim(), email: correspondance[2].trim() }
          : { email: expediteur },
        to: [{ email: destinataire }],
        subject: sujet,
        textContent: texte,
      }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!reponse.ok) throw new Error(`brevo_${reponse.status}`);
    const corps = (await reponse.json()) as { messageId?: string };
    return corps.messageId ?? null;
  }

  if (env.APP_ENV !== "development") throw new Error("brevo_non_configure");

  const url = env.SMS_DEV_OUTBOX_URL ?? "http://127.0.0.1:54324";
  const reponse = await fetch(`${url.replace(/\/$/, "")}/api/v1/send`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      From: { Email: "commandes@sweetlink.local", Name: "Sweet Link" },
      To: [{ Email: destinataire }],
      Subject: sujet,
      Text: texte,
      Tags: ["commande"],
    }),
    signal: AbortSignal.timeout(5000),
    cache: "no-store",
  });
  if (!reponse.ok) throw new Error("mailpit_indisponible");
  return null;
}

async function contenu(orderId: string, jeton: string | undefined): Promise<ContenuMessage | null> {
  const admin = creerClientAdmin();
  const { data } = await admin
    .from("orders")
    .select("business_id, order_number, customer_first_name, customer_last_name, total_cents, pickup_starts_at, pickup_ends_at")
    .eq("id", orderId)
    .maybeSingle();
  if (!data) return null;
  const { data: boutique } = await admin.from("businesses").select("slug, timezone").eq("id", data.business_id).maybeSingle();
  const base = adresseApplication();
  return {
    numero: data.order_number,
    prenom: data.customer_first_name,
    nom: data.customer_last_name,
    totalCentimes: data.total_cents,
    retraitDebut: data.pickup_starts_at,
    retraitFin: data.pickup_ends_at,
    fuseau: boutique?.timezone ?? "Europe/Paris",
    suivi: jeton && boutique ? `${base}/${boutique.slug}/commande/${jeton}` : null,
    fiche: `${base}/app/commandes/${orderId}`,
  };
}

async function traiter(notification: Notification) {
  const admin = creerClientAdmin();
  const reserve = await admin
    .from("notifications")
    .update({ status: "sending", attempts: notification.attempts + 1 })
    .eq("id", notification.id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (reserve.error || !reserve.data) return;

  const echouer = async (erreur: string) => {
    const derniere = notification.attempts + 1 >= TENTATIVES_MAX;
    await admin.from("notifications").update({
      status: derniere ? "failed" : "pending",
      last_error: erreur.slice(0, 300),
      send_after: new Date(Date.now() + 2 * 60 * 1000).toISOString(),
    }).eq("id", notification.id);
  };

  if (notification.channel !== "email" || !notification.order_id) {
    await admin.from("notifications").update({ status: "skipped", last_error: "canal_non_pris_en_charge" }).eq("id", notification.id);
    return;
  }

  const detail = await contenu(notification.order_id, notification.payload.public_token);
  if (!detail) {
    await echouer("commande_introuvable");
    return;
  }

  const message = notification.template === "nouvelle_commande"
    ? messageCommercant(detail)
    : notification.template === "commande_recue"
      ? messageClient(detail)
      : null;
  if (!message) {
    await admin.from("notifications").update({ status: "skipped", last_error: "modele_inconnu" }).eq("id", notification.id);
    return;
  }

  try {
    const identifiant = await expedier(notification.to_address, message.sujet, message.texte);
    await admin.from("notifications").update({
      status: "sent",
      sent_at: new Date().toISOString(),
      provider_message_id: identifiant,
      last_error: null,
    }).eq("id", notification.id);
  } catch (erreur) {
    await echouer(erreur instanceof Error ? erreur.message : "envoi_impossible");
  }
}

/** Envoie les e-mails en attente. Une commande précise, ou le lot à relancer. */
export async function expedierNotifications(orderId?: string) {
  const requete = creerClientAdmin()
    .from("notifications")
    .select("id, order_id, recipient_type, channel, to_address, template, payload, attempts")
    .eq("status", "pending")
    .lte("send_after", new Date().toISOString())
    .order("created_at")
    .limit(25);
  const { data, error } = await (orderId ? requete.eq("order_id", orderId) : requete);
  if (error || !data) return;
  for (const notification of data) {
    await traiter(notification as Notification);
  }
}
