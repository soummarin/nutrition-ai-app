import { useTranslation } from "react-i18next";

const LANGS = [
  { code: "en", label: "EN", aria: "Switch language to English" },
  { code: "fr", label: "FR", aria: "Changer de langue pour le français" },
  { code: "ar", label: "AR", aria: "تغيير اللغة إلى العربية" },
] as const;

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { i18n } = useTranslation();
  const current = (i18n.language || "en").slice(0, 2);
  return (
    <div
      role="group"
      aria-label="Language selection"
      className={`inline-flex items-center gap-0.5 rounded-full border border-border bg-surface p-0.5 ${className}`}
    >
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          aria-label={l.aria}
          aria-pressed={current === l.code}
          onClick={() => void i18n.changeLanguage(l.code)}
          className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition ${
            current === l.code
              ? "bg-brand text-primary-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
