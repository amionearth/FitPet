# AGENTS.md — read this first, every session

This repository is **PetFit**: a web app where a low-poly virtual pet grows from the user's REAL exercise
(camera rep counting, GPS tracking, AR pet). Hackathon build. Deployed on Vercel (Render also supported).

## How to work here
1. Read `docs/BUILDER.md` fully. It is the single source of truth for HOW to work.
2. Read `docs/PROGRESS.md` to learn which milestone is next.
3. Read `docs/REFERENCE.md` (exercises, formulas, constants) and the milestone file in `docs/milestones/`.
4. Do ONE milestone per session. Then run the After-Session Protocol in `docs/BUILDER.md` section 5. Then STOP.

## Non-negotiable rules
- Work only inside this folder. Never touch files outside it.
- Never put secrets in client code. LLM calls only in `/api` serverless functions.
- Every LLM feature needs a rule-based fallback. Every network feature needs seeded/offline fallback.
- Keep the app buildable and deployable at the end of every session (`npm run build` must pass).
- Check each library's CURRENT official docs before using it; do not rely on memory of old APIs.
- Prefer boring, small, readable code. No over-engineering. No new dependencies unless a milestone needs them.
- Never delete user data files or rewrite git history.
- Do not start the next milestone, even if time remains. Report instead.
