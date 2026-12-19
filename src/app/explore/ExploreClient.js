"use client";

// ============================================================
// Explore — the logged-in discovery flow:
//   course-specific domain cards → difficulty → ideas →
//   filters/search → pagination + lazy loading → AI generation
// ============================================================
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ProjectCard from "@/components/ProjectCard";
import { useToast } from "@/components/Toast";
import RouteProgress from "@/components/RouteProgress";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;
const DIFFICULTIES = [
  { id: "Easy", hint: "Weeks of work · small scope" },
  { id: "Medium", hint: "Semester-scale · multi-part" },
  { id: "Hard", hint: "Capstone · research-grade" },
];

export default function ExploreClient() {
  const router = useRouter();
  const toast = useToast();

  const [catalog, setCatalog] = useState(null);
  const [usage, setUsage] = useState(null);
  const [ready, setReady] = useState(false);

  const [domainId, setDomainId] = useState("");
  const [difficulty, setDifficulty] = useState(""); // "" = all
  const [filters, setFilters] = useState({ q: "", technology: "", language: "", category: "", source: "", mine: false });

  const [projects, setProjects] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [genSkeletons, setGenSkeletons] = useState(0);

  const sentinelRef = useRef(null);
  const searchTimer = useRef(null);
  const firstDomainRef = useRef(false);

  // ---- bootstrap ------------------------------------------------------
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [catRes, meRes] = await Promise.all([fetch("/api/catalog"), fetch("/api/auth/me")]);
        if (catRes.status === 401) {
          router.replace("/login");
          return;
        }
        const cat = catRes.ok ? await catRes.json() : null;
        const meData = meRes.ok ? await meRes.json() : null;
        if (!alive) return;
        if (!cat) return;

        setCatalog(cat);
        if (meData?.stats) {
          setUsage({ used: meData.stats.aiUsedToday, limit: meData.stats.aiLimit, remaining: meData.stats.aiRemaining });
        }

        // login-only flow: no course or no valid domain picks → onboarding
        if (!cat.myCourse) {
          router.replace("/onboarding");
          return;
        }
        if (!cat.myDomains?.length) {
          router.replace("/onboarding");
          return;
        }
        setReady(true);
      } catch {
        toast("Could not load the catalog — refresh to retry.", "error");
        setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- list loading ---------------------------------------------------
  const loadPage = useCallback(
    async (p, append, domId) => {
      const activeDomain = domId ?? domainId;
      if (!activeDomain) return;
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("page", String(p));
        params.set("pageSize", String(PAGE_SIZE));
        params.set("domainId", activeDomain);
        if (difficulty) params.set("difficulty", difficulty);
        if (filters.q) params.set("q", filters.q);
        if (filters.technology) params.set("technology", filters.technology);
        if (filters.language) params.set("language", filters.language);
        if (filters.category) params.set("category", filters.category);
        if (filters.source) params.set("source", filters.source);
        if (filters.mine) params.set("mine", "1");

        const res = await fetch(`/api/projects?${params.toString()}`);
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (!res.ok) throw new Error(data.error || "Failed to load projects");

        setProjects((prev) => {
          if (!append) return data.projects || [];
          const seen = new Set(prev.map((x) => x.id));
          return [...prev, ...(data.projects || []).filter((x) => !seen.has(x.id))];
        });
        setTotal(data.total || 0);
        setHasMore(Boolean(data.hasMore));
        setPage(p);
      } catch (err) {
        toast(err.message, "error");
      } finally {
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [domainId, difficulty, filters]
  );

  // auto-select first domain once ready
  useEffect(() => {
    if (ready && !firstDomainRef.current && catalog?.myDomains?.length) {
      firstDomainRef.current = true;
      setDomainId(catalog.myDomains[0].id);
    }
  }, [ready, catalog]);

  // (re)load when domain / difficulty / filters change
  useEffect(() => {
    if (!ready || !domainId) return;
    loadPage(1, false, domainId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, domainId, difficulty, filters]);

  // ---- lazy loading (infinite scroll + explicit Load More) ------------
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !loading && !generating) {
          loadPage(page + 1, true);
        }
      },
      { rootMargin: "400px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, loading, generating, page, loadPage]);

  // ---- search debounce -------------------------------------------------
  function onSearch(v) {
    setFilters((f) => ({ ...f, q: v }));
    // filters effect triggers the reload; debounce handled by input cadence
  }
  useEffect(() => {
    return () => clearTimeout(searchTimer.current);
  }, []);

  // ---- AI generation ---------------------------------------------------
  async function generate() {
    if (generating) return;
    if (!domainId) return toast("Pick a domain first.", "info");
    if (usage && usage.remaining <= 0) {
      return toast("Daily AI limit reached — try again tomorrow.", "info");
    }
    const effDiff = difficulty || "Medium";

    setGenerating(true);
    setGenSkeletons(6);
    try {
      const res = await fetch("/api/projects/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domainId, difficulty: effDiff, count: 6 }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      if (!res.ok) {
        throw new Error(data.error && data.message ? data.message : data.error || "Generation failed");
      }
      const fresh = (data.projects || []).map((p) => ({ ...p, isNew: true }));
      setProjects((prev) => {
        const seen = new Set(prev.map((x) => x.id));
        return [...fresh.filter((x) => !seen.has(x.id)), ...prev];
      });
      setTotal((t) => t + fresh.length);
      if (data.usage) setUsage(data.usage);
      const skipped = data.skippedDuplicates || 0;
      toast(
        skipped > 0
          ? `${fresh.length} fresh ideas added · ${skipped} duplicates skipped.`
          : `${fresh.length} fresh ideas added to your collection.`,
        "success"
      );
    } catch (err) {
      toast(err.message || "The AI service is unavailable — nothing was generated.", "error");
    } finally {
      setGenerating(false);
      setGenSkeletons(0);
    }
  }

  const myDomains = catalog?.myDomains || [];
  const domain = myDomains.find((d) => d.id === domainId);
  const activeFilterCount = ["q", "technology", "language", "category", "source"].filter((k) => filters[k]).length + (filters.mine ? 1 : 0);

  if (!ready || !catalog) {
    return (
      <div className="container" style={{ paddingTop: 48, paddingBottom: 80 }}>
        <div className="skeleton" style={{ width: 260, height: 20, marginBottom: 20 }} />
        <div className="grid grid-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card">
              <div className="skeleton" style={{ width: "55%", height: 26, marginBottom: 12 }} />
              <div className="skeleton" style={{ width: "85%", height: 14 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: 40, paddingBottom: 90 }}>
      <RouteProgress />

      {/* header */}
      <div className="page-head row-between" style={{ alignItems: "flex-start" }}>
        <div>
          <span className="eyebrow">Explore · {catalog.myCourse?.icon} {catalog.myCourse?.name}</span>
          <h1 style={{ marginTop: 12 }}>Your project universe</h1>
          <p className="sub">
            {myDomains.length} domain{myDomains.length === 1 ? "" : "s"} in your collection ·{" "}
            {total} idea{total === 1 ? "" : "s"} {domain ? `in ${domain.name}` : ""}
          </p>
        </div>
        <div className="row" style={{ gap: 10 }}>
          {usage && (
            <span className="chip" title="AI requests used today">
              ⚡ {usage.used}/{usage.limit}
            </span>
          )}
          <Link href="/onboarding" className="btn btn-sm">
            ↺ Change course
          </Link>
          <Link href="/assistant" className="btn btn-sm">
            🤖 Assistant
          </Link>
        </div>
      </div>

      {/* ---------- domain cards ---------- */}
      <section className="mt-2">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h2 style={{ fontSize: "1.05rem" }}>Your domains</h2>
          <Link href="/onboarding" className="link small">
            + Manage domains
          </Link>
        </div>
        <div className="domain-grid">
          {myDomains.map((d) => {
            const on = d.id === domainId;
            const count = catalog.domainCounts?.[d.id] ?? 0;
            return (
              <button
                key={d.id}
                type="button"
                className={cn("domain-card", on && "picked")}
                style={on ? { borderColor: d.color || "var(--primary)", boxShadow: `0 0 0 1px ${d.color || "var(--primary)"}55` } : undefined}
                onClick={() => setDomainId(d.id)}
                aria-pressed={on}
              >
                <span className="domain-emoji" style={{ background: `${d.color || "#7C5CFF"}22` }}>
                  {d.icon || "💡"}
                </span>
                <span className="domain-name">{d.name}</span>
                <span className="domain-count">{count} idea{count === 1 ? "" : "s"}</span>
                {on && <span className="domain-tick">✓</span>}
              </button>
            );
          })}
        </div>
      </section>

      {/* ---------- difficulty + generate ---------- */}
      <section className="card mt-3" style={{ padding: 18 }}>
        <div className="row-between wrap" style={{ gap: 14 }}>
          <div className="row wrap" style={{ gap: 10 }}>
            <span className="small muted" style={{ marginRight: 4 }}>
              Difficulty:
            </span>
            <button
              type="button"
              className={cn("chip", difficulty === "" && "chip-on")}
              onClick={() => setDifficulty("")}
            >
              All
            </button>
            {DIFFICULTIES.map((d) => (
              <button
                key={d.id}
                type="button"
                className={cn("chip", difficulty === d.id && "chip-on")}
                title={d.hint}
                onClick={() => setDifficulty(d.id)}
              >
                <span className={cn("diff-dot", `dot-${d.id.toLowerCase()}`)} /> {d.id}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-primary" onClick={generate} disabled={generating}>
            {generating ? (
              <>
                <span className="spinner" /> Generating…
              </>
            ) : (
              "✨ Generate fresh ideas"
            )}
          </button>
        </div>
        <p className="xsmall muted" style={{ marginTop: 10 }}>
          Generates 6 full project briefs for <strong>{domain?.name || "this domain"}</strong> at{" "}
          <strong>{difficulty || "Medium"}</strong> difficulty — duplicates are detected and skipped automatically.
        </p>
      </section>

      {/* ---------- filters ---------- */}
      <section className="filters mt-3">
        <input
          className="input"
          placeholder="Search titles, features, stacks…"
          value={filters.q}
          onChange={(e) => onSearch(e.target.value)}
          aria-label="Search projects"
        />
        <select
          className="input"
          value={filters.technology}
          onChange={(e) => setFilters((f) => ({ ...f, technology: e.target.value }))}
          aria-label="Filter by technology"
        >
          <option value="">Any technology</option>
          {(catalog.technologies || []).map((t) => (
            <option key={t.id} value={t.name}>
              {t.name}
            </option>
          ))}
        </select>
        <select
          className="input"
          value={filters.language}
          onChange={(e) => setFilters((f) => ({ ...f, language: e.target.value }))}
          aria-label="Filter by language"
        >
          <option value="">Any language</option>
          {(catalog.languages || []).map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <select
          className="input"
          value={filters.category}
          onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
          aria-label="Filter by category"
        >
          <option value="">Any category</option>
          {(catalog.categories || []).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          className="input"
          value={filters.source}
          onChange={(e) => setFilters((f) => ({ ...f, source: e.target.value }))}
          aria-label="Filter by source"
        >
          <option value="">Starter + AI</option>
          <option value="seed">Starter only</option>
          <option value="ai">AI generated</option>
        </select>
        <button
          type="button"
          className={cn("chip", filters.mine && "chip-on")}
          onClick={() => setFilters((f) => ({ ...f, mine: !f.mine }))}
          aria-pressed={filters.mine}
        >
          ⭐ My library
        </button>
        {activeFilterCount > 0 && (
          <button
            type="button"
            className="chip"
            onClick={() => setFilters({ q: "", technology: "", language: "", category: "", source: "", mine: false })}
          >
            ✕ Clear ({activeFilterCount})
          </button>
        )}
      </section>

      {/* ---------- results ---------- */}
      {loading && projects.length === 0 ? (
        <div className="grid grid-3 mt-3" aria-busy="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="card">
              <div className="skeleton" style={{ width: "45%", height: 18, marginBottom: 12 }} />
              <div className="skeleton" style={{ width: "92%", height: 16, marginBottom: 8 }} />
              <div className="skeleton" style={{ width: "75%", height: 14, marginBottom: 14 }} />
              <div className="skeleton" style={{ width: "60%", height: 14 }} />
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="empty-state mt-3">
          <div className="icon">🧭</div>
          <h3>No ideas match yet</h3>
          <p>
            {activeFilterCount > 0
              ? "Try clearing the filters, or generate fresh ideas for this domain."
              : `This domain is empty — generate the first batch of ideas for ${domain?.name || "it"}.`}
          </p>
          <div className="row" style={{ gap: 10, justifyContent: "center" }}>
            {activeFilterCount > 0 && (
              <button
                type="button"
                className="btn"
                onClick={() => setFilters({ q: "", technology: "", language: "", category: "", source: "", mine: false })}
              >
                Clear filters
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={generate} disabled={generating}>
              ✨ Generate ideas
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-3 mt-3">
            {projects.map((p) => (
              <div key={p.id} className={cn(p.isNew && "just-generated")}>
                <ProjectCard project={p} />
              </div>
            ))}
            {genSkeletons > 0 &&
              Array.from({ length: genSkeletons }).map((_, i) => (
                <div key={`sk-${i}`} className="card gen-skeleton" aria-hidden="true">
                  <div className="skeleton" style={{ width: "45%", height: 18, marginBottom: 12 }} />
                  <div className="skeleton" style={{ width: "92%", height: 16, marginBottom: 8 }} />
                  <div className="skeleton" style={{ width: "70%", height: 14, marginBottom: 14 }} />
                  <div className="skeleton shimmer-line" style={{ width: "100%", height: 12 }} />
                </div>
              ))}
          </div>

          <div className="text-center mt-3" ref={sentinelRef}>
            {hasMore ? (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => loadPage(page + 1, true)}
                disabled={loading}
              >
                {loading ? "Loading…" : `Load more (${projects.length} of ${total})`}
              </button>
            ) : (
              <span className="small muted">
                That&apos;s all {total} idea{total === 1 ? "" : "s"} in {domain?.name} — generate fresh ones anytime.
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
