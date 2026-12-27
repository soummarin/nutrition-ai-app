import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import logoIcon from "@/assets/logo-icon.png";

export const Route = createFileRoute("/auth/reset")({
  head: () => ({
    meta: [
      { title: "Reset password — NutriMind AI" },
      { name: "description", content: "Request a password reset link for your NutriMind AI account." },
    ],
  }),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setBusy(true);
    setErr(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + "/auth/update-password",
      });
      if (error) throw error;
      setSent(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Password reset request failed");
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
          {sent ? (
            <div className="rounded-2xl border border-border bg-surface p-7 sm:p-8 text-center space-y-4">
              <div className="mx-auto grid size-12 place-items-center rounded-full bg-brand/15 text-brand ring-1 ring-brand/30">
                <MailCheck className="size-6" aria-hidden="true" />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                Check your inbox
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                If an account exists for <strong className="text-foreground">{email}</strong>, we sent a password reset link.
              </p>
              <Link
                to="/auth"
                className="mt-4 inline-flex items-center justify-center rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-primary-foreground transition hover:brightness-110"
              >
                Back to sign in
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-surface p-7 sm:p-8 space-y-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                  Reset password
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Enter your email address and we will send you a secure link to create a new password.
                </p>
              </div>

              {err && (
                <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                  {err}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-medium text-foreground mb-1.5">
                    Email address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="alex@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-border bg-surface-2 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  aria-busy={busy}
                  className="w-full inline-flex items-center justify-center rounded-md bg-brand py-2.5 text-sm font-medium text-primary-foreground transition hover:brightness-110 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                >
                  {busy ? <Loader2 className="size-4 animate-spin" /> : "Send reset link"}
                </button>

                <div className="pt-2 text-center">
                  <Link
                    to="/auth"
                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                    <span>Return to sign in</span>
                  </Link>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

