"use client";

// Project card with Save (bookmark) + Shortlist toggles.
// Both states persist to PostgreSQL, so they follow the account
// to any other device.
import Link from "next/link";
import { useState } from "react";
import { useToast } from "./Toast";
import { cn } from "@/lib/utils";

export default function ProjectCard({ project, onChange }) {
  const toast = useToast();
  const [saved, setSaved] = useState(Boolean(project.isSaved));
  const [shortlisted, setShortlisted] = useState(Boolean(project.isShortlisted));
  const [busy, setBusy] = useState(null);

  async function toggle(kind) {
    if (busy) return;
    const isOn = kind === "save" ? saved : shortlisted;
    const next = !isOn;
    setBusy(kind);

    // optimistic update
    if (kind === "save") setSaved(next);
    else setShortlisted(next);

    try {
      const base = kind === "save" ? "/api/saved" : "/api/shortlist";
      const res = await fetch(isOn ? `${base}/${project.id}` : base, {
        method: isOn ? "DELETE" : "POST",
        headers: isOn ? undefined : { "Content-Type": "application/json" },
        body: isOn ? undefined : JSON.stringify({ projectId: project.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Request failed");
      toast(
        kind === "save"
          ? next ? "Saved to your library." : "Removed from saved."
          : next ? "Added to shortlist ⭐" : "Removed from shortlist.",
        "success"
      );
      onChange?.({ isSaved: kind === "save" ? next : saved, isShortlisted: kind === "shortlist" ? next : shortlisted });
    } catch (err) {
      if (kind === "save") setSaved(!next);
      else setShortlisted(!next);
      toast(err.message || "Could not update. Are you logged in?", "error");
    } finally {
      setBusy(null);
    }
  }

  const diffClass =
    project.difficulty === "Easy"
      ? "badge-easy"
      : project.difficulty === "Hard"
        ? "badge-hard"
        : "badge-medium";

  return (
    <article className="card card-hover project-card">
      <div className="pc-top">
        <span className="badge badge-seed">
          {project.domain?.icon} {project.domain?.name}
        </span>
        <span className={cn("badge", project.source === "ai" ? "badge-ai" : "badge-seed")}>
          {project.source === "ai" ? "AI" : "Starter"}
        </span>
      </div>

      <div>
        <div className="row wrap" style={{ gap: 8, marginBottom: 6 }}>
          <span className={cn("badge", diffClass)}>{project.difficulty}</span>
          {project.estimatedHours ? (
            <span className="xsmall muted">≈ {project.estimatedHours} h</span>
          ) : null}
        </div>
        <h3>
          <Link href={`/ideas/${project.id}`}>{project.title}</Link>
        </h3>
        {project.tagline && <div className="tagline">{project.tagline}</div>}
      </div>

      <p className="desc">{project.description}</p>

      {project.technologies?.length > 0 && (
        <div className="tech-chips">
          {project.technologies.slice(0, 4).map((t) => (
            <span key={t.name} className="tech-chip">{t.name}</span>
          ))}
          {project.technologies.length > 4 && (
            <span className="tech-chip">+{project.technologies.length - 4}</span>
          )}
        </div>
      )}

      <div className="pc-actions">
        <button
          className={cn("icon-btn", saved && "on saved")}
          onClick={() => toggle("save")}
          disabled={busy === "save"}
          aria-pressed={saved}
        >
          {busy === "save" ? <span className="spinner spin" /> : saved ? "✓" : "🔖"}{" "}
          {saved ? "Saved" : "Save"}
        </button>
        <button
          className={cn("icon-btn", shortlisted && "on")}
          onClick={() => toggle("shortlist")}
          disabled={busy === "shortlist"}
          aria-pressed={shortlisted}
        >
          {busy === "shortlist" ? <span className="spinner spin" /> : shortlisted ? "★" : "☆"}{" "}
          {shortlisted ? "Shortlisted" : "Shortlist"}
        </button>
        <Link href={`/ideas/${project.id}`} className="icon-btn" style={{ marginLeft: "auto" }}>
          Details →
        </Link>
      </div>
    </article>
  );
}
