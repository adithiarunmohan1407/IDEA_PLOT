import fs from "node:fs";
import path from "node:path";
import { renderMarkdown } from "@/lib/markdown";

export const dynamic = "force-dynamic";

// Whitelisted docs so nothing outside the repo's doc files can be read.
const SLUGS = {
  readme: { file: "README.md", title: "README" },
  environment: { file: "docs/ENVIRONMENT.md", title: "API key & environment setup" },
  github: { file: "docs/GITHUB.md", title: "GitHub deployment guide" },
  vercel: { file: "docs/VERCEL.md", title: "Vercel deployment tutorial" },
  testing: { file: "docs/TESTING.md", title: "Functionality testing report" },
};

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const doc = SLUGS[slug];
  return { title: doc ? doc.title : "Documentation" };
}

export default async function DocPage({ params }) {
  const { slug } = await params;
  const doc = SLUGS[slug];

  if (!doc) {
    return (
      <div className="center-page">
        <div>
          <div className="code">404</div>
          <h1 style={{ marginTop: 14 }}>Document not found</h1>
        </div>
      </div>
    );
  }

  let md = "";
  try {
    md = fs.readFileSync(path.join(process.cwd(), doc.file), "utf8");
  } catch {
    md = `# ${doc.title}\n\nThis document is included in the project repository root (\`${doc.file}\`).`;
  }

  return (
    <div className="container-narrow" style={{ padding: "44px 0 80px" }}>
      <div className="card" style={{ padding: "clamp(22px, 4vw, 44px)" }}>
        <article className="prose-card">{renderMarkdown(md)}</article>
      </div>
    </div>
  );
}
