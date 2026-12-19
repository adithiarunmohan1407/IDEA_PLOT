"use client";

// My Library — tabs for Shortlist (with AI compare), Saved projects
// and saved AI recommendation sets. All data is fetched from
// PostgreSQL through the API, so it's identical on every device.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/Toast";
import { cn, formatDate, timeAgo } from "@/lib/utils";

export default function ShortlistPage() {
  const toast = useToast();
  const [tab, setTab] = useState("shortlist");

  const [shortlist, setShortlist] = useState(null);
  const [saved, setSaved] = useState(null);
  const [recs, setRecs] = useState(null);

  const [selected, setSelected] = useState([]);
  const [compare, setCompare] = useState({ open: false, loading: false, error: null, data: null });

  const load = useCallback(async () => {
    try {
      const [s, v, r] = await Promise.all([
        fetch("/api/shortlist"),
        fetch("/api/saved"),
        fetch("/api/recommendations"),
      ]);
      const sd = s.ok ? await s.json() : { items: [] };
      const vd = v.ok ? await v.json() : { items: [] };
      const rd = r.ok ? await r.json() : { items: [] };
      setShortlist(sd.items || []);
      setSaved(vd.items || []);
      setRecs(rd.items || []);
    } catch {
      toast("Could not load your library.", "error");
      setShortlist([]);
      setSaved([]);
      setRecs([]);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  // ---- actions --------------------------------------------------------
  async function removeShortlist(projectId) {
    const prev = shortlist;
    setShortlist((l) => (l || []).filter((x) => x.projectId !== projectId));
    setSelected((s) => s.filter((id) => id !== projectId));
    try {
      const res = await fetch(`/api/shortlist/${projectId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      toast("Removed from shortlist.", "success");
    } catch {
      setShortlist(prev);
      toast("Could not remove project.", "error");
    }
  }

  async function removeSaved(projectId) {
    const prev = saved;
    setSaved((l) => (l || []).filter((x) => x.projectId !== projectId));
    try {
      const res = await fetch(`/api/saved/${projectId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      toast("Removed from saved.", "success");
    } catch {
      setSaved(prev);
      toast("Could not remove project.", "error");
    }
  }

  async function removeRec(id) {
    const prev = recs;
    setRecs((l) => (l || []).filter((x) => x.id !== id));
    try {
      const res = await fetch(`/api/recommendations/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      toast("Recommendation deleted.", "success");
    } catch {
      setRecs(prev);
      toast("Could not delete recommendation.", "error");
    }
  }

  function toggleSelect(projectId) {
    setSelected((s) => {
      if (s.includes(projectId)) return s.filter((x) => x !== projectId);
      if (s.length >= 3) {
        toast("You can compare up to 3 projects at once.", "info");
        return s;
      }
      return [...s, projectId];
    });
  }

  // ---- AI comparison --------------------------------------------------
  async function runCompare(ids) {
    setCompare({ open: true, loading: true, error: null, data: null });
    try {
      const res = await fetch("/api/ai/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectIds: ids }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Comparison failed");
      setCompare({ open: true, loading: false, error: null, data });
    } catch (err) {
      setCompare({ open: true, loading: false, error: err.message, data: null });
    }
  }

  const selectedProjects = (shortlist || []).filter((s) => selected.includes(s.projectId));
  const loading = shortlist === null || saved === null || recs === null;

  return (
    <div className="container" style={{ paddingBottom: 80 }}>
      <div className="page-head">
        <span className="eyebrow">My library</span>
        <h1 style={{ marginTop: 12 }}>Shortlist, saves &amp; recommendations</h1>
        <p className="sub">
          Everything here lives in your account — open this page on your phone and it looks
          exactly the same.
        </p>
      </div>

      {/* Tabs */}
      <div className="tabs" role="tablist">
        <button className={`tab ${tab === "shortlist" ? "active" : ""}`} onClick={() => setTab("shortlist")} role="tab">
          ⭐ Shortlist {shortlist && <span className="count">{shortlist.length}</span>}
        </button>
        <button className={`tab ${tab === "saved" ? "active" : ""}`} onClick={() => setTab("saved")} role="tab">
          🔖 Saved {saved && <span className="count">{saved.length}</span>}
        </button>
        <button className={`tab ${tab === "recs" ? "active" : ""}`} onClick={() => setTab("recs")} role="tab">
          📦 Recommendations {recs && <span className="count">{recs.length}</span>}
        </button>
      </div>

      {loading && (
        <div className="stack">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card" aria-hidden="true">
              <div className="skeleton" style={{ width: "45%", height: 22, marginBottom: 10 }} />
              <div className="skeleton" style={{ width: "90%", height: 14, marginBottom: 8 }} />
              <div className="skeleton" style={{ width: "70%", height: 14 }} />
            </div>
          ))}
        </div>
      )}

      {/* ---------------- Shortlist tab ---------------- */}
      {!loading && tab === "shortlist" && (
        <>
          {shortlist.length === 0 ? (
            <div className="empty-state">
              <div className="icon">⭐</div>
              <h3>Your shortlist is empty</h3>
              <p>Star projects while exploring — then compare your favourites side by side with AI.</p>
              <Link href="/explore" className="btn btn-primary">Explore project ideas</Link>
            </div>
          ) : (
            <>
              {shortlist.map((item) => (
                <div key={item.projectId} className="card list-row">
                  <input
                    type="checkbox"
                    checked={selected.includes(item.projectId)}
                    onChange={() => toggleSelect(item.projectId)}
                    aria-label={`Select ${item.project.title} for comparison`}
                    style={{ accentColor: "var(--primary)", width: 18, height: 18, marginTop: 4 }}
                  />
                  <div className="lr-body">
                    <div className="row wrap" style={{ gap: 8, marginBottom: 6 }}>
                      <span className="badge badge-seed">{item.project.domain?.icon} {item.project.domain?.name}</span>
                      <DifficultyBadge d={item.project.difficulty} />
                      {item.project.source === "ai" && <span className="badge badge-ai">AI</span>}
                    </div>
                    <h3>
                      <Link href={`/ideas/${item.project.id}`}>{item.project.title}</Link>
                    </h3>
                    <p className="desc">{item.project.tagline || item.project.description}</p>
                    <div className="tech-chips" style={{ marginTop: 8 }}>
                      {item.project.technologies.slice(0, 5).map((t) => (
                        <span key={t.name} className="tech-chip">{t.name}</span>
                      ))}
                    </div>
                    <div className="lr-actions">
                      <span className="xsmall muted">Added {timeAgo(item.addedAt)}</span>
                    </div>
                  </div>
                  <div className="stack" style={{ gap: 8 }}>
                    <Link href={`/ideas/${item.project.id}`} className="btn btn-sm">View</Link>
                    <button className="btn btn-danger btn-sm" onClick={() => removeShortlist(item.projectId)}>
                      Remove
                    </button>
                  </div>
                </div>
              ))}

              {selected.length > 0 && (
                <div className="compare-bar">
                  <span className="small">
                    <strong>{selected.length}</strong> selected
                    {selected.length < 2 && " — pick at least 2 to compare"}
                  </span>
                  <div className="row" style={{ gap: 8 }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => setSelected([])}>
                      Clear
                    </button>
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={selected.length < 2}
                      onClick={() => runCompare(selected)}
                    >
                      ⚖️ Compare with AI
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* ---------------- Saved tab ---------------- */}
      {!loading && tab === "saved" && (
        <>
          {saved.length === 0 ? (
            <div className="empty-state">
              <div className="icon">🔖</div>
              <h3>Nothing saved yet</h3>
              <p>Hit “Save” on any project card to bookmark it for later — it syncs across devices.</p>
              <Link href="/explore" className="btn btn-primary">Browse ideas</Link>
            </div>
          ) : (
            <div className="projects-grid">
              {saved.map((item) => (
                <div key={item.projectId} className="card project-card">
                  <div className="pc-top">
                    <span className="badge badge-seed">
                      {item.project.domain?.icon} {item.project.domain?.name}
                    </span>
                    <DifficultyBadge d={item.project.difficulty} />
                  </div>
                  <h3>
                    <Link href={`/ideas/${item.project.id}`}>{item.project.title}</Link>
                  </h3>
                  <p className="desc">{item.project.description}</p>
                  <div className="pc-actions">
                    <Link href={`/ideas/${item.project.id}`} className="icon-btn">Details →</Link>
                    <button className="icon-btn" onClick={() => removeSaved(item.projectId)}>
                      ✕ Unsave
                    </button>
                    <span className="xsmall muted" style={{ marginLeft: "auto", alignSelf: "center" }}>
                      {formatDate(item.savedAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ---------------- Recommendations tab ---------------- */}
      {!loading && tab === "recs" && (
        <>
          {recs.length === 0 ? (
            <div className="empty-state">
              <div className="icon">📦</div>
              <h3>No saved recommendations</h3>
              <p>
                After generating ideas on the Explore page, click “Save this batch as a
                recommendation” to keep the set with its full context.
              </p>
              <Link href="/explore" className="btn btn-primary">Generate ideas</Link>
            </div>
          ) : (
            <div className="stack" style={{ gap: 16 }}>
              {recs.map((rec) => (
                <div key={rec.id} className="card rec-card">
                  <div className="row-between wrap">
                    <div>
                      <div className="row wrap" style={{ gap: 8 }}>
                        <span className="badge badge-primary">{rec.type}</span>
                        <span className="xsmall muted">{formatDate(rec.createdAt)}</span>
                      </div>
                      <h3 style={{ marginTop: 8 }}>{rec.title}</h3>
                    </div>
                    <button className="btn btn-danger btn-sm" onClick={() => removeRec(rec.id)}>
                      Delete
                    </button>
                  </div>

                  {rec.prompt && (
                    <div className="small muted mt-1">
                      {rec.prompt.course && <>Course: <strong>{rec.prompt.course}</strong> · </>}
                      {Array.isArray(rec.prompt.domains) && rec.prompt.domains.length > 0 && (
                        <>Domains: <strong>{rec.prompt.domains.join(", ")}</strong> · </>
                      )}
                      {rec.prompt.difficulty && <>Level: <strong>{rec.prompt.difficulty}</strong></>}
                    </div>
                  )}

                  {rec.projects?.length > 0 && (
                    <div className="row wrap mt-2" style={{ gap: 8 }}>
                      {rec.projects.map((p) => (
                        <Link key={p.id} href={`/ideas/${p.id}`} className="chip">
                          {p.domain?.icon} {p.title}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ---------------- Compare modal ---------------- */}
      {compare.open && (
        <div className="modal-backdrop" onClick={() => setCompare({ open: false, loading: false, error: null, data: null })}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Project comparison">
            <div className="row-between mb-2">
              <h2 style={{ fontSize: "1.4rem" }}>⚖️ Project comparison</h2>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setCompare({ open: false, loading: false, error: null, data: null })}
              >
                ✕ Close
              </button>
            </div>

            {/* static comparison of stored facts */}
            <div className="cmp-table-wrap">
              <table className="cmp-table">
                <thead>
                  <tr>
                    <th>Criterion</th>
                    {selectedProjects.map((s) => (
                      <th key={s.projectId}>{s.project.title}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Domain</td>
                    {selectedProjects.map((s) => (
                      <td key={s.projectId}>{s.project.domain?.name}</td>
                    ))}
                  </tr>
                  <tr>
                    <td>Difficulty</td>
                    {selectedProjects.map((s) => (
                      <td key={s.projectId}>{s.project.difficulty}</td>
                    ))}
                  </tr>
                  <tr>
                    <td>Est. effort</td>
                    {selectedProjects.map((s) => (
                      <td key={s.projectId}>{s.project.estimatedHours ? `≈ ${s.project.estimatedHours} h` : "—"}</td>
                    ))}
                  </tr>
                  <tr>
                    <td>Tech stack</td>
                    {selectedProjects.map((s) => (
                      <td key={s.projectId}>
                        {s.project.technologies.map((t) => t.name).join(", ") || "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td>Starter brief</td>
                    {selectedProjects.map((s) => (
                      <td key={s.projectId}>{s.project.hasDetail ? "Included ✓" : "AI on demand"}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* AI insights */}
            {compare.loading && (
              <div className="generating-card" style={{ marginTop: 18, padding: 36 }}>
                <div className="ai-orb">⚖️</div>
                <h3>AI is comparing your finalists…</h3>
                <p className="muted small">Difficulty · tech breadth · career impact · effort · innovation</p>
              </div>
            )}

            {compare.error && (
              <div className="ai-insight" style={{ borderColor: "rgba(255,92,122,.4)", background: "rgba(255,92,122,.07)" }}>
                <h4 style={{ color: "#ff8da3" }}>Comparison unavailable</h4>
                <p className="small">{compare.error}</p>
                <button className="btn btn-sm mt-2" onClick={() => runCompare(selected)}>
                  Retry
                </button>
              </div>
            )}

            {compare.data && (
              <>
                <div className="ai-insight">
                  <h4>AI summary</h4>
                  <p className="small">{compare.data.comparison.summary}</p>
                </div>

                {compare.data.comparison.criteria?.length > 0 && (
                  <div className="cmp-table-wrap">
                    <table className="cmp-table" style={{ marginTop: 16 }}>
                      <thead>
                        <tr>
                          <th>Criterion</th>
                          <th>Winner</th>
                          <th>Analysis</th>
                        </tr>
                      </thead>
                      <tbody>
                        {compare.data.comparison.criteria.map((c, i) => (
                          <tr key={i}>
                            <td>{c.criterion}</td>
                            <td className={c.winner ? "cmp-winner" : ""}>{c.winner || "Tie"}</td>
                            <td>{c.analysis}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {compare.data.comparison.bestFor?.project && (
                  <div className="ai-insight" style={{ borderColor: "rgba(185,242,39,.35)", background: "rgba(185,242,39,.06)" }}>
                    <h4 style={{ color: "#d9f99d" }}>Best for your goals</h4>
                    <p className="small">
                      <strong>{compare.data.comparison.bestFor.project}</strong> — {compare.data.comparison.bestFor.reason}
                    </p>
                  </div>
                )}

                {compare.data.comparison.recommendation && (
                  <p className="small muted mt-2">{compare.data.comparison.recommendation}</p>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function DifficultyBadge({ d }) {
  const cls = d === "Easy" ? "badge-easy" : d === "Hard" ? "badge-hard" : "badge-medium";
  return <span className={cn("badge", cls)}>{d}</span>;
}
