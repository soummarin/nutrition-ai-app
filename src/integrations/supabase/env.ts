// The project's public Supabase address and key. The server's own variables win; the VITE_ values are
// the ones built into the site, so a host that only sets those still works.
export function supabasePublicEnv(): { url: string; key: string } {
  const server = typeof process === "undefined" ? undefined : process.env;
  const url = server?.["SUPABASE_URL"] || import.meta.env.VITE_SUPABASE_URL;
  const key = server?.["SUPABASE_PUBLISHABLE_KEY"] || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const missing = [...(!url ? ["SUPABASE_URL"] : []), ...(!key ? ["SUPABASE_PUBLISHABLE_KEY"] : [])];
  if (missing.length > 0) {
    throw new Error(`Missing ${missing.join(" and ")}. Set them in the environment (see .env.example).`);
  }
  return { url, key };
}
