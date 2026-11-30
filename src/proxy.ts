import { randomUUID } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { lireJetonSigne, signerJeton } from "@/lib/securite/crypto";

const cheminsPrives = [/^\/app(?:\/|$)/, /^\/admin(?:\/|$)/, /^\/onboarding(?:\/|$)/, /^\/api(?:\/|$)/];
const cheminsConnectes = [/^\/app(?:\/|$)/, /^\/onboarding(?:\/|$)/];
const cheminsInvites = [/^\/connexion$/, /^\/inscription$/];
const cheminsAppareil = [/^\/inscription(?:\/|$)/, /^\/onboarding(?:\/|$)/];
const cheminSuivi = /^\/[^/]+\/commande\//;

const COOKIE_APPAREIL = "sl_appareil";

function correspond(motifs: RegExp[], chemin: string) {
  return motifs.some((motif) => motif.test(chemin));
}

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const chemin = request.nextUrl.pathname;
  let reponse = NextResponse.next({ request });
  let connecte = false;

  if (url && cle) {
    const supabase = createServerClient(url, cle, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesAEcrire) {
          cookiesAEcrire.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          reponse = NextResponse.next({ request });
          cookiesAEcrire.forEach(({ name, value, options }) => {
            reponse.cookies.set(name, value, options);
          });
        },
      },
    });

    const { data } = await supabase.auth.getUser();
    connecte = Boolean(data.user);
  }

  // Confort de navigation uniquement : chaque page et chaque action revérifient la session.
  if (!connecte && correspond(cheminsConnectes, chemin)) {
    return redirigerEnGardantLesCookies(request, reponse, "/connexion", chemin);
  }
  if (connecte && correspond(cheminsInvites, chemin)) {
    return redirigerEnGardantLesCookies(request, reponse, "/onboarding");
  }

  // Identifiant d'appareil aléatoire et signé : aucune empreinte du navigateur n'est calculée.
  const secret = process.env.FRAUD_HMAC_SECRET;
  if (secret && correspond(cheminsAppareil, chemin) && !lireJetonSigne(secret, request.cookies.get(COOKIE_APPAREIL)?.value)) {
    reponse.cookies.set(COOKIE_APPAREIL, signerJeton(secret, randomUUID()), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  if (correspond(cheminsPrives, chemin)) {
    reponse.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  // Le jeton de suivi est dans l'adresse : il ne doit fuiter ni vers un moteur, ni dans un en-tête Referer.
  if (cheminSuivi.test(chemin)) {
    reponse.headers.set("X-Robots-Tag", "noindex, nofollow");
    reponse.headers.set("Referrer-Policy", "no-referrer");
  }

  return reponse;
}

function redirigerEnGardantLesCookies(request: NextRequest, source: NextResponse, cible: string, suite?: string) {
  const destination = new URL(cible, request.nextUrl.origin);
  if (suite && suite !== "/onboarding") destination.searchParams.set("suite", suite);
  const redirection = NextResponse.redirect(destination);
  source.cookies.getAll().forEach((cookie) => redirection.cookies.set(cookie));
  return redirection;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
