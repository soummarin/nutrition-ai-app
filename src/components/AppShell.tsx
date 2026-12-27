import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import logoIcon from "@/assets/logo-icon.png";
import "@/lib/i18n";

const NAV = [
  { to: "/dashboard", labelKey: "nav.dashboard" },
  { to: "/analyze", labelKey: "nav.analyze" },
  { to: "/search", labelKey: "nav.search" },
  { to: "/coach", labelKey: "nav.coach" },
  { to: "/recipes", labelKey: "nav.recipes" },
  { to: "/ingredients", labelKey: "nav.pantry" },
  { to: "/plans", labelKey: "nav.plans" },
  { to: "/settings", labelKey: "nav.settings" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [initial, setInitial] = useState<string>("A");
  const [online, setOnline] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const name =
        (data.user?.user_metadata?.full_name as string | undefined) ??
        data.user?.email ??
        "";
      setInitial((name.trim()[0] ?? "A").toUpperCase());
    });
    setOnline(navigator.onLine);
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    const keys = Object.keys(window.localStorage);
    for (const key of keys) {
      if (key.startsWith("nm:cache:") || key.startsWith("nm:queue:")) window.localStorage.removeItem(key);
    }
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-screen bg-base text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-base/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 md:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand rounded-md">
            <img
              src={logoIcon}
              alt=""
              aria-hidden="true"
              width={26}
              height={26}
              className="size-6.5"
            />
            <span className="text-sm font-semibold tracking-tight text-foreground">NutriMind</span>
            <span className="hidden font-mono text-[10px] uppercase tracking-widest text-muted-foreground md:inline">
              / AI
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden flex-1 items-center justify-center gap-1 lg:flex">
            {NAV.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-brand/10 text-brand ring-1 ring-brand/30"
                      : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"
                  }`}
                >
                  {t(item.labelKey)}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {!online && (
              <span
                role="status"
                aria-live="polite"
                className="rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-amber-500 ring-1 ring-amber-500/30"
              >
                {t("nav.offline")}
              </span>
            )}
            <LanguageSwitcher />
            <ThemeToggle />
            <button
              type="button"
              onClick={signOut}
              className="hidden rounded-full border border-border px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground transition hover:bg-surface-2 hover:text-foreground md:inline"
            >
              {t("nav.signOut")}
            </button>
            <div
              aria-label="User avatar"
              className="grid size-8 place-items-center rounded-full bg-brand text-xs font-semibold text-primary-foreground ring-1 ring-brand"
            >
              {initial}
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        <div className="border-t border-border lg:hidden">
          <nav
            aria-label="Mobile navigation"
            role="navigation"
            className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-2 py-1 scrollbar-none"
          >
            {NAV.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-[11px] font-medium transition ${
                    active ? "bg-brand/10 text-brand" : "text-muted-foreground"
                  }`}
                >
                  {t(item.labelKey)}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={signOut}
              className="ms-auto whitespace-nowrap px-2 py-1.5 text-[11px] text-muted-foreground hover:text-foreground"
            >
              {t("nav.exit")}
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-10">{children}</main>
    </div>
  );
}

export function Card({
  children,
  className = "",
  label,
  action,
}: {
  children: ReactNode;
  className?: string;
  label?: string;
  action?: ReactNode;
}) {
  return (
    <div className={`relative rounded-xl border border-border bg-surface p-5 ${className}`}>
      {label && (
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{label}</span>
          {action ?? <span className="size-1.5 rounded-full bg-brand/60" />}
        </div>
      )}
      {children}
    </div>
  );
}
