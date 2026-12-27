import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    // Dark is the site's own theme; only an explicit choice changes it.
    const saved = localStorage.getItem("theme") === "light" ? "light" : "dark";
    setTheme(saved);
    applyTheme(saved);
  }, []);

  const applyTheme = (next: "dark" | "light") => {
    if (typeof document === "undefined") return;
    if (next === "light") {
      document.documentElement.setAttribute("data-theme", "light");
      document.documentElement.classList.remove("dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
      document.documentElement.classList.add("dark");
    }
  };

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("theme", next);
    applyTheme(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
      className={`inline-flex size-8 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground transition hover:bg-surface-2 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand ${className}`}
    >
      {theme === "light" ? (
        <Moon className="size-4" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Sun className="size-4" strokeWidth={1.75} aria-hidden="true" />
      )}
    </button>
  );
}

