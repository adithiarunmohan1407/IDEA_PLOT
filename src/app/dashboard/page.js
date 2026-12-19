import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUserPage } from "@/lib/auth";
import Reveal from "@/components/Reveal";

export const dynamic = "force-dynamic";

export const metadata = { title: "Dashboard" };

function completionOf(user) {
  let steps = 0;
  const total = 5;
  if (user.name?.trim()) steps++;
  if (user.profile?.courseId) steps++;
  if (user.profile?.college?.trim()) steps++;
  if (user.profile?.bio?.trim()) steps++;
  if (user.domains?.length > 0) steps++;
  return Math.round((steps / total) * 100);
}

export default async function DashboardPage() {
  const user = await requireUserPage();

  const [saved, shortlisted, generated, recommendations, recent] = await Promise.all([
    prisma.savedProject.count({ where: { userId: user.id } }),
    prisma.shortlist.count({ where: { userId: user.id } }),
    prisma.projectIdea.count({ where: { createdById: user.id } }),
    prisma.recommendation.count({ where: { userId: user.id } }),
    prisma.projectIdea.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { domain: true },
    }),
  ]);

  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const aiUsedToday = await prisma.generationLog.count({
    where: { userId: user.id, createdAt: { gte: since } },
  });
  const aiLimit = parseInt(process.env.AI_DAILY_LIMIT || "60", 10) || 60;
  const pct = completionOf(user);
  const firstName = user.name.split(" ")[0];
  const domains = user.domains.map((d) => d.domain);

  const stats = [
    { label: "Shortlisted", value: shortlisted, icon: "⭐", href: "/shortlist" },
    { label: "Saved ideas", value: saved, icon: "🔖", href: "/shortlist" },
    { label: "AI ideas generated", value: generated, icon: "🧠", href: "/explore" },
    { label: "Saved recommendations", value: recommendations, icon: "📦", href: "/shortlist" },
  ];

  return (
    <div className="container" style={{ paddingBottom: 60 }}>
      <div className="page-head">
        <span className="eyebrow">Dashboard</span>
        <h1 style={{ marginTop: 12 }}>Hey {firstName} 👋</h1>
        <p className="sub">Everything you save here appears on every device you log in from.</p>
      </div>

      {/* Welcome + profile completion */}
      <div className="welcome-card">
        <div style={{ flex: 1, minWidth: 260 }}>
          <h2>
            {pct === 100 ? "Your profile is complete 🎉" : "Let's set up your plot"}
          </h2>
          <p>
            {pct === 100
              ? "Your course and domains are ready — AI recommendations are fully personalised."
              : "Add your course and academic domains so AI ideas match your branch and interests."}
          </p>
          <div className="row wrap" style={{ marginTop: 16, gap: 10 }}>
            <Link href="/explore" className="btn btn-primary">💡 Generate project ideas</Link>
            {pct < 100 && (
              <Link href="/profile" className="btn btn-outline">Complete profile</Link>
            )}
          </div>
        </div>
        <div className="completion">
          <div className="ring" style={{ "--p": pct }}>
            <span>{pct}%</span>
          </div>
          <div>
            <div className="small" style={{ fontWeight: 700 }}>Profile strength</div>
            <div className="xsmall muted">Better profile = better AI ideas</div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="dash-grid">
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.06}>
            <Link href={s.href} className="card card-hover stat-card" style={{ display: "block" }}>
              <div className="stat-icon">{s.icon}</div>
              <div className="value">{s.value}</div>
              <div className="label">{s.label}</div>
            </Link>
          </Reveal>
        ))}
      </div>

      <div className="dash-cols">
        {/* Recent ideas */}
        <div className="card">
          <div className="panel-title">
            <h3>Latest projects in the plot</h3>
            <Link href="/explore" className="link small">View all →</Link>
          </div>
          {recent.length === 0 ? (
            <p className="muted small">No projects yet — generate your first batch.</p>
          ) : (
            <div className="stack" style={{ gap: 4 }}>
              {recent.map((p) => (
                <Link key={p.id} href={`/ideas/${p.id}`} className="mini-project">
                  <span className="mp-icon">{p.domain?.icon || "💡"}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span className="mp-title" style={{ display: "block" }}>{p.title}</span>
                    <span className="mp-sub">
                      {p.domain?.name} · {p.difficulty}
                      {p.source === "ai" ? " · AI generated" : ""}
                    </span>
                  </span>
                  <span className="muted" aria-hidden="true">→</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="stack" style={{ gap: 22 }}>
          <div className="card">
            <div className="panel-title">
              <h3>AI usage today</h3>
              <span className="badge badge-primary">{aiUsedToday}/{aiLimit}</span>
            </div>
            <p className="small muted">
              Each generation, project brief and comparison uses one AI request.
            </p>
            <div className="quota-bar">
              <div
                className="quota-fill"
                style={{ width: `${Math.min(100, Math.round((aiUsedToday / aiLimit) * 100))}%` }}
              />
            </div>
            <div className="xsmall muted mt-1">
              {Math.max(0, aiLimit - aiUsedToday)} requests remaining today
            </div>
          </div>

          <div className="card">
            <div className="panel-title">
              <h3>Your domains</h3>
              <Link href="/profile" className="link small">Edit →</Link>
            </div>
            {domains.length === 0 ? (
              <>
                <p className="small muted">No domains selected yet.</p>
                <Link href="/profile" className="btn btn-outline btn-sm mt-2">
                  Pick domains
                </Link>
              </>
            ) : (
              <div className="domain-tags">
                {domains.map((d) => (
                  <span key={d.id} className="chip chip-static">
                    {d.icon} {d.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="panel-title"><h3>Quick actions</h3></div>
            <div className="stack" style={{ gap: 8 }}>
              <Link href="/explore" className="btn btn-primary btn-block">🧠 Generate ideas with AI</Link>
              <Link href="/shortlist" className="btn btn-block">⭐ Review shortlist</Link>
              <Link href="/profile" className="btn btn-block">⚙️ Profile & settings</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
