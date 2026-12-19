"use client";

// Sticky glass navbar with auth state restored server-side via
// /api/auth/me (no credentials ever live in browser storage).
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Logo from "./Logo";
import { useToast } from "./Toast";

const LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/assistant", label: "Assistant" },
  { href: "/shortlist", label: "Shortlist" },
  { href: "/dashboard", label: "Dashboard" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();

  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdown, setDropdown] = useState(false);
  const dropdownRef = useRef(null);

  // Restore session on every device.
  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => alive && setUser(d?.user ?? null))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setDropdown(false);
  }, [pathname]);

  useEffect(() => {
    const onClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdown(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      toast("Logged out securely.", "success");
      router.push("/");
      router.refresh();
    } catch {
      toast("Could not log out. Please try again.", "error");
    }
  }

  const authArea = loading ? (
    <div className="skeleton" style={{ width: 120, height: 36, borderRadius: 999 }} />
  ) : user ? (
    <div className="nav-user desktop-only" ref={dropdownRef} onClick={() => setDropdown((v) => !v)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setDropdown((v) => !v)}>
      <span className="avatar">{initials(user.name)}</span>
      <span className="nav-user-name">{user.name.split(" ")[0]}</span>
      <svg width="10" height="7" viewBox="0 0 10 7" fill="none" aria-hidden="true">
        <path d="M1 1.5 5 5.5 9 1.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      {dropdown && (
        <div className="nav-menu" onClick={(e) => e.stopPropagation()}>
          <div style={{ padding: "8px 12px 6px" }}>
            <div style={{ fontWeight: 700, fontSize: "0.92rem" }}>{user.name}</div>
            <div className="xsmall muted">{user.email}</div>
          </div>
          <div className="divider" />
          <Link href="/dashboard">📊 Dashboard</Link>
          <Link href="/explore">💡 Explore ideas</Link>
          <Link href="/shortlist">⭐ My shortlist</Link>
          <Link href="/assistant">🤖 Project assistant</Link>
          {user.isAdmin && <Link href="/admin">🛡️ Admin console</Link>}
          <Link href="/profile">⚙️ Profile & settings</Link>
          <div className="divider" />
          <button className="danger" onClick={logout}>
            🚪 Log out
          </button>
        </div>
      )}
    </div>
  ) : (
    <div className="row desktop-only" style={{ gap: 8 }}>
      <Link href="/login" className="btn btn-ghost btn-sm">
        Log in
      </Link>
      <Link href="/register" className="btn btn-primary btn-sm">
        Get started — free
      </Link>
    </div>
  );

  const mobileAuth = user ? (
    <>
      <Link href="/assistant">🤖 Project assistant</Link>
      {user.isAdmin && <Link href="/admin">🛡️ Admin console</Link>}
      <Link href="/profile">⚙️ Profile &amp; settings</Link>
      <button className="danger" onClick={logout} style={{ color: "#ff8da3" }}>
        🚪 Log out
      </button>
    </>
  ) : (
    <>
      <Link href="/login">Log in</Link>
      <Link href="/register" className="btn btn-primary btn-block">
        Get started — free
      </Link>
    </>
  );

  return (
    <>
      <header className={`nav ${scrolled ? "scrolled" : ""}`}>
        <div className="container nav-inner">
          <Link href="/" aria-label="IDEA PLOT home">
            <Logo />
          </Link>

          <nav className="nav-links" aria-label="Main">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`nav-link ${pathname.startsWith(l.href) ? "active" : ""}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="nav-actions">
            {authArea}
            <button
              className={`hamburger ${menuOpen ? "open" : ""}`}
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <div className={`mobile-menu ${menuOpen ? "open" : ""}`}>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href}>
            {l.label}
          </Link>
        ))}
        <div className="divider" style={{ height: 1, background: "var(--border)", margin: "8px 0" }} />
        {mobileAuth}
      </div>
    </>
  );
}

function initials(name = "") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}
