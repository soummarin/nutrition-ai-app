import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type FoodHit = {
  id: string;
  name: string;
  brand?: string;
  barcode?: string;
  // per 100g values
  kcal_100g: number;
  protein_100g: number;
  carbs_100g: number;
  fat_100g: number;
  fiber_100g: number;
  image?: string;
};

function num(v: unknown): number {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

// Brands arrive as "A, B" from the product API and as ["xx:A"] from the search API.
function firstBrand(v: unknown): string | undefined {
  const raw = Array.isArray(v) ? v[0] : typeof v === "string" ? v.split(",")[0] : undefined;
  if (typeof raw !== "string") return undefined;
  const clean = raw.replace(/^[a-z]{2}:/i, "").trim();
  return clean || undefined;
}

type OffProduct = {
  code?: string | number;
  _id?: string;
  id?: string;
  product_name?: string;
  generic_name?: string;
  brands?: string | string[];
  nutriments?: Record<string, unknown>;
  image_small_url?: string;
  image_url?: string;
};

function mapProduct(p: OffProduct | undefined): FoodHit | null {
  if (!p) return null;
  const n = p.nutriments ?? {};
  const name = p.product_name || p.generic_name || firstBrand(p.brands) || "Unknown food";
  return {
    id: String(p.code ?? p._id ?? p.id ?? name),
    name: String(name).slice(0, 120),
    brand: firstBrand(p.brands),
    barcode: p.code ? String(p.code) : undefined,
    kcal_100g: num(n["energy-kcal_100g"] ?? n.energy_kcal_100g ?? (num(n.energy_100g) / 4.184)),
    protein_100g: num(n.proteins_100g),
    carbs_100g: num(n.carbohydrates_100g),
    fat_100g: num(n.fat_100g),
    fiber_100g: num(n.fiber_100g),
    image: p.image_small_url || p.image_url || undefined,
  };
}

export const searchFoods = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ query: z.string().trim().min(1).max(80) }).parse(d),
  )
  .handler(async ({ data }) => {
    // The classic search endpoint now requires an Open Food Facts account; this one is open.
    const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(
      data.query,
    )}&page_size=20&fields=code,product_name,generic_name,brands,nutriments,image_small_url,image_url`;
    const res = await fetch(url, { headers: { "User-Agent": "NutriMind/1.0" } });
    if (!res.ok) {
      console.error("Open Food Facts search failed", res.status);
      throw new Error("The food database is not answering right now. Please try again in a moment.");
    }
    const json = (await res.json()) as { hits?: OffProduct[] };
    const hits = (json.hits ?? []).map(mapProduct).filter(Boolean) as FoodHit[];
    return hits.filter((h) => h.kcal_100g > 0).slice(0, 15);
  });

export const lookupBarcode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ barcode: z.string().trim().regex(/^\d{6,14}$/) }).parse(d),
  )
  .handler(async ({ data }) => {
    const url = `https://world.openfoodfacts.org/api/v2/product/${data.barcode}.json`;
    const res = await fetch(url, { headers: { "User-Agent": "NutriMind/1.0" } });
    if (!res.ok) throw new Error("Barcode lookup failed");
    const json = (await res.json()) as { status?: number; product?: OffProduct };
    if (json.status !== 1) return null;
    return mapProduct(json.product);
  });
