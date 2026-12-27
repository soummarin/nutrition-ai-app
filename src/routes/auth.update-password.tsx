import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, EyeOff, Loader2, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import logoIcon from "@/assets/logo-icon.png";

export const Route = createFileRoute("/auth/update-password")({
  head: () => ({
    meta: [
      { title: "Set new password — NutriMind AI" },
      { name: "description", content: "Create a new password for your NutriMind AI account." },
    ],
  }),
  component: UpdatePasswordPage,
});

function UpdatePasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setErr("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setErr("Passwords do not match.");
      return;
    }

    setBusy(true);
    setErr(null);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess(true);
      setTimeout(() => {
        navigate({ to: "/dashboard" });
      }, 1500);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not update password");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-base text-foreground flex flex-col">
      <header className="border-b border-border bg-base/80 backdrop-blur-md px-4 sm:px-6 py-3.5">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link to="/" className="flex items-center gap-2 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">
            <img src={logoIcon} alt="" aria-hidden="true" width={26} height={26} className="size-6.5" />
            <span className="text-base font-semibold tracking-tight text-foreground">NutriMind AI</span>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          {success ? (
            <div className="rounded-2xl border border-border bg-surface p-7 sm:p-8 text-center space-y-4">
              <div className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/30">
                <CheckCircle2 className="size-6" aria-hidden="true" />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                Password updated
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Your password has been changed successfully. Redirecting you to the dashboard...
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-surface p-7 sm:p-8 space-y-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                  Set new password
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Choose a secure password of at least 8 characters.
                </p>
              </div>

              {err && (
                <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                  {err}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="new-password" className="block text-xs font-medium text-foreground mb-1.5">
                    New password
                  </label>
                  <div className="relative">
                    <input
                      id="new-password"
                      type={showPwd ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-lg border border-border bg-surface-2 px-3.5 py-2.5 pe-10 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd(!showPwd)}
                      aria-label={showPwd ? "Hide password" : "Show password"}
                      className="absolute inset-y-0 end-0 flex items-center pe-3 text-muted-foreground hover:text-foreground"
                    >
                      {showPwd ? (
                        <EyeOff className="size-4" aria-hidden="true" />
                      ) : (
                        <Eye className="size-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="confirm-password" className="block text-xs font-medium text-foreground mb-1.5">
                    Confirm new password
                  </label>
                  <input
                    id="confirm-password"
                    type={showPwd ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-lg border border-border bg-surface-2 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  aria-busy={busy}
                  className="w-full inline-flex items-center justify-center rounded-md bg-brand py-2.5 text-sm font-medium text-primary-foreground transition hover:brightness-110 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                >
                  {busy ? <Loader2 className="size-4 animate-spin" /> : "Update password"}
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

