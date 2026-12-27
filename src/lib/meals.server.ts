import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Deletes one of the caller's meals and its photo. Returns false when the caller has no such meal. */
export async function removeMeal(
  supabase: SupabaseClient<Database>,
  userId: string,
  id: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("meal_logs")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("image_path")
    .maybeSingle();
  if (error) throw error;
  if (!data) return false;
  if (data.image_path?.startsWith(`${userId}/`)) {
    const { error: photoError } = await supabase.storage.from("meal-photos").remove([data.image_path]);
    if (photoError) console.warn("meal photo not removed:", photoError.message);
  }
  return true;
}
