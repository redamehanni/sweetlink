import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { chargerEnvLocal, chiffreLuhn, client, exiger, JETON_CAPTCHA_TEST } from "./outils-locaux.mts";

// Offres prises d'assaut (PHASE_08_SPEC §9.2) :
// 1. 20 commandes simultanées pour 5 places « premiers acheteurs » : 5 passent.
// 2. 20 commandes d'une pièce pour 7 pièces en offre : 7 passent.
// 3. Offre de 10 pièces sur un quota journalier de 6, ventes normales et en offre mêlées : 6 pièces au plus.
// 4. Un même téléphone, 5 envois simultanés avec 5 clés : 1 commande.
// 5. Compteurs de l'offre égaux aux commandes actives, avant et après annulations.

type Admin = ReturnType<typeof client>;
type Resultat = { error: { message: string } | null; data: { order_id: string }[] | null };

const DEMI_HEURE = 30 * 60 * 1000;

async function main() {
  const { url, anon, service } = chargerEnvLocal();
  const admin = client(url, service);

  const debutSiren = `000${String(randomInt(0, 100000)).padStart(5, "0")}`;
  const siren = `${debutSiren}${chiffreLuhn(debutSiren)}`;
  const debutSiret = `${siren}0001`;
  const siret = `${debutSiret}${chiffreLuhn(debutSiret)}`;
  const suffixe = Date.now().toString();
  const email = `campagnes.${suffixe}@example.test`;
  const motDePasse = `Campagnes-${randomBytes(9).toString("base64url")}1`;

  const cree = await admin.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
  exiger(cree.data.user, `Création du compte : ${cree.error?.message}`);
  const utilisateur = cree.data.user.id;

  const profil = await admin
    .from("profiles")
    .update({ phone: `+3367${String(randomInt(0, 10_000_000)).padStart(7, "0")}`, phone_verified_at: new Date().toISOString() })
    .eq("id", utilisateur);
  exiger(!profil.error, `Profil : ${profil.error?.message}`);

  const entreprise = await admin.rpc("create_business_for_owner", {
    p_user: utilisateur,
    p_name: "Campagnes parallèles",
    p_slug_base: `campagnes-${suffixe}`,
    p_siret: siret,
    p_sirene_verified: true,
  });
  exiger(entreprise.data, `Entreprise : ${entreprise.error?.message}`);
  const businessId: string = entreprise.data;

  try {
    exigerOk(
      await admin
        .from("businesses")
        .update({ status: "published", published_at: new Date().toISOString(), onboarding_step: 5 })
        .eq("id", businessId),
      "Publication",
    );

    const plan = await admin.from("subscription_plans").select("id").eq("code", "solo").single();
    exiger(plan.data, `Plan : ${plan.error?.message}`);
    const abonnement = await admin.from("subscriptions").select("id").eq("business_id", businessId);
    if (!abonnement.data?.length) {
      exigerOk(
        await admin.from("subscriptions").insert({
          business_id: businessId,
          plan_id: plan.data.id,
          source: "trial",
          status: "trialing",
          trial_ends_at: new Date(Date.now() + 20 * 24 * 3600 * 1000).toISOString(),
        }),
        "Essai",
      );
    }

    const magasin = await admin
      .from("stores")
      .update({ slot_capacity: null, lead_time_min: 0, slot_duration_min: 30, max_days_ahead: 7 })
      .eq("business_id", businessId)
      .select("id")
      .single();
    exiger(magasin.data, `Établissement : ${magasin.error?.message}`);
    const storeId = magasin.data.id;

    exigerOk(
      await admin.from("store_hours").insert(
        [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
          business_id: businessId,
          store_id: storeId,
          weekday,
          kind: "pickup",
          opens_at: "08:00",
          closes_at: "12:00",
        })),
      ),
      "Horaires",
    );

    const categorie = await admin
      .from("product_categories")
      .insert({ business_id: businessId, name: "Viennoiseries" })
      .select("id")
      .single();
    exiger(categorie.data, `Catégorie : ${categorie.error?.message}`);

    const produits = await admin
      .from("products")
      .insert(
        ["Croissant", "Chausson", "Pain au chocolat", "Brioche"].map((name) => ({
          business_id: businessId,
          category_id: categorie.data.id,
          name,
          base_price_cents: 200,
          status: "active" as const,
        })),
      )
      .select("id, name");
    exiger(produits.data?.length === 4, `Produits : ${produits.error?.message}`);
    const produit = Object.fromEntries(produits.data.map((p) => [p.name, p.id]));

    exigerOk(
      await admin.from("product_store_availability").insert({
        product_id: produit["Pain au chocolat"],
        store_id: storeId,
        business_id: businessId,
        daily_quota: 6,
      }),
      "Quota",
    );

    const creneaux = await admin.rpc("creneaux_disponibles", { p_store: storeId });
    exiger(creneaux.data && creneaux.data.length > 0, `Créneaux : ${creneaux.error?.message ?? "aucun"}`);
    const cible = (creneaux.data as { starts_at: string }[])[0].starts_at;
    const debutRetrait = new Date(cible).getTime();

    const session = client(url, anon);
    const connexion = await session.auth.signInWithPassword({
      email,
      password: motDePasse,
      options: { captchaToken: JETON_CAPTCHA_TEST },
    });
    exiger(!connexion.error, `Connexion : ${connexion.error?.message}`);

    const campagne = async (
      intent: "first_buyers" | "unsold" | "happy_hour",
      nom: string,
      articles: { produit: string; prix: number; quantite_max?: number }[],
      extra: Record<string, unknown> = {},
    ) => {
      const enregistree = await session.rpc("enregistrer_campagne", {
        p: {
          business_id: businessId,
          store_id: storeId,
          intent,
          nom,
          slug: nom,
          debut: new Date(Date.now() - 3600_000).toISOString(),
          fin: new Date(Date.now() + 3 * 24 * 3600_000).toISOString(),
          retrait_debut: cible,
          retrait_fin: new Date(debutRetrait + 8 * DEMI_HEURE).toISOString(),
          articles,
          ...extra,
        },
      });
      exiger(enregistree.data, `Campagne ${nom} : ${enregistree.error?.message}`);
      const publiee = await session.rpc("publier_campagne", { p_campaign: enregistree.data });
      exiger(!publiee.error, `Publication ${nom} : ${publiee.error?.message}`);
      return enregistree.data as string;
    };

    const commande = (campagneId: string | null, produitId: string, telephone: string, cle = randomUUID()) =>
      admin.rpc("place_order", {
        p_commande: {
          business_id: businessId,
          store_id: storeId,
          cle,
          creneau: cible,
          conditions_acceptees: true,
          client: { prenom: "Client", nom: "Fictif", email: `client.${suffixe}@example.test`, telephone },
          lignes: [{ produit: produitId, quantite: 1 }],
          ...(campagneId ? { campagne: campagneId } : {}),
        },
      }) as unknown as Promise<Resultat>;

    const telephone = (serie: number, index: number) => `+336${serie}${String(index).padStart(7, "0")}`;

    const compter = (resultats: Resultat[], attendus: string[]) => {
      const reussites = resultats.filter((r) => !r.error).length;
      const inattendues = resultats
        .filter((r) => r.error && !attendus.includes(r.error.message))
        .map((r) => r.error?.message);
      exiger(inattendues.length === 0, `Erreurs inattendues : ${inattendues.join(", ")}`);
      return reussites;
    };

    // 1. Premiers acheteurs
    const premiers = await campagne("first_buyers", "Cinq premiers", [{ produit: produit.Croissant, prix: 100 }], {
      limite_commandes: 5,
    });
    const assaut = await Promise.all(Array.from({ length: 20 }, (_, i) => commande(premiers, produit.Croissant, telephone(1, i))));
    const acheteurs = compter(assaut, ["offre_epuisee"]);
    exiger(acheteurs === 5, `Premiers acheteurs : ${acheteurs} commandes (attendu : 5)`);

    // 2. Pièces limitées
    const invendus = await campagne("unsold", "Sept chaussons", [{ produit: produit.Chausson, prix: 100, quantite_max: 7 }]);
    const pieces = await Promise.all(Array.from({ length: 20 }, (_, i) => commande(invendus, produit.Chausson, telephone(2, i))));
    const vendues = compter(pieces, ["offre_epuisee"]);
    exiger(vendues === 7, `Pièces en offre : ${vendues} commandes (attendu : 7)`);

    // 3. Stock physique partagé. Retrait sur deux jours : la vérification de
    // publication ne s'applique pas, seul le quota journalier protège le stock.
    const mixte = await campagne(
      "happy_hour",
      "Dix pains au chocolat",
      [{ produit: produit["Pain au chocolat"], prix: 100, quantite_max: 10 }],
      { retrait_fin: new Date(debutRetrait + 60 * DEMI_HEURE).toISOString() },
    );
    const melange = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        commande(i % 2 === 0 ? mixte : null, produit["Pain au chocolat"], telephone(3, i)),
      ),
    );
    const servis = compter(melange, ["quota_produit"]);
    exiger(servis === 6, `Stock partagé : ${servis} pièces vendues (attendu : 6)`);
    const jour = await admin
      .from("product_daily_usage")
      .select("reserved")
      .eq("product_id", produit["Pain au chocolat"])
      .eq("store_id", storeId)
      .single();
    exiger(jour.data?.reserved === 6, `Stock partagé : compteur journalier à ${jour.data?.reserved}`);

    // 4. Même téléphone, clés différentes
    const ouverte = await campagne("happy_hour", "Brioches", [{ produit: produit.Brioche, prix: 100 }]);
    const memeClient = await Promise.all(
      Array.from({ length: 5 }, () => commande(ouverte, produit.Brioche, telephone(4, 1))),
    );
    const uniques = compter(memeClient, ["offre_deja_utilisee"]);
    exiger(uniques === 1, `Même téléphone : ${uniques} commandes (attendu : 1)`);

    // 5. Compteurs = commandes actives, puis après annulations
    await verifierCompteurs(admin, businessId, "avant annulation");

    const actives = await Promise.all(
      [premiers, invendus, ouverte].map((id) =>
        admin.from("orders").select("id").eq("campaign_id", id).neq("status", "cancelled").limit(2),
      ),
    );
    const aAnnuler = actives.flatMap((r) => r.data ?? []);
    exiger(aAnnuler.length === 5, `Commandes à annuler : ${aAnnuler.length}`);
    const annulations = await Promise.all(
      aAnnuler.map((o) =>
        admin.rpc("transition_order_status", { target_order: o.id, to_status: "cancelled", note: "Test", actor: "merchant" }),
      ),
    );
    exiger(
      annulations.every((r) => !r.error),
      `Annulations : ${annulations.map((r) => r.error?.message).join(", ")}`,
    );
    await verifierCompteurs(admin, businessId, "après annulation");

    const libre = await admin.from("campaigns").select("orders_reserved").eq("id", premiers).single();
    exiger(libre.data?.orders_reserved === 3, `Places libérées : ${libre.data?.orders_reserved} réservées (attendu : 3)`);
    const relances = await Promise.all(
      Array.from({ length: 5 }, (_, i) => commande(premiers, produit.Croissant, telephone(5, i))),
    );
    const reprises = compter(relances, ["offre_epuisee"]);
    exiger(reprises === 2, `Places reprises : ${reprises} (attendu : 2)`);
    await verifierCompteurs(admin, businessId, "après reprise");

    console.log("Campagnes en parallèle : réussi.");
    console.log(`  Premiers acheteurs : 20 commandes simultanées, ${acheteurs} acceptées sur 5 places.`);
    console.log(`  Pièces limitées : 20 commandes simultanées, ${vendues} acceptées sur 7 pièces.`);
    console.log(`  Stock partagé : 20 commandes mêlées (offre et prix habituel), ${servis} pièces sur un quota de 6.`);
    console.log(`  Même téléphone : 5 envois simultanés, ${uniques} commande.`);
    console.log("  Compteurs de l'offre égaux aux commandes actives, avant et après 5 annulations.");
    console.log("  Les 2 places libérées sont reprises par 2 des 5 nouveaux clients simultanés.");
  } finally {
    await nettoyer(admin, businessId, utilisateur);
  }
}

