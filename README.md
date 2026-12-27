# NutriMind AI

> Evidence-based nutrition tracking powered by multimodal vision, retrieval-augmented generation (RAG), and human-in-the-loop active learning.

NutriMind AI is an open-source, full-stack metabolic informatics platform built for health-conscious individuals and athletes. It decomposes meal photographs into granular macronutrient breakdowns, generates adaptive weekly nutrition plans, and provides an evidence-based AI coach grounded in clinical guidelines (USDA, WHO, Harvard Public Health, ISSN, EFSA).

---

## Demo

![Demo of the main pages](docs/demo/demo.gif)

Recorded locally with sample data. Photo analysis and the coach need a Gemini key, so no AI answer is shown.

## 1. System Architecture

```mermaid
flowchart TD
    subgraph Client ["Client Layer (PWA / React 19)"]
        UI[AppShell & Routes]
        Camera[Camera / Meal Photo Upload]
        OfflineQ[Offline Queue]
    end

    subgraph Server ["Server Functions (TanStack Start SSR)"]
        VisionFn[vision.functions.ts]
        CoachFn[coach.functions.ts]
        RAG[rag.server.ts]
        Guardrails[Safety & Refusal Classifier]
    end

    subgraph AI ["AI & ML Engines"]
        GeminiVision[Google Gemini 3.8 Flash]
        GeminiEmbed[gemini-embedding-2]
    end

    subgraph Storage ["Persistence & Data (Supabase)"]
        PG[(Postgres Database)]
        RLS[Row Level Security]
        PGVector[pgvector Knowledge Chunks]
        Feedback[Active Learning Feedback Loop]
    end

    Camera --> VisionFn
    VisionFn --> GeminiVision
    UI --> OfflineQ --> PG

    UI --> CoachFn
    CoachFn --> Guardrails
    CoachFn --> RAG
    RAG --> GeminiEmbed
    RAG --> PGVector
    CoachFn --> GeminiVision

    VisionFn --> PG
    PG --> RLS
    UI --> Feedback --> PG
```

---

## 2. Key Features

- **Multimodal Meal Analysis**: Deconstructs meal photos into individual ingredients with estimated gram weights, calories, protein, carbs, fat, and fiber.
- **Evidence-Based AI Coach (RAG)**: Chat with an AI nutritionist grounded in peer-reviewed clinical guidelines with verifiable citations.
- **Active Learning Human-in-the-Loop**: Tracks original model predictions vs user corrections to measure real-world precision, recall, and calorie error over time.
- **Verified Open Food Facts Barcode Lookup**: Scan packaged goods with the device camera or barcode input to fetch verified nutritional tables.
- **Adaptive Weekly Plans & Macro Calibration**: Computes BMR & TDEE using the Mifflin–St Jeor equation and dynamically updates macro allocations.
- **Offline-First PWA**: Built with service worker caching and an on-device queue that keeps meals offline and synchronizes automatically upon reconnection.
- **Multilingual & RTL Support**: Full native support for English, French, and Arabic with direction-aware layout (`dir="rtl"`).

---

## 3. How the AI Works

### 3.1. Vision Pipeline & Active Learning
1. **Downscaling & Compression**: Images are downscaled to 1024px maximum dimension directly in the browser canvas to reduce payload size and latency.
2. **Multimodal Inference**: Gemini decomposes the image into discrete items with portion sizes, confidence scores, and nutritional warnings.
3. **User Verification**: The user reviews and can adjust gram weights or add/remove items.
4. **Correction Logging**: Discrepancies between initial model outputs and user-approved values are logged to `analysis_feedback` for error rate tracking.

### 3.2. Evidence-Based RAG Engine
1. **Corpus**: 16 authoritative clinical nutrition documents from USDA Dietary Guidelines (2020-2025), WHO, Harvard School of Public Health, ISSN, and EFSA.
2. **Embeddings**: Generated via Google `gemini-embedding-2`.
3. **Retrieval**: Top-3 similarity search via vector cosine similarity with semantic keyword fallback.
4. **Safety Guardrails**: Pre-generation pattern classifiers detect and refuse medical diagnoses, prescription requests, prompt injection attacks, and dangerous caloric restrictions (<1,200 kcal/day).

---

## 4. Evaluation

`npm run eval` checks the coach's source retrieval and its refusals on 40 questions, and the photo
analysis on any labelled photos placed in `eval/meals/`. Results and their limits are in
[`docs/EVAL.md`](docs/EVAL.md).

---

## 5. Technology Stack

- **Framework**: React 19, [TanStack Start](https://tanstack.com/start) (SSR), [TanStack Router](https://tanstack.com/router), [TanStack Query](https://tanstack.com/query)
- **Styling & Tokens**: Tailwind CSS v4, Radix UI primitives, Lucide icons
- **Database & Auth**: Supabase (PostgreSQL with Row Level Security, Auth, Storage)
- **Vector Search**: PostgreSQL `pgvector` with HNSW cosine distance indexing
- **AI Models**: Google Gemini 3.8 Flash and `gemini-embedding-2`. `vision_service/` holds a separate EfficientNet-B0 experiment that the app does not call
- **Barcode & Hardware**: ZXing barcode engine, WebRTC camera capture
- **Testing & Quality**: Vitest, GitHub Actions CI
- **Phone app**: Expo Router and NativeWind, in `expo/`

---

## 6. Getting Started

### 6.1. Prerequisites
- Node.js 22+
- npm 10+
- A free [Supabase](https://supabase.com) project
- A free [Google AI Studio API Key](https://aistudio.google.com/) for Gemini

### 6.2. Environment Setup

Put your own values and every secret in `.env.local`, which git ignores:

```bash
cp .env.example .env.local
```

`.env.example` explains each variable. Set the same ones on your host. Without `GEMINI_API_KEY` the AI
features answer with an error, and without `SUPABASE_SERVICE_ROLE_KEY` accounts cannot be deleted.

For a new Supabase project, apply the files of `supabase/migrations/` in order (`npx supabase db push`).

### 6.3. Installation & Run

```bash
npm install
npm run dev
```

The site is at `http://localhost:3000`. For production, `npm run build` then `npm start`; Vercel is
detected automatically.

### 6.4. Phone App

```bash
cd expo
cp .env.example .env.local
npx bun install
npx expo start
```

`EXPO_PUBLIC_API_URL` is the address of the website. After changing a route in `src/routes/api/public/`,
run `npm run gen:api` from the root to refresh the phone's client.

### 6.5. Checks

```bash
npm run typecheck
npm run lint
npm test
npm run eval
```

---

## 7. Medical & Clinical Disclaimer

> [!WARNING]
> NutriMind AI is an educational informatics software application and is **not** a certified medical device, diagnostic tool, or clinical dietitian substitute. Caloric estimations, macro breakdowns, and AI coach outputs are computational approximations and may contain errors. Never use this application to manage eating disorders, diabetes, renal failure, pregnancy, or acute medical conditions. Always consult a licensed physician or registered dietitian before making significant changes to your diet.

---

## 8. License

Open source under the [MIT License](https://opensource.org/license/mit).

