"use client";

// Interactive parts of the project detail page: save/shortlist
// actions and the AI project-brief expander.
import Link from "next/link";
import { useState } from "react";
import ProjectCard from "@/components/ProjectCard";
import { useToast } from "@/components/Toast";
import { cn, formatDate } from "@/lib/utils";

export default function IdeaClient({ project, related }) {
  const toast = useToast();
  const [detail, setDetail] = useState(project.detail);
  const [techs, setTechs] = useState(project.technologies || []);
  const [expanding, setExpanding] = useState(false);
  const [saved, setSaved] = useState(Boolean(project.isSaved));
  const [shortlisted, setShortlisted] = useState(Boolean(project.isShortlisted));
  const [toggling, setToggling] = useState(null);

  async function toggle(kind) {
    if (toggling) return;
    const base = kind === "save" ? "/api/saved" : "/api/shortlist";
    const isOn = kind === "save" ? saved : shortlisted;
    setToggling(kind);
    try {
      const res = await fetch(isOn ? `${base}/${project.id}` : base, {
        method: isOn ? "DELETE" : "POST",
        headers: isOn ? undefined : { "Content-Type": "application/json" },
        body: isOn ? undefined : JSON.stringify({ projectId: project.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Request failed");
      if (kind === "save") setSaved(!isOn);
      else setShortlisted(!isOn);
      toast(
        kind === "save"
          ? !isOn ? "Saved." : "Removed from saved."
          : !isOn ? "Added to shortlist ⭐" : "Removed from shortlist.",
        "success"
      );
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setToggling(null);
    }
  }

  async function expand() {
    setExpanding(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/details`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not generate the brief");
      setDetail(data.detail);
      if (Array.isArray(data.technologies) && data.technologies.length > 0) {
        setTechs(data.technologies);
      }
      toast(data.cached ? "Brief loaded." : "Full project brief generated ✨", "success");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setExpanding(false);
    }
  }

  const diffClass =
    project.difficulty === "Easy"
      ? "badge-easy"
      : project.difficulty === "Hard"
        ? "badge-hard"
        : "badge-medium";

  const milestones = Array.isArray(detail?.milestones) ? detail.milestones : [];

  return (
    <>
      {/* ---------------- Hero ---------------- */}
      <div className="idea-hero">
        <div className="badges">
          <span className="badge badge-seed">{project.domain?.icon} {project.domain?.name}</span>
          <span className={cn("badge", diffClass)}>{project.difficulty}</span>
          <span className={cn("badge", project.source === "ai" ? "badge-ai" : "badge-seed")}>
            {project.source === "ai" ? "AI generated" : "Starter collection"}
          </span>
          {project.estimatedHours && <span className="badge badge-primary">≈ {project.estimatedHours} h</span>}
          {project.category && <span className="badge badge-ai">{project.category}</span>}
          {(project.languages || []).map((l) => (
            <span key={l} className="badge badge-lang">{l}</span>
          ))}
        </div>

        <h1>{project.title}</h1>
        {project.tagline && <p className="tagline">{project.tagline}</p>}

        <div className="actions">
          <button
            className={cn("btn", saved ? "btn-outline" : "btn")}
            onClick={() => toggle("save")}
            disabled={toggling === "save"}
          >
            {toggling === "save" ? <span className="spinner spin" /> : saved ? "✓" : "🔖"}{" "}
            {saved ? "Saved" : "Save"}
          </button>
          <button
            className="btn btn-primary"
            onClick={() => toggle("shortlist")}
            disabled={toggling === "shortlist"}
          >
            {toggling === "shortlist" ? <span className="spinner spin" /> : shortlisted ? "★" : "☆"}{" "}
            {shortlisted ? "Shortlisted" : "Add to shortlist"}
          </button>
          <Link href="/shortlist" className="btn">Compare in shortlist →</Link>
        </div>
      </div>

      {/* ---------------- Body ---------------- */}
      <div className="idea-layout">
        <div className="stack" style={{ gap: 22 }}>
          {/* overview */}
          <div className="card prose-card">
            <h2>Overview</h2>
            <p>{project.description}</p>
            <h3>What you&apos;ll build</h3>
            <p>
              {detail?.fullDescription
                ? detail.fullDescription
                : "Generate the full brief below to see the complete build plan — problem statement, features, week-by-week milestones, career notes and tips."}
            </p>
          </div>

          {/* AI brief */}
          {!detail ? (
            <div className="generate-cta">
              <h3>✨ Want the full project brief?</h3>
              <p>
                The AI expands this idea into a problem statement, feature list, 12–16 week
                roadmap, tech-stack purposes, career relevance and practical tips — tailored to
                your course.
              </p>
              <button className="btn btn-primary btn-lg" onClick={expand} disabled={expanding}>
                {expanding ? (
                  <>
                    <span className="spinner" /> Generating brief with AI…
                  </>
                ) : (
                  "🧠 Generate full brief with AI"
                )}
              </button>
              <p className="hint mt-1">Uses 1 of your daily AI requests. Cached after first generation.</p>
            </div>
          ) : (
            <>
              {detail.problemStatement && (
                <div className="card prose-card">
                  <h2>Problem statement</h2>
                  <p>{detail.problemStatement}</p>
                </div>
              )}

              {detail.proposedSolution && (
                <div className="card prose-card">
                  <h2>Proposed solution</h2>
                  <p>{detail.proposedSolution}</p>
                </div>
              )}

              {detail.objectives?.length > 0 && (
                <div className="card prose-card">
                  <h2>Objectives</h2>
                  <ul className="feature-list">
                    {detail.objectives.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}

              {detail.implementationApproach && (
                <div className="card prose-card">
                  <h2>Implementation approach</h2>
                  <p>{detail.implementationApproach}</p>
                </div>
              )}

              {detail.expectedOutcome && (
                <div className="card prose-card">
                  <h2>Expected outcome</h2>
                  <p>{detail.expectedOutcome}</p>
                </div>
              )}

              {detail.applications?.length > 0 && (
                <div className="card prose-card">
                  <h2>Real-world applications</h2>
                  <ul className="feature-list">
                    {detail.applications.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}

              {detail.skills?.length > 0 && (
                <div className="card prose-card">
                  <h2>Skills you&apos;ll build</h2>
                  <div className="tech-chips">
                    {detail.skills.map((f) => (
                      <span key={f} className="tech-chip">{f}</span>
                    ))}
                  </div>
                </div>
              )}

              {(detail.frameworks?.length > 0 || detail.tools?.length > 0) && (
                <div className="card prose-card">
                  <h2>Frameworks &amp; tools</h2>
                  <div className="tech-chips">
                    {(detail.frameworks || []).map((f) => (
                      <span key={`fw-${f}`} className="tech-chip">{f}</span>
                    ))}
                    {(detail.tools || []).map((f) => (
                      <span key={`tl-${f}`} className="tech-chip">{f}</span>
                    ))}
                  </div>
                </div>
              )}

              {detail.futureEnhancements?.length > 0 && (
                <div className="card prose-card">
                  <h2>Future enhancements</h2>
                  <ul className="feature-list">
                    {detail.futureEnhancements.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}

              {detail.keyFeatures?.length > 0 && (
                <div className="card prose-card">
                  <h2>Key features</h2>
                  <ul className="feature-list">
                    {detail.keyFeatures.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}

              {milestones.length > 0 && (
                <div className="card prose-card">
                  <h2>Development roadmap</h2>
                  <div className="timeline mt-2">
                    {milestones.map((m, i) => (
                      <div key={i} className="timeline-item">
                        <div className="week">{m.week || `Phase ${i + 1}`}</div>
                        <div className="t-title">{m.title}</div>
                        {m.details && <div className="t-details">{m.details}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(detail.careerRelevance || detail.tips) && (
                <div className="card prose-card">
                  {detail.careerRelevance && (
                    <>
                      <h2>Career relevance</h2>
                      <p>{detail.careerRelevance}</p>
                    </>
                  )}
                  {detail.tips && (
                    <>
                      <h3>💡 Tips from IDEA PLOT</h3>
                      <p>{detail.tips}</p>
                    </>
                  )}
                </div>
              )}
            </>
          )}

          {/* related */}
          {related.length > 0 && (
            <div>
              <div className="panel-title">
                <h3>More in {project.domain?.name}</h3>
                <Link href="/explore" className="link small">Explore all →</Link>
              </div>
              <div className="projects-grid">
                {related.map((p) => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ---------------- Sidebar ---------------- */}
        <aside>
          <div className="card side-card">
            <h4>Project facts</h4>
            <div className="side-row">
              <span className="k">Domain</span>
              <span className="v">{project.domain?.icon} {project.domain?.name}</span>
            </div>
            <div className="side-row">
              <span className="k">Difficulty</span>
              <span className="v">{project.difficulty}</span>
            </div>
            {project.category && (
              <div className="side-row">
                <span className="k">Category</span>
                <span className="v">{project.category}</span>
              </div>
            )}
            {(project.languages || []).length > 0 && (
              <div className="side-row">
                <span className="k">Languages</span>
                <span className="v">{project.languages.join(", ")}</span>
              </div>
            )}
            {project.estimatedHours && (
              <div className="side-row">
                <span className="k">Effort</span>
                <span className="v">≈ {project.estimatedHours} hours</span>
              </div>
            )}
            <div className="side-row">
              <span className="k">Source</span>
              <span className="v">{project.source === "ai" ? "AI generated" : "Curated starter"}</span>
            </div>
            <div className="side-row">
              <span className="k">Added</span>
              <span className="v">{formatDate(project.createdAt)}</span>
            </div>
            <div className="side-row">
              <span className="k">Brief</span>
              <span className="v">{detail ? "Generated ✓" : "Not yet"}</span>
            </div>
          </div>

          {techs.length > 0 && (
            <div className="card side-card">
              <h4>Technology stack</h4>
              <div className="tech-purpose">
                {techs.map((t) => (
                  <div key={t.name} className="tp">
                    <div className="name">{t.name}</div>
                    {t.purpose && <div className="purpose">{t.purpose}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card side-card">
            <h4>Next step</h4>
            <p className="small muted" style={{ marginBottom: 12 }}>
              Shortlist this project, then compare it against your other finalists with AI.
            </p>
            <Link href="/shortlist" className="btn btn-primary btn-block btn-sm">
              Open shortlist
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}
