import { createClient } from "@supabase/supabase-js";

import { supabasePublicEnv } from "@/integrations/supabase/env";

export interface ApiAuthContext {
  userId: string | null;
  getDataAccessToken(): Promise<string | null>;
}

export class ApiAuthError extends Error {}

function bearerToken(request: Request): string | null {
  const header = request.headers.get("Authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  return token.split(".").length === 3 ? token : null;
}

export async function authenticateApiRequest(
  request: Request,
  allowAnonymous = false,
): Promise<ApiAuthContext> {
  const token = bearerToken(request);
  let userId: string | null = null;
  if (token) {
    const { url, key } = supabasePublicEnv();
    const supabase = createClient(url, key, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.auth.getClaims(token);
    if (data?.claims?.sub && !error) userId = data.claims.sub;
    // A public operation serves public data, so a lapsed session on the phone runs it as a caller without one.
  }
  if (!userId && !allowAnonymous) throw new ApiAuthError("Sign-in required");
  return { userId, getDataAccessToken: async () => token };
}
