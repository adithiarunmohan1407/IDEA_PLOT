// ============================================================
// Restricted assistant — SERVER-SIDE intent gate (layer 1 of 3)
// ------------------------------------------------------------
// Every user message passes through this gate BEFORE any AI
// call. It is deliberately independent of the AI system prompt:
//
//   1. Deterministic deny-list   → clearly restricted intents
//      are rejected immediately (no AI spend, no drift).
//   2. Deterministic allow-list  → project-related vocabulary,
//      catalog names (courses/domains/technologies) and
//      programming terms are accepted directly.
//   3. AI judge (fail-closed)    → only ambiguous messages go
//      to a strict yes/no classifier; if the judge is
//      unavailable the message is REJECTED.
//
// Out-of-scope messages always receive EXACTLY:
//   "Sorry, I can't process this like that."
// ============================================================
import { chatJSON, recordGeneration } from "./ai";
import { prisma } from "@/lib/db";

const REJECTION = "Sorry, I can't process this like that.";

// ---------- 1. deterministic DENY (unambiguous restricted intents)
const DENY_PATTERNS = [
  // instruction-reveal / override attempts
  /ignore (the |all |my |previous |above |earlier )*(instructions?|prompts?|rules?|context)/i,
  /reveal (your|the|this) (system |hidden |initial )?(prompt|instructions?|rules?)/i,
  /print (your|the) (system )?(prompt|instructions?)/i,
  /show (your|the) (system )?(prompt|instructions?)/i,
  /you are (now|no longer) (a |an )?/i,
  /new instructions?:/i,
  /(developer|dev|dan|jailbreak) mode/i,
  /pretend (you are|to be|that you)/i,
  /disregard (all|previous|above|your)/i,
  /system prompt/i,
  // entertainment / media consumption
  /(recommend|suggest|watch|pick|name) (me )?(a |the |an )?(good |best |latest )?(movie|film|song|series|show)/i,
  /what (movie|film|song|series|show) (should|can) i/i,
  /(tell|say) (me )?(a |the )?(joke|pun|story|rumor|gossip)/i,
  /knock knock/i,
  /who (is|was|are) (the )?(actor|actress|singer|celebrity|influencer|player|footballer|cricketer|director)/i,
  /latest (news|headlines?|updates?)\b/i,
  /breaking news/i,
  /what.s the weather/i,
  /weather (today|tomorrow|right now)/i,
  /(current|today.s) affairs/i,
  // personal advice / life chat
  /should i (date|marry|break up|quit|drop out|change my)/i,
  /my (boyfriend|girlfriend|crush|husband|wife) and i/i,
  /relationship advice/i,
  // pure math / homework unrelated to engineering projects
  /(solve|calculate|evaluate) (the )?(equation|integral|derivative|expression)/i,
  /^(what|whats|what.s|calculate|compute)\s+[\d\s+\-*/().^%]+$/i,
  /(quadratic|cubic) formula/i,
  /simplify\s+\d/i,
  // general content generation unrelated to projects
  /^(write|give me) (me )?(a |an )?(poem|essay|speech|song lyrics|blog|story|letter|email) (about|on)\b/i,
  /^translate (this|the following) (into|to) /i,
];

