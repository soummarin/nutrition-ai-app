import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ScanLine,
  Sparkles,
  HeartPulse,
  MessagesSquare,
  CalendarRange,
  ShoppingBasket,
  ShieldCheck,
  Globe2,
  Lock,
  Camera,
  MessageCircle,
  BarChart3,
  Github,
  ArrowRight,
} from "lucide-react";
import logoIcon from "@/assets/logo-icon.png";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";

const GITHUB_REPO_URL = "https://github.com/soummarin/nutrition-ai-app";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NutriMind AI — Meal tracking with computer vision" },
      {
        name: "description",
        content:
          "Photograph a meal and get an AI-assisted macro breakdown, a 7-day meal plan, and an evidence-based nutrition coach. Multilingual, offline-ready, open source.",
      },
      { property: "og:title", content: "NutriMind AI — Meal tracking with computer vision" },
      {
        property: "og:description",
        content:
          "AI-assisted macro estimation from meal photos. Barcode search, meal plans, and an evidence-grounded AI coach. Supports English, French, and Arabic.",
      },
    ],
  }),
  component: Landing,
});

/* ── Logo ── */
function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand rounded-md">
      <img
        src={logoIcon}
        alt=""
        aria-hidden="true"
        width={28}
        height={28}
        className="size-7"
      />
      <span className="text-base font-semibold tracking-tight text-foreground">NutriMind AI</span>
    </Link>
  );
}

/* ── Nav ── */
function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-base/85 backdrop-blur-xl">
      <nav aria-label="Main navigation" className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />

        <div className="hidden items-center gap-6 md:flex">
          <a href="#how-it-works" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            How it works
          </a>
          <a href="#features" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Features
          </a>
          <Link to="/privacy" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Privacy
          </Link>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub repository"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            <Github className="size-4" aria-hidden="true" />
          </a>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          <ThemeToggle />
          <Link
            to="/auth"
            className="rounded-md bg-brand px-3.5 py-1.5 text-xs sm:text-sm font-medium text-primary-foreground transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
          >
            Sign in
          </Link>
        </div>
      </nav>
    </header>
  );
}

