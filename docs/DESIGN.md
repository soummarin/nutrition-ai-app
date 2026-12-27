# NutriMind AI — Design System & Visual Specification

**Design Identity**: *Quantitative Nutrition, Human Clarity*  
**Audience**: Health-conscious individuals, athletes, clinical data science reviewers.  
**Philosophy**: Precision health without science-fiction tropes. No neon green glows, no simulated holograms, no fake percentages. Pure utility, quiet confidence, and tactile typography.

---

## 1. Color System

### 1.1. Core Philosophy
- Neutral backgrounds: Slate/stone tinted greys that give warm legibility in both dark and light modes.
- Primary Accent: Deep botanical Teal (`#1D7068` in light mode, `#329E91` in dark mode). It conveys wellness and precision without fluorescent distortion.
- Data Visualisation Accents:
  - **Protein**: Botanical Teal (`#1D7068` light / `#329E91` dark)
  - **Carbohydrates**: Muted Cornflower Blue (`#3B82F6` light / `#60A5FA` dark)
  - **Fats**: Warm Ochre Amber (`#D97706` light / `#F59E0B` dark)
  - **Fiber**: Soft Amethyst (`#7C3AED` light / `#A78BFA` dark)

### 1.2. Design Tokens Matrix

| Token | Light Theme | Dark Theme | Purpose |
|---|---|---|---|
| `--color-background` | `oklch(0.985 0.005 240)` (`#F8FAFC`) | `oklch(0.16 0.02 245)` (`#0E131F`) | Main canvas |
| `--color-surface` | `oklch(1.0 0 0)` (`#FFFFFF`) | `oklch(0.20 0.02 245)` (`#141B2B`) | Cards, panels, modals |
| `--color-surface-subtle` | `oklch(0.96 0.005 240)` (`#F1F5F9`) | `oklch(0.24 0.02 245)` (`#1B2438`) | Hover states, secondary cards |
| `--color-border` | `oklch(0.89 0.01 240)` (`#E2E8F0`) | `oklch(0.30 0.02 245)` (`#28354F`) | Structural borders |
| `--color-border-subtle` | `oklch(0.94 0.005 240)` (`#EEF2F6`) | `oklch(0.24 0.02 245)` (`#1E293B`) | Dividers, table rows |
| `--color-foreground` | `oklch(0.20 0.02 245)` (`#0F172A`) | `oklch(0.96 0.005 240)` (`#F8FAFC`) | Primary headings, body text |
| `--color-muted-foreground` | `oklch(0.48 0.02 245)` (`#64748B`) | `oklch(0.68 0.02 240)` (`#94A3B8`) | Labels, secondary descriptions |
| `--color-brand` | `oklch(0.50 0.12 180)` (`#16655E`) | `oklch(0.68 0.12 178)` (`#2DD4BF`) | Primary buttons, active tabs |
| `--color-brand-foreground`| `oklch(0.99 0 0)` (`#FFFFFF`) | `oklch(0.14 0.02 245)` (`#09131C`) | Text on primary brand elements |
| `--color-destructive` | `oklch(0.55 0.20 25)` (`#DC2626`) | `oklch(0.65 0.20 25)` (`#F87171`) | Error states, delete actions |
| `--color-success` | `oklch(0.52 0.14 150)` (`#16A34A`) | `oklch(0.70 0.14 150)` (`#4ADE80`) | On-track badges, confirmations |

---

## 2. Typography

- **Body & Headings**: System Font Stack (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`).  
  Optimized for rapid rendering, zero layout shift, and familiar native rhythm across macOS, iOS, Windows, and Android.
- **Numbers & Metrics**: Tabular Monospace (`ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace`).  
  Used wherever grams, calories, percentages, or times are rendered so numbers align in columns without jumping.

### Scale:
- `text-xs`: 12px / 16px (Labels, badge text, metadata)
- `text-sm`: 14px / 20px (Body secondary, table cells, form labels)
- `text-base`: 16px / 24px (Standard reading text)
- `text-lg`: 18px / 28px (Subheadings, card titles)
- `text-xl`: 20px / 28px (Section titles)
- `text-2xl` – `text-4xl`: 24px–36px (Page titles, primary stat figures)

---

## 3. Spatial System & Shape

- **Base unit**: 4px grid (`gap-1` = 4px, `gap-2` = 8px, `gap-3` = 12px, `gap-4` = 16px, `gap-6` = 24px).
- **Corner Radii**:
  - `rounded-lg` (8px): standard buttons, inputs, menu popups.
  - `rounded-xl` (12px): content cards, dialog containers.
  - `rounded-full`: badges, status indicators, avatar chips.
  - *Avoided*: 32px pill cards or excessive rounded containers that waste viewport space on mobile.
- **Depth & Elevation**:
  - Border-first design: subtle 1px border (`border border-border`) defines structure cleanly.
  - Soft ambient shadows (`shadow-sm`, `shadow-md`) used sparingly on popovers and dialogs only. No multi-colored glowing blurs.

---

## 4. Iconography & Visual Artifacts

- **Icons**: `lucide-react` exclusively. Consistent stroke width of `1.75` for visual balance.
- **Zero Emojis**: Replaced with semantic Lucide SVG icons (e.g. `UtensilsCrossed`, `Flame`, `Droplets`, `Target`, `ShieldAlert`, `Scale`).
- **Data Charts**: Rendered with Recharts using solid, high-contrast accessible palettes matching the token matrix.

---

## 5. Microcopy Guidelines

1. **Be Honest**: "Estimated from meal photo via Gemini 3.8 Flash" — never claim clinical laboratory certification.
2. **Be Clear**: "150g Chicken Breast (31g Protein)" instead of "AI Detected Hyper-Protein Matrix".
3. **Be Helpful**: Explain acronyms where first introduced (e.g. *BMR: Basal Metabolic Rate*, *TDEE: Total Daily Energy Expenditure*).
4. **Refusal & Safety**: Clear disclaimers stating NutriMind AI provides educational nutrition tracking and is not a substitute for clinical healthcare.
