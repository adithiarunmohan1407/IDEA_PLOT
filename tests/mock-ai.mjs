// ============================================================
// Mock OpenAI-compatible chat-completions provider.
// Used ONLY for local end-to-end testing of IDEA PLOT's AI
// integration (request shape, auth header, JSON parsing,
// persistence). Not part of the deliverable.
// ============================================================
import http from "node:http";

const EXPECTED_KEY = "mock-key-123";

let genCall = 0;

const fullProject = (over) => ({
  title: "X",
  tagline: "X",
  description: "X",
  problemStatement: "Students lack a practical way to practise this skill with real feedback.",
  proposedSolution: "A full-stack web platform with an analytics dashboard and an evaluation harness that scores user input and stores progress over time.",
  objectives: [
    "Design the data model and core user flow",
    "Implement the scoring/analysis engine",
    "Ship a responsive dashboard with live charts",
    "Validate with a 20-user pilot and report metrics",
  ],
  keyFeatures: [
    "Role-based accounts and onboarding",
    "Core analysis engine with explainable outputs",
    "Live dashboard with trend charts",
    "Exportable PDF/CSV reports",
    "Feedback loop for continuous improvement",
  ],
  techStack: ["Python", "FastAPI", "React", "PostgreSQL"],
  languages: ["Python", "JavaScript"],
  frameworks: ["FastAPI", "React"],
  tools: ["Git", "Docker", "Postman", "Jupyter"],
  implementationApproach:
    "Phase 1 locks the schema and API contracts; phase 2 builds the analysis engine with unit tests; phase 3 adds the dashboard and auth; phase 4 runs the pilot, collects latency/accuracy metrics and hardens error handling.",
  expectedOutcome:
    "A deployed platform handling 100+ pilot sessions with sub-second analysis latency and a written evaluation against a baseline.",
  applications: ["Student productivity", "Campus labs", "Teaching assistants"],
  skills: ["REST API design", "SQL modelling", "Testing", "Data visualization"],
  futureEnhancements: ["Mobile app", "Team workspaces", "Recommendation engine"],
  category: "Web",
  estimatedHours: 360,
  milestones: [
    { week: "Weeks 1-3", title: "Foundations", details: "Schema, API contracts, repo setup, CI." },
    { week: "Weeks 4-7", title: "Core engine", details: "Analysis pipeline with unit tests and fixtures." },
    { week: "Weeks 8-11", title: "Dashboard & auth", details: "UI, roles, live charts, export flows." },
    { week: "Weeks 12-15", title: "Pilot & report", details: "User pilot, metrics, hardening, documentation." },
  ],
  careerRelevance:
    "Shows full-stack delivery, evaluation discipline and product thinking — strong material for backend and product-engineering interviews.",
  tips: "Lock the API contract early and keep the pilot metric sheet ready before you start the dashboard.",
  ...over,
});

// rotating word pools → every call produces genuinely different titles
const ADJ = ["Neural", "Quantum", "Federated", "Adaptive", "Distributed", "Hierarchical", "Autonomous", "Probabilistic", "Cryptic", "Elastic"];
const NOUN = ["Route", "Ledger", "Beacon", "Lattice", "Pipeline", "Mesh", "Vault", "Signal", "Cache", "Matrix"];
const SUFFIX = ["Sentinel", "Analyzer", "Guardian", "Broker", "Observer", "Fabric", "Studio", "Compass", "Forge", "Atlas"];

function freshTitle() {
  const a = ADJ[Math.floor(Math.random() * ADJ.length)];
  const n = NOUN[Math.floor(Math.random() * NOUN.length)];
  const s = SUFFIX[Math.floor(Math.random() * SUFFIX.length)];
  return `${a} ${n} ${s}`;
}

