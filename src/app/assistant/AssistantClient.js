"use client";

// ============================================================
// /assistant — STRICTLY project-scoped AI assistant.
// The backend intent-gate decides what is answered; anything
// out of scope comes back as EXACTLY:
//   "Sorry, I can't process this like that."
// ============================================================
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/Toast";
import RouteProgress from "@/components/RouteProgress";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  "Suggest 3 final-year project ideas in cybersecurity for my course",
  "Compare Flutter vs React Native for a student app project",
  "What skills do I need for a hard capstone in computer vision?",
  "Give me a roadmap to prepare for an AI/ML project from scratch",
];

const REJECTION = "Sorry, I can't process this like that.";

export default function AssistantPage() {
  const router = useRouter();
  const toast = useToast();

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi! I help ONLY with project ideas, domains, tech stacks, difficulty levels, comparisons, roadmaps, feasibility and academic planning. What project are you working on?",
      fixed: true,
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [usage, setUsage] = useState(null);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/auth/me");
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const data = res.ok ? await res.json() : null;
      if (data?.stats) {
        setUsage({ used: data.stats.aiUsedToday, limit: data.stats.aiLimit, remaining: data.stats.aiRemaining });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function send(text) {
    const message = (text ?? input).trim();
    if (!message || busy) return;
    setInput("");
    const nextMessages = [...messages, { role: "user", content: message }];
    setMessages(nextMessages);
    setBusy(true);
    try {
      const history = messages
        .filter((m) => !m.fixed)
        .slice(-6)
        .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content }));
      const res = await fetch("/api/assistant/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      if (res.status === 429) {
        toast(data.message || "Daily AI limit reached.", "info");
        setMessages((m) => [...m, { role: "assistant", content: data.message || "Daily AI limit reached — try again tomorrow." }]);
        return;
      }
      if (!res.ok) {
        setMessages((m) => [
          ...m,
          { role: "assistant", content: data.message || "The AI service is unavailable right now. Please try again shortly." },
        ]);
        return;
      }
      if (data.usage) setUsage(data.usage);
      setMessages((m) => [...m, { role: "assistant", content: data.reply, rejected: Boolean(data.rejected) }]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "Network error — please try again." },
      ]);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div className="container assistant-wrap">
      <RouteProgress />

      <div className="page-head row-between" style={{ alignItems: "flex-start" }}>
        <div>
          <span className="eyebrow">Restricted assistant</span>
          <h1 style={{ marginTop: 12 }}>Project assistant</h1>
          <p className="sub" style={{ maxWidth: 560 }}>
            Answers <strong>only</strong> project-related questions — ideas, stacks, difficulty,
            comparisons, roadmaps and academic planning. Everything else is refused by design.
          </p>
        </div>
        <div className="row" style={{ gap: 10 }}>
          {usage && (
            <span className="chip" title="AI requests used today">
              ⚡ {usage.used}/{usage.limit}
            </span>
          )}
          <Link href="/explore" className="btn btn-sm">
            ← Explore
          </Link>
        </div>
      </div>

      <div className="assistant-panel card">
        <div className="assistant-scroll" ref={scrollRef} role="log" aria-live="polite">
          {messages.map((m, i) => (
            <div
              key={i}
              className={cn(
                "msg",
                m.role === "user" ? "msg-user" : "msg-bot",
                m.rejected && "msg-rejected"
              )}
            >
              {m.content}
            </div>
          ))}
          {busy && (
            <div className="msg msg-bot msg-typing" aria-hidden="true">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
          )}
        </div>

        {messages.length <= 1 && (
          <div className="assistant-suggestions">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" className="chip" onClick={() => send(s)} disabled={busy}>
                {s}
              </button>
            ))}
          </div>
        )}

        <form
          className="assistant-input"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input
            ref={inputRef}
            className="input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about project ideas, stacks, difficulty, roadmaps…"
            maxLength={800}
            aria-label="Message the assistant"
          />
          <button type="submit" className="btn btn-primary" disabled={busy || !input.trim()}>
            {busy ? <span className="spinner" /> : "Send"}
          </button>
        </form>
        <p className="xsmall muted" style={{ padding: "0 4px 4px" }}>
          Out-of-scope messages are rejected server-side with: <code>{REJECTION}</code>
        </p>
      </div>
    </div>
  );
}
