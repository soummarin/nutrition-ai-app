import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/coach")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "askCoach",
        summary: "Answers the latest message of a coach conversation. Counts against the daily AI limit.",
        input: z.object({
          messages: z
            .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(4000) }))
            .min(1)
            .max(30),
        }),
        output: z.object({ reply: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          const { answerCoach } = await import("@/lib/coach.server");
          try {
            const answer = await answerCoach(supabase, userId, input.messages);
            return { reply: answer.reply };
          } catch (error) {
            if (error instanceof Error && error.message.startsWith("Daily AI limit"))
              throw apiError(429, "Daily AI limit reached");
            throw error;
          }
        },
      }),
    ),
  },
});
