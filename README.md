# IDEA PLOT

**AI-powered final-year project idea discovery for engineering students.**

IDEA PLOT helps engineering students find, build and shortlist the right final-year project.
Set your course and academic domains, generate tailored project ideas with AI, read full
project briefs, save favourites and compare finalists — from any device, with everything
synced through a central PostgreSQL database.

---

## Features

| Area | What you get |
| --- | --- |
| 🎓 **Course-specific collections** | Each course unlocks its own collection of academic domains — picking a course shows only its domains, and switching courses swaps the collection and hides stale picks. |
| 🧠 **AI generation** | Generate 3–10 distinct full project briefs per batch (capped by `AI_BATCH_SIZE`) from your course, domain, difficulty and keywords — via your own AI API key (server-side only). Duplicate titles and near-duplicates are detected and skipped. |
| 📖 **Full project briefs** | Every idea carries a complete plan: problem statement, proposed solution, objectives, key features, implementation approach, expected outcome, real-world applications, skills, frameworks, tools, a week-by-week roadmap, future enhancements, career relevance and tips. Cached after first generation. |
| 🎚️ **Three difficulty levels** | Easy, Medium and Hard projects across every domain, with matching filter chips and badges. |
| ⚖️ **AI comparison** | Select 2–3 shortlisted projects and get an honest side-by-side comparison across six criteria (difficulty, core technologies, learning value, deployment effort, resume impact, best for whom) with a final recommendation. |
| 🤖 **Restricted assistant** | A project-only helper that answers ideas, stacks, difficulty, comparisons and roadmap questions — anything else is refused server-side with the exact message `Sorry, I can't process this like that.` |
| 🔍 **Search, filters & pagination** | Search titles/features/stacks; filter by domain, difficulty, technology, language, category, source and "my library"; page through results. |
| ⭐ **Shortlist & save** | Bookmark ideas, build a shortlist, and save whole AI recommendation sets with their full context — synced across all your devices. |
| 🔐 **Real accounts** | Register / log in / log out with bcrypt-hashed passwords and database-backed sessions in HTTP-only cookies. |
| 📱 **Cross-device sync** | Profile, course, domains, preferences, saved ideas, shortlist and recommendations all live in PostgreSQL — log in anywhere and everything is there. |
| 🎨 **Premium UI** | Dark gradient design system, animated hero, scroll reveals, page transitions, skeletons, toasts, fully responsive down to mobile — pure CSS, no image files. |
| 🛡️ **Security** | Server-side AI proxy (the API key never reaches the browser), HMAC-signed session tokens, partitioned cookies, CSRF origin checks, login brute-force throttle, per-user daily AI quota. |
| 🛡️ **Admin console** | Admins can add new domains directly into a course's collection from `/admin`. |

## Tech stack

- **Frontend & backend:** Next.js 15 (App Router) — pages + API route handlers in one deployable app
- **Database:** PostgreSQL (Neon in production)
- **ORM:** Prisma (schema, migrations, typed client)
- **Auth:** custom email/password — bcryptjs + DB sessions + HTTP-only cookies
- **AI:** any OpenAI-compatible chat-completions API (OpenAI default; OpenRouter / Groq / DeepSeek supported via `AI_BASE_URL`)
- **Hosting:** Vercel · **Version control:** GitHub

---

# 1. Local setup

### 1.1 Required software

