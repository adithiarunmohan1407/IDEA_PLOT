import Link from "next/link";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo size={38} />
            <p style={{ marginTop: 14, fontSize: "0.92rem", color: "var(--muted)", maxWidth: 320 }}>
              AI-powered project idea discovery for engineering students. Generate, shortlist and
              compare final-year projects — synced across all your devices.
            </p>
          </div>

          <div>
            <h5>Product</h5>
            <Link href="/explore">Explore ideas</Link>
            <Link href="/shortlist">Shortlist</Link>
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/profile">Profile</Link>
          </div>

          <div>
            <h5>Account</h5>
            <Link href="/login">Log in</Link>
            <Link href="/register">Create account</Link>
            <Link href="/profile">Settings</Link>
          </div>

          <div>
            <h5>Resources</h5>
            <Link href="/docs/readme">README</Link>
            <Link href="/docs/environment">API key setup</Link>
            <Link href="/docs/vercel">Deployment guide</Link>
            <Link href="/docs/testing">Testing report</Link>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} IDEA PLOT. Built for engineering students.</span>
          <span>Next.js · PostgreSQL · Prisma · Vercel</span>
        </div>
      </div>
    </footer>
  );
}
