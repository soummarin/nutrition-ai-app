import { type ReactNode } from "react";
import { Link } from "@tanstack/react-router";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: { label: string; to: string } | { label: string; onClick: () => void };
  icon?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, icon, className = "" }: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface/50 px-6 py-14 text-center ${className}`}
    >
      {icon && <div className="mb-3 text-muted-foreground/60">{icon}</div>}
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">{description}</p>
      {action && (
        <div className="mt-5">
          {"to" in action ? (
            <Link
              to={action.to}
              className="inline-flex items-center justify-center rounded-md bg-brand px-4 py-2 text-xs font-medium text-primary-foreground transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
            >
              {action.label}
            </Link>
          ) : (
            <button
              type="button"
              onClick={action.onClick}
              className="inline-flex items-center justify-center rounded-md bg-brand px-4 py-2 text-xs font-medium text-primary-foreground transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
            >
              {action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

