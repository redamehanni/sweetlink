import "server-only";
import { cache } from "react";
import { lireAdhesion } from "@/features/catalogue/lecture";
import {
  filtreActif,
  filtreHistorique,
  periodeHistorique,
  rechercheSure,
  type StatutCommande,
} from "@/features/commandes/statuts";
import { bornesJour, jourLocal, jourSuivant } from "@/lib/dates";
import type { Database } from "@/lib/supabase/database.types";

type Ligne = {
  product_name: string;
  quantity: number;
  unit_price_cents: number;
  regular_unit_price_cents: number;
  campaign_item_id: string | null;
  line_total_cents: number;
  options: unknown;
};

export type CommandeResume = {
  id: string;
  order_number: string;
  status: StatutCommande;
  payment_mode: Database["public"]["Enums"]["payment_mode"];
  payment_status: Database["public"]["Enums"]["payment_state"];
  customer_first_name: string;
  customer_last_name: string;
  pickup_starts_at: string | null;
  pickup_ends_at: string | null;
  total_cents: number;
  created_at: string;
  articles: number;
  bientot: boolean;
};

export type CommandeDetail = CommandeResume & {
  customer_email: string;
  customer_phone: string;
  customer_comment: string | null;
  cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null;
  lignes: Ligne[];
  magasin: { name: string; address_line: string | null; postal_code: string | null; city: string | null } | null;
  offre: { name: string } | null;
};

export type Synthese = {
  fuseau: string;
  duJour: number;
  nouvelles: number;
  preparation: number;
  pretes: number;
  recuperees: number;
  aEncaisser: number;
};

const COLONNES = `
  id, order_number, status, payment_mode, payment_status,
  customer_first_name, customer_last_name,
  pickup_starts_at, pickup_ends_at, total_cents, created_at,
  order_items (quantity)
`;

const TAILLE_PAGE = 20;

export const lireContexte = cache(async () => {
  const adhesion = await lireAdhesion();
  if (!adhesion) return null;
  const { data, error } = await adhesion.supabase
    .from("businesses")
    .select("timezone")
    .eq("id", adhesion.entreprise.id)
    .maybeSingle();
  if (error) throw new Error("Lecture de la boutique impossible");
  return { ...adhesion, fuseau: data?.timezone ?? "Europe/Paris" };
});

function retraitProche(statut: StatutCommande, debut: string | null): boolean {
  return Boolean(
    debut
    && new Date(debut).getTime() - Date.now() < 2 * 60 * 60 * 1000
    && (statut === "new" || statut === "confirmed" || statut === "preparing"),
  );
}

function resume(ligne: {
  id: string;
  order_number: string;
  status: StatutCommande;
  payment_mode: CommandeResume["payment_mode"];
  payment_status: CommandeResume["payment_status"];
  customer_first_name: string;
  customer_last_name: string;
  pickup_starts_at: string | null;
  pickup_ends_at: string | null;
  total_cents: number;
  created_at: string;
  order_items: { quantity: number }[];
}): CommandeResume {
  return {
    ...ligne,
    articles: ligne.order_items.reduce((total, item) => total + item.quantity, 0),
    bientot: retraitProche(ligne.status, ligne.pickup_starts_at),
  };
}

function filtrerRecherche<T extends { or: (filtre: string) => T }>(requete: T, recherche: string | undefined): T {
  const texte = rechercheSure(recherche);
  if (!texte) return requete;
  const motif = `%${texte}%`;
  return requete.or(
    `order_number.ilike.${motif},customer_first_name.ilike.${motif},customer_last_name.ilike.${motif}`,
  );
}

export async function lireSynthese(): Promise<Synthese | null> {
  const contexte = await lireContexte();
  if (!contexte) return null;
  const aujourd = jourLocal(new Date(), contexte.fuseau);
  const { debut, fin } = bornesJour(aujourd, contexte.fuseau);
  const { data, error } = await contexte.supabase
    .from("orders")
    .select("status, total_cents")
    .eq("business_id", contexte.entreprise.id)
    .gte("pickup_starts_at", debut.toISOString())
    .lt("pickup_starts_at", fin.toISOString());
  if (error) throw new Error("Lecture des commandes impossible");

  const lignes = data ?? [];
  const compter = (statuts: StatutCommande[]) => lignes.filter((ligne) => statuts.includes(ligne.status)).length;
  const actives = lignes.filter((ligne) => ligne.status !== "cancelled" && ligne.status !== "refunded");
  const ouvertes = actives.filter((ligne) => ligne.status !== "picked_up");
  const { count, error: erreurNouvelles } = await contexte.supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("business_id", contexte.entreprise.id)
    .eq("status", "new");
  if (erreurNouvelles) throw new Error("Lecture des commandes impossible");

  return {
    fuseau: contexte.fuseau,
    duJour: actives.length,
    nouvelles: count ?? 0,
    preparation: compter(["confirmed", "preparing"]),
    pretes: compter(["ready"]),
    recuperees: compter(["picked_up"]),
    aEncaisser: ouvertes.reduce((total, ligne) => total + ligne.total_cents, 0),
  };
}

