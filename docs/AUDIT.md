# NutriMind AI — Front-End Audit

**Audited:** 2026-11-17 (Phase 0 of the front-end overhaul)
**Auditor:** Senior front-end review pass against the live site and source code.

---

## 1. Copy & Honesty Issues

| # | Location | Problem | Fix |
|---|----------|---------|-----|
| 1 | Home / Features | "All features work offline" — Gemini, Coach, Open Food Facts all need internet | Replace with exact claim: "Meal logging, history, and queued analyses work offline; AI analysis and coach require internet." |
| 2 | Home hero + CTA | "All data stays in your own Supabase account" — photos are sent to Google Gemini first | Replace with honest data-flow sentence + link to /privacy |
| 3 | Home / Features | "Verified nutritional data" (Open Food Facts) — OFT is community-sourced | "Community-sourced product data from Open Food Facts" |
| 4 | Home / CTA | "Your data is stored privately in your own Supabase project" — operator-level framing | Rewrite for end users: what is stored, what is sent to Gemini |
| 5 | Home pill badge | "Open source" claim with no GitHub link | Add GitHub URL or drop the claim |
| 6 | Home / CTA | "No credit card required" with no mention of daily AI scan quota | State the daily limit or remove |
| 7 | Footer copyright | Hard-coded `© 2026` | `© {new Date().getFullYear()}` |
| 8 | Auth page | `"access console"` label — developer jargon | Replace with plain copy ("Sign in to your account") |
| 9 | Auth page | Footer `"supabase auth · postgres rls · encrypted in transit"` — technical, not user-facing | Remove or move to a /privacy link |
| 10 | Root `<title>` | `twitter:description` says "Snap a meal. Get instant macros, a health score, and an AI nutrition coach." — health score implies medical precision | Soften or drop "health score" from meta |
| 11 | Home CTA | 3× "Create a free account" CTA | One in hero, one at page end; different wording |
| 12 | Analyze header label | `"vision model · gemini multimodal · confidence review"` — developer jargon | Plain copy |

---

## 2. Missing UI Features

| # | Feature | Status |
|---|---------|--------|
| 13 | Language switcher on public pages (/, /auth, /privacy, /terms) | **Missing** — only in AppShell (authenticated pages) |
| 14 | Theme toggle (light/dark) on public pages | **Missing** |
| 15 | "Forgot password" link on /auth | **Missing** |
| 16 | Password reset page (/auth/reset) | **Missing** |
| 17 | Show/hide password toggle on auth form | **Missing** |
| 18 | Password strength hint shown before submitting signup | **Missing** |
| 19 | Confirmation email notice after sign-up | **Missing** — redirects directly to /onboarding |
| 20 | Return URL param (redirect after sign-in) | **Missing** |
| 21 | Inline field validation on auth form (not just submit error) | **Missing** |
| 22 | Loading state on auth buttons (shows "…" but no spinner/disabled style) | **Weak** |
| 23 | Error boundary retry on app pages | **Present on root only** — not on individual pages |
| 24 | Toast for every mutation (edit/delete meal, add ingredient, etc.) | **Inconsistent** |
| 25 | Confirm dialog for destructive actions (delete meal, delete ingredient) | **Missing** |
| 26 | Skeleton loaders while queries load | **Missing** — shows blank/null |
| 27 | Empty states with next-action prompt | **Inconsistent** — some pages just show nothing |
| 28 | Offline queue status badge / list in UI | **Partial** — handled in analyze, not visible on dashboard |
| 29 | Service worker update prompt ("New version available") | **Missing** |
| 30 | PWA install prompt | **Missing** |

---

## 3. Accessibility Issues

