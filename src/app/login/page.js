"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Logo from "@/components/Logo";
import { useToast } from "@/components/Toast";
import { loginSchema } from "@/lib/validation";
import { persistSessionToken } from "@/lib/client-session";

export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined, _server: undefined }));
  }

  async function onSubmit(e) {
    e.preventDefault();

    const parsed = loginSchema.safeParse(form);
    if (!parsed.success) {
      const errs = {};
      parsed.error.issues.forEach((i) => {
        if (!errs[i.path[0]]) errs[i.path[0]] = i.message;
      });
      setErrors(errs);
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors({ _server: data.error || "Login failed. Please try again." });
        toast(data.error || "Login failed.", "error");
        return;
      }
      persistSessionToken(data.token);
      toast(data.message || "Welcome back!", "success");
      router.push("/dashboard");
      router.refresh();
    } catch {
      const msg = "Network error — is the server running?";
      setErrors({ _server: msg });
      toast(msg, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="hero-orbs" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
        <div className="orb orb-1" />
        <div className="orb orb-2" />
      </div>

      <div className="auth-card">
        <div className="auth-logo">
          <Logo size={44} />
        </div>
        <h1>Welcome back</h1>
        <p className="sub">Log in to reach your shortlist, saved ideas and profile — on any device.</p>

        <form className="auth-form" onSubmit={onSubmit} noValidate>
          <div className="field">
            <label className="label" htmlFor="email">Email</label>
            <input
              id="email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
            />
            {errors.email && <span className="error-text">{errors.email}</span>}
          </div>

          <div className="field">
            <label className="label" htmlFor="password">Password</label>
            <div style={{ position: "relative" }}>
              <input
                id="password"
                className="input"
                type={showPw ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                style={{ paddingRight: 64 }}
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
              />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ position: "absolute", right: 6, top: 6 }}
                onClick={() => setShowPw((v) => !v)}
                tabIndex={-1}
              >
                {showPw ? "Hide" : "Show"}
              </button>
            </div>
            {errors.password && <span className="error-text">{errors.password}</span>}
          </div>

          {errors._server && (
            <div className="error-text" style={{ background: "rgba(255,92,122,.1)", border: "1px solid rgba(255,92,122,.35)", borderRadius: 10, padding: "10px 12px" }}>
              {errors._server}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
            {busy ? (
              <>
                <span className="spinner" /> Logging in…
              </>
            ) : (
              "Log in"
            )}
          </button>
        </form>

        <p className="auth-alt">
          New to IDEA PLOT? <Link href="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
