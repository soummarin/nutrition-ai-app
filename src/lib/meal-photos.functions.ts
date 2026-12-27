import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Return short-lived signed URLs for a batch of storage paths (each user's own folder).
export const signMealPhotos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ paths: z.array(z.string().min(1)).max(200) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const out: Record<string, string> = {};
    if (data.paths.length === 0) return out;
    // Only sign paths under the user's folder (defense-in-depth on top of RLS)
    const owned = data.paths.filter((p) => p.startsWith(`${context.userId}/`));
    const { data: signed, error } = await context.supabase.storage
      .from("meal-photos")
      .createSignedUrls(owned, 60 * 60);
    if (error) throw new Error(error.message);
    for (const s of signed ?? []) {
      if (s.path && s.signedUrl) out[s.path] = s.signedUrl;
    }
    return out;
  });
