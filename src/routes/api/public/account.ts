import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteAccount",
        summary: "Deletes the caller's account with their meals, goals, recipes and meal photos. Cannot be undone.",
        output: z.object({ deleted: z.literal(true) }),
        handler: async ({ supabase, userId }) => {
          const { removeAccount } = await import("@/lib/account.server");
          await removeAccount(supabase, userId);
          return { deleted: true as const };
        },
      }),
    ),
  },
});
