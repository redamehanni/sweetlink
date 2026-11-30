import "server-only";
import { cache } from "react";
import { lireAdhesion } from "@/features/catalogue/lecture";
import { jourLocal } from "@/lib/dates";

export const lireHoraires = cache(async () => {
  const adhesion = await lireAdhesion();
  if (!adhesion) return null;
  const { supabase, entreprise } = adhesion;

  const magasin = await supabase
    .from("stores")
    .select("id, name, slot_duration_min, slot_capacity, lead_time_min, max_days_ahead")
    .eq("business_id", entreprise.id)
    .eq("is_active", true)
    .order("position")
    .limit(1)
    .maybeSingle();
  if (magasin.error) throw new Error("Lecture de l'établissement impossible");
  if (!magasin.data) return { ...adhesion, magasin: null, plages: [], fermetures: [] };

  const [plages, fermetures] = await Promise.all([
    supabase
      .from("store_hours")
      .select("id, weekday, opens_at, closes_at")
      .eq("store_id", magasin.data.id)
      .eq("business_id", entreprise.id)
      .eq("kind", "pickup")
      .order("weekday")
      .order("opens_at"),
    supabase
      .from("pickup_exceptions")
      .select("id, date, kind, opens_at, closes_at, reason")
      .eq("store_id", magasin.data.id)
      .eq("business_id", entreprise.id)
      .gte("date", jourLocal(new Date()))
      .order("date"),
  ]);
  if (plages.error || fermetures.error) throw new Error("Lecture des horaires impossible");

  return { ...adhesion, magasin: magasin.data, plages: plages.data ?? [], fermetures: fermetures.data ?? [] };
});

export type DonneesHoraires = NonNullable<Awaited<ReturnType<typeof lireHoraires>>>;