| Software | Get it | Notes |
| --- | --- | --- |
| **Node.js LTS** (≥ 18.18) | [nodejs.org](https://nodejs.org) | Includes `npm`. Verify: `node -v` |
| **Git** | [git-scm.com/downloads](https://git-scm.com/downloads) | Needed later for GitHub |
| **A PostgreSQL database** | Free at [neon.tech](https://neon.tech) (recommended) | Create a project, keep the connection string |

### 1.2 Open the project and install dependencies

```bash
cd "IDEA PLOT FINAL"          # or the path where you saved the folder
npm install
```

`npm install` also runs `prisma generate` automatically (via `postinstall`).

### 1.3 Create your `.env` file

```bash
cp .env.example .env          # macOS/Linux
copy .env.example .env        # Windows PowerShell
```

Open `.env` in VS Code and fill in **only these two required values**:

```bash
# 1. Your database connection string (from Neon → Connection details)
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?schema=public&sslmode=require"

# 2. A long random secret for signing login sessions — generate one with:
#    node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
AUTH_SECRET="paste-the-generated-here"
```

And your **AI API key** (optional but recommended — without it the app runs fine and AI
buttons show an honest "AI unavailable" message):

```bash
AI_API_KEY="your-ai-api-key-here"          # from platform.openai.com (or other provider)
AI_BASE_URL="https://api.openai.com/v1"    # default — change only for other providers
AI_MODEL="gpt-4o-mini"                     # default
```

> **Security:** `.env` is your private file. `.gitignore` already excludes it — it can
> never be pushed to GitHub. Never paste these values into any source file.

### 1.4 Create the database tables and seed content

```bash
npx prisma migrate deploy    # creates all tables
npm run db:seed              # seeds 10 courses, 107 domains, 12 full project briefs
```

### 1.5 Start the application

```bash
npm run dev
```

Open **http://localhost:3000** in your browser.

### 1.6 Test registration and login

1. Click **Create your account** → fill the form → you land on the 3-step onboarding
   (course → domains → defaults) → **Save & explore ideas**.
2. You are on `/explore` with your course's domains.
3. Click **Logout** in the navbar, then **Log in** with the same email/password →
   you are back on the dashboard with the same data.
4. Optional production check: `npm run build && npm start`, then repeat steps 1–3.

---

# 2. Environment variables

| Variable | Purpose | Local `.env` | Vercel → Settings → Environment Variables |
| --- | --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (Prisma) | ✅ required | ✅ required (production) |
| `AUTH_SECRET` | Signs login session tokens (≥ 16 chars) | ✅ required | ✅ required |
| `AI_API_KEY` | Server-side AI key — **never sent to the browser** | recommended | recommended |
| `AI_BASE_URL` | OpenAI-compatible API base URL | optional (default shown in `.env.example`) | optional |
| `AI_MODEL` | Model name | optional (`gpt-4o-mini`) | optional |
| `AI_DAILY_LIMIT` | Max AI requests per user per day | optional (`60`) | optional |
| `AI_BATCH_SIZE` | Max ideas per generation batch (3–10) | optional (`6`) | optional |
| `ADMIN_EMAILS` | Comma-separated emails that get admin access | optional (empty) | optional |
| `APP_ORIGIN` | Public URL(s) if you run behind a proxy that rewrites Host | optional | optional |

**Where credentials live:** only in server environment variables. They never appear in
HTML, JavaScript, API responses, logs, the dashboard, or the database. There is no
UI or endpoint — for any user or admin — to view or change them. Only you, the deploy
owner, manage them in `.env` (local) or Vercel (production).

---

# 3. GitHub setup

### 3.1 Create the repository

1. Sign in at [github.com](https://github.com) → **+** → **New repository**
2. Repository name: `idea-plot-final` (no spaces)
3. Select **Private** (recommended) → **Create repository**

### 3.2 Upload the folder (exact commands)

Open a terminal in the `IDEA PLOT FINAL` folder (VS Code: Terminal → New Terminal):

```bash
git init
git add .
git commit -m "IDEA PLOT: complete full-stack application"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/idea-plot-final.git
git push -u origin main
```

(Replace `YOUR-USERNAME` with your GitHub username. GitHub will ask for your
credentials — use a Personal Access Token if you have 2FA enabled.)

### 3.3 Verify secrets are excluded

Before and after pushing, run:

```bash
git status
```

`.env`, `node_modules/`, `.next/` must **never** appear in the list. To double-check
what was uploaded:

```bash
git ls-files | grep -E "^\.env$" && echo "STOP: .env was committed!" || echo "OK: .env not in git"
```

Expected output: `OK: .env not in git`.

> Deeper walkthrough with screenshots-level detail: [`docs/GITHUB.md`](docs/GITHUB.md).

---

# 4. Vercel deployment

### 4.1 Connect GitHub

1. Go to [vercel.com](https://vercel.com) → **Sign up with GitHub**
2. Click **Add New… → Project**

### 4.2 Import the repository

1. Find `idea-plot-final` in the list → **Import**
2. Vercel auto-detects **Next.js** — do not change the framework preset

### 4.3 Configure environment variables

Before deploying, open **Environment Variables** (on the import screen, or later in
Project → Settings → Environment Variables) and add, for **Production, Preview and
Development**:

| Name | Value |
| --- | --- |
| `DATABASE_URL` | your Neon connection string (use the **pooled** connection string) |
| `AUTH_SECRET` | a fresh long random hex string |
| `AI_API_KEY` | your AI provider key |
| `AI_BASE_URL` | `https://api.openai.com/v1` (or your provider's) |
| `AI_MODEL` | `gpt-4o-mini` (or your model) |

Optional: `AI_DAILY_LIMIT`, `AI_BATCH_SIZE`, `ADMIN_EMAILS`, `APP_ORIGIN`.

> `vercel.json` already runs `prisma generate && prisma migrate deploy && next build`
> on every deploy, so **migrations apply automatically** — no manual database step.

### 4.4 Production database (Neon)

1. In Neon: create a project → copy the **pooled** connection string
2. Paste it as `DATABASE_URL` in Vercel (step 4.3)
3. Locally it was already seeded; for the **live** database run the seed **once**:
   either temporarily set `DATABASE_URL` in your local `.env` to the Neon string and
   run `npm run db:seed`, or use any Postgres client against Neon with
   `prisma/seed.js` logic. (First deploy's `migrate deploy` creates the empty tables.)

### 4.5 Deploy

Click **Deploy** and wait for the build to finish (green ✓).

### 4.6 Verify the live application

1. Open the URL Vercel gives you (e.g. `https://idea-plot-final.vercel.app`)
2. Landing page loads → **Create an account** → onboarding → dashboard
3. Log out → log back in → your data is there
4. Generate an idea (requires `AI_API_KEY`) and shortlist it

> Deeper 17-step walkthrough: [`docs/VERCEL.md`](docs/VERCEL.md).

---

# 5. Project structure

```
IDEA PLOT FINAL/
├── prisma/
│   ├── schema.prisma          # database schema (users, courses, domains, projects…)
│   ├── migrations/            # committed SQL migrations (auto-applied on Vercel)
│   └── seed.js                # 10 courses · 107 domains · 12 full project briefs
├── src/
│   ├── app/                   # pages (App Router) + API route handlers
│   │   ├── api/               # REST endpoints: auth, catalog, projects, generate,
│   │   │                      #   shortlist, saved, recommendations, assistant, admin
│   │   ├── dashboard/ explore/ ideas/ shortlist/ profile/ …
│   │   └── globals.css app.css landing.css   # design system · app UI · landing
│   ├── components/            # Navbar, Footer, ProjectCard, Toast, …
│   └── lib/                   # auth, prisma client, AI proxy, validation, gate
├── docs/                      # in-app guides (served at /docs/*)
├── tests/                     # e2e + AI-flow suites + local mock AI provider
├── .env.example               # placeholder template — copy to .env
├── vercel.json                # Vercel build: prisma + next build
└── package.json
```

---

# 6. Testing

Two automated suites (details and results: [`docs/TESTING.md`](docs/TESTING.md)):

```bash
# End-to-end suite — run WITHOUT an AI key (tests honest error paths)
cd tests && node e2e.mjs          # → 160/160

# AI suite — start the local mock provider first, point .env at it:
node tests/mock-ai.mjs &          # terminal A (listens on 127.0.0.1:8787)
# .env → AI_API_KEY="mock-key-123"
#        AI_BASE_URL="http://127.0.0.1:8787/v1"
cd tests && node ai-flow.mjs      # → 41/41
```

The mock provider is **test-only infrastructure** (a local stand-in with the same
OpenAI-compatible contract); production always calls the real provider configured in
`AI_BASE_URL` + `AI_API_KEY`.

---

# 7. Documentation

| Guide | Contents |
| --- | --- |
| [`docs/ENVIRONMENT.md`](docs/ENVIRONMENT.md) | Every environment variable: purpose, where to get it, where to paste it (local + Vercel) |
| [`docs/GITHUB.md`](docs/GITHUB.md) | Exact Git commands to push this folder to GitHub |
| [`docs/VERCEL.md`](docs/VERCEL.md) | Beginner-friendly 17-step deployment tutorial |
| [`docs/TESTING.md`](docs/TESTING.md) | Testing report: what was tested, how, and results |
