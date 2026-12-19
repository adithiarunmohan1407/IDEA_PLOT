# GitHub deployment guide

Push the **IDEA PLOT FINAL** folder to a GitHub repository with these exact commands.

> Before you start: `.gitignore` already excludes `node_modules/`, `.next/`, `.env`
> and all other local files — your secrets cannot be committed by accident.

---

## Step 0 — Install Git (if needed)

Download from [git-scm.com/downloads](https://git-scm.com/downloads), run the
installer, then open a terminal (Terminal on macOS/Linux, **Git Bash** on Windows).

```bash
git --version
# → git version 2.x.x
```

## Step 1 — Open the project folder

```bash
cd "/home/user/IDEA PLOT FINAL"
```

(Windows PowerShell example: `cd "$env:USERPROFILE\Downloads\IDEA PLOT FINAL"` —
use the real path where you saved the folder.)

## Step 2 — Check what will be uploaded

```bash
git status
```

You should see source files only. **Important:** `.env`, `node_modules/`, `.next/`
must NOT appear. If you ever see `.env` listed, STOP — something overrode
`.gitignore`; fix it before continuing.

## Step 3 — Initialise the repository and commit

```bash
git init
git add .
git commit -m "IDEA PLOT: complete full-stack application"
git branch -M main
```

## Step 4 — Create the repository on GitHub

1. Go to [github.com](https://github.com) and sign in.
2. Click **+** (top right) → **New repository**.
3. Repository name: `IDEA-PLOT` (or any name you like).
4. Choose **Private** or **Public**.
5. Do **NOT** tick “Add a README” (your folder already has one).
6. Click **Create repository**.

## Step 5 — Connect your folder to the repository

GitHub shows you a “push an existing repository” block — use the HTTPS URL it
provides:

```bash
git remote add origin https://github.com/<your-username>/IDEA-PLOT.git
```

(Replace `<your-username>` and the repo name with yours. If GitHub asks for
credentials, a browser sign-in window or a Personal Access Token will open —
follow it.)

## Step 6 — Push the code

```bash
git push -u origin main
```

## Step 7 — Verify

Refresh the repository page on GitHub. You should see:

- `README.md`, `package.json`, `vercel.json`, `.env.example`, `prisma/`, `src/`, `docs/`, `tests/`
- **No** `node_modules/`, **No** `.env`, **No** `.next/`

## Updating the project later

After making changes:

```bash
cd "/home/user/IDEA PLOT FINAL"
git add .
git commit -m "Describe what you changed"
git push
```

Vercel redeploys automatically if you connected it (step 13 of
[docs/VERCEL.md](VERCEL.md)) — or you can press **Redeploy** in the Vercel dashboard.

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `fatal: not a git repository` | You ran the commands in the wrong folder — `cd` into `IDEA PLOT FINAL` first. |
| `remote origin already exists` | Run `git remote remove origin`, then repeat step 5. |
| Push asks for a password | GitHub no longer accepts account passwords for Git — sign in via the browser popup, or create a Personal Access Token and use it as the password. |
| Accidentally committed `.env` | `git rm --cached .env`, commit, then **rotate every secret** (new `AUTH_SECRET`, new database password, new AI key). |
| `Everything up-to-date` but files missing on GitHub | Run `git status` — untracked files need `git add .` first. |