const GENERATE = {
  get projects() {
    genCall += 1;
    return [
      // fixed titles → intentionally returned again on the next call so the
      // app's duplicate detection can be verified (skippedDuplicates > 0)
      fullProject({ title: "Campus Phishing Drill Platform", tagline: "Timed phishing-simulation drills with team scores", category: "Security", languages: ["JavaScript", "Python"], techStack: ["JavaScript", "Python", "FastAPI", "PostgreSQL"] }),
      fullProject({ title: "Secure File Wiper Utility", tagline: "Audit-friendly crypto erase tool for shared lab PCs", category: "Security", languages: ["Python"], techStack: ["Python", "FastAPI", "PostgreSQL"] }),
      fullProject({ title: "Intranet Anomaly Watcher", tagline: "Lightweight IDS dashboard for campus networks", category: "Security", languages: ["Python"], techStack: ["Python", "FastAPI", "React", "PostgreSQL"] }),
      // random titles on every call → proves more ideas can always be generated
      fullProject({ title: freshTitle(), tagline: "Rotating fresh idea used to prove continuous generation", category: "Security", languages: ["Python"], techStack: ["Python", "FastAPI", "React"] }),
      fullProject({ title: freshTitle(), tagline: "Rotating fresh idea used to prove continuous generation", category: "Security", languages: ["TypeScript", "Python"], techStack: ["TypeScript", "Python", "FastAPI"] }),
      fullProject({ title: freshTitle(), tagline: "Rotating fresh idea used to prove continuous generation", category: "Security", languages: ["Python"], techStack: ["Python", "FastAPI", "PostgreSQL"] }),
    ];
  },
};

const EXPAND = {
  proposedSolution:
    "A defence-in-depth platform: a real-time browser extension backed by a FastAPI scoring service, plus a training dashboard that turns results into workshop-ready reports.",
  objectives: [
    "Build a labelled phishing/legit corpus and baseline classifier",
    "Ship real-time URL/content scoring in a Manifest v3 extension",
    "Create timed drills with leaderboards",
    "Run a controlled before/after user study",
  ],
  implementationApproach:
    "Start with blocklist + heuristics, add the classifier once precision is stable, wire the extension to the API with strict latency budgets, then build the drill engine and study harness.",
  expectedOutcome:
    "An installable extension scoring pages in under 300 ms plus a measured 30% improvement in drill accuracy after training.",
  applications: ["Campus security workshops", "Corporate phishing drills", "Security clubs"],
  futureEnhancements: ["Multilingual lures", "Slack/Teams reporting", "Manager analytics"],
  skills: ["Threat modelling", "ML evaluation", "Browser extension APIs", "User studies"],
  frameworks: ["FastAPI", "scikit-learn"],
  tools: ["Git", "Docker", "Jupyter", "Chrome DevTools"],
  category: "Security",
  languages: ["JavaScript", "Python"],
  problemStatement:
    "Students regularly fall for phishing and giveaway scams because no tool gives them immediate, contextual feedback while they browse.",
  fullDescription:
    "This project builds a defence-in-depth awareness platform. The first module is a browser extension that inspects URLs and page content in real time, combining a curated blocklist, WHOIS age checks, homoglyph detection and a lightweight logistic-regression classifier trained on labelled phishing samples. The second module is a training dashboard where students complete timed identification drills; results feed an anonymised aggregate report that the campus security team can use for workshops. The team evaluates detection precision/recall on public corpora, measures extension latency overhead, and runs a controlled user study comparing click-through on simulated lures before and after training.",
  keyFeatures: [
    "Real-time URL and content heuristics",
    "Homoglyph and lookalike domain detection",
    "Timed phishing identification drills",
    "Team leaderboards and streaks",
    "Anonymised workshop reports",
    "Precision/recall evaluation harness",
  ],
  milestones: [
    { week: "Weeks 1-3", title: "Threat model & corpus", details: "Define attack scenarios, assemble labelled phishing/legit dataset." },
    { week: "Weeks 4-7", title: "Scoring engine", details: "Heuristics + classifier, offline evaluation against baselines." },
    { week: "Weeks 8-11", title: "Extension & drills", details: "Manifest v3 extension, drill engine, leaderboard API." },
    { week: "Weeks 12-15", title: "Study & report", details: "Controlled user study, tuning, final documentation." },
  ],
  careerRelevance:
    "Demonstrates applied security engineering, ML evaluation and product UX — a strong story for SOC, security engineering and full-stack roles.",
  tips: "Start with the blocklist and heuristics before the ML model; measure latency on every commit because users disable slow extensions.",
  techStack: [
    { name: "JavaScript", purpose: "Manifest v3 extension background worker and popup UI" },
    { name: "Python", purpose: "Training pipeline for the URL classifier" },
    { name: "PostgreSQL", purpose: "Drill results, blocklist versioning, aggregate reports" },
  ],
};

