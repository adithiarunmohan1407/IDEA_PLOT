# IDEA PLOT — Environment variables & API key setup

Everything IDEA PLOT needs to run is configured through **environment variables**.
This guide explains **every** variable: what it does, where to get it, whether it is
public or private, and exactly where to paste it — locally and on Vercel.

> **Golden rule:** never commit real values. `.env` is already listed in `.gitignore`.
> Only `.env.example` (placeholders) goes to GitHub.

---

## Quick reference

| Variable | Public or private? | Required? | Default |
| --- | --- | --- | --- |
| `DATABASE_URL` | 🔒 **Private** | ✅ Yes | — |
| `AI_API_KEY` | 🔒 **Private** | ✅ Yes (for AI features) | — |
| `AI_BASE_URL` | 🔒 Private | ❌ No | `https://api.openai.com/v1` |
| `AI_MODEL` | 🔒 Private | ❌ No | `gpt-4o-mini` |
| `AUTH_SECRET` | 🔒 **Private** | ✅ Yes | — (dev fallback only) |
| `AI_DAILY_LIMIT` | 🔒 Private | ❌ No | `60` |
| `AI_BATCH_SIZE` | 🔒 Private | ❌ No | `6` |
| `ADMIN_EMAILS` | 🔒 Private | ❌ No | *(empty)* |
| `APP_ORIGIN` | 🔒 Private | ❌ No | *(auto from Host)* |

“Private” means **server-side only**. None of these are prefixed with `NEXT_PUBLIC_`,
so none of them are ever sent to the browser.

---

## 1. `DATABASE_URL` — PostgreSQL connection string

- **Purpose:** Tells Prisma how to reach your PostgreSQL database (Neon). Used for
  users, sessions, profiles, projects, shortlists — everything.
- **Where to obtain it:** [neon.tech](https://neon.tech) → create a project →
  **Connection details** → *Pooled connection* (see steps 6–7 of
  [docs/VERCEL.md](VERCEL.md) for the full walkthrough).
- **Type:** 🔒 Private (anyone with this string can read/write your database).
- **Where to add it locally:** `.env` in the project root:

  ```env
  DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?schema=public&sslmode=require"
  ```

- **Where to add it on Vercel:** Project → **Settings** → **Environment Variables** →
  Key `DATABASE_URL`, Value = the Neon pooled URL → Environment: **Production, Preview
  and Development** → *Add*.

## 2. `AI_API_KEY` — your AI provider secret key

- **Purpose:** Authenticates server-side requests that generate project ideas, expand
  project briefs and compare projects. Used only inside API routes; **never** exposed
  to the browser.
- **Where to obtain it:** depends on your provider (see “Choosing an AI provider” below).
- **Type:** 🔒 Private. Treat it like a password — never paste it into code, commits,
  screenshots or client components.
- **Where to add it locally:** `.env` in the project root:

  ```env
  AI_API_KEY="sk-..."
  ```

- **Where to add it on Vercel:** Settings → Environment Variables → Key `AI_API_KEY`,
  Value = your key → all environments → *Add*.
- **Without it:** browsing, saving and shortlisting still work (12 curated starter
  projects included), but Generate / Brief / Compare return a clear
  *“AI is not configured yet…”* error instead of fake data.

## 3. `AI_BASE_URL` — which AI service to call

- **Purpose:** Base URL of an **OpenAI-compatible** `/chat/completions` API. Change it
  to use a provider other than OpenAI.
- **Type:** 🔒 Private (not a secret, but server-side configuration).
- **Defaults:** `https://api.openai.com/v1` (works even if you omit the variable).
- **Examples for other providers:**

  | Provider | `AI_BASE_URL` | Typical `AI_MODEL` |
  | --- | --- | --- |
  | OpenAI (default) | `https://api.openai.com/v1` | `gpt-4o-mini` |
  | OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
  | Groq | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` |
  | DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` |
  | Together | `https://api.together.xyz/v1` | `meta-llama/Llama-3.3-70B-Instruct-Turbo` |

  (Model names change over time — copy the current name from your provider’s docs.)

- **Where to add it:** `.env` locally, or Vercel Environment Variables — only if you
  are *not* using OpenAI.

## 4. `AI_MODEL` — which model to use

- **Purpose:** Model name sent with each AI request.
- **Type:** 🔒 Private. Default `gpt-4o-mini` (fast + cheap; good for structured JSON).
- **Where to add it:** `.env` locally, or Vercel Environment Variables — optional.

## 5. `AUTH_SECRET` — session signing secret

- **Purpose:** Keys the HMAC that signs session tokens before they are stored in the
  database. Even if someone stole your database, they could not forge a valid session
  without this secret. Also used to keep sessions consistent across server restarts.
- **Where to obtain it:** generate one yourself — run this in any terminal:

  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```

  (On Windows use PowerShell: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` — same command.)
