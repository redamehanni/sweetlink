import { randomBytes, randomInt } from "node:crypto";
import { chargerEnvLocal, chiffreLuhn, client, exiger } from "./outils-locaux.mts";

// Dix entreprises au même SIREN demandent l'essai au même instant :
// exactement une doit l'obtenir, quel que soit l'ordre d'arrivée.

const CONCURRENTS = 10;

async function main() {
  const { url, service } = chargerEnvLocal();
  const admin = client(url, service);

  // SIREN fictif commençant par 000 : aucune entreprise réelle n'est concernée.
  const debutSiren = `000${String(randomInt(0, 100000)).padStart(5, "0")}`;
  const siren = `${debutSiren}${chiffreLuhn(debutSiren)}`;
  const debutSiret = `${siren}0001`;
  const siret = `${debutSiret}${chiffreLuhn(debutSiret)}`;
  const suffixe = Date.now().toString();

  const entreprises: { utilisateur: string; entreprise: string }[] = [];
  for (let index = 0; index < CONCURRENTS; index += 1) {
    const cree = await admin.auth.admin.createUser({
      email: `essai.${suffixe}.${index}@example.test`,
      password: `Essai-${randomBytes(9).toString("base64url")}1`,
      email_confirm: true,
    });
    exiger(cree.data.user, `Création du compte ${index} : ${cree.error?.message}`);
    const utilisateur = cree.data.user.id;

    const profil = await admin
      .from("profiles")
      .update({ phone: `+3367${String(randomInt(0, 10_000_000)).padStart(7, "0")}`, phone_verified_at: new Date().toISOString() })
      .eq("id", utilisateur);
    exiger(!profil.error, `Profil ${index} : ${profil.error?.message}`);

    const entreprise = await admin.rpc("create_business_for_owner", {
      p_user: utilisateur,
      p_name: `Concurrent ${index}`,
      p_slug_base: `essai-parallele-${suffixe}`,
      p_siret: siret,
      p_sirene_verified: true,
      p_ape_code: "10.71C",
    });
    exiger(entreprise.data, `Entreprise ${index} : ${entreprise.error?.message}`);
    entreprises.push({ utilisateur, entreprise: entreprise.data });
  }

  const resultats = await Promise.all(
    entreprises.map(({ utilisateur, entreprise }) =>
      admin.rpc("request_trial", {
        p_business: entreprise,
        p_user: utilisateur,
        p_sirene_state: "active",
        p_ape_code: "10.71C",
        p_email_hmac: randomBytes(32).toString("hex"),
        p_phone_hmac: randomBytes(32).toString("hex"),
        p_device_hmac: randomBytes(32).toString("hex"),
        p_ip_hmac: randomBytes(32).toString("hex"),
        p_address_hmac: randomBytes(32).toString("hex"),
      }),
    ),
  );

  const erreurs = resultats.filter((resultat) => resultat.error);
  exiger(erreurs.length === 0, `Appels en erreur : ${erreurs.map((e) => e.error?.message).join(", ")}`);

  const decisions = resultats.map((resultat) => resultat.data?.[0]?.decision);
  const accordes = decisions.filter((decision) => decision === "approved").length;
  exiger(accordes === 1, `Essais accordés : ${accordes} (attendu : 1). Décisions : ${decisions.join(", ")}`);

  const abonnements = await admin
    .from("subscriptions")
    .select("business_id")
    .eq("source", "trial")
    .in(
      "business_id",
      entreprises.map(({ entreprise }) => entreprise),
    );
  exiger(!abonnements.error, `Lecture des abonnements : ${abonnements.error?.message}`);
  exiger(abonnements.data.length === 1, `Abonnements d'essai créés : ${abonnements.data.length} (attendu : 1)`);

  const autres = decisions.filter((decision) => decision !== "approved");
  console.log(`Essais en parallèle : réussi. ${CONCURRENTS} demandes simultanées, 1 essai accordé.`);
  console.log(`Autres décisions : ${[...new Set(autres)].join(", ")}`);
}

main().catch((erreur: unknown) => {
  console.error(erreur instanceof Error ? erreur.message : erreur);
  process.exit(1);
});
