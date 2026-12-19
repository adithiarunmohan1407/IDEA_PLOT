# IDEA PLOT — complete deployment tutorial (folder → live website)

This tutorial assumes **zero backend experience**. Follow the 17 steps **in order**.
Every command, file name and click location is spelled out. When you finish, IDEA PLOT
will be a live website anyone can open.

> **What you will need:** the `IDEA PLOT FINAL` folder, a computer with internet,
> a GitHub account (free), a Vercel account (free), a Neon account (free) and an
> AI provider account.

---

# STEP 1 — Download the IDEA PLOT FINAL folder

1. Get the `IDEA PLOT FINAL` folder onto your computer (download / copy it).
2. Put it somewhere easy to find, e.g. **Downloads** or your home folder.
3. Open it and confirm it contains `package.json`, `prisma/`, `src/`, `docs/`,
   `.env.example` and `vercel.json` **directly at the top level** (not nested inside
   another folder).

The folder name can contain spaces — keep it as `IDEA PLOT FINAL`.

---

# STEP 2 — Install the required software and dependencies

### 2.1 Node.js (includes npm)

1. Download the **LTS** version from [nodejs.org](https://nodejs.org).
2. Run the installer (Next click-through defaults are fine).
3. Verify in a terminal:

```bash
node --version    # e.g. v20.20.2  (18.18 or newer is required)
npm --version     # e.g. 10.8.2
```

### 2.2 Git

Download from [git-scm.com/downloads](https://git-scm.com/downloads) if
`git --version` fails (needed for step 12).

### 2.3 Install the project dependencies

In the terminal:

```bash
cd "IDEA PLOT FINAL"          # adjust the path to where you saved it
npm install
```

Wait until it finishes (1–3 minutes). This downloads Next.js, Prisma, React and the
rest into a local `node_modules/` folder. You only run this once (plus once after
every `git clone` on a new machine).

---

# STEP 3 — Open the project locally

Any code editor works; [Visual Studio Code](https://code.visualstudio.com) is the
easiest:

1. Open VS Code → **File → Open Folder…** → select `IDEA PLOT FINAL`.
2. Open the built-in terminal: **Terminal → New Terminal** (`` Ctrl+` ``).
3. Start the app:

```bash
npm run dev
```

4. Wait for:

```
✓ Ready in … ms
- Local: http://localhost:3000
```

5. Open <http://localhost:3000> in your browser — you should see the IDEA PLOT landing
   page. Leave this running; we return to it in STEP 11.

> At this point some pages work, but the database and AI are not configured yet —
> that is what the next steps fix.

---

# STEP 4 — Understand `.env` and create it

### What is `.env`?

`.env` is a **local text file of secret values** that the app reads when it starts.
It is listed in `.gitignore`, so Git **never** uploads it. The template
`.env.example` (committed to the repo) documents every variable with placeholder
values; your real `.env` stays on your machine (and later inside Vercel’s secure
settings).

### Create it

**macOS / Linux (terminal in the project folder):**

```bash
cp .env.example .env
```

**Windows (Command Prompt):**

```cmd
copy .env.example .env
```

**Or manually:** create a new file named exactly `.env` in the project root and copy
the contents of `.env.example` into it.

### What it should look like when you finish STEP 9

```env
DATABASE_URL="postgresql://...your Neon URL..."
AI_API_KEY="...your AI key..."
AI_BASE_URL="https://api.openai.com/v1"
AI_MODEL="gpt-4o-mini"
AUTH_SECRET="...your generated 96-character secret..."
AI_DAILY_LIMIT="60"
```

The next steps fill in each value. **Never** rename the left-hand side of each line —
the code reads exactly these names.

---

# STEP 5 — Obtain your AI API key

1. Create an account with an AI provider. Easiest options:

   - **OpenAI** (default — no extra settings needed): <https://platform.openai.com> →
     sign up → **API keys** → *Create new secret key* → copy it.
   - **OpenRouter**: <https://openrouter.ai> → **Keys** → create.
   - **Groq**: <https://console.groq.com> → **API Keys** → create.
   - **DeepSeek**: <https://platform.deepseek.com> → **API keys** → create.

2. Copy the key immediately (most providers show it only once). It usually looks like
   `sk-...` or `gsk_...`.

3. Paste it into your `.env` file:

   ```env
   AI_API_KEY="paste-your-key-here"
   ```

4. If you used a provider **other than OpenAI**, also change these two lines to match
   your provider (see the provider table in
   [docs/ENVIRONMENT.md](ENVIRONMENT.md)):

   ```env
   AI_BASE_URL="https://api.groq.com/openai/v1"
   AI_MODEL="llama-3.3-70b-versatile"
   ```

**Security:** this key is private and server-side only. Never put it in source code,
never commit it, never share it in screenshots.

---

# STEP 6 — Create a Neon PostgreSQL account and database

1. Go to <https://neon.tech> and sign up (GitHub login is fastest).
2. Click **Create project**.
3. Fill in:
   - **Project name:** `idea-plot`
   - **Region:** closest to your users (e.g. `Asia (Singapore)` or `Europe (Frankfurt)`)
   - **PostgreSQL version:** leave the default (16/17)
4. Click **Create** (or **Save**). Neon provisions the database in ~30 seconds.
5. You are taken to the project dashboard where the connection string is shown
   (next step).

---

# STEP 7 — Get the database connection URL

1. In the Neon dashboard, open your `idea-plot` project → **Connection details** (or
   the **Drivers** tab).
2. Choose the **Pooled** connection (it ends with `-pooler` in the host name) — this
   is the correct one for serverless hosting like Vercel.
3. Keep these settings:
   - **Database:** `neondb` (default)
   - **Role:** `neondb_owner` (default)
   - **SSL mode:** require (the URL will already contain `sslmode=require`)
4. Click **Copy** on the connection string. It looks like:

```
postgresql://neondb_owner:AbC123xyz@ep-xxx-pooler.aws.neon.tech/neondb?sslmode=require
```

> This URL contains your database password — treat it like a secret.

---

# STEP 8 — Exactly where to paste the database URL

1. In your project folder, open the `.env` file you created in STEP 4
   (VS Code: click `.env` in the file explorer).
2. Find the line:

   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?schema=public&sslmode=require"
   ```

3. **Replace the whole quoted value** with your Neon pooled URL — and add
   `&schema=public` at the end if it is not already there:

   ```env
   DATABASE_URL="postgresql://neondb_owner:AbC123xyz@ep-xxx-pooler.aws.neon.tech/neondb?sslmode=require&schema=public"
   ```

4. Save the file (`Ctrl+S` / `Cmd+S`).

✅ Local `.env` now has `DATABASE_URL`. (The same value will be added to Vercel in
STEP 14.)

---

# STEP 9 — Configure the authentication secret

1. Generate a long random secret — run **one** of these in a terminal:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

   It prints one long line like `a3f9…9c21` (96 characters). Copy it.

2. In `.env`, replace the placeholder line:

   ```env
   AUTH_SECRET="a3f9c8...paste-your-96-characters...9c21"
   ```

3. Save the file.

✅ Keep this value stable forever. If you change it later, every user is logged out
(sessions are signed with it). In STEP 14 you paste the **same value** into Vercel.

---

# STEP 10 — Execute the database migrations

Migrations are versioned SQL files (in `prisma/migrations/`) that create all tables:
users, sessions, profiles, courses, domains, projects, project details, technology
stacks, shortlist, saved projects, preferences, recommendations and more.

**Make sure your `.env` has `DATABASE_URL` first (STEP 8).** Then run, in the
project folder:

```bash
npx prisma migrate deploy
```

Expected output:

```
2 migration(s) found in prisma/migrations
… No pending migrations to apply.   ← first run: “2 migration(s) applied”
```

Then load the starter data (courses, domains, 12 sample projects):

```bash
npm run db:seed
```

Expected output ends with `Seed complete.`

> You only run migrations when the schema changes. The deployable app runs them
> automatically during the Vercel build as well (see `vercel.json`).

---

# STEP 11 — Run and test the application locally

1. If it is not running, start it:

   ```bash
   npm run dev
   ```

2. Open <http://localhost:3000> and walk through this checklist:

   | # | Action | Expected result |
   |---| --- | --- |
   | 1 | Landing page loads | Hero, animated cards, sample projects |
   | 2 | **Get started — free** → register | Account created, dashboard opens |
   | 3 | Log out (avatar → Log out) | Back to landing page |
   | 4 | **Log in** with the same email/password | Dashboard returns |
   | 5 | Profile → pick course + domains → **Save profile** | “Profile saved” toast |
   | 6 | Explore → select domains → **Generate ideas** | AI ideas appear (needs `AI_API_KEY`) |
   | 7 | Open an idea → **Save** / **Add to shortlist** | Buttons toggle, toast confirms |
   | 8 | Shortlist → select 2 → **Compare with AI** | Comparison table + AI verdict |
   | 9 | Open an **incognito window** → log in with the same account | Everything is there (cross-device sync) |
   | 10 | Resize the browser to phone width | Layout becomes mobile-friendly |

3. Stop the server with `Ctrl+C` when you are done testing (it can keep running —
   it does not affect deployment).

If step 6 shows *“AI is not configured yet…”*, your `AI_API_KEY` (STEP 5) is missing
or was not saved in `.env`.

---

# STEP 12 — Upload the project to GitHub

Follow **[docs/GITHUB.md](GITHUB.md)** exactly. The short version:

```bash
cd "IDEA PLOT FINAL"
git init
git add .
git commit -m "IDEA PLOT: complete full-stack application"
git branch -M main
git remote add origin https://github.com/<your-username>/IDEA-PLOT.git
git push -u origin main
```

Create the empty repository first on github.com (**+ → New repository**, no README).
Verify on GitHub: source files visible, **no** `node_modules/`, **no** `.env`.

---

# STEP 13 — Connect GitHub to Vercel

1. Go to <https://vercel.com> → **Sign up with GitHub** (same account as step 12).
2. Click **Add New… → Project** (top right).
3. Find your `IDEA-PLOT` repository → click **Import**.
4. On the “Configure Project” screen:
   - **Framework Preset:** Next.js (auto-detected — do not change it)
   - **Root Directory:** `.` (leave as-is; the app is at the repository root)
   - **Build Command:** leave the default shown (your `vercel.json` already sets
     `prisma generate && prisma migrate deploy && next build`)
5. **Do not press Deploy yet** — you must add environment variables first
   (STEP 14). Click **Environment Variables** (or go to **Project → Settings →
   Environment Variables** after creating the project).

---

# STEP 14 — Configure ALL environment variables in Vercel

Location: **your project → Settings → Environment Variables**.

For each row below: click **Add**, fill **Key** and **Value**, tick **Production,
Preview and Development**, then **Save**.

| Key | Value to paste | Where the value comes from |
| --- | --- | --- |
| `DATABASE_URL` | Neon **pooled** connection string (same as STEP 8) | Neon → Connection details → copy |
| `AI_API_KEY` | Your AI provider key (same as STEP 5) | Provider dashboard → API keys |
| `AUTH_SECRET` | The exact same secret you put in `.env` (STEP 9) | Your `.env` file |
| `AI_BASE_URL` | `https://api.openai.com/v1` (or your provider’s URL) | [ENVIRONMENT.md](ENVIRONMENT.md) table — optional if using OpenAI |
| `AI_MODEL` | `gpt-4o-mini` (or your provider’s model name) | Optional if using the default |
| `AI_DAILY_LIMIT` | `60` | Optional — only if you want to change the cap |

Notes:

- **All values are server-side/secret** — never use the `NEXT_PUBLIC_` prefix for them.
- Values apply to **build time** as well as runtime, which is required because the
  build runs `prisma migrate deploy`.
- Double-check `DATABASE_URL` still has `sslmode=require` and `schema=public`.

---

# STEP 15 — Deploy the application

1. Back on the **Deploy** screen (or **Deployments → … → Redeploy**), click
   **Deploy**.
2. Watch the build log. The important lines, in order:

   ```
   Installing dependencies…
   Prisma schema loaded …
   Applying migration(s) …          ← your tables are created in Neon
   ✓ Compiled successfully
   Generating static pages …
   ▲ Vercel deployed!
   ```

3. First deploy takes 2–4 minutes. If the build fails, read the error — the most
   common causes are:
   - `Environment variable not found: DATABASE_URL` → you skipped STEP 14 or added
     the variable to the wrong project.
   - `P1001 … can't reach database` → wrong `DATABASE_URL` (use the **pooled** URL,
     with `sslmode=require`).
   - `Invalid API key` during build → only possible if something called the AI at
     build time; the app does not — ignore/redeploy.

---

# STEP 16 — Verify the live website

Open the URL Vercel gave you (e.g. `https://idea-plot.vercel.app`) and repeat the
STEP 11 checklist **on the live site**:

1. ✅ Landing page renders with animations.
2. ✅ Register a new account → dashboard opens.
3. ✅ Log out → log back in with the same credentials.
4. ✅ Set profile course/domains → **Save** → reload → still saved.
5. ✅ Explore → **Generate ideas** → real AI ideas appear (uses Vercel’s
   `AI_API_KEY`).
6. ✅ Save + shortlist an idea → open the site **on your phone** (or another
   browser) → log in → same shortlist appears. **This proves cross-device sync.**
7. ✅ Compare 2 shortlisted projects → AI comparison renders.
8. ✅ Open DevTools console (F12) → no red errors on normal browsing.
9. ✅ Resize to mobile width → hamburger menu works.

If anything fails, check **Deployments → select latest → Functions/Build Logs**, and
verify the environment variables in STEP 14 character-by-character.

---

# STEP 17 — Update the application whenever you make changes

Every future change follows the same 4 commands + auto-deploy:

```bash
cd "IDEA PLOT FINAL"
git add .
git commit -m "What you changed"
git push
```

- **Vercel auto-redeploys** on every push to `main` (if you enabled it during
  STEP 13; otherwise: Vercel → your project → **Deployments → … → Redeploy**).
- **Changed the database schema?** (edited `prisma/schema.prisma`):

  ```bash
  npx prisma migrate dev --name describe_your_change
  git add prisma
  git commit -m "Schema: …"
  git push
  ```

  Commit the **new folder** created inside `prisma/migrations/` — Vercel applies it
  automatically on the next build.
- **Changed environment variables?** (new AI provider, rotated keys):
  Vercel → Settings → Environment Variables → edit → then
  **Deployments → … → Redeploy** (env vars are baked in at build time).
- **Seeded new starter data?** run `npm run db:seed` locally against your Neon DB
  (your local `.env` already points at it):

  ```bash
  npm run db:seed
  git add prisma/seed.js
  git commit -m "Seed: …"
  git push
  ```

---

## You are done 🎉

| Deliverable | Where |
| --- | --- |
| Live website | your `*.vercel.app` URL |
| Source code | GitHub repository |
| Database | Neon dashboard (browse tables with `npx prisma studio`) |
| Environment setup reference | [docs/ENVIRONMENT.md](ENVIRONMENT.md) |
| Testing report | [docs/TESTING.md](TESTING.md) |

**Never** put real secrets in GitHub; **never** share your `AI_API_KEY`,
`AUTH_SECRET` or `DATABASE_URL`. If one leaks, rotate it in the provider dashboard
and update the value in Vercel → Environment Variables → Redeploy.
