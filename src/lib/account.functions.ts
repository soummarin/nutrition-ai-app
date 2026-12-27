import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { removeAccount } from "./account.server";

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    try {
      await removeAccount(context.supabase, context.userId);
    } catch (error) {
      console.error("account deletion failed", error);
      throw new Error("Your account could not be deleted. Please try again.");
    }
    return { ok: true };
  });
