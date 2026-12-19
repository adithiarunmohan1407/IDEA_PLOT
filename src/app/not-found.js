import Link from "next/link";

export default function NotFound() {
  return (
    <div className="center-page">
      <div>
        <div className="code">404</div>
        <h1 style={{ marginTop: 14 }}>This page fell off the plot</h1>
        <p className="muted" style={{ margin: "12px auto 26px", maxWidth: 420 }}>
          The page you are looking for doesn&apos;t exist or may have been moved.
        </p>
        <div className="row" style={{ justifyContent: "center", gap: 12 }}>
          <Link href="/" className="btn btn-primary">Back home</Link>
          <Link href="/explore" className="btn">Explore ideas</Link>
        </div>
      </div>
    </div>
  );
}
