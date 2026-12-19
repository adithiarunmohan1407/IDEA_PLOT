"use client";

// ============================================================
// /onboarding — confirm course → pick course-specific domains →
// set defaults. Saves to /api/profile (server-side), then lands
// on /explore. Also reachable later to CHANGE the course — the
// domain collection and stale selections update with it.
// ============================================================
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/Toast";
import RouteProgress from "@/components/RouteProgress";
import { cn } from "@/lib/utils";

const STEPS = ["Your course", "Your domains", "Your defaults"];

export default function OnboardingPage() {
  const router = useRouter();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [catalog, setCatalog] = useState(null);
  const [me, setMe] = useState(null);
  const [step, setStep] = useState(0);

  const [courseId, setCourseId] = useState("");
  const [domainIds, setDomainIds] = useState([]);
  const [difficulty, setDifficulty] = useState("Medium");
  const [language, setLanguage] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [catRes, meRes] = await Promise.all([
          fetch("/api/catalog"),
          fetch("/api/auth/me"),
        ]);
        if (catRes.status === 401) {
          router.replace("/login");
          return;
        }
        const cat = catRes.ok ? await catRes.json() : null;
        const meData = meRes.ok ? await meRes.json() : null;
        if (!alive) return;
        if (!cat) {
          toast("Could not load the catalog. Refresh to try again.", "error");
          return;
        }
        setCatalog(cat);
        setMe(meData?.user || null);

        // prefill from the existing profile (edit mode)
        const existingCourse = cat.myCourse?.id || meData?.user?.profile?.courseId || "";
        const existingPicks = (cat.myDomains || []).map((d) => d.id);
        setCourseId(existingCourse);
        setDomainIds(existingPicks);
        setDifficulty(meData?.user?.preferences?.defaultDifficulty || "Medium");
        setLanguage(meData?.user?.preferences?.defaultLanguage || "");
        // start at domains when a course + picks already exist
        if (existingCourse && existingPicks.length) setStep(1);
        else if (existingCourse) setStep(1);
      } catch {
        toast("Network error while loading. Refresh to try again.", "error");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // domains of the PICKED course (live: changing course swaps the collection)
  const pickedCourseDomainIds = catalog?.domainsByCourse?.[courseId] || [];
  const allDomainObjects = catalog?.allDomains || [];
  const courseDomains = pickedCourseDomainIds
    .map((id) => allDomainObjects.find((d) => d.id === id))
    .filter(Boolean);
  const courses = catalog?.courses || [];

  function toggleDomain(id) {
    setDomainIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  async function finish() {
    if (!courseId) return toast("Pick your course first.", "info");
    if (!domainIds.length) return toast("Select at least one domain.", "info");
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          domainIds,
          preferences: {
            defaultDifficulty: difficulty,
            ...(language ? { defaultLanguage: language } : {}),
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not save your profile.");
      toast("Profile saved — your domain collection is ready.", "success");
      router.push("/explore");
    } catch (err) {
      toast(err.message, "error");
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: 60, paddingBottom: 80 }}>
        <div className="skeleton" style={{ width: 220, height: 18, marginBottom: 24 }} />
        <div className="grid grid-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card">
              <div className="skeleton" style={{ width: "60%", height: 26, marginBottom: 12 }} />
              <div className="skeleton" style={{ width: "90%", height: 14 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: 48, paddingBottom: 90 }}>
      <RouteProgress />

      <div className="page-head" style={{ maxWidth: 720 }}>
        <span className="eyebrow">Welcome{me?.name ? `, ${me.name.split(" ")[0]}` : ""} 👋</span>
        <h1 style={{ marginTop: 12 }}>
          {step === 0 && "Confirm your course"}
          {step === 1 && "Pick the domains you love"}
          {step === 2 && "Set your defaults"}
        </h1>
        <p className="sub">
          {step === 0 &&
            "Your course decides which domain collection you see — CSE, ECE, EEE and the rest each get their own list."}
          {step === 1 &&
            `Only domains from ${courses.find((c) => c.id === courseId)?.name || "your course"} appear here. You can change them anytime.`}
          {step === 2 &&
            "Used to preselect difficulty when generating ideas. Everything stays editable later."}
        </p>
      </div>

      {/* stepper */}
      <div className="stepper" aria-hidden="true">
        {STEPS.map((label, i) => (
          <div key={label} className={cn("stepper-item", i <= step && "active", i < step && "done")}>
            <span className="stepper-dot">{i < step ? "✓" : i + 1}</span>
            <span className="stepper-label">{label}</span>
          </div>
        ))}
      </div>

      {/* ---------------- STEP 1: course ---------------- */}
      {step === 0 && (
        <div className="grid grid-3 mt-2">
          {courses.map((c) => (
            <button
              key={c.id}
              type="button"
              className={cn("card card-hover pick-card", courseId === c.id && "picked")}
              onClick={() => setCourseId(c.id)}
              aria-pressed={courseId === c.id}
            >
              <div className="pick-icon">{c.icon}</div>
              <h3 style={{ fontSize: "1.02rem" }}>{c.name}</h3>
              <p className="small muted">{c.description}</p>
              {courseId === c.id && <span className="pick-check">✓</span>}
            </button>
          ))}
        </div>
      )}

      {/* ---------------- STEP 2: domains ---------------- */}
      {step === 1 && (
        <>
          <div className="domain-grid mt-2">
            {courseDomains.map((d) => {
              const on = domainIds.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  className={cn("domain-card", on && "picked")}
                  style={on ? { borderColor: d.color || "var(--primary)", boxShadow: `0 0 0 1px ${d.color || "var(--primary)"}44` } : undefined}
                  onClick={() => toggleDomain(d.id)}
                  aria-pressed={on}
                >
                  <span className="domain-emoji" style={{ background: `${d.color || "#7C5CFF"}22` }}>
                    {d.icon || "💡"}
                  </span>
                  <span className="domain-name">{d.name}</span>
                  {on && <span className="domain-tick">✓</span>}
                </button>
              );
            })}
            {courseDomains.length === 0 && (
              <div className="empty-state" style={{ gridColumn: "1 / -1" }}>
                <div className="icon">🗂️</div>
                <h3>No domains yet for this course</h3>
                <p>An admin can add domains from the admin console — or pick another course.</p>
              </div>
            )}
          </div>
          <p className="small muted mt-2">
            {domainIds.length} selected · pick at least one
          </p>
        </>
      )}

      {/* ---------------- STEP 3: defaults ---------------- */}
      {step === 2 && (
        <div className="stack mt-2" style={{ maxWidth: 640, gap: 22 }}>
          <div>
            <label className="label">Default difficulty</label>
            <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
              {[
                ["Easy", "Small scope · weeks of work"],
                ["Medium", "Full semester · multi-component"],
                ["Hard", "Capstone · research-grade"],
              ].map(([d, hint]) => (
                <button
                  key={d}
                  type="button"
                  className={cn("card pick-card difficulty-pick", difficulty === d && "picked")}
                  onClick={() => setDifficulty(d)}
                  aria-pressed={difficulty === d}
                >
                  <span className={cn("badge", d === "Easy" ? "badge-easy" : d === "Hard" ? "badge-hard" : "badge-medium")}>
                    {d}
                  </span>
                  <span className="small muted">{hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="lang">Preferred programming language (optional)</label>
            <select
              id="lang"
              className="input"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="">No preference</option>
              {(catalog?.languages || []).map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
              {!catalog?.languages?.includes("Python") && <option value="Python">Python</option>}
            </select>
          </div>

          <div className="card" style={{ background: "rgba(124,92,255,.08)", borderColor: "rgba(124,92,255,.3)" }}>
            <p className="small">
              <strong>Course:</strong> {courses.find((c) => c.id === courseId)?.name || "—"}
              <br />
              <strong>Domains:</strong> {domainIds.length} selected
            </p>
          </div>
        </div>
      )}

      {/* nav */}
      <div className="row mt-3" style={{ gap: 12, justifyContent: "space-between" }}>
        <div>
          {step > 0 && (
            <button type="button" className="btn" onClick={() => setStep((s) => s - 1)} disabled={saving}>
              ← Back
            </button>
          )}
          {step === 0 && (
            <Link href="/dashboard" className="btn btn-ghost">
              Skip for now
            </Link>
          )}
        </div>
        <div>
          {step < 2 && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (step === 0 && !courseId) return toast("Pick your course to continue.", "info");
                if (step === 1 && !domainIds.length) return toast("Select at least one domain.", "info");
                setStep((s) => s + 1);
              }}
            >
              Continue →
            </button>
          )}
          {step === 2 && (
            <button type="button" className="btn btn-primary" onClick={finish} disabled={saving}>
              {saving ? "Saving…" : "Save & explore ideas →"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
