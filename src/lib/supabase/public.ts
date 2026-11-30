import { createClient } from "@supabase/supabase-js";
import { lireEnvironnementPublic } from "@/lib/env/public";
import type { Database } from "./database.types";

export function creerClientPublic() {
  const env = lireEnvironnementPublic();
  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