export async function compterNouvelles(): Promise<number> {
  const contexte = await lireContexte();
  if (!contexte) return 0;
  const { count, error } = await contexte.supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("business_id", contexte.entreprise.id)
    .eq("status", "new");
  if (error) throw new Error("Lecture des commandes impossible");
  return count ?? 0;
}

export async function lireFile(filtre: string | undefined, recherche: string | undefined): Promise<CommandeResume[]> {
  const contexte = await lireContexte();
  if (!contexte) return [];
  const statuts = filtreActif(filtre).statuts;
  const requete = filtrerRecherche(
    contexte.supabase
      .from("orders")
      .select(COLONNES)
      .eq("business_id", contexte.entreprise.id)
      .in("status", statuts)
      .order("pickup_starts_at", { ascending: true, nullsFirst: false })
      .limit(80),
    recherche,
  );
  const { data, error } = await requete;
  if (error) throw new Error("Lecture des commandes impossible");
  return (data ?? []).map(resume);
}

export async function lireHistorique(
  filtre: string | undefined,
  periode: string | undefined,
  recherche: string | undefined,
  page: number,
): Promise<{ commandes: CommandeResume[]; total: number; pages: number }> {
  const contexte = await lireContexte();
  if (!contexte) return { commandes: [], total: 0, pages: 1 };
  const choix = periodeHistorique(periode);
  const debut = choix.id === "tout" ? null : choix.id === "jour"
    ? bornesJour(jourLocal(new Date(), contexte.fuseau), contexte.fuseau).debut
    : new Date(Date.now() - Number(choix.id) * 24 * 60 * 60 * 1000);
  const index = Math.max(0, page);
  let requete = contexte.supabase
    .from("orders")
    .select(COLONNES, { count: "exact" })
    .eq("business_id", contexte.entreprise.id)
    .in("status", filtreHistorique(filtre).statuts)
    .order("created_at", { ascending: false })
    .range(index * TAILLE_PAGE, index * TAILLE_PAGE + TAILLE_PAGE - 1);
  if (debut) requete = requete.gte("created_at", debut.toISOString());
  const { data, error, count } = await filtrerRecherche(requete, recherche);
  if (error) throw new Error("Lecture de l'historique impossible");
  const total = count ?? 0;
  return {
    commandes: (data ?? []).map(resume),
    total,
    pages: Math.max(1, Math.ceil(total / TAILLE_PAGE)),
  };
}

export async function lireCommande(id: string): Promise<(CommandeDetail & { fuseau: string }) | null> {
  const contexte = await lireContexte();
  if (!contexte) return null;
  const { data, error } = await contexte.supabase
    .from("orders")
    .select(`
      id, order_number, status, payment_mode, payment_status,
      customer_first_name, customer_last_name, customer_email, customer_phone, customer_comment,
      pickup_starts_at, pickup_ends_at, total_cents, created_at, cancel_reason,
      order_items (product_name, quantity, unit_price_cents, regular_unit_price_cents, campaign_item_id, line_total_cents, options),
      stores (name, address_line, postal_code, city),
      campaigns (name)
    `)
    .eq("id", id)
    .eq("business_id", contexte.entreprise.id)
    .maybeSingle();
  if (error) throw new Error("Lecture de la commande impossible");
  if (!data) return null;
  return {
    ...data,
    articles: data.order_items.reduce((total, ligne) => total + ligne.quantity, 0),
    bientot: retraitProche(data.status, data.pickup_starts_at),
    lignes: data.order_items,
    magasin: data.stores,
    offre: data.campaigns,
    fuseau: contexte.fuseau,
  };
}

export { jourSuivant };
