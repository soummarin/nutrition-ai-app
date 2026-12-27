import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";

export const Route = createFileRoute("/delete-account")({
  head: () => ({
    meta: [
      { title: "Delete your account — NutriMind AI" },
      { name: "description", content: "How to delete your NutriMind AI account and the data stored with it." },
    ],
  }),
  component: DeleteAccountPage,
});

function DeleteAccountPage() {
  return (
    <div className="min-h-screen bg-base px-6 py-12 text-foreground">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to NutriMind
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight">Delete your NutriMind AI account</h1>
        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="text-base font-semibold text-foreground">On this website</h2>
            <p className="mt-2">
              Sign in, open Settings, then choose “Delete account” at the bottom of the page and confirm.
            </p>
            <Link
              to="/auth"
              search={{ next: "/settings" }}
              className="mt-4 inline-flex rounded-md bg-brand px-4 py-2 font-medium text-primary-foreground transition hover:brightness-110"
            >
              Open Settings
            </Link>
          </section>
          <section>
            <h2 className="text-base font-semibold text-foreground">In the phone app</h2>
            <p className="mt-2">Open the Account tab, choose “Delete account”, then “Delete forever”.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-foreground">What is deleted</h2>
            <p className="mt-2">
              Your sign-in, profile and goals, meals and their photos, water and weight entries, pantry, recipes and AI
              usage history. Deletion starts at once and cannot be undone.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
