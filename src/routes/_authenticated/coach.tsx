import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ExternalLink, BookOpen, ChevronDown } from "lucide-react";
import { AppShell, Card } from "@/components/AppShell";
import { askCoach } from "@/lib/coach.functions";

export const Route = createFileRoute("/_authenticated/coach")({
  head: () => ({
    meta: [
      { title: "AI Coach — NutriMind AI" },
      {
        name: "description",
        content:
          "Evidence-based AI nutrition coach grounded in authoritative guidelines (USDA, WHO, Harvard Public Health) and your personal meal history.",
      },
    ],
  }),
  component: CoachPage,
});

type Source = { title: string; source: string; url: string };
type Msg = { role: "user" | "assistant"; content: string; sources?: Source[] };

function CoachPage() {
  const { t } = useTranslation();
  const ask = useServerFn(askCoach);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content: t("coach.greeting"),
      sources: [
        {
          title: "Acceptable Macronutrient Distribution Ranges",
          source: "USDA Dietary Guidelines 2020-2025",
          url: "https://www.dietaryguidelines.gov/",
        },
      ],
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;
    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setSending(true);
    setError(null);
    try {
      const res = await ask({
        data: {
          messages: next.map((m) => ({ role: m.role, content: m.content })),
        },
      });
      setMessages((m) => [
        ...m,
        { role: "assistant", content: res.reply, sources: res.sources },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Coach failed");
    } finally {
      setSending(false);
    }
  };

  const suggestions = [
    "What are my protein requirements for recomp?",
    "How much fiber should I aim for each day?",
    "Suggest a high-protein dinner under 550 kcal",
    "What is the evidence on creatine supplementation?",
  ];

  return (
    <AppShell>
      <div className="mb-6">
        <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          evidence-based rag · usda, who & issn grounded
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">{t("coach.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("coach.subtitle")}</p>
        <p className="mt-3 max-w-xl rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-xs text-muted-foreground">
          AI responses are educational estimates and do not constitute medical or dietetic advice.
          Consult a licensed physician for clinical nutrition guidance.
        </p>
      </div>

      <Card label="evidence-based dialogue">
        <div className="max-h-[55vh] min-h-[340px] space-y-3 overflow-y-auto pr-1">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-brand text-base font-medium"
                    : "border border-white/10 bg-white/[0.03] text-foreground"
                }`}
              >
                <div className="whitespace-pre-wrap">{m.content}</div>

                {/* Expandable Citations / Sources */}
                {m.sources && m.sources.length > 0 && (
                  <details className="mt-3 border-t border-white/5 pt-2 text-xs group">
                    <summary className="flex cursor-pointer items-center gap-1.5 font-mono text-[11px] text-muted-foreground transition hover:text-foreground list-none select-none">
                      <BookOpen className="size-3 text-brand" />
                      <span>{m.sources.length} cited source{m.sources.length === 1 ? "" : "s"}</span>
                      <ChevronDown className="size-3 transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="mt-2 space-y-1.5 pl-1">
                      {m.sources.map((s, sIdx) => (
                        <a
                          key={sIdx}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 rounded-md bg-white/[0.02] px-2.5 py-1.5 text-xs text-muted-foreground transition hover:bg-white/5 hover:text-foreground"
                        >
                          <div className="truncate">
                            <span className="font-medium text-foreground">{s.title}</span>
                            <span className="ml-1.5 text-[10px] opacity-70">({s.source})</span>
                          </div>
                          <ExternalLink className="size-3 shrink-0 opacity-60" />
                        </a>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="max-w-[80%] rounded-2xl border border-border bg-surface p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono text-brand">
                  <span className="size-2 rounded-full bg-brand animate-ping" />
                  <span>{t("coach.thinking")}</span>
                </div>
                <div className="h-3 w-56 rounded bg-muted/60 animate-pulse" />
                <div className="h-3 w-40 rounded bg-muted/60 animate-pulse" />
              </div>
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
              {error}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => setInput(s)}
              className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground transition hover:bg-white/10 hover:text-foreground"
            >
              {s}
            </button>
          ))}
        </div>

        <div className="mt-3 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            placeholder={t("coach.placeholder")}
            className="flex-1 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm focus:border-brand/40 focus:outline-none"
          />
          <button
            onClick={send}
            disabled={sending || !input.trim()}
            className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-base ring-1 ring-brand transition hover:brightness-110 disabled:opacity-50"
          >
            {t("coach.send")}
          </button>
        </div>
      </Card>
    </AppShell>
  );
}