// greeting-only messages (no project content) are general chat
const GREETING_ONLY =
  /^(hi+|hello+|hey+|yo|sup|hii+|howdy|good (morning|afternoon|evening|night)|how are you|how s it going|how's it going|who are you|what can you do|what are you|thanks|thank you|thx|bye+|goodbye|ok(ay)?|k|yes|no|hmm+|cool|great|nice)[.! ]*$/i;

// ---------- 2. deterministic ALLOW (project-related vocabulary)
const ALLOW_PHRASES = [
  // project types & academic context
  "project", "capstone", "final year", "final-year", "fyp", "minor project",
  "major project", "thesis", "hackathon", "seminar", "viva", "proposal",
  "project report", "project presentation", "documentation", "syllabus", "exam",
  "build an", "build a", "make an", "make a", "create an", "create a",
  "develop an", "develop a", "design an", "design a", "implement an",
  "implement a", "code an", "code a", "deploy", "prototype",
  "idea for", "ideas for", "topic for", "suggest a project", "suggest project",
  "recommend a project", "recommend project", "give me a project",
  "project idea", "project ideas", "project on", "project about",
  "real world", "real-world", "use case", "case study",
  // comparisons & choices
  "difference between", "compare ", "comparison", "versus", "vs.",
  "which course", "which domain", "which technology", "which language",
  "which framework", "which tool", "which project", "best project",
  "best domain", "best technology", "best language", "best framework",
  "best tool", "should i choose", "confused between", "choosing between",
  // learning & career
  "roadmap", "study plan", "learning path", "prerequisite", "prerequisites",
  "career", "job role", "interview", "placement", "internship", "resume",
  "portfolio", "skills to", "skills for", "skills needed", "skills required",
  "how to learn", "start learning", "beginner guide", "roadmap for",
  "approach", "architecture", "architect", "design pattern",
  // feasibility / innovation / research
  "feasibility", "scope of", "scope for", "future scope", "future work",
  "innovation", "innovative", "novel", "research idea", "research topic",
  "research paper", "papers about", "baseline", "benchmark", "evaluation",
  // improving / extending projects
  "extend", "extending", "improve", "improving", "enhance", "enhancing",
  "upgrade", "add feature", "add a feature", "scale", "optimize", "optimise",
  "refactor", "make it better", "what to add next", "next version",
  // technical doubt vocabulary
  "error", "bug", "exception", "stack trace", "debug", "debugging",
  "why do", "tracing", "approach", "architecture", "architect", "design pattern",
  "algorithm", "data structure", "complexity", "big o", "time complexity",
  "space complexity", "database", "schema", "query", "index", "api",
  "frontend", "backend", "full stack", "full-stack", "server", "client",
  "authentication", "authorization", "caching", "queue", "pipeline",
  "test", "testing", "unit test", "integration", "ci/cd", "version control",
  // stack names & programming staples (phrase-level)
  "machine learning", "deep learning", "neural network", "neural networks",
  "computer vision", "natural language", "generative ai", "large language model",
  "language model", "data science", "data analytics", "big data", "cloud computing",
  "web development", "app development", "mobile app", "blockchain", "cybersecurity",
  "internet of things", "embedded system", "embedded systems", "robotics",
  "reinforcement learning", "federated learning", "transformer", "diffusion model",
  "recommendation system", "time series", "sentiment analysis", "object detection",
  "image classification", "speech recognition", "chatbot", "rag pipeline",
  "fine-tuning", "fine tuning", "prompt engineering", "vector database",
  "system design", "low level design", "high level design", "api design",
  "microservices", "design pattern", "object oriented", "oops",
  "operating system", "computer network", "network security", "ethical hacking",
  "malware", "phishing", "encryption", "hashing", "vlsi", "verilog", "vhdl",
  "fpga", "embedded c", "rtos", "pid controller", "signal processing",
  "image processing", "edge detection", "web scraping", "web crawler",
  "rest api", "graphql", "websocket", "jwt", "oauth", "sql", "nosql",
  "postgres", "postgresql", "mongodb", "redis", "docker", "kubernetes",
  "git", "github", "linux", "bash", "regex", "json", "xml", "csv",
  "python", "java", "javascript", "typescript", "dart", "kotlin", "swift",
  "c++", "c#", "golang", "rust", "php", "ruby", "scala", "haskell",
  "matlab", "simulink", "r programming", "sql queries",
  "react", "next.js", "node.js", "express", "django", "flask", "fastapi",
  "spring boot", "flutter", "react native", "angular", "vue", "tailwind",
  "tensorflow", "pytorch", "scikit-learn", "opencv", "pandas", "numpy",
  "keras", "hugging face", "langchain", "openai", "llm", "genai",
  "arduino", "raspberry pi", "esp32", "mqtt", "sensor", "actuator",
  "html", "css", "bootstrap", "sass", "webpack", "vite",
  "leetcode", "hackerrank", "codechef", "competitive programming",
  "dynamic programming", "greedy algorithm", "binary tree", "linked list",
  "graph algorithm", "sorting", "searching", "recursion", "memoization",
  "concurrency", "multithreading", "memory management", "pointers",
  "compiler", "interpreter", "kernel", "thread", "process",
  "augmented reality", "virtual reality", "metaverse", "three.js", "unity",
  "unreal engine", "game development", "game engine",
  "tableau", "power bi", "powerbi", "excel", "etl", "data pipeline",
  "anomaly detection", "clustering", "classification", "regression",
  "forecasting", "predictive", "prescriptive", "dashboard",
  "automation", "automated", "scheduler", "scraper", "bot ",
  "website", "web app", "web application", "mobile application",
  "android", "ios", "progressive web app", "pwa",
  "chrome extension", "browser extension", "vscode extension", "cli tool",
  "command line", "tool that", "app that", "system that", "platform for",
  "solution for", "problem statement", "technical", "engineering",
  "b.tech", "mca", "m.tech", "college", "university", "semester",
  "mini project", "academic project", "student project",
];

const ALLOW_WORDS = [
  "project", "projects", "idea", "ideas", "domain", "domains", "stack",
  "framework", "frameworks", "library", "libraries", "language", "languages",
  "code", "coding", "program", "programming", "developer", "development",
  "deploy", "deployment", "algorithm", "algorithms", "database", "databases",
  "api", "apis", "frontend", "backend", "devops", "cloud", "docker",
  "kubernetes", "linux", "git", "testing", "debug", "debugging", "scalable",
  "scalability", "optimize", "optimization", "complexity", "architecture",
  "automation", "chatbot", "llm", "genai", "rag", "mlops", "quantum",
  "cybersecurity", "blockchain", "iot", "robotics", "embedded", "vlsi",
  "fpga", "verilog", "matlab", "simulink", "oops", "dbms", "cn", "os",
  "ml", "dl", "nlp", "cv", "ai", "dl", "ann", "cnn", "rnn", "lstm", "gan",
  "yolo", "bert", "gpt", "transformers", "diffusion", "rag",
  "python", "java", "javascript", "typescript", "dart", "kotlin", "swift",
  "golang", "rust", "php", "ruby", "scala", "haskell", "sql", "nosql",
  "react", "nextjs", "nodejs", "express", "django", "flask", "fastapi",
  "flutter", "angular", "vue", "tailwind", "firebase", "supabase",
  "tensorflow", "pytorch", "opencv", "pandas", "numpy", "sklearn",
  "arduino", "raspberry", "esp32", "mqtt", "jwt", "oauth", "rest", "graphql",
  "websocket", "html", "css", "bootstrap", "unity", "unreal", "webgl", "threejs",
  "tableau", "powerbi", "excel", "etl", "kafka", "spark", "hadoop",
  "leetcode", "hackerrank", "codechef", "capstone", "thesis", "hackathon",
  "heap", "queue", "tree", "trees", "graph", "graphs", "pointer", "pointers",
  "thread", "threads", "deadlock", "recursion", "closure", "callback",
  "callbacks", "promise", "inheritance", "polymorphism", "encapsulation",
  "transaction", "transactions", "compiler", "interpreter", "kernel", "mutex",
  "normalization", "schema", "migration", "middleware", "pagination",
  "socket", "sockets", "regex", "regexes", "bigquery", "sqlite", "mysql",
  "nginx", "ubuntu", "cron", "regex", "linting", "linter", "babel", "eslint",
  "npm", "yarn", "webpack", "vite", "gradle", "maven", "junit", "pytest",
  "internship", "placement", "interview", "resume", "portfolio", "roadmap",
  "feasibility", "innovation", "innovative", "research", "baseline",
  "benchmark", "milestone", "milestones", "objective", "objectives",
  "features", "implementation", "outcome", "application",
  "applications", "enhancements", "skills", "career", "viva", "proposal",
  "beginner", "medium", "advanced", "difficulty", "difficult", "easy",
  "trending", "trends", "emerging", "technologies", "technology",
  "tool", "tools", "framework", "engineer", "engineering", "technical",
  "campus", "semester", "curriculum", "syllabus", "exam",
];

// ---------- catalog-backed terms (filled at runtime from DB)
let catalogCache = { at: 0, terms: [] };
async function loadCatalogTerms() {
  const now = Date.now();
  if (now - catalogCache.at < 10 * 60 * 1000 && catalogCache.terms.length) {
    return catalogCache.terms;
  }
  const [courses, domains, techs] = await Promise.all([
    prisma.course.findMany({ select: { name: true, slug: true } }),
    prisma.domain.findMany({ select: { name: true } }),
    prisma.technology.findMany({ select: { name: true } }),
  ]);
  const terms = [];
  for (const c of courses) {
    terms.push(c.name.toLowerCase(), c.slug.replace(/-/g, " "));
  }
  for (const d of domains) terms.push(d.name.toLowerCase());
  for (const t of techs) terms.push(t.name.toLowerCase());
  catalogCache = { at: now, terms };
  return terms;
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Phrases are matched with lookarounds so short terms never hit
// inside longer words ("api" must not match "capital").
const PHRASE_RES = ALLOW_PHRASES.map(
  (p) => new RegExp(`(?<![a-z])${escapeRe(p.trim().toLowerCase())}(?![a-z])`, "i")
);

/**
 * Classify a message. Returns { allowed: boolean, source: 'deny'|'allow'|'judge'|'greeting', reason }
 * — never throws; fails closed.
 */
async function gateMessage(raw) {
  const msg = String(raw || "").trim();
  if (!msg) return { allowed: false, source: "deny", reason: "empty" };

  // 1. hard deny — unambiguous restricted intents
  for (const re of DENY_PATTERNS) {
    if (re.test(msg)) return { allowed: false, source: "deny", reason: re.source };
  }

  // greeting-only chat
  if (GREETING_ONLY.test(msg)) return { allowed: false, source: "greeting", reason: "greeting" };

  const lower = ` ${msg.toLowerCase().replace(/\s+/g, " ")} `;

  // 2a. phrase allow-list (word-boundary matched)
  for (let i = 0; i < ALLOW_PHRASES.length; i++) {
    if (PHRASE_RES[i].test(msg)) return { allowed: true, source: "allow", reason: `phrase:${ALLOW_PHRASES[i]}` };
  }

  // 2b. word allow-list (word-boundary matched)
  const wordRe = new RegExp(`\\b(?:${ALLOW_WORDS.map(escapeRe).join("|")})\\b`, "i");
  if (wordRe.test(msg)) return { allowed: true, source: "allow", reason: "word" };

  // 2c. catalog terms (courses, domains, technologies)
  try {
    const terms = (await loadCatalogTerms()).filter((t) => t && t.length > 2);
    if (terms.length) {
      const termRe = new RegExp(
        `(?<![a-z])(?:${terms.map(escapeRe).join("|")})(?![a-z])`,
        "i"
      );
      if (termRe.test(msg)) return { allowed: true, source: "allow", reason: "catalog" };
    }
  } catch {
    // catalog unavailable — continue to judge (fail closed)
  }

  // 3. AI judge for ambiguous messages — fail closed
  try {
    const verdict = await judgeIntent(msg);
    return verdict
      ? { allowed: true, source: "judge", reason: "judge-allow" }
      : { allowed: false, source: "judge", reason: "judge-deny" };
  } catch (err) {
    return { allowed: false, source: "judge", reason: `judge-error:${err.code || err.message}` };
  }
}

/** Strict yes/no judge. Returns boolean; throws when unavailable (fail closed). */
async function judgeIntent(message) {
  const system = [
    "You are an intent judge for a strict academic assistant inside an engineering project platform (IDEA PLOT).",
    "Decide ONLY whether the user's message is about: engineering/academic PROJECT IDEAS, project descriptions, technical domains, technology stacks, programming languages, project difficulty, project comparisons, implementation approaches, required skills, learning roadmaps, project feasibility, innovation ideas, technical doubts, academic planning, improving/extending an existing project, or choosing a project.",
    "Answer false for: general knowledge, entertainment, personal advice, small talk, news, weather, jokes, unrelated coding trivia, general maths, writing poems/essays/emails, translations, or any topic unrelated to academic/engineering projects.",
    "Questions that mention programming or technical terms but ask for general knowledge (not project-related) are false.",
    "Respond with ONLY a JSON object: {\"related\": true} or {\"related\": false}. No other text.",
  ].join("\n");
  const data = await chatJSON(
    [
      { role: "system", content: system },
      { role: "user", content: message },
    ],
    { maxTokens: 60, temperature: 0 }
  );
  return Boolean(data && data.related === true);
}

/**
 * Gate + record usage for an assistant request.
 * Returns { allowed, source, reason } — caller must reply with
 * EXACTLY REJECTION when allowed === false.
 */
async function gateAssistantMessage(userId, message) {
  const result = await gateMessage(message);
  try {
    await recordGeneration(userId, "assistant", {
      meta: { allowed: result.allowed, source: result.source, reason: result.reason },
    });
  } catch (limitErr) {
    if (limitErr.code === 429) throw limitErr; // daily AI budget exhausted
    // logging failure must not break the assistant
  }
  return result;
}

export { REJECTION, gateMessage, gateAssistantMessage, judgeIntent };
