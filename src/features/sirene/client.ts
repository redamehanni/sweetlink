import "server-only";
import { lireEnvironnementServeur } from "@/lib/env/server";
import { creerClientAdmin } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { REPONSES_FICTIVES, SIRET_FICTIFS } from "./fixtures";
import { interpreterEtablissement, resultatVide, type ResultatSirene } from "./interpreter";

const URL_SIRENE = "https://api.insee.fr/api-sirene/3.11/siret/";
const DUREE_CACHE = "30 days";
const DELAI_MS = 6000;

type Reponse = { statut: number; corps: unknown };

async function interrogerInsee(siret: string, cle: string): Promise<Reponse> {
  const reponse = await fetch(`${URL_SIRENE}${siret}`, {
    headers: { Accept: "application/json", "X-INSEE-Api-Key-Integration": cle },
    signal: AbortSignal.timeout(DELAI_MS),
    cache: "no-store",
  });
  const corps = reponse.status === 200 ? await reponse.json() : null;
  return { statut: reponse.status, corps };
}

function interrogerFixtures(siret: string): Reponse {
  if (siret === SIRET_FICTIFS.sireneIndisponible) return { statut: 503, corps: null };
  const corps = REPONSES_FICTIVES[siret];
  return corps ? { statut: 200, corps } : { statut: 404, corps: null };
}

// Aucune vérification n'est jamais considérée comme réussie par défaut :
// toute panne, tout quota dépassé ou toute réponse illisible donne « unavailable ».
export async function rechercherSiret(siret: string): Promise<ResultatSirene> {
  const env = lireEnvironnementServeur();
  const admin = creerClientAdmin();

  const cache = await admin.rpc("sirene_cache_get", { p_siret: siret, p_max_age: DUREE_CACHE });
  if (!cache.error && cache.data) {
    const resultat = interpreterEtablissement(cache.data);
    if (resultat) return resultat;
  }

  let reponse: Reponse;
  try {
    if (env.SIRENE_CHANNEL === "fixtures") {
      reponse = interrogerFixtures(siret);
    } else if (env.SIRENE_API_KEY) {
      reponse = await interrogerInsee(siret, env.SIRENE_API_KEY);
    } else {
      reponse = { statut: 0, corps: null };
    }
  } catch {
    reponse = { statut: 0, corps: null };
  }

  await admin.rpc("log_security_event", {
    p_type: "sirene_lookup",
    p_metadata: { statut: reponse.statut, canal: env.SIRENE_CHANNEL ?? "insee" },
  });

  if (reponse.statut === 404 || reponse.statut === 403) return resultatVide(siret, "not_found");
  if (reponse.statut !== 200) return resultatVide(siret, "unavailable");

  const resultat = interpreterEtablissement(reponse.corps);
  if (!resultat || resultat.siret !== siret) return resultatVide(siret, "unavailable");

  await admin.rpc("sirene_cache_put", { p_siret: siret, p_payload: reponse.corps as Json });
  return resultat;
}
