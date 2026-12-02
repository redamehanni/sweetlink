import type { SupabaseClient } from "@supabase/supabase-js";
import { chargerEnvLocal, client, JETON_CAPTCHA_TEST } from "./outils-locaux.mts";

function exiger(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function exigerOk(resultat: { error: { message: string } | null }, action: string) {
  if (resultat.error) throw new Error(`${action} : ${resultat.error.message}`);
}

async function main() {
  const { url, anon, service } = chargerEnvLocal();

  const admin = client(url, service);
  const suffixe = Date.now().toString();
  const emailA = `isolation.a.${suffixe}@example.test`;
  const emailB = `isolation.b.${suffixe}@example.test`;
  const motDePasse = "Motdepasse-test-1";
  const slugA = `isoa${suffixe}`;
  const slugB = `isob${suffixe}`;
  const entrepriseA = crypto.randomUUID();
  const entrepriseB = crypto.randomUUID();
  const magasinA = crypto.randomUUID();
  const magasinB = crypto.randomUUID();
  const categorieA = crypto.randomUUID();
  const categorieB = crypto.randomUUID();
  const produitA = crypto.randomUUID();
  const produitB = crypto.randomUUID();
  const commandeA = crypto.randomUUID();
  const commandeB = crypto.randomUUID();

  const creeA = await admin.auth.admin.createUser({
    email: emailA,
    password: motDePasse,
    email_confirm: true,
  });
  const creeB = await admin.auth.admin.createUser({
    email: emailB,
    password: motDePasse,
    email_confirm: true,
  });
  if (creeA.error || !creeA.data.user) throw new Error(creeA.error?.message ?? "utilisateur A");
  if (creeB.error || !creeB.data.user) throw new Error(creeB.error?.message ?? "utilisateur B");
  const utilisateurA = creeA.data.user.id;
  const utilisateurB = creeB.data.user.id;

  try {
    await exigerOk(
      await admin.from("businesses").insert([
        { id: entrepriseA, slug: slugA, name: "Boulangerie A", status: "onboarding" },
        { id: entrepriseB, slug: slugB, name: "Boulangerie B", status: "published", published_at: new Date().toISOString() },
      ]),
      "entreprises",
    );
    await exigerOk(
      await admin.from("business_members").insert([
        { business_id: entrepriseA, user_id: utilisateurA, role: "owner" },
        { business_id: entrepriseB, user_id: utilisateurB, role: "owner" },
      ]),
      "membres",
    );
    await exigerOk(
      await admin.from("stores").insert([
        { id: magasinA, business_id: entrepriseA, slug: "comptoir", name: "Comptoir A" },
        { id: magasinB, business_id: entrepriseB, slug: "comptoir", name: "Comptoir B" },
      ]),
      "établissements",
    );
    await exigerOk(
      await admin.from("product_categories").insert([
        { id: categorieA, business_id: entrepriseA, name: "Viennoiseries" },
        { id: categorieB, business_id: entrepriseB, name: "Viennoiseries" },
      ]),
      "catégories",
    );
    await exigerOk(
      await admin.from("products").insert([
        { id: produitA, business_id: entrepriseA, category_id: categorieA, name: "Croissant A", base_price_cents: 120, status: "draft" },
        { id: produitB, business_id: entrepriseB, category_id: categorieB, name: "Croissant B", base_price_cents: 130, status: "active" },
      ]),
      "produits",
    );
    await exigerOk(
      await admin.from("orders").insert([
        commande(commandeA, entrepriseA, magasinA, "A-1", "ada"),
        commande(commandeB, entrepriseB, magasinB, "B-1", "bea"),
      ]),
      "commandes",
    );

    const sessionA = client(url, anon);
    const sessionB = client(url, anon);
    const visiteur = client(url, anon);
    const connexionA = await sessionA.auth.signInWithPassword({
      email: emailA,
      password: motDePasse,
      options: { captchaToken: JETON_CAPTCHA_TEST },
    });
    const connexionB = await sessionB.auth.signInWithPassword({
      email: emailB,
      password: motDePasse,
      options: { captchaToken: JETON_CAPTCHA_TEST },
    });
    if (connexionA.error) throw new Error(connexionA.error.message);
    if (connexionB.error) throw new Error(connexionB.error.message);

    await verifierLecture(sessionA, entrepriseA, "A");
    await verifierLecture(sessionB, entrepriseB, "B");

    const commandeCachee = await sessionA.from("orders").select("id").eq("id", commandeB);
    exiger(!commandeCachee.error && commandeCachee.data?.length === 0, "A ne doit pas voir la commande de B");
    const commandeVisible = await sessionA.from("orders").select("id").eq("id", commandeA);
    exiger(commandeVisible.data?.length === 1, "A doit voir sa commande");

    const transitionVolee = await sessionA.rpc("transition_order_status", {
      target_order: commandeB,
      to_status: "confirmed",
      actor: "merchant",
    });
    exiger(transitionVolee.error, "A ne doit pas changer le statut de la commande de B");
    const transitionInterdite = await sessionA.rpc("transition_order_status", {
      target_order: commandeA,
      to_status: "ready",
      actor: "stripe",
    });
    exiger(transitionInterdite.error, "Un commerçant ne saute pas une étape et ne force pas un acteur Stripe");
    const statutA = await admin.from("orders").select("status, payment_status").eq("id", commandeA).single();
    exiger(statutA.data?.status === "new" && statutA.data.payment_status === "unpaid", "La commande de A reste nouvelle et impayée");

    const modification = await sessionA.from("products").update({ base_price_cents: 1 }).eq("id", produitB).select("id");
    exiger(!modification.error && (modification.data?.length ?? 0) === 0, "A ne doit pas modifier le produit de B");
    const suppression = await sessionA.from("products").delete().eq("id", produitB).select("id");
    exiger(!suppression.error && (suppression.data?.length ?? 0) === 0, "A ne doit pas supprimer le produit de B");
    const deplacement = await sessionA.from("products").update({ business_id: entrepriseB }).eq("id", produitA);
    exiger(deplacement.error, "Changer le business_id doit être refusé");

    const prix = await admin.from("products").select("base_price_cents").eq("id", produitB).single();
    exiger(prix.data?.base_price_cents === 130, "Le prix de B a été modifié");

    const commandesVisiteur = await visiteur.from("orders").select("id");
    exiger(commandesVisiteur.error, "Un visiteur ne doit pas lire les commandes");
    const fichePrivee = await visiteur.from("businesses").select("id");
    exiger(fichePrivee.error, "Un visiteur ne doit pas lire la fiche privée");

    const boutiques = await visiteur.from("business_public").select("slug");
    exiger(!boutiques.error, boutiques.error?.message ?? "lecture publique");
    exiger(boutiques.data?.some((ligne) => ligne.slug === slugB), "La boutique publiée doit être visible");
    exiger(!boutiques.data?.some((ligne) => ligne.slug === slugA), "La boutique non publiée doit rester cachée");

    const produits = await visiteur.from("products").select("id");
    exiger(produits.data?.some((ligne) => ligne.id === produitB), "Le produit actif doit être visible");
    exiger(!produits.data?.some((ligne) => ligne.id === produitA), "Le produit brouillon doit rester caché");

    const registre = await fetch(`${url}/rest/v1/trial_registry`, {
      headers: { apikey: anon, Authorization: `Bearer ${anon}` },
    });
    exiger(registre.status === 404, `Le registre des essais ne doit pas être exposé (${registre.status})`);

    const panier = { business_id: entrepriseB, store_id: magasinB, cle: crypto.randomUUID(), lignes: [] };
    const commandeVisiteur = await visiteur.rpc("place_order", { p_commande: panier });
    exiger(commandeVisiteur.error, "Un visiteur ne doit pas appeler place_order directement");
    const commandeMembre = await sessionA.rpc("place_order", { p_commande: panier });
    exiger(commandeMembre.error, "Un commerçant ne doit pas appeler place_order directement");

    const jeton = await admin.from("orders").select("public_token").eq("id", commandeB).single();
    const suivi = await visiteur.rpc("commande_publique", { p_token: jeton.data?.public_token ?? "" });
    exiger(!suivi.error && suivi.data, suivi.error?.message ?? "Le suivi par jeton doit fonctionner");
    const suiviTexte = JSON.stringify(suivi.data);
    exiger(!suiviTexte.includes("@example.test") && !suiviTexte.includes("0600000000"), "Le suivi ne doit pas exposer e-mail ni téléphone");
    const suiviInconnu = await visiteur.rpc("commande_publique", { p_token: crypto.randomUUID() });
    exiger(!suiviInconnu.error && suiviInconnu.data === null, "Un jeton inconnu ne doit rien renvoyer");

    const publicationVolee = await sessionA.rpc("publier_boutique", { p_business: entrepriseB });
    exiger(publicationVolee.error, "A ne doit pas publier la boutique de B");
    const creneauxCaches = await visiteur.rpc("creneaux_disponibles", { p_store: magasinA });
    exiger(!creneauxCaches.error && (creneauxCaches.data?.length ?? 0) === 0, "Les créneaux d’une boutique non publiée doivent rester cachés");

    await verifierCampagnes({ admin, sessionA, visiteur, entrepriseA, entrepriseB, magasinA, magasinB, produitB, commandeB });

    console.log("Isolation par l'API : réussie (campagnes comprises)");
  } finally {
    await admin.from("orders").delete().in("id", [commandeA, commandeB]);
    await admin.from("campaign_items").delete().in("business_id", [entrepriseA, entrepriseB]);
    await admin.from("campaigns").delete().in("business_id", [entrepriseA, entrepriseB]);
    await admin.from("products").delete().in("id", [produitA, produitB]);
    await admin.from("product_categories").delete().in("id", [categorieA, categorieB]);
    await admin.from("stores").delete().in("id", [magasinA, magasinB]);
    await admin.from("business_members").delete().in("business_id", [entrepriseA, entrepriseB]);
    await admin.from("businesses").delete().in("id", [entrepriseA, entrepriseB]);
    await admin.auth.admin.deleteUser(utilisateurA);
    await admin.auth.admin.deleteUser(utilisateurB);
  }
}

function commande(id: string, entreprise: string, magasin: string, numero: string, prenom: string) {
  return {
    id,
    business_id: entreprise,
    store_id: magasin,
    order_number: numero,
    status: "new",
    payment_mode: "at_pickup",
    customer_first_name: prenom,
    customer_last_name: "Test",
    customer_email: `${prenom}@example.test`,
    customer_phone: "0600000000",
    subtotal_cents: 120,
    total_cents: 120,
  };
}

async function verifierCampagnes(contexte: {
  admin: SupabaseClient;
  sessionA: SupabaseClient;
  visiteur: SupabaseClient;
  entrepriseA: string;
  entrepriseB: string;
  magasinA: string;
  magasinB: string;
  produitB: string;
  commandeB: string;
}) {
  const { admin, sessionA, visiteur, entrepriseA, entrepriseB, magasinA, magasinB, produitB, commandeB } = contexte;
  const maintenant = Date.now();
  const heure = 3600_000;
  const campagne = (slug: string, statut: "draft" | "published") => ({
    business_id: entrepriseB,
    store_id: magasinB,
    intent: "happy_hour" as const,
    name: `Offre ${slug}`,
    slug,
    status: statut,
    published_at: statut === "published" ? new Date(maintenant).toISOString() : null,
    starts_at: new Date(maintenant - heure).toISOString(),
    ends_at: new Date(maintenant + 24 * heure).toISOString(),
    pickup_starts_at: new Date(maintenant + heure).toISOString(),
    pickup_ends_at: new Date(maintenant + 5 * heure).toISOString(),
  });
  const campagnes = await admin
    .from("campaigns")
    .insert([campagne("publiee", "published"), campagne("brouillon", "draft")])
    .select("id, slug");
  exiger(campagnes.data?.length === 2, `campagnes : ${campagnes.error?.message}`);
  const publiee = campagnes.data.find((c) => c.slug === "publiee")!.id;
  const brouillon = campagnes.data.find((c) => c.slug === "brouillon")!.id;
  await exigerOk(
    await admin.from("campaign_items").insert({
      campaign_id: publiee,
      business_id: entrepriseB,
      product_id: produitB,
      price_cents: 100,
      reference_price_cents: 130,
    }),
    "articles d'offre",
  );

  const lues = await sessionA.from("campaigns").select("id").eq("business_id", entrepriseB);
  exiger(!lues.error && lues.data.length === 0, "A ne doit pas lire les campagnes de B");
  const articlesLus = await sessionA.from("campaign_items").select("id").eq("business_id", entrepriseB);
  exiger(!articlesLus.error && articlesLus.data.length === 0, "A ne doit pas lire les articles d'offre de B");

  const insertion = await sessionA.from("campaigns").insert({ ...campagne("directe", "draft"), business_id: entrepriseA, store_id: magasinA });
  exiger(insertion.error, "Un commerçant n'écrit pas directement dans la table des campagnes");
  const compteur = await sessionA.from("campaigns").update({ orders_reserved: 0 }).eq("id", publiee);
  exiger(compteur.error, "Un commerçant ne modifie pas les compteurs d'une offre");

  const enregistrement = await sessionA.rpc("enregistrer_campagne", {
    p: { business_id: entrepriseB, store_id: magasinB, intent: "happy_hour", nom: "Volée", articles: [] },
  });
  exiger(enregistrement.error, "A ne doit pas créer de campagne pour B");
  for (const fonction of ["publier_campagne", "cloturer_campagne", "archiver_campagne"] as const) {
    const appel = await sessionA.rpc(fonction, { p_campaign: fonction === "cloturer_campagne" ? publiee : brouillon });
    exiger(appel.error, `A ne doit pas appeler ${fonction} sur une campagne de B`);
  }
  const absence = await sessionA.rpc("marquer_absent", { p_order: commandeB });
  exiger(absence.error, "A ne doit pas déclarer absent un client de B");
  const bilans = await sessionA.rpc("bilans_campagnes", { p_business: entrepriseB });
  exiger(!bilans.error && bilans.data.length === 0, "A ne doit pas lire la carte de suivi de B");
  const droit = await sessionA.rpc("droit_campagnes", { p_business: entrepriseB });
  exiger(!droit.error && droit.data === false, "A ne doit pas lire le droit aux offres de B");
  const bilansVisiteur = await visiteur.rpc("bilans_campagnes", { p_business: entrepriseB });
  exiger(bilansVisiteur.error, "Un visiteur ne lit pas la carte de suivi");

  const etat = await admin.from("campaigns").select("id, status, closed_at").eq("business_id", entrepriseB).order("slug");
  exiger(
    etat.data?.length === 2 && etat.data.every((c) => c.closed_at === null) && etat.data.some((c) => c.status === "draft"),
    "Les campagnes de B n'ont pas bougé",
  );

  const vitrine = await visiteur.from("campaigns").select("id").eq("business_id", entrepriseB);
  exiger(!vitrine.error, vitrine.error?.message ?? "lecture publique des campagnes");
  exiger(vitrine.data.length === 1 && vitrine.data[0].id === publiee, "Un visiteur voit l'offre publiée, jamais le brouillon");
  const articlesPublics = await visiteur.from("campaign_items").select("id, price_cents").eq("campaign_id", publiee);
  exiger(articlesPublics.data?.length === 1, "Un visiteur lit les articles de l'offre publiée");
  const creationVisiteur = await visiteur.rpc("enregistrer_campagne", { p: { business_id: entrepriseB } });
  exiger(creationVisiteur.error, "Un visiteur ne crée pas de campagne");
}

async function verifierLecture(session: SupabaseClient, entreprise: string, nom: string) {
  const lecture = await session.from("businesses").select("id").eq("id", entreprise);
  exiger(!lecture.error && lecture.data?.length === 1, `${nom} doit lire sa propre entreprise`);
}

main().catch((erreur: unknown) => {
  console.error(erreur instanceof Error ? erreur.message : erreur);
  process.exit(1);
});
