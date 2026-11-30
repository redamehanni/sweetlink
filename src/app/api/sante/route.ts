import { NextResponse } from "next/server";
import { lireEnvironnementServeur } from "@/lib/env/server";
import { creerClientPublic } from "@/lib/supabase/public";

type Offre = {
  code: string;
  name: string;
  monthly_price_cents: number;
  yearly_price_cents: number;
};

export async function GET() {
  const env = lireEnvironnementServeur();
  const supabase = creerClientPublic();
  const { data, error } = await supabase
    .from("subscription_plans")
    .select("code, name, monthly_price_cents, yearly_price_cents")
    .order("position")
    .returns<Offre[]>();

  if (error || !data) {
    console.error("sante", error?.message);
    return NextResponse.json(
      { ok: false, environnement: env.APP_ENV, message: "La base locale ne répond pas." },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    environnement: env.APP_ENV,
    offres: data,
  });
}
