import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2, ArrowLeft, MailCheck, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import logoIcon from "@/assets/logo-icon.png";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { next?: string } => {
    const next = search["next"];
    return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")
      ? { next } : {};
  },
  head: () => ({
    meta: [
      { title: "Sign in — NutriMind AI" },
      {
        name: "description",
        content: "Sign in or create your NutriMind AI account to track meals, review macros, and access your AI coach.",
      },
    ],
  }),
  component: AuthPage,
});

function friendlyAuthError(msg: string): string {
  const lower = msg.toLowerCase();
  if (lower.includes("invalid login credentials") || lower.includes("invalid_grant")) {
    return "Incorrect email or password. Please verify and try again.";
  }
  if (lower.includes("email not confirmed")) {
    return "Your email address has not been confirmed yet. Please check your inbox.";
  }
  if (lower.includes("user already registered") || lower.includes("already in use")) {
    return "An account with this email already exists. Please sign in instead.";
  }
  if (lower.includes("password should be at least") || lower.includes("weak_password")) {
    return "Password must be at least 8 characters long.";
  }
  if (lower.includes("failed to fetch") || lower.includes("network") || lower.includes("connection")) {
    return "Network connection error. Please verify your connection and try again.";
  }
  return msg;
}

function AuthPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const targetNext = search.next || "/dashboard";

  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [signupSent, setSignupSent] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  // If already signed in, navigate onward
  useEffect(() => {
    let cancelled = false;
    supabase.auth.getUser().then(({ data }) => {
      if (!cancelled && data.user) {
        navigate({ to: targetNext });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [navigate, targetNext]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !pwd) return;
    setBusy(true);
    setErr(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password: pwd });
      if (error) throw error;
      navigate({ to: targetNext });
    } catch (e) {
      setErr(friendlyAuthError(e instanceof Error ? e.message : "Sign-in failed"));
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || pwd.length < 8) {
      setErr("Password must be at least 8 characters long.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: pwd,
        options: {
          emailRedirectTo: window.location.origin + targetNext,
          data: { full_name: name.trim() || undefined },
        },
      });
      if (error) throw error;
      if (data.session) {
        // If email confirmation is disabled in Supabase, session is active immediately
        navigate({ to: "/onboarding" });
      } else {
        setSignupSent(true);
      }
    } catch (e) {
      setErr(friendlyAuthError(e instanceof Error ? e.message : "Account creation failed"));
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setBusy(true);
    setErr(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + "/auth/update-password",
      });
      if (error) throw error;
      setResetSent(true);
    } catch (e) {
      setErr(friendlyAuthError(e instanceof Error ? e.message : "Password reset failed"));
    } finally {
      setBusy(false);
    }
  };

  const onGoogle = async () => {
    setBusy(true);
    setErr(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin + targetNext,
        },
      });
      if (error) throw error;
    } catch (e) {
      setErr(friendlyAuthError(e instanceof Error ? e.message : "Google authentication failed"));
      setBusy(false);
    }
  };

  const isPasswordStrong = pwd.length >= 8;

  return (
    <div className="relative min-h-screen bg-base text-foreground flex flex-col">
      {/* Top bar with logo and utilities */}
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

      {/* Main card container */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          {signupSent ? (
            <div className="rounded-2xl border border-border bg-surface p-7 sm:p-8 text-center space-y-4">
              <div className="mx-auto grid size-12 place-items-center rounded-full bg-brand/15 text-brand ring-1 ring-brand/30">
                <MailCheck className="size-6" aria-hidden="true" />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                Confirm your email
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                We sent a confirmation link to <strong className="text-foreground">{email}</strong>.
                Click the link in the message to activate your account and start tracking.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSignupSent(false);
                  setMode("signin");
                }}
                className="mt-4 inline-flex items-center justify-center rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-primary-foreground transition hover:brightness-110"
              >
                Back to sign in
              </button>
            </div>
          ) : resetSent ? (
            <div className="rounded-2xl border border-border bg-surface p-7 sm:p-8 text-center space-y-4">
              <div className="mx-auto grid size-12 place-items-center rounded-full bg-brand/15 text-brand ring-1 ring-brand/30">
                <MailCheck className="size-6" aria-hidden="true" />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                Password reset link sent
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                If an account exists for <strong className="text-foreground">{email}</strong>, you will
                receive a secure reset link shortly.
              </p>
              <button
                type="button"
                onClick={() => {
                  setResetSent(false);
                  setMode("signin");
                }}
                className="mt-4 inline-flex items-center justify-center rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-primary-foreground transition hover:brightness-110"
              >
                Return to sign in
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-surface p-7 sm:p-8 space-y-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                  {mode === "signin"
                    ? "Welcome back"
                    : mode === "signup"
                    ? "Create your account"
                    : "Reset your password"}
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {mode === "signin"
                    ? "Sign in to access your nutrition dashboard and meal history."
                    : mode === "signup"
                    ? "Start tracking your macros, meals, and health goals."
                    : "Enter your registered email address to receive a reset link."}
                </p>
              </div>

              {err && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs leading-relaxed text-destructive"
                >
                  {err}
                </div>
              )}

              {mode === "forgot" ? (
                <form onSubmit={handleForgot} className="space-y-4">
                  <div>
                    <label htmlFor="forgot-email" className="block text-xs font-medium text-foreground mb-1.5">
                      Email address
                    </label>
                    <input
                      id="forgot-email"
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

                  <button
                    type="button"
                    onClick={() => {
                      setErr(null);
                      setMode("signin");
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground pt-1"
                  >
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                    <span>Back to sign in</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={mode === "signin" ? handleSignIn : handleSignUp} className="space-y-4">
                  {mode === "signup" && (
                    <div>
                      <label htmlFor="auth-name" className="block text-xs font-medium text-foreground mb-1.5">
                        Full name
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        placeholder="Alex Morgan"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-lg border border-border bg-surface-2 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email" className="block text-xs font-medium text-foreground mb-1.5">
                      Email address
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="alex@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-lg border border-border bg-surface-2 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="auth-password" className="text-xs font-medium text-foreground">
                        Password
                      </label>
                      {mode === "signin" && (
                        <button
                          type="button"
                          onClick={() => {
                            setErr(null);
                            setMode("forgot");
                          }}
                          className="text-xs text-brand hover:underline"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPwd ? "text" : "password"}
                        required
                        autoComplete={mode === "signin" ? "current-password" : "new-password"}
                        placeholder="••••••••"
                        value={pwd}
                        onChange={(e) => setPwd(e.target.value)}
                        minLength={mode === "signup" ? 8 : undefined}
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

                    {mode === "signup" && (
                      <p className={`mt-1.5 text-[11px] ${isPasswordStrong ? "text-emerald-500" : "text-muted-foreground"}`}>
                        At least 8 characters required.
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    aria-busy={busy}
                    className="w-full inline-flex items-center justify-center rounded-md bg-brand py-2.5 text-sm font-medium text-primary-foreground transition hover:brightness-110 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    {busy ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : mode === "signin" ? (
                      "Sign in"
                    ) : (
                      "Create account"
                    )}
                  </button>

                  <div className="relative flex items-center justify-center py-2">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-border" />
                    </div>
                    <span className="relative bg-surface px-3 text-[11px] uppercase tracking-wider text-muted-foreground">
                      or
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={onGoogle}
                    disabled={busy}
                    className="flex w-full items-center justify-center gap-2.5 rounded-md border border-border bg-surface-2 py-2.5 text-xs sm:text-sm font-medium text-foreground transition hover:bg-surface disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.04 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </button>
                </form>
              )}

              <div className="pt-2 text-center text-xs text-muted-foreground">
                {mode === "signin" ? (
                  <p>
                    New to NutriMind?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setErr(null);
                        setMode("signup");
                      }}
                      className="font-medium text-brand hover:underline"
                    >
                      Create an account
                    </button>
                  </p>
                ) : (
                  <p>
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setErr(null);
                        setMode("signin");
                      }}
                      className="font-medium text-brand hover:underline"
                    >
                      Sign in
                    </button>
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="mt-8 text-center text-xs text-muted-foreground">
            <Link to="/privacy" className="hover:underline">
              Privacy Policy
            </Link>{" "}
            ·{" "}
            <Link to="/terms" className="hover:underline">
              Terms of Service
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
