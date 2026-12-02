import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { chargerEnvLocal, chiffreLuhn, client, exiger, JETON_CAPTCHA_TEST } from "./outils-locaux.mts";

// Visuels d'offre (VISION, phase 10), contre le serveur de développement :
// 1. Une offre publiée donne une story PNG 1080×1920, identique d'un appel à l'autre.
// 2. Les données affichées sont celles de la base (noms, prix, remise, retrait, lien).
// 3. Brouillon, offre clôturée, complète ou archivée, adresse inconnue : 404.
//
// npm run test:visuels -- --enregistrer  enregistre les PNG dans docs/visuels/.

type Admin = ReturnType<typeof client>;
type Modele = {
  intention: string;
  titre: string;
  nom: string;
  boutique: string;
  ville: string | null;
  retrait: string;
  reduction: { pourcentage: number; jusqua: boolean } | null;
  articles: { nom: string; prix: string; prixHabituel: string; sticker: string }[];
  autres: number;
  lien: { boutique: string; offre: string };
};

const HEURE = 3600_000;
const enregistrer = process.argv.includes("--enregistrer");

async function main() {
  const { url, anon, service } = chargerEnvLocal();
  const admin = client(url, service);
  const site = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const accueil = await fetch(site).catch(() => null);
  exiger(accueil?.ok, `Serveur de développement injoignable sur ${site} : lancez npm run dev.`);

  const debutSiren = `000${String(randomInt(0, 100000)).padStart(5, "0")}`;
  const siren = `${debutSiren}${chiffreLuhn(debutSiren)}`;
  const debutSiret = `${siren}0001`;
  const siret = `${debutSiret}${chiffreLuhn(debutSiret)}`;
  const suffixe = Date.now().toString();
  const email = `visuels.${suffixe}@example.test`;
  const motDePasse = `Visuels-${randomBytes(9).toString("base64url")}1`;

  const cree = await admin.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
  exiger(cree.data.user, `Création du compte : ${cree.error?.message}`);
  const utilisateur = cree.data.user.id;
  exigerOk(
    await admin
      .from("profiles")
      .update({ phone: `+3367${String(randomInt(0, 10_000_000)).padStart(7, "0")}`, phone_verified_at: new Date().toISOString() })
      .eq("id", utilisateur),
    "Profil",
  );

  const entreprise = await admin.rpc("create_business_for_owner", {
    p_user: utilisateur,
    p_name: "Maison Fournil",
    p_slug_base: `visuels-${suffixe}`,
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
    const fiche = await admin.from("businesses").select("slug, timezone").eq("id", businessId).single();
    exiger(fiche.data, `Fiche : ${fiche.error?.message}`);
    const { slug, timezone: fuseau } = fiche.data;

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
          trial_ends_at: new Date(Date.now() + 20 * 24 * HEURE).toISOString(),
        }),
        "Essai",
      );
    }

    const magasin = await admin
      .from("stores")
      .update({ city: "Lyon", slot_capacity: null, lead_time_min: 0, slot_duration_min: 30, max_days_ahead: 7 })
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
          opens_at: "07:00",
          closes_at: "19:00",
        })),
      ),
      "Horaires",
    );

    const categorie = await admin
      .from("product_categories")
      .insert({ business_id: businessId, name: "Fournées" })
      .select("id")
      .single();
    exiger(categorie.data, `Catégorie : ${categorie.error?.message}`);

    const catalogue: [nom: string, prix: number, illustration: string][] = [
      ["Croissant", 130, "croissant_classic"],
      ["Pain au chocolat", 150, "pain_chocolat"],
      ["Tradition", 140, "baguette_tradition"],
      ["Éclair au chocolat", 350, "eclair_chocolat"],
      ["Tarte au citron", 420, "tarte_citron"],
      ["Flan pâtissier", 380, "flan"],
    ];
    const produits = await admin
      .from("products")
      .insert(
        catalogue.map(([name, base_price_cents, illustration_id], position) => ({
          business_id: businessId,
          category_id: categorie.data.id,
          name,
          base_price_cents,
          illustration_id,
          image_mode: "illustration" as const,
          position,
          status: "active" as const,
        })),
      )
      .select("id, name");
    exiger(produits.data?.length === catalogue.length, `Produits : ${produits.error?.message}`);
    const produit = Object.fromEntries(produits.data.map((p) => [p.name, p.id]));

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
      { publier = true, ...extra }: Record<string, unknown> & { publier?: boolean } = {},
    ) => {
      const slugOffre = `${nom.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${randomInt(1000, 9999)}`;
      const enregistree = await session.rpc("enregistrer_campagne", {
        p: {
          business_id: businessId,
          store_id: storeId,
          intent,
          nom,
          slug: slugOffre,
          debut: new Date(Date.now() - HEURE).toISOString(),
          fin: new Date(debutRetrait + 3 * HEURE).toISOString(),
          retrait_debut: cible,
          retrait_fin: new Date(debutRetrait + 3 * HEURE).toISOString(),
          articles,
          ...extra,
        },
      });
      exiger(enregistree.data, `Campagne ${nom} : ${enregistree.error?.message}`);
      if (publier) {
        const publiee = await session.rpc("publier_campagne", { p_campaign: enregistree.data });
        exiger(!publiee.error, `Publication ${nom} : ${publiee.error?.message}`);
      }
      return { id: enregistree.data as string, slug: slugOffre };
    };

    const invendus = await campagne("unsold", "Fin de fournée", [
      { produit: produit.Croissant, prix: 90, quantite_max: 12 },
      { produit: produit["Pain au chocolat"], prix: 105, quantite_max: 10 },
      { produit: produit["Éclair au chocolat"], prix: 245, quantite_max: 6 },
    ]);
    const premiers = await campagne(
      "first_buyers",
      "Pour les 12 premiers",
      ["Croissant", "Pain au chocolat", "Tradition", "Tarte au citron", "Flan pâtissier"].map((nom) => ({
        produit: produit[nom],
        prix: Math.round((catalogue.find(([n]) => n === nom)![1] * 0.8) / 5) * 5,
      })),
      { limite_commandes: 12 },
    );
    const happy = await campagne("happy_hour", "Goûter au citron", [{ produit: produit["Tarte au citron"], prix: 315 }]);
    const brouillon = await campagne("happy_hour", "Brouillon", [{ produit: produit.Tradition, prix: 100 }], { publier: false });
    const unePlace = await campagne("first_buyers", "Une seule place", [{ produit: produit.Tradition, prix: 100 }], {
      limite_commandes: 1,
    });

    const visuel = (offre: string, donnees = false) =>
      fetch(`${site}/${slug}/offre/${offre}/visuel${donnees ? "?donnees=1" : ""}`, { cache: "no-store" });

    // 1. Stories PNG, déterministes
    const rendus: [string, { slug: string }][] = [
      ["invendus", invendus],
      ["premiers-acheteurs", premiers],
      ["happy-hour-un-produit", happy],
    ];
    for (const [fichier, offre] of rendus) {
      const reponse = await visuel(offre.slug);
      exiger(reponse.status === 200, `${fichier} : statut ${reponse.status}`);
      exiger(reponse.headers.get("content-type") === "image/png", `${fichier} : ${reponse.headers.get("content-type")}`);
      const png = Buffer.from(await reponse.arrayBuffer());
      const [largeur, hauteur] = dimensionsPng(png);
      exiger(largeur === 1080 && hauteur === 1920, `${fichier} : ${largeur}×${hauteur}`);
      const encore = Buffer.from(await (await visuel(offre.slug)).arrayBuffer());
      exiger(empreinte(png) === empreinte(encore), `${fichier} : deux rendus différents pour la même offre`);
      if (enregistrer) {
        mkdirSync("docs/visuels", { recursive: true });
        writeFileSync(`docs/visuels/${fichier}.png`, png);
      }
    }

    // 2. Données affichées = données en base
    for (const offre of [invendus, premiers, happy]) {
      const modele = (await (await visuel(offre.slug, true)).json()) as Modele;
      await verifierDonnees(admin, offre.id, modele, { slug, fuseau, site });
    }
    const modelePremiers = (await (await visuel(premiers.slug, true)).json()) as Modele;
    exiger(modelePremiers.titre === "Pour les 12 premiers", `Titre premiers acheteurs : ${modelePremiers.titre}`);
    exiger(modelePremiers.articles.length === 4 && modelePremiers.autres === 1, "Premiers acheteurs : 4 produits + 1 autre attendus");

    // 3. Refus
    exiger((await visuel(brouillon.slug)).status === 404, "Brouillon : visuel servi");
    exiger((await visuel("offre-inconnue")).status === 404, "Adresse inconnue : visuel servi");
    exiger((await visuel("pas%20valide")).status === 404, "Adresse invalide : visuel servi");

    const commande = await admin.rpc("place_order", {
      p_commande: {
        business_id: businessId,
        store_id: storeId,
        cle: randomUUID(),
        creneau: cible,
        conditions_acceptees: true,
        client: { prenom: "Client", nom: "Fictif", email: `client.${suffixe}@example.test`, telephone: "+33612345678" },
        lignes: [{ produit: produit.Tradition, quantite: 1 }],
        campagne: unePlace.id,
      },
    });
    exiger(!commande.error, `Commande sur l'offre à une place : ${commande.error?.message}`);
    exiger((await visuel(unePlace.slug)).status === 404, "Offre complète : visuel servi");

    exigerOk(await session.rpc("cloturer_campagne", { p_campaign: invendus.id }), "Clôture");
    exiger((await visuel(invendus.slug)).status === 404, "Offre clôturée : visuel servi");
    const page = await fetch(`${site}/${slug}/offre/${invendus.slug}`, { cache: "no-store" });
    exiger((await page.text()).includes("Cette offre est terminée"), "Offre clôturée : la page publique ne l'annonce pas");

    exigerOk(await session.rpc("archiver_campagne", { p_campaign: invendus.id }), "Archivage");
    exiger((await visuel(invendus.slug)).status === 404, "Offre archivée : visuel servi");

    console.log("Visuels d'offre : réussi.");
    console.log("  3 stories PNG 1080×1920 (invendus, premiers acheteurs, happy hour), identiques d'un rendu à l'autre.");
    console.log("  Noms, prix, remise, retrait et lien du visuel égaux aux données en base.");
    console.log("  Brouillon, offre complète, clôturée, archivée et adresses inconnues : 404.");
    console.log("  Page publique de l'offre clôturée : « Cette offre est terminée ».");
    if (enregistrer) console.log("  PNG enregistrés dans docs/visuels/.");
  } finally {
    await nettoyer(admin, businessId, utilisateur);
  }
}

