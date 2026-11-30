import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { lireEnvironnementPublic } from "@/lib/env/public";
import type { Database } from "./database.types";

export async function creerClientServeur() {
  const env = lireEnvironnementPublic();
  const cookieStore = await cookies();

  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesAEcrire) {
        try {
          cookiesAEcrire.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Un Server Component ne peut pas écrire les cookies.
          // Le fichier proxy.ts rafraîchit la session.
        }
      },
    },
  });
}
