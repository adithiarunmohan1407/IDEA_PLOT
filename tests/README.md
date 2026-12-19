# IDEA PLOT — automated tests

| File | What it does | Needs |
| --- | --- | --- |
| `e2e.mjs` | 160-check end-to-end suite covering all 15 final-testing requirements (course collections, difficulties, full briefs, pagination, filters, restricted assistant, login-only protection, 401 APIs, cross-device persistence, admin console) plus the original regression pack (auth, profile, shortlist/saved/recommendations, CSRF, password change, page smoke) | running app + database, **no AI key** |
| `ai-flow.mjs` | 41-check AI integration suite: batch generation + clamping → dedup (exact + Jaccard) → persistence → full Phase-2 briefs + caching → 6-criteria comparison → restricted assistant (exact refusal / fail-closed judge / allowed answers) → usage accounting → cross-session visibility | running app + mock (or real) AI provider |
| `mock-ai.mjs` | Local OpenAI-compatible `/chat/completions` server used only for testing. Rejects requests without the expected key; routes on system-prompt markers (generate / detail / compare / assistant / judge) and returns disjoint random titles per generate call. | nothing |

## Running the e2e suite

```bash
# terminal 1
npm run build && npm run start

# terminal 2
node tests/e2e.mjs
# optional: BASE_URL=http://localhost:3000 node tests/e2e.mjs
```

## Running the AI-flow suite

The suite needs the app configured to call the mock provider:

```bash
# 1. start the mock provider (terminal A)
node tests/mock-ai.mjs        # listens on 127.0.0.1:8787, expects key "mock-key-123"

# 2. point the app at it (terminal B) — edit .env:
AI_API_KEY="mock-key-123"
AI_BASE_URL="http://127.0.0.1:8787/v1"

# 3. (re)start the app
npm run build && npm run start

# 4. run the suite
node tests/ai-flow.mjs
```

To run against a **real** provider instead, set `AI_API_KEY` / `AI_BASE_URL` /
`AI_MODEL` to your real values and skip step 1 — every assertion except the mock’s
strict auth header applies unchanged.

> The mock provider and these suites are development tools. They are safe to delete
> from a production repository, but they are committed here so the testing report
> (`docs/TESTING.md`) can be reproduced.