async function verifierCompteurs(admin: Admin, businessId: string, moment: string) {
  const campagnes = await admin
    .from("campaigns")
    .select("id, name, orders_reserved, campaign_items(id, quantity_reserved)")
    .eq("business_id", businessId);
  exiger(campagnes.data, `Compteurs : ${campagnes.error?.message}`);

  const commandes = await admin
    .from("orders")
    .select("campaign_id, order_items(campaign_item_id, quantity)")
    .eq("business_id", businessId)
    .neq("status", "cancelled");
  exiger(commandes.data, `Commandes : ${commandes.error?.message}`);

  for (const c of campagnes.data) {
    const leurs = commandes.data.filter((o) => o.campaign_id === c.id);
    exiger(
      c.orders_reserved === leurs.length,
      `${c.name} (${moment}) : ${c.orders_reserved} places réservées pour ${leurs.length} commandes actives`,
    );
    for (const article of c.campaign_items) {
      const quantite = leurs
        .flatMap((o) => o.order_items)
        .filter((l) => l.campaign_item_id === article.id)
        .reduce((total, l) => total + l.quantity, 0);
      exiger(
        article.quantity_reserved === quantite,
        `${c.name} (${moment}) : ${article.quantity_reserved} pièces réservées pour ${quantite} commandées`,
      );
    }
  }
}

function exigerOk(resultat: { error: { message: string } | null }, etape: string) {
  exiger(!resultat.error, `${etape} : ${resultat.error?.message}`);
}

async function nettoyer(admin: Admin, businessId: string, utilisateur: string) {
  const etapes: [string, () => PromiseLike<{ error: { message: string } | null }>][] = [
    ["commandes", () => admin.from("orders").delete().eq("business_id", businessId)],
    ["articles d'offre", () => admin.from("campaign_items").delete().eq("business_id", businessId)],
    ["campagnes", () => admin.from("campaigns").delete().eq("business_id", businessId)],
    ["stock du jour", () => admin.from("product_daily_usage").delete().eq("business_id", businessId)],
    ["disponibilités", () => admin.from("product_store_availability").delete().eq("business_id", businessId)],
    ["produits", () => admin.from("products").delete().eq("business_id", businessId)],
    ["catégories", () => admin.from("product_categories").delete().eq("business_id", businessId)],
    ["abonnements", () => admin.from("subscriptions").delete().eq("business_id", businessId)],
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
