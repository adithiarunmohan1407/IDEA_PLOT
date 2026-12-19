"use client";

// Profile & settings — edits push to PostgreSQL and immediately
// affect AI recommendations on every device.
import { useEffect, useMemo, useState } from "react";
import { useToast } from "@/components/Toast";
import { persistSessionToken } from "@/lib/client-session";
import { initials } from "@/lib/utils";

export default function ProfileClient() {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [catalog, setCatalog] = useState({ courses: [], domains: [] });
  const [me, setMe] = useState(null);

  const [form, setForm] = useState({
    name: "",
    college: "",
    courseId: "",
    year: "",
    bio: "",
    github: "",
    linkedin: "",
  });
  const [domainIds, setDomainIds] = useState([]);
  const [prefs, setPrefs] = useState({ defaultDifficulty: "Medium", ideasPerGeneration: "6" });
  const [saving, setSaving] = useState(false);

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwBusy, setPwBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [pRes, cRes] = await Promise.all([fetch("/api/profile"), fetch("/api/catalog")]);
        if (!pRes.ok) throw new Error("Could not load profile");
        const pData = await pRes.json();
        const cData = cRes.ok ? await cRes.json() : { courses: [], domains: [] };
        if (!alive) return;
        setCatalog({ courses: cData.courses || [], domains: cData.domains || [] });
        setMe(pData);
        setForm({
          name: pData.user?.name || "",
          college: pData.profile?.college || "",
          courseId: pData.profile?.courseId || "",
          year: pData.profile?.year || "",
          bio: pData.profile?.bio || "",
          github: pData.profile?.github || "",
          linkedin: pData.profile?.linkedin || "",
        });
        setDomainIds((pData.domains || []).map((d) => d.id));
        setPrefs({
          defaultDifficulty: pData.preferences?.defaultDifficulty || "Medium",
          ideasPerGeneration: pData.preferences?.ideasPerGeneration || "5",
        });
      } catch (err) {
        if (alive) toast(err.message, "error");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [toast]);

  // domains recommended for the selected course (shown first)
  const orderedDomains = useMemo(() => {
    const course = catalog.courses.find((c) => c.id === form.courseId);
    const rec = new Set(course?.domainIds || []);
    const recommended = catalog.domains.filter((d) => rec.has(d.id));
    const rest = catalog.domains.filter((d) => !rec.has(d.id));
    return { recommended, rest, isRec: rec };
  }, [catalog, form.courseId]);

  function toggleDomain(id) {
    setDomainIds((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          courseId: form.courseId || null,
          domainIds,
          preferences: prefs,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setMe(data);
      toast("Profile saved — synced to your account ✓", "success");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) {
      toast("New passwords do not match.", "error");
      return;
    }
    setPwBusy(true);
    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: pw.currentPassword, newPassword: pw.newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Password change failed");
      persistSessionToken(data.token);
      toast(data.message || "Password updated.", "success");
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setPwBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="container" style={{ paddingBottom: 60 }}>
        <div className="page-head">
          <div className="skeleton" style={{ width: 160, height: 20, marginBottom: 14 }} />
          <div className="skeleton" style={{ width: 320, height: 40 }} />
        </div>
        <div className="profile-layout">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card">
              <div className="skeleton" style={{ width: "50%", height: 24, marginBottom: 16 }} />
              <div className="skeleton" style={{ width: "100%", height: 44, marginBottom: 12 }} />
              <div className="skeleton" style={{ width: "100%", height: 44 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingBottom: 60 }}>
      <div className="page-head">
        <span className="eyebrow">Settings</span>
        <h1 style={{ marginTop: 12 }}>Profile &amp; preferences</h1>
        <p className="sub">
          These details drive your AI recommendations. Changes save to the database and appear on
          every device you use.
        </p>
      </div>

      {/* account banner */}
      <div className="card account-banner">
        <div className="avatar-lg">{initials(me?.user?.name)}</div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <h3>{me?.user?.name}</h3>
          <div className="small muted">{me?.user?.email}</div>
        </div>
        <div className="text-right">
          <div className="xsmall muted">Member since</div>
          <div className="small" style={{ fontWeight: 600 }}>
            {me?.user?.createdAt ? new Date(me.user.createdAt).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "—"}
          </div>
        </div>
      </div>

      <form onSubmit={save}>
        <div className="profile-layout">
          {/* ---- basics ---- */}
          <div className="card">
            <div className="panel-title"><h3>👤 Basic info</h3></div>
            <div className="form-grid">
              <div className="field full">
                <label className="label" htmlFor="p-name">Full name</label>
                <input
                  id="p-name"
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                  minLength={2}
                  maxLength={80}
                />
              </div>
              <div className="field full">
                <label className="label" htmlFor="p-college">College / institution</label>
                <input
                  id="p-college"
                  className="input"
                  placeholder="e.g. Government Engineering College"
                  value={form.college}
                  onChange={(e) => setForm((f) => ({ ...f, college: e.target.value }))}
                  maxLength={120}
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="p-course">Course / branch</label>
                <select
                  id="p-course"
                  className="select"
                  value={form.courseId}
                  onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value }))}
                >
                  <option value="">Select course…</option>
                  {catalog.courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="p-year">Year of study</label>
                <select
                  id="p-year"
                  className="select"
                  value={form.year}
                  onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
                >
                  <option value="">Select year…</option>
                  {["1st year", "2nd year", "3rd year", "Final year", "Post-graduate"].map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
              <div className="field full">
                <label className="label" htmlFor="p-bio">Short bio</label>
                <textarea
                  id="p-bio"
                  className="textarea"
                  placeholder="Interests, skills, what you want from your final year…"
                  value={form.bio}
                  onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                  maxLength={600}
                />
                <span className="hint">{form.bio.length}/600</span>
              </div>
              <div className="field">
                <label className="label" htmlFor="p-gh">GitHub URL</label>
                <input
                  id="p-gh"
                  className="input"
                  placeholder="https://github.com/you"
                  value={form.github}
                  onChange={(e) => setForm((f) => ({ ...f, github: e.target.value }))}
                  maxLength={200}
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="p-li">LinkedIn URL</label>
                <input
                  id="p-li"
                  className="input"
                  placeholder="https://linkedin.com/in/you"
                  value={form.linkedin}
                  onChange={(e) => setForm((f) => ({ ...f, linkedin: e.target.value }))}
                  maxLength={200}
                />
              </div>
            </div>
          </div>

          {/* ---- preferences + password ---- */}
          <div className="stack" style={{ gap: 22 }}>
            <div className="card">
              <div className="panel-title"><h3>⚙️ AI preferences</h3></div>
              <div className="stack" style={{ gap: 14 }}>
                <div className="field">
                  <label className="label" htmlFor="p-diff">Default difficulty</label>
                  <select
                    id="p-diff"
                    className="select"
                    value={prefs.defaultDifficulty}
                    onChange={(e) => setPrefs((p) => ({ ...p, defaultDifficulty: e.target.value }))}
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
                <div className="field">
                  <label className="label" htmlFor="p-count">Ideas per generation</label>
                  <select
                    id="p-count"
                    className="select"
                    value={prefs.ideasPerGeneration}
                    onChange={(e) => setPrefs((p) => ({ ...p, ideasPerGeneration: e.target.value }))}
                  >
                    {[3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={String(n)}>{n} ideas</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="panel-title"><h3>🔒 Change password</h3></div>
              <form onSubmit={changePassword} className="stack" style={{ gap: 12 }}>
                <div className="field">
                  <label className="label" htmlFor="pw-cur">Current password</label>
                  <input
                    id="pw-cur"
                    className="input"
                    type="password"
                    autoComplete="current-password"
                    value={pw.currentPassword}
                    onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))}
                    required
                  />
                </div>
                <div className="field">
                  <label className="label" htmlFor="pw-new">New password</label>
                  <input
                    id="pw-new"
                    className="input"
                    type="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={pw.newPassword}
                    onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))}
                    required
                    minLength={8}
                  />
                </div>
                <div className="field">
                  <label className="label" htmlFor="pw-conf">Confirm new password</label>
                  <input
                    id="pw-conf"
                    className="input"
                    type="password"
                    autoComplete="new-password"
                    value={pw.confirm}
                    onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))}
                    required
                  />
                </div>
                <button className="btn btn-outline" disabled={pwBusy}>
                  {pwBusy ? <span className="spinner spin" /> : "Update password"}
                </button>
                <p className="hint">Changing your password signs out all other devices.</p>
              </form>
            </div>
          </div>

          {/* ---- domains ---- */}
          <div className="card full">
            <div className="panel-title">
              <h3>🎯 Academic domains</h3>
              <span className="small muted">{domainIds.length} selected</span>
            </div>
            <p className="small muted mb-2">
              {form.courseId
                ? "Highlighted domains are recommended for your course — but you can pick any mix."
                : "Select a course above to see recommended domains for your branch."}
            </p>

            {orderedDomains.recommended.length > 0 && (
              <>
                <div className="label mb-2" style={{ color: "var(--primary-3)" }}>Recommended for your course</div>
                <div className="row wrap mb-2" style={{ gap: 8 }}>
                  {orderedDomains.recommended.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      className={`chip ${domainIds.includes(d.id) ? "active" : ""}`}
                      onClick={() => toggleDomain(d.id)}
                    >
                      {d.icon} {d.name}
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="label mb-2">All domains</div>
            <div className="row wrap" style={{ gap: 8 }}>
              {orderedDomains.rest.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={`chip ${domainIds.includes(d.id) ? "active" : ""}`}
                  onClick={() => toggleDomain(d.id)}
                >
                  {d.icon} {d.name}
                </button>
              ))}
            </div>
          </div>

          <div className="full row" style={{ justifyContent: "flex-end", gap: 12 }}>
            <span className="small muted">{saving ? "Saving…" : "All changes are stored in your account"}</span>
            <button className="btn btn-primary btn-lg" disabled={saving}>
              {saving ? <span className="spinner" /> : "💾 Save profile"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
