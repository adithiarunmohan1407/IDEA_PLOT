# IDEA PLOT — functionality testing report

**Date:** 18 December 2026
**Environment:** Node.js 20.20.2 · Next.js 15.5.31 (production build) · PostgreSQL 17.12 · headless Chromium (Playwright)
**Build:** `npm run build` — succeeded, 0 errors

> **How to run the suites**
> ```bash
> # 1) end-to-end suite — run WITHOUT an AI key (tests the honest 503 paths)
> cd tests && node e2e.mjs
>
> # 2) AI flow suite — point .env at a provider (a local OpenAI-compatible mock
> #    is included: tests/mock-ai.mjs) and start it first:
> node tests/mock-ai.mjs &        # listens on 127.0.0.1:8787
> #    .env → AI_API_KEY="mock-key-123", AI_BASE_URL="http://127.0.0.1:8787/v1"
> cd tests && node ai-flow.mjs
> ```

---

## 1. Automated end-to-end suite — `tests/e2e.mjs`

**160 / 160 checks passed.** Simulates two browsers (“laptop” and “phone”), an
anonymous visitor and a second user (“other”) against the production server with
independent cookie jars.

### Final-testing requirement coverage

| # | Requirement | How it is tested | Result |
| --- | --- | --- | --- |
| 1 | Selecting a course shows that course’s correct domain collection | Catalog exposes per-course domain lists (CSE ≥20, ECE ≥15, EEE ≥12, all different, no duplicates inside a course, required domains present) | ✅ |
| 2 | Changing the course changes the collection; stale picks are hidden | PUT profile with a new courseId → `myCourse` switches, new picks are all from the new course, old-course picks no longer appear | ✅ |
| 3 | Every domain supports all three difficulties | DB contains Easy+Medium+Hard projects; generation API accepts `{domainId, difficulty}` for all three values (validation passes) | ✅ |
| 4 | Projects contain the full required information | Every project detail carries all 15 brief fields (problem statement, proposed solution, objectives, implementation approach, expected outcome, applications, skills, frameworks, tools, milestones, key features, future enhancements, career relevance, tips, full description) + category + languages + Easy/Medium/Hard difficulty | ✅ |
| 5 | More ideas can always be generated | Covered in `ai-flow.mjs` (mock provider): first batch 3 → second batch fresh ≥3 with ≥3 duplicates skipped | ✅ |
| 6 | Duplicates are prevented as far as reasonable | Exact title match + Jaccard ≥0.6 similarity → skipped; re-generate never re-creates an existing idea (`ai-flow.mjs`) | ✅ |
| 7 | Pagination works | page 1 vs page 2 disjoint, correct page sizes, `hasMore`/`total` reported, out-of-range page → empty + `hasMore:false` | ✅ |
| 8 | Search and filters work | `q` (match + empty result), difficulty, language, category, technology, source, `mine` — all verified | ✅ |
| 9 | Assistant rejects unrelated input with the EXACT string | joke / weather / instruction-reveal / poem / news → `Sorry, I can't process this like that.` and nothing else; general-knowledge question fails closed (judge) | ✅ |
| 10 | Legitimate project questions are NOT rejected | Project-idea and comparison questions pass the gate — they reach the AI stage (honest 503 without a key, answered reply with a key) instead of the refusal string | ✅ |
| 11 | Unauthenticated visitors cannot see project listings | `/`, `/ideas/*` are public promotional pages with **no real titles and no `/ideas/` links**; every project-bearing page (`/explore`, `/shortlist`, `/ideas/[id]`, `/dashboard`, `/profile`, `/assistant`, `/onboarding`, `/admin`) redirects anonymous visitors to login | ✅ |
| 12 | Direct unauthenticated API calls are rejected | Anonymous GET/POST on catalog, projects, generate, shortlist, saved, profile, recommendations, assistant, compare, admin → **401** | ✅ |
| 13 | Saving and shortlisting works when logged in | add → 201, duplicate → idempotent 201, delete → 200, `mine` filter shows library items | ✅ |
| 14 | Data persists across devices and sessions | phone session sees laptop’s shortlist, saved project, profile edits, recommendations; removals sync live; survives logout/login | ✅ |
| 15 | Existing functionality is intact | see below | ✅ |

### Regression coverage (original functionality)

| Area | Checks (representative) | Result |
| --- | --- | --- |
| Public pages | `/`, `/login`, `/register`, `/docs/*` → 200 + content | ✅ |
| Registration | 201 + session cookie; duplicate email → 409; weak password → 400 | ✅ |
| Login / logout | wrong password → 401; session cookie; logout revokes → 401 | ✅ |
| Profile sync | PUT profile → 200; second device sees identical data | ✅ |
| Course switching | collection + picks update together (req 2 above) | ✅ |
| User isolation | user B sees 0 of user A’s items; deleting A’s entry → 404 | ✅ |
| Recommendations | save → 201 with linked projects; cross-device; delete → 200; double delete → 404 | ✅ |
| Project detail | full brief; cached details endpoint → `cached: true`; anonymous → redirect | ✅ |
| AI without key | generate → honest 503 mentioning `ENVIRONMENT.md` and “no ideas were generated” (never fabricates); compare → 503; compare with 1 project → 400 | ✅ |
| Admin console | anonymous → 401; non-admin → 403 + page redirect; promoted admin → GET 200 with course stats, POST adds a domain **into the chosen course only**, re-add does not duplicate, appears in that course’s collection only | ✅ |
| Security | cross-origin POST → 403; anonymous APIs → 401 | ✅ |
| Password change | wrong current → 401; success → 200 **and revokes other sessions**; old password dead; data intact after re-login | ✅ |
| Page smoke | `/`, `/explore`, `/shortlist`, `/profile`, `/dashboard`, `/onboarding`, `/assistant`, `/docs/*` → 200; unknown URL → 404 | ✅ |

