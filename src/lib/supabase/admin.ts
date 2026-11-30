import "server-only";
import { createClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/errors";
import { lireEnvironnementPublic } from "@/lib/env/public";
import { lireEnvironnementServeur } from "@/lib/env/server";
import type { Database } from "./database.types";

export function creerClientAdmin() {
  const serveur = lireEnvironnementServeur();
  if (!serveur.SUPABASE_SERVICE_ROLE_KEY) {
    throw new AppError(
      "configuration",
      "La clé serveur Supabase est absente. Elle ne doit jamais être exposée au navigateur.",
      500,
    );
  }

  const pub = lireEnvironnementPublic();
  return createClient<Database>(pub.NEXT_PUBLIC_SUPABASE_URL, serveur.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
