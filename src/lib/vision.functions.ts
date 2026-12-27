import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { analyzeMealImage, type AnalysisResult } from "./vision.server";

export type { AnalysisResult, DetectedItem } from "./vision.server";

const InputSchema = z.object({
  imageDataUrl: z
    .string()
    .min(32)
    .refine((s) => s.startsWith("data:image/"), "Must be a data:image/... URL"),
});

export const analyzeMeal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => InputSchema.parse(data))
  .handler(async ({ data, context }): Promise<AnalysisResult> => {
    const match = data.imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      throw new Error("Invalid image format. Expected base64 data URL.");
    }
    return analyzeMealImage(context.supabase, context.userId, match[1]!, match[2]!);
  });