- **Type:** 🔒 **Private — the most sensitive value after the database password.**
- **Where to add it locally:** `.env` in the project root:

  ```env
  AUTH_SECRET="paste-the-96-character-hex-string-here"
  ```

- **Where to add it on Vercel:** Settings → Environment Variables → Key `AUTH_SECRET`,
  Value = the generated secret → all environments → *Add*.
- **Warning:** if you change it later, every user is logged out (sessions can no longer
  be verified). Generate it **once** and keep it stable.

## 6. `AI_DAILY_LIMIT` — abuse control

- **Purpose:** Maximum AI requests per user per day (generation, briefs and comparisons
  each count as 1). Exceeding it returns a friendly 429 message.
- **Type:** 🔒 Private. Default `60` when omitted.
- **Where to add it:** optional, same places as above.

---

## Choosing an AI provider (Step 5 of the deployment tutorial)

1. Pick any provider from the table above (OpenAI is the default and needs no
   `AI_BASE_URL`).
2. Create an account, open the **API keys** page, generate a key.
3. Copy it **once** — most providers show it only at creation time.
4. Paste it into `.env` (local) and `AI_API_KEY` (Vercel).
5. If the provider is not OpenAI, also set `AI_BASE_URL` and `AI_MODEL`.

**Cost note:** `gpt-4o-mini`-class models cost a fraction of a cent per generation.
Set `AI_DAILY_LIMIT` low (for example `20`) if many students will share one key.

---

## 7. `AI_BATCH_SIZE` — how many ideas one generation creates

One call to **Generate fresh ideas** creates up to `AI_BATCH_SIZE` full project
briefs (the user picks 3–10; their request is clamped to this cap, default **6**).
Raise it if your provider handles larger JSON payloads comfortably.

---

## 8. `ADMIN_EMAILS` — who gets the admin console

Comma-separated list of email addresses that receive admin rights
(`/admin` page, Navbar 🛡️ shield, `/api/admin/domains`) **in addition** to any
user whose `role` column in the database is `"admin"`:

```bash
ADMIN_EMAILS="head@college.edu, lab@college.edu"
```

Leave empty when you prefer promoting admins directly in the database.

---

## 9. `APP_ORIGIN` — public URL behind a proxy (rarely needed)

The CSRF same-origin check compares the browser's `Origin` against the
`Host` / `X-Forwarded-Host` headers, which is enough for direct hosting
and Vercel. If you run the app behind a proxy that **rewrites Host** to an
internal address (some tunnels and preview environments), list the public
URL so those requests are recognised as same-site:

```bash
APP_ORIGIN="https://myapp.vercel.app, http://localhost:3000"
```

Requests from any other origin are still rejected with 403.

---

## Local `.env` vs Vercel environment variables

| | Local development | Vercel (live site) |
| --- | --- | --- |
| File / place | `.env` in the project root (created from `.env.example`) | Project → Settings → Environment Variables |
| Read by | `next dev`, `next build`, `prisma` commands | Build **and** runtime of every deployment |
| Committed to Git? | ❌ Never (gitignored) | n/a (stored encrypted by Vercel) |

### Final checklist before deploying

```
✅ DATABASE_URL      — Neon pooled URL, sslmode=require
✅ AI_API_KEY        — your provider key (server-side only)
✅ AUTH_SECRET       — long random hex you generated
✅ AI_BASE_URL       — only if not using OpenAI
✅ AI_MODEL          — only if not using gpt-4o-mini
✅ AI_DAILY_LIMIT    — optional
✅ AI_BATCH_SIZE     — optional
✅ ADMIN_EMAILS      — optional
```
