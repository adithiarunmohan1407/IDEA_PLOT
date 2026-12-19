"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Logo from "@/components/Logo";
import { useToast } from "@/components/Toast";
import { registerSchema } from "@/lib/validation";
import { persistSessionToken } from "@/lib/client-session";

export default function RegisterPage() {
  const router = useRouter();
  const toast = useToast();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined, _server: undefined }));
  }

  async function onSubmit(e) {
    e.preventDefault();

    const errs = {};
    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      parsed.error.issues.forEach((i) => {
        if (!errs[i.path[0]]) errs[i.path[0]] = i.message;
      });
    }
    if (form.password !== form.confirm) {
      errs.confirm = "Passwords do not match.";
    }
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: parsed.data.name,
          email: parsed.data.email,
          password: parsed.data.password,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors({ _server: data.error || "Registration failed. Please try again." });
        toast(data.error || "Registration failed.", "error");
        return;
      }
      persistSessionToken(data.token);
      toast("Account created — welcome to IDEA PLOT! 🎉", "success");
      router.push("/onboarding");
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
        <h1>Create your account</h1>
        <p className="sub">
          One account, every device. Your ideas, shortlist and profile stay in sync automatically.
        </p>

        <form className="auth-form" onSubmit={onSubmit} noValidate>
          <div className="field">
            <label className="label" htmlFor="name">Full name</label>
            <input
              id="name"
              className="input"
              type="text"
              autoComplete="name"
              placeholder="Ada Lovelace"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
            />
            {errors.name && <span className="error-text">{errors.name}</span>}
          </div>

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
                autoComplete="new-password"
                placeholder="At least 8 characters"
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

          <div className="field">
            <label className="label" htmlFor="confirm">Confirm password</label>
            <input
              id="confirm"
              className="input"
              type={showPw ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repeat the password"
              value={form.confirm}
              onChange={(e) => set("confirm", e.target.value)}
            />
            {errors.confirm && <span className="error-text">{errors.confirm}</span>}
          </div>

          {errors._server && (
            <div className="error-text" style={{ background: "rgba(255,92,122,.1)", border: "1px solid rgba(255,92,122,.35)", borderRadius: 10, padding: "10px 12px" }}>
              {errors._server}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
            {busy ? (
              <>
                <span className="spinner" /> Creating account…
              </>
            ) : (
              "Create account"
            )}
          </button>

          <p className="hint text-center">
            By creating an account you agree to store your profile data in the application database
            so it can sync across your devices.
          </p>
        </form>

        <p className="auth-alt">
          Already registered? <Link href="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