/* ── Hero ── */
function Hero() {
  return (
    <section className="px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-brand hover:underline"
            >
              <Github className="size-3" aria-hidden="true" />
              <span>Open source on GitHub</span>
            </a>
          </div>

          <h1 className="mb-6 text-balance text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl text-foreground">
            Photograph your meal.
            <br />
            <span className="text-brand">Get the macros.</span>
          </h1>

          <p className="mx-auto mb-8 max-w-[54ch] text-pretty text-base sm:text-lg leading-relaxed text-muted-foreground">
            NutriMind AI sends your meal photo to Gemini Vision to estimate calories, protein,
            carbs, and fat. Review and edit the breakdown, ask the RAG nutrition coach, or generate
            a 7-day meal plan.
          </p>

          <div className="mx-auto mb-8 max-w-xl rounded-lg border border-border bg-surface/70 p-3.5 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Transparent data flow:</span> Your meal logs
            and profile are saved securely in Supabase. Meal photos are sent to Google Gemini Vision
            only for transient inference and are not retained by our servers.{" "}
            <Link to="/privacy" className="text-brand hover:underline">
              Read our privacy statement
            </Link>
            .
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 rounded-md bg-brand px-6 py-3 text-sm font-medium text-primary-foreground transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
            >
              <span>Get started free</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <a
              href="#how-it-works"
              className="rounded-md bg-surface-2 px-6 py-3 text-sm font-medium text-foreground border border-border transition hover:bg-surface"
            >
              See how it works
            </a>
          </div>

          <p className="mt-6 text-xs text-muted-foreground">
            AI estimates are approximations for general wellness — not medical advice. Free tier includes up to 5 AI photo analyses per day.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ── How it works ── */
function HowItWorks() {
  const steps = [
    {
      icon: Camera,
      step: "01",
      title: "Photograph a meal",
      body: "Upload a picture or snap one with your camera. The image is processed through Gemini Vision to identify ingredients and portions.",
    },
    {
      icon: BarChart3,
      step: "02",
      title: "Review and correct",
      body: "The model returns estimated ingredients, gram weights, and macros. You can adjust grams, remove items, or add missing ingredients before saving.",
    },
    {
      icon: MessageCircle,
      step: "03",
      title: "Consult the coach",
      body: "Ask questions grounded in authoritative dietary guidelines (USDA, WHO, Harvard) and your personal 7-day meal logs.",
    },
  ];

  return (
    <section id="how-it-works" aria-labelledby="how-it-works-heading" className="border-t border-border bg-surface/30 px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-14 text-center">
          <p className="font-mono-tight mb-2 text-xs uppercase tracking-widest text-brand">
            Process
          </p>
          <h2 id="how-it-works-heading" className="mx-auto max-w-[24ch] text-balance text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Three steps from photo to insight
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.step}
                className="relative rounded-2xl border border-border bg-surface p-7 sm:p-8"
              >
                <div
                  aria-hidden="true"
                  className="font-mono-tight mb-5 text-4xl font-semibold text-muted-foreground/20 select-none"
                >
                  {s.step}
                </div>
                <div className="mb-5 grid size-11 place-items-center rounded-xl bg-brand/10 ring-1 ring-brand/20">
                  <Icon className="size-5 text-brand" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h3 className="mb-2 text-base font-medium text-foreground">{s.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ── Features ── */
function Features() {
  const items = [
    {
      icon: ScanLine,
      title: "Vision meal analysis",
      body: "Multimodal Gemini vision identifies visible foods and calculates gram weights and macronutrients.",
    },
    {
      icon: Sparkles,
      title: "Macro breakdown",
      body: "Calories, protein, carbs, fat, and fiber per item and total per meal. Logged in your private history.",
    },
    {
      icon: HeartPulse,
      title: "Indicative health score",
      body: "Each meal receives an indicative 0–100 score based on nutrient density and macro balance. A rough guide, not a lab test.",
    },
    {
      icon: MessagesSquare,
      title: "RAG nutrition coach",
      body: "Answers in English, French, or Arabic with expandable source citations from USDA, WHO, and Harvard Public Health.",
    },
    {
      icon: CalendarRange,
      title: "Weekly meal plans",
      body: "Generate structured 7-day meal plans aligned with your target calorie intake and macro targets. Exportable as PDF.",
    },
    {
      icon: ShoppingBasket,
      title: "Open Food Facts search",
      body: "Search packaged items by barcode or keyword using community-sourced product data from Open Food Facts.",
    },
  ];

  return (
    <section id="features" aria-labelledby="features-heading" className="px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-14 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono-tight mb-2 text-xs uppercase tracking-widest text-brand">
              Capabilities
            </p>
            <h2 id="features-heading" className="max-w-[22ch] text-balance text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
              Built for everyday nutrition tracking
            </h2>
          </div>
          <p className="max-w-md text-pretty text-sm leading-relaxed text-muted-foreground">
            Meal logging, history browsing, and queued actions work offline. AI analysis and coach queries require an active connection.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => {
            const Icon = it.icon;
            return (
              <div
                key={it.title}
                className="group bg-surface p-7 sm:p-8 transition-colors hover:bg-surface-2"
              >
                <div className="mb-5 grid size-11 place-items-center rounded-xl bg-brand/10 ring-1 ring-brand/20 transition group-hover:bg-brand/15 group-hover:ring-brand/40">
                  <Icon className="size-5 text-brand" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h3 className="mb-2 text-base font-medium text-foreground">{it.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{it.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ── Trust / Capabilities ── */
function Trust() {
  const items = [
    {
      icon: ShieldCheck,
      title: "Private Supabase storage",
      body: "Postgres Row-Level Security (RLS) guarantees your logs are strictly isolated to your user ID.",
    },
    {
      icon: Globe2,
      title: "Three languages with RTL",
      body: "Full support for English, French, and Arabic with true bidirectional Right-to-Left (RTL) layout switching.",
    },
    {
      icon: Lock,
      title: "Offline sync queue",
      body: "Log meals even when disconnected. Queued actions automatically sync to Supabase once connection restores.",
    },
  ];

  return (
    <section aria-labelledby="trust-heading" className="border-t border-border bg-surface/30 px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-14 text-center">
          <p className="font-mono-tight mb-2 text-xs uppercase tracking-widest text-brand">
            Privacy and reliability
          </p>
          <h2 id="trust-heading" className="mx-auto max-w-[26ch] text-balance text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Grounded in software and security best practices
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {items.map((it) => {
            const Icon = it.icon;
            return (
              <div
                key={it.title}
                className="rounded-2xl border border-border bg-surface p-6"
              >
                <div className="mb-5 grid size-11 place-items-center rounded-xl bg-brand/10 ring-1 ring-brand/20">
                  <Icon className="size-5 text-brand" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h3 className="mb-2 text-base font-medium text-foreground">{it.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{it.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ── Disclaimer ── */
function Disclaimer() {
  return (
    <section aria-label="Medical disclaimer" className="px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="rounded-xl border border-border bg-surface/70 p-5 sm:p-6 text-xs sm:text-sm text-muted-foreground">
          <strong className="font-medium text-foreground">Important health notice:</strong> AI-generated
          calorie and macronutrient values are mathematical estimates produced by computer vision and
          large language models. They may contain inaccuracies and are provided for educational and
          informational tracking only. This application does not diagnose, treat, or prevent any health
          condition. Always consult a qualified physician or registered dietitian for medical or dietary prescriptions.
        </div>
      </div>
    </section>
  );
}

/* ── CTA ── */
function CTA() {
  return (
    <section aria-labelledby="cta-heading" className="px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-4xl rounded-2xl border border-border bg-surface p-8 text-center sm:p-14">
        <p className="font-mono-tight mb-2 text-xs uppercase tracking-widest text-brand">
          Free tier available
        </p>
        <h2 id="cta-heading" className="mb-4 text-balance text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
          Start tracking your meals today
        </h2>
        <p className="mx-auto mb-8 max-w-[48ch] text-pretty text-sm sm:text-base text-muted-foreground">
          Create an account with email or Google to log meals, review macros, and chat with your nutrition coach. Free tier includes up to 5 AI photo analyses per day.
        </p>
        <Link
          to="/auth"
          className="inline-flex items-center gap-2 rounded-md bg-brand px-7 py-3 text-sm font-medium text-primary-foreground transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
        >
          <span>Create your account</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

/* ── Footer ── */
function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-base py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-xs text-center md:text-left">
            <Logo />
            <p className="mt-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Meal tracking with computer vision, evidence-based nutrition coaching, and offline sync.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3 md:justify-start">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 text-xs sm:text-sm md:gap-14">
            <div>
              <div className="font-mono-tight mb-3 text-[10px] uppercase tracking-widest text-brand font-semibold">
                Application
              </div>
              <ul className="space-y-2">
                <li>
                  <Link to="/auth" className="text-muted-foreground transition-colors hover:text-foreground">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link to="/auth" search={{ next: "/analyze" }} className="text-muted-foreground transition-colors hover:text-foreground">
                    Analyze meal
                  </Link>
                </li>
                <li>
                  <Link to="/auth" search={{ next: "/dashboard" }} className="text-muted-foreground transition-colors hover:text-foreground">
                    Dashboard
                  </Link>
                </li>
                <li>
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <span>GitHub</span>
                    <Github className="size-3" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <div className="font-mono-tight mb-3 text-[10px] uppercase tracking-widest text-brand font-semibold">
                Legal & Safety
              </div>
              <ul className="space-y-2">
                <li>
                  <Link to="/privacy" className="text-muted-foreground transition-colors hover:text-foreground">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="text-muted-foreground transition-colors hover:text-foreground">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="font-mono-tight mt-10 border-t border-border pt-6 text-center text-[11px] text-muted-foreground md:text-left">
          © {currentYear} NutriMind AI — open-source portfolio project. AI estimates are not medical advice.
        </div>
      </div>
    </footer>
  );
}

/* ── Page ── */
function Landing() {
  return (
    <div className="min-h-screen bg-base text-foreground">
      <Nav />
      <main>
        <Hero />
        <HowItWorks />
        <Features />
        <Trust />
        <Disclaimer />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
