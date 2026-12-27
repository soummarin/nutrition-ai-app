import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Deletes the caller's sign-in and everything stored for them. Cannot be undone. */
export async function removeAccount(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<void> {
  // Loaded first: without the service key nothing may be deleted halfway.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const admin = supabaseAdmin.auth.admin;

  // Photos go as the caller, while the account still exists.
  const photos = supabase.storage.from("meal-photos");
  for (;;) {
    const { data: files, error } = await photos.list(userId, { limit: 1000 });
    if (error) throw error;
    if (files.length === 0) break;
    const { data: removed, error: removeError } = await photos.remove(
      files.map((file) => `${userId}/${file.name}`),
    );
    if (removeError) throw removeError;
    if (!removed || removed.length === 0) throw new Error("Meal photos could not be removed");
  }

  // Water entries are not linked to the sign-in in the database; every other table is, and follows it.
  const { error: waterError } = await supabase.from("water_logs").delete().eq("user_id", userId);
  if (waterError) throw waterError;

  const { error } = await admin.deleteUser(userId);
  if (error) throw error;
}
