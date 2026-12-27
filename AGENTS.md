# NutriMind AI — technical rules

- AI calls go through `src/lib/gemini.server.ts` (`callGemini`, `embedTexts`), which calls Google Gemini with `GEMINI_API_KEY`; features never call a provider API or read a provider key directly. Why: one place sets the model, the key and the error messages.
- Server functions validate input with `.validator(...)` on `createServerFn` (not `.inputValidator`). Why: the installed TanStack Start version only has `.validator`.
- Schema changes are new files in `supabase/migrations/`, applied to the live database before the code that needs them is deployed. Why: code that writes columns missing from the live database fails at runtime.
- The phone app lives in `expo/` (Expo Router + NativeWind). Signed-in phone data goes only through operations under `src/routes/api/public/` (generated client `expo/lib/api.gen.ts`); logic shared with the website lives in `src/lib/*.server.ts` and both call it. Guests keep their day on the device (`expo/lib/day-store.ts`). Why: installed builds depend on that contract.
- `vite.config.ts` leaves `nitro()` out when `API_CONTRACT_CLI` is set. Why: `npm run gen:api` cannot load routes through nitro's environment.
- Food search uses `search.openfoodfacts.org`; product-by-barcode uses `world.openfoodfacts.org/api/v2/product`. Why: the classic search endpoint now requires an account.