function dimensionsPng(png: Buffer): [number, number] {
  exiger(png.subarray(1, 4).toString("ascii") === "PNG", "Réponse non PNG");
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

function empreinte(contenu: Buffer) {
  return createHash("sha256").update(contenu).digest("hex");
}

function euros(centimes: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" })
    .format(centimes / 100)
    .replace(/[\u202f\u00a0]/g, " ");
}

function heure(instant: string, fuseau: string) {
  const [h, m] = new Intl.DateTimeFormat("fr-FR", { timeZone: fuseau, hour: "numeric", minute: "2-digit", hourCycle: "h23" })
    .format(new Date(instant))
    .split(":");
  return m === "00" ? `${Number(h)}\u00a0h` : `${Number(h)}\u00a0h ${m}`;
}

async function verifierDonnees(
  admin: Admin,
  campagneId: string,
  modele: Modele,
  { slug, fuseau, site }: { slug: string; fuseau: string; site: string },
) {
  const base = await admin
    .from("campaigns")
    .select("name, slug, intent, pickup_starts_at, pickup_ends_at, campaign_items(price_cents, reference_price_cents, products(name, position))")
    .eq("id", campagneId)
    .single();
  exiger(base.data, `Lecture de l'offre : ${base.error?.message}`);
  const offre = base.data;
  const etiquette = `Visuel « ${offre.name} »`;

  exiger(modele.nom === offre.name, `${etiquette} : nom ${modele.nom}`);
  exiger(modele.intention === offre.intent, `${etiquette} : intention ${modele.intention}`);
  exiger(modele.boutique === "Maison Fournil" && modele.ville === "Lyon", `${etiquette} : boutique ${modele.boutique}`);
  exiger(
    modele.lien.boutique === `${site.replace(/^https?:\/\//, "")}/${slug}` && modele.lien.offre === `/offre/${offre.slug}`,
    `${etiquette} : lien ${JSON.stringify(modele.lien)}`,
  );

  const produitDe = (article: (typeof offre.campaign_items)[number]) =>
    [article.products].flat()[0] as { name: string; position: number };
  const attendus = [...offre.campaign_items]
    .sort((a, b) => produitDe(a).position - produitDe(b).position)
    .map((article) => ({
      nom: produitDe(article).name,
      prix: euros(article.price_cents),
      prixHabituel: euros(article.reference_price_cents),
    }));
  const affiches = modele.articles.map(({ nom, prix, prixHabituel }) => ({ nom, prix, prixHabituel }));
  exiger(
    JSON.stringify(affiches) === JSON.stringify(attendus.slice(0, 4)),
    `${etiquette} : produits ${JSON.stringify(affiches)} au lieu de ${JSON.stringify(attendus)}`,
  );
  exiger(modele.autres === Math.max(0, attendus.length - 4), `${etiquette} : ${modele.autres} autres produits`);

  const remises = offre.campaign_items.map((a) => Math.round((1 - a.price_cents / a.reference_price_cents) * 100));
  const plusForte = Math.max(...remises);
  exiger(
    modele.reduction?.pourcentage === plusForte && modele.reduction.jusqua === remises.some((r) => r !== plusForte),
    `${etiquette} : remise ${JSON.stringify(modele.reduction)} au lieu de ${plusForte} %`,
  );

  const fin = heure(offre.pickup_ends_at, fuseau);
  const attendu =
    offre.intent === "happy_hour"
      ? `de ${heure(offre.pickup_starts_at, fuseau)} à ${fin}`
      : offre.intent === "unsold"
        ? `jusqu’à ${fin}`
        : "Retrait le ";
  exiger(modele.retrait.includes(attendu), `${etiquette} : retrait « ${modele.retrait} » sans « ${attendu} »`);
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