| # | Issue | WCAG | Location |
|---|-------|------|----------|
| 31 | Logo `alt="NutriMind AI logo"` duplicates adjacent wordmark text | 1.1.1 | Home nav, footer |
| 32 | Step numbers "01-03" have no `aria-hidden` | 1.3.1 | Home / How it works |
| 33 | Auth form fields use `<label>` with nested input (OK) but `<Field>` has no `id` linkage (uses wrapping pattern — verify) | 1.3.1 | /auth |
| 34 | Buttons in auth form lack `aria-busy` during loading | 4.1.3 | /auth |
| 35 | Nav `<nav>` in AppShell has no `aria-label` | 1.3.1 | AppShell |
| 36 | Mobile nav scroll container has no `role="navigation"` | 1.3.1 | AppShell mobile |
| 37 | LanguageSwitcher buttons have no `aria-label` ("Switch to French" etc.) | 2.4.6 | LanguageSwitcher |
| 38 | Offline badge uses `role` implicit with `<span>` — no live region for status | 4.1.3 | AppShell |
| 39 | Charts (Recharts) have no accessible text alternative | 1.1.1, 4.1.2 | Dashboard |
| 40 | Focus ring on brand buttons uses `focus-visible:outline` — verify visibility in light mode | 1.4.11 | Multiple |
| 41 | Color contrast: `muted-foreground` on `base` background at small size — needs WCAG AA check | 1.4.3 | Multiple |
| 42 | `<input>` fields in auth missing `autocomplete` attributes | 1.3.5 | /auth |
| 43 | Enter key does not submit auth form in some scenarios (verify) | 2.1.1 | /auth |

---

## 4. SEO / Meta Issues

| # | Issue |
|---|-------|
| 44 | No `og:image` or `twitter:image` defined (meta tag present in root but no image URL set) |
| 45 | No `og:url` or `<link rel="canonical">` on any page |
| 46 | `<html lang="en">` is hard-coded in `RootShell` — doesn't update on language change (only `document.documentElement.lang` is patched client-side) |
| 47 | `sitemap.xml` uses placeholder domain `nutrimind.ai` (not the actual Vercel domain) |
| 48 | No `<meta name="robots">` on private/authenticated pages |

---

## 5. i18n / RTL Issues

| # | Issue |
|---|-------|
| 49 | Public pages (/, /auth, /privacy, /terms) import NO i18n — all copy is hard-coded English |
| 50 | Home page, auth page, privacy, terms have zero translation keys — will not translate |
| 51 | No logical CSS properties used (uses `left-*`, `right-*`, `ml-*`, `mr-*` throughout) — RTL layout will break |
| 52 | Nav bar uses `ml-auto` which won't flip in RTL |
| 53 | Icon directions (arrows, chevrons) not mirrored for RTL |
| 54 | No `dir` or `lang` applied to public pages' `<html>` at SSR time |

---

## 6. Performance Issues

| # | Issue |
|---|-------|
| 55 | No route-level code splitting — entire app JS bundle loads on every page |
| 56 | Charts (recharts — 502 kB server SSR bundle) loaded eagerly |
| 57 | Barcode scanner (@zxing — 972 kB server SSR bundle) loaded eagerly |
| 58 | jsPDF (512 kB server SSR bundle) loaded eagerly |
| 59 | Logo `logo-icon.png` (578 kB) is unoptimized PNG |
| 60 | Google Fonts via `<link rel="stylesheet" href="fonts.googleapis.com">` — no font subsetting |
| 61 | No `width`/`height` on responsive images — potential layout shift |
| 62 | No `fetchpriority="high"` on hero image |

---

## 7. Code Quality / Dead Code

| # | Issue |
|---|-------|
| 63 | `src/lib/api/example.functions.ts` — unused example file |
| 64 | `src/lib/error-page.ts` — apparently unused |
| 65 | `AppShell.tsx` exports a `Card` component; `src/components/ui/card.tsx` also exists — two Card implementations |
| 66 | `font-mono-tight` class used in home page but not defined in design tokens |
| 67 | Nav items have `code: "01"–"08"` badges — adds visual noise, questionable UX value |
| 68 | Auth page backdrop grid is a pure decoration CSS hack (inline style `backgroundImage`) |

---

## Execution Plan

### Phase 0 — Audit (done)

### Phase 1 — Copy, Language Switcher, A11y, SEO quick-wins
Fix issues #1–12, #31–32, #34, #37, #42, #44–47, #63–67.

### Phase 2 — Auth Page Overhaul
Fix issues #13–22, #33, #34, #42, #43.

### Phase 3 — App Shell: Skeletons, Empty States, Toasts, Dialogs
Fix issues #23–30.

### Phase 4 — i18n, RTL
Fix issues #49–54.

### Phase 5 — Performance
Fix issues #55–62.
