"use client";

// ============================================================
// Admin console — expand course→domain collections.
// POST /api/admin/domains creates-or-links a domain without
// ever duplicating rows; server rejects non-admins with 403.
// ============================================================
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/Toast";
import RouteProgress from "@/components/RouteProgress";

export default function AdminClient() {
  const router = useRouter();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [name, setName] = useState("");
  const [courseSlug, setCourseSlug] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [admRes, catRes] = await Promise.all([
      fetch("/api/admin/domains"),
      fetch("/api/catalog"),
    ]);
    if (admRes.status === 401) {
      router.replace("/login");
      return;
    }
    if (admRes.status === 403) {
      router.replace("/dashboard");
      return;
    }
    const adm = admRes.ok ? await admRes.json() : null;
    const cat = catRes.ok ? await catRes.json() : null;
    setData(adm);
    setCatalog(cat);
    if (adm?.courses?.length && !courseSlug) setCourseSlug(adm.courses[0].slug);
  }, [router, courseSlug]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addDomain(e) {
    e.preventDefault();
    if (!name.trim()) return toast("Enter a domain name.", "info");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), courseSlug: courseSlug || undefined }),
      });
      const out = await res.json().catch(() => ({}));
      if (res.status === 401) return router.replace("/login");
      if (res.status === 403) return toast("Admin access required.", "error");
      if (!res.ok) throw new Error(out.error || "Could not add the domain.");
      toast(out.message || "Domain saved.", "success");
      setName("");
      await load();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return (
      <div className="container" style={{ paddingTop: 48 }}>
        <div className="skeleton" style={{ width: 240, height: 20, marginBottom: 20 }} />
        <div className="card">
          <div className="skeleton" style={{ width: "70%", height: 16 }} />
        </div>
      </div>
    );
  }

  const domainNameById = new Map((catalog?.allDomains || []).map((d) => [d.id, d]));

  return (
    <div className="container" style={{ paddingTop: 48, paddingBottom: 90 }}>
      <RouteProgress />

      <div className="page-head row-between" style={{ alignItems: "flex-start" }}>
        <div>
          <span className="eyebrow">Admin console</span>
          <h1 style={{ marginTop: 12 }}>Course domain collections</h1>
          <p className="sub">
            {data.stats?.domains ?? 0} domains · {data.stats?.links ?? 0} course links ·{" "}
            {data.stats?.projects ?? 0} projects in the collection
          </p>
        </div>
        <Link href="/dashboard" className="btn btn-sm">
          ← Dashboard
        </Link>
      </div>

      {/* add form */}
      <form className="card filters mt-2" onSubmit={addDomain} style={{ alignItems: "center" }}>
        <input
          className="input"
          placeholder="New domain name, e.g. Quantum Machine Learning"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          aria-label="Domain name"
        />
        <select
          className="input"
          value={courseSlug}
          onChange={(e) => setCourseSlug(e.target.value)}
          aria-label="Course"
        >
          {(data.courses || []).map((c) => (
            <option key={c.id} value={c.slug}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Adding…" : "+ Add domain to course"}
        </button>
      </form>
      <p className="small muted mt-1">
        Existing domain names are reused and only linked — duplicates are never created.
      </p>

      {/* course cards */}
      <div className="grid grid-3 mt-3">
        {(data.courses || []).map((c) => {
          const ids = catalog?.domainsByCourse?.[c.id] || [];
          const names = ids.map((id) => domainNameById.get(id)).filter(Boolean);
          return (
            <div key={c.id} className="card">
              <div className="row-between">
                <h3 style={{ fontSize: "1.02rem" }}>
                  {c.icon} {c.name}
                </h3>
                <span className="chip">{c.domainCount} domains</span>
              </div>
              <div className="tech-chips" style={{ marginTop: 12 }}>
                {names.slice(0, 10).map((d) => (
                  <span key={d.id} className="tech-chip">
                    {d.icon} {d.name}
                  </span>
                ))}
                {names.length > 10 && <span className="tech-chip">+{names.length - 10} more</span>}
                {names.length === 0 && <span className="small muted">No domains yet</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