const COMPARE = {
  summary:
    "Both projects are solid final-year choices, but they reward different goals: one is a deeper security-engineering build, the other a faster full-stack product with visible UX.",
  criteria: [
    { criterion: "Difficulty", winner: "Smart Hostel Mess Menu Analyzer", analysis: "OCR plus nutrition estimation makes it the steeper climb." },
    { criterion: "Core Technologies", winner: "", analysis: "Mess analyzer spans Python, React and PostgreSQL; the trainer leans on Next.js and WebSockets." },
    { criterion: "Learning Value", winner: "Smart Hostel Mess Menu Analyzer", analysis: "Touches NLP, data modelling and visualization in one build." },
    { criterion: "Deployment Effort", winner: "Password Strength Drill Trainer", analysis: "WebSocket state and auth add operational complexity." },
    { criterion: "Resume Impact", winner: "", analysis: "Both read well; impact depends on evaluation quality and documentation." },
    { criterion: "Best For Whom", winner: "Smart Hostel Mess Menu Analyzer", analysis: "Better for students who enjoy data-heavy demos and charts." },
  ],
  recommendation:
    "Choose the mess menu analyzer for a data-heavy demo; choose the drill trainer if you prefer shipping a polished interactive product quickly.",
  bestFor: {
    project: "Smart Hostel Mess Menu Analyzer",
    reason: "It offers the best mix of novelty, technical depth and interview storytelling for most students.",
  },
};

const server = http.createServer((req, res) => {
  if (req.method !== "POST" || !req.url?.includes("/chat/completions")) {
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not found" }));
    return;
  }

  // Strict auth check — proves the app sends the key server-side.
  if (req.headers.authorization !== `Bearer ${EXPECTED_KEY}`) {
    res.writeHead(401, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: { message: "Invalid API key (mock)" } }));
    return;
  }

  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    let payload = {};
    try {
      const data = JSON.parse(body);
      const sys = data.messages?.find((m) => m.role === "system")?.content || "";
      const usr = data.messages?.find((m) => m.role === "user")?.content || "";
      let content;
      let raw = false;

      if (/intent judge/i.test(sys)) {
        // Stage-3 judge: strict related/not-related verdict
        const related = /project|capstone|final year|roadmap|stack|domain|difficulty|idea|hackathon|thesis|compare|roadmap|skills|course/i.test(usr);
        content = JSON.stringify({ related });
        raw = true;
      } else if (/IDEA PLOT assistant/i.test(sys)) {
        // Restricted assistant reply: plain text (never JSON)
        content = "For that domain I'd shortlist three directions: a detection-focused build, a full-stack dashboard product, and a data-heavy analytics tool. Pick based on the skills you want to prove — I can compare them or sketch a week-by-week roadmap next.";
        raw = true;
      } else if (/project-idea engine/i.test(sys)) {
        // generation (getter returns fresh counter titles per call)
        content = JSON.stringify({ projects: GENERATE.projects });
        raw = true;
      } else if (/Compare these projects|Compare the given|comparison engine/i.test(sys + usr)) {
        content = JSON.stringify({ comparison: COMPARE });
        raw = true;
      } else if (/project-detail engine|problemStatement/.test(sys)) {
        content = JSON.stringify(EXPAND);
        raw = true;
      } else {
        // default: treat as generation
        content = JSON.stringify({ projects: GENERATE.projects });
        raw = true;
      }
      if (!data.model) {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: { message: "model missing" } }));
        return;
      }
      payload = content;
    } catch {
      res.writeHead(400, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { message: "bad json" } }));
      return;
    }

    res.writeHead(200, { "content-type": "application/json" });
    res.end(
      JSON.stringify({
        id: "mock-completion",
        object: "chat.completion",
        choices: [
          { index: 0, message: { role: "assistant", content: payload }, finish_reason: "stop" },
        ],
      })
    );
  });
});

server.listen(8787, "127.0.0.1", () => {
  console.log("Mock AI provider listening on http://127.0.0.1:8787/v1");
});
