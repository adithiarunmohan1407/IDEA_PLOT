"use client";

// Global error boundary for unexpected server/render failures.
export default function GlobalError({ error, reset }) {
  return (
    <div className="center-page">
      <div>
        <div className="code">!</div>
        <h1 style={{ marginTop: 14 }}>Something went wrong</h1>
        <p className="muted" style={{ margin: "12px auto 26px", maxWidth: 460 }}>
          {error?.message || "An unexpected error occurred."} Your data is safe — try reloading the
          page.
        </p>
        <div className="row" style={{ justifyContent: "center", gap: 12 }}>
          <button className="btn btn-primary" onClick={() => reset()}>
            Try again
          </button>
          <a href="/" className="btn">Back home</a>
        </div>
      </div>
    </div>
  );
}
