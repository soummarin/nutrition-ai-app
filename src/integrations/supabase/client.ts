import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { supabasePublicEnv } from "./env";

function createSupabaseClient() {
  const { url, key } = supabasePublicEnv();
  return createClient<Database>(url, key, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
}

let _supabase: ReturnType<typeof createSupabaseClient> | undefined;

// Created on first use, so importing this module never needs the environment.
export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  },
});
