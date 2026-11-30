import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { cheminInterne } from "@/features/auth/session";
import { creerClientServeur } from "@/lib/supabase/server";

const TYPES_ACCEPTES: EmailOtpType[] = ["email", "signup", "recovery", "email_change"];

export async function GET(request: NextRequest) {
  const parametres = request.nextUrl.searchParams;
  const jeton = parametres.get("token_hash");
  const type = parametres.get("type") as EmailOtpType | null;
  const suite = cheminInterne(parametres.get("next"), type === "recovery" ? "/nouveau-mot-de-passe" : "/onboarding");

  const echec = new URL("/connexion", request.nextUrl.origin);
  echec.searchParams.set("lien", "invalide");

  if (!jeton || !/^[A-Za-z0-9_-]{10,200}$/.test(jeton) || !type || !TYPES_ACCEPTES.includes(type)) {
    return NextResponse.redirect(echec);
  }

  const supabase = await creerClientServeur();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: jeton });
  if (error) {
    return NextResponse.redirect(echec);
  }

  return NextResponse.redirect(new URL(suite, request.nextUrl.origin));
}