### Login brute-force throttle (manual + scripted)

10 consecutive failed logins for one email → ten `401`s, the **11th request → 429**
*“Too many failed login attempts…”*. Successful login clears the counter.
(Throttle state lives in PostgreSQL, so it holds across serverless instances.)

---

## 2. AI integration suite — `tests/ai-flow.mjs`

**41 / 41 checks passed** with the app pointed at a local **OpenAI-compatible mock
provider** (`tests/mock-ai.mjs`) that enforces the `Authorization` header, routes on
system-prompt markers (generate / detail / compare / assistant / judge) and returns
realistic chat-completion payloads. This exercises the complete production path —
HTTP call, provider auth, JSON extraction, validation, dedup, persistence, caching,
the assistant gate and usage accounting:

| Check | Result |
| --- | --- |
| Generate batch → 200, clamped to `AI_BATCH_SIZE` (3–10), all at the requested difficulty | ✅ |
| Every idea carries `hasDetail`, category and languages; usage charged exactly 1 | ✅ |
| Ideas persisted in PostgreSQL; visible from a **second login session** | ✅ |
| GET project returns the persisted brief with **all Phase-2 fields** (15 brief fields parsed: objectives, implementation approach, milestones…) | ✅ |
| Second generate → duplicates skipped (exact + Jaccard ≥0.6), fresh ideas still created | ✅ |
| Details endpoint serves DB cache (`cached: true`) — no duplicate AI spend | ✅ |
| Seed project brief carries the full field set | ✅ |
| Compare → 6 criteria in order (Difficulty, Core Technologies, Learning Value, Deployment Effort, Resume Impact, Best For Whom), each with winner + analysis, plus summary / bestFor / recommendation | ✅ |
| **Assistant deny** (joke, instruction-reveal) → exact `Sorry, I can't process this like that.` | ✅ |
| **Assistant fail-closed** (general knowledge, weather — no judge available or judge rejects) → exact refusal | ✅ |
| **Assistant allow** (project idea, comparison question) → real mock reply, `rejected: false` | ✅ |
| Usage counted for every call (generate ×2 + compare ×1 + assistant ×6 = 9) | ✅ |
| Daily limit surfaced to the client (`used`, `limit`, `remaining`) | ✅ |
| AI idea shortlisted & visible on session 2; save works cross-session | ✅ |

### Provider behaviour verified by the mock

* Routes strictly on system-prompt markers (`project-idea engine`, `comparison engine`,
  `project-detail engine`) so no prompt can be mistaken for another.
* Returns **disjoint random titles** on every generate call → proves continuous
  generation, while three fixed titles intentionally repeat to prove dedup.
* Compare payload matches the frozen `{comparison:{…}}` contract the shortlist
  comparison modal consumes.

---

## 3. Visual pass (headless Chromium screenshots)

13 Phase-2 screenshots in `/home/user/shots/p2-*.png`, all reviewed:

| Shot | Verified |
| --- | --- |
| Landing (desktop + mobile) | Hero shows **Easy / Medium / Hard** (no old difficulty words), no real project titles, no `/ideas/` links, premium layout intact |
| Register → Onboarding ×3 | Client redirect to `/onboarding`; stepper (course → domains → defaults); **course-specific domain grid** (“Only domains from … appear here”); difficulty picks; save toast |
| Explore | Course header + usage pill, domain cards with idea counts, Easy/Medium/Hard chips, generate panel copy, full filter row, empty-state CTA |
| Explore (Hard filter) | Difficulty filter applied |
| Idea detail | Complete project plan: all brief sections, objectives checklists, roadmap timeline, right-rail facts/stack/next-step, Save + Shortlist + Compare CTAs |
| Assistant | Restricted badge, welcome scoping copy, **exact refusal** for a joke, honest 503 + setup guidance for a legitimate question |
| Admin (non-admin) | Redirects to `/dashboard` |
| Dashboard | Authed rendering with user greeting |

No JavaScript console errors on the happy paths (the only console entries are the
expected 401 session probes on public pages and the honest 503 when no AI key is set).

---

## 4. Summary

| Suite | Result |
| --- | --- |
| `tests/e2e.mjs` — end-to-end + the 15 final-testing requirements | **160 / 160** ✅ |
| `tests/ai-flow.mjs` — AI generation, dedup, caching, compare, assistant | **41 / 41** ✅ |
| Login throttle (scripted) | 11th failure → 429 ✅ |
| Visual pass (screenshots) | 13/13 reviewed, no defects ✅ |
| Production build | `npm run build` exit 0 ✅ |
