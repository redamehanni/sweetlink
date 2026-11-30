import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { chargerEnvLocal, chiffreLuhn, client, exiger } from "./outils-locaux.mts";

// Vingt clients commandent au même instant sur un créneau de cinq places :
// exactement cinq commandes passent, les quinze autres reçoivent « créneau complet ».
// Puis cinq envois simultanés de la même clé (double clic) ne créent qu'une commande.

const CONCURRENTS = 20;
const CAPACITE = 5;

async function main() {
  const { url, service } = chargerEnvLocal();
  const admin = client(url, service);

  const debutSiren = `000${String(randomInt(0, 100000)).padStart(5, "0")}`;
  const siren = `${debutSiren}${chiffreLuhn(debutSiren)}`;
  const debutSiret = `${siren}0001`;
  const siret = `${debutSiret}${chiffreLuhn(debutSiret)}`;
  const suffixe = Date.now().toString();

  const cree = await admin.auth.admin.createUser({
    email: `creneaux.${suffixe}@example.test`,
    password: `Creneaux-${randomBytes(9).toString("base64url")}1`,
    email_confirm: true,
  });
  exiger(cree.data.user, `Création du compte : ${cree.error?.message}`);
  const utilisateur = cree.data.user.id;

  const profil = await admin
    .from("profiles")
    .update({ phone: `+3367${String(randomInt(0, 10_000_000)).padStart(7, "0")}`, phone_verified_at: new Date().toISOString() })
    .eq("id", utilisateur);
  exiger(!profil.error, `Profil : ${profil.error?.message}`);

  const entreprise = await admin.rpc("create_business_for_owner", {
    p_user: utilisateur,
    p_name: "Créneaux parallèles",
    p_slug_base: `creneaux-${suffixe}`,
    p_siret: siret,
    p_sirene_verified: true,
  });
  exiger(entreprise.data, `Entreprise : ${entreprise.error?.message}`);
  const businessId: string = entreprise.data;

  try {
    const publication = await admin
      .from("businesses")
      .update({ status: "published", published_at: new Date().toISOString(), onboarding_step: 5 })
      .eq("id", businessId);
    exiger(!publication.error, `Publication : ${publication.error?.message}`);

    const magasin = await admin
      .from("stores")
      .update({ slot_capacity: CAPACITE, lead_time_min: 0, slot_duration_min: 30, max_days_ahead: 7 })
      .eq("business_id", businessId)
      .select("id")
      .single();
    exiger(magasin.data, `Établissement : ${magasin.error?.message}`);
    const storeId = magasin.data.id;

    const horaires = await admin.from("store_hours").insert(
      [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
        business_id: businessId,
        store_id: storeId,
        weekday,
        kind: "pickup",
        opens_at: "08:00",
        closes_at: "12:00",
      })),
    );
    exiger(!horaires.error, `Horaires : ${horaires.error?.message}`);

    const categorie = await admin
      .from("product_categories")
      .insert({ business_id: businessId, name: "Pains" })
      .select("id")
      .single();
    exiger(categorie.data, `Catégorie : ${categorie.error?.message}`);

    const produit = await admin
      .from("products")
      .insert({
        business_id: businessId,
        category_id: categorie.data.id,
        name: "Baguette fictive",
        base_price_cents: 120,
        status: "active",
      })
      .select("id")
      .single();
    exiger(produit.data, `Produit : ${produit.error?.message}`);

    const creneaux = await admin.rpc("creneaux_disponibles", { p_store: storeId });
    exiger(creneaux.data && creneaux.data.length >= 2, `Créneaux : ${creneaux.error?.message ?? "aucun"}`);
    const [cible, second] = creneaux.data as { starts_at: string }[];

    const commande = (cle: string, creneau: string, index: number) => ({
      business_id: businessId,
      store_id: storeId,
      cle,
      creneau,
      conditions_acceptees: true,
      client: {
        prenom: `Client${index}`,
        nom: "Fictif",
        email: `client.${suffixe}.${index}@example.test`,
        telephone: "+33612345678",
      },
      lignes: [{ produit: produit.data.id, quantite: 1 }],
    });

    const resultats = await Promise.all(
      Array.from({ length: CONCURRENTS }, (_, index) =>
        admin.rpc("place_order", { p_commande: commande(randomUUID(), cible.starts_at, index) }),
      ),
    );

    const reussites = resultats.filter((resultat) => !resultat.error).length;
    const complets = resultats.filter((resultat) => resultat.error?.message === "creneau_complet").length;
    const autres = resultats
      .filter((resultat) => resultat.error && resultat.error.message !== "creneau_complet")
      .map((resultat) => resultat.error?.message);

    exiger(autres.length === 0, `Erreurs inattendues : ${autres.join(", ")}`);
    exiger(reussites === CAPACITE, `Commandes acceptées : ${reussites} (attendu : ${CAPACITE})`);
    exiger(complets === CONCURRENTS - CAPACITE, `Refus « complet » : ${complets}`);

    const creneau = await admin
      .from("pickup_slots")
      .select("booked, capacity")
      .eq("store_id", storeId)
      .eq("starts_at", cible.starts_at)
      .single();
    exiger(creneau.data?.booked === CAPACITE, `Places réservées : ${creneau.data?.booked}`);

    const cle = randomUUID();
    const doublons = await Promise.all(
      Array.from({ length: 5 }, () => admin.rpc("place_order", { p_commande: commande(cle, second.starts_at, 99) })),
    );
    exiger(
      doublons.every((resultat) => !resultat.error),
      `Double clic : ${doublons.map((r) => r.error?.message).join(", ")}`,
    );
    const identifiants = new Set(doublons.map((resultat) => resultat.data?.[0]?.order_id));
    exiger(identifiants.size === 1, `Double clic : ${identifiants.size} commandes créées`);

    const secondCreneau = await admin
      .from("pickup_slots")
      .select("booked")
      .eq("store_id", storeId)
      .eq("starts_at", second.starts_at)
      .single();
    exiger(secondCreneau.data?.booked === 1, `Double clic : ${secondCreneau.data?.booked} places réservées`);

    console.log(
      `Créneaux en parallèle : réussi. ${CONCURRENTS} commandes simultanées sur ${CAPACITE} places, ${reussites} acceptées, ${complets} refusées « créneau complet ».`,
    );
    console.log("Double clic : 5 envois simultanés de la même clé, 1 commande, 1 place réservée.");
  } finally {
    await nettoyer(admin, businessId, utilisateur);
  }
}

async function nettoyer(admin: ReturnType<typeof client>, businessId: string, utilisateur: string) {
  const etapes: [string, () => PromiseLike<{ error: { message: string } | null }>][] = [
    ["commandes", () => admin.from("orders").delete().eq("business_id", businessId)],
    ["produits", () => admin.from("products").delete().eq("business_id", businessId)],
    ["catégories", () => admin.from("product_categories").delete().eq("business_id", businessId)],
    ["établissements", () => admin.from("stores").delete().eq("business_id", businessId)],
    ["entreprise", () => admin.from("businesses").delete().eq("id", businessId)],
  ];
  for (const [nom, etape] of etapes) {
    const { error } = await etape();
    if (error) {
      console.warn(`Nettoyage incomplet (${nom}) : ${error.message}`);
      return;
    }
  }
  await admin.auth.admin.deleteUser(utilisateur);
}

main().catch((erreur: unknown) => {
  console.error(erreur instanceof Error ? erreur.message : erreur);
  process.exit(1);
});
