import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Shield } from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — NutriMind AI" },
      { name: "description", content: "NutriMind AI privacy policy and data governance." },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-base px-6 py-12 text-foreground">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to NutriMind
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-brand/10 text-brand ring-1 ring-brand/20">
            <Shield className="size-5" />
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
            <p className="font-mono text-xs text-muted-foreground">Last updated: December 2026</p>
          </div>
        </div>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="text-base font-semibold text-foreground">1. Data Collection & Usage</h2>
            <p className="mt-2">
              NutriMind AI collects user biometrics (height, weight, biological sex, age, activity level),
              meal photographs, hydration logs, and dietary preferences exclusively to compute nutritional
              estimates (BMR, TDEE, macronutrient distribution) and personalized meal suggestions.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground">2. Image Processing & AI Inference</h2>
            <p className="mt-2">
              Photographs captured or uploaded for meal analysis are processed server-side via Google Gemini
              multimodal API, as are the messages you send to the coach. Images are stored in an isolated Supabase Storage bucket protected by strict
              Row-Level Security (RLS) policies, accessible only by the authenticated account owner.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground">3. Open Food Facts Integration</h2>
            <p className="mt-2">
              Barcode lookups and product search queries are routed to the public Open Food Facts open-source database.
              No personal biometrics or user identifiers are transmitted to Open Food Facts.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground">4. Storage & Security</h2>
            <p className="mt-2">
              All relational records (profiles, meal logs, water logs, ingredients, recipes) are secured using
              PostgreSQL Row-Level Security. We enforce encrypted transport (HTTPS/TLS) across all endpoints.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground">5. Deleting Your Data</h2>
            <p className="mt-2">
              You can delete your account and everything stored with it at any time.{" "}
              <Link to="/delete-account" className="text-brand underline underline-offset-2">
                See how to delete your account
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground">6. Medical Disclaimer</h2>
            <p className="mt-2">
              NutriMind AI is an educational nutrition tracking utility and does not constitute clinical,
              diagnostic, or medical advice. Always consult a licensed dietitian or healthcare professional
              before undertaking significant caloric deficits or dietary interventions.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

