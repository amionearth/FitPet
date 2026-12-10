# M08 — LLM coach + plan (always with fallbacks)
**Budget:** 0.75h  |  **Tag:** `part-8-done`  |  **Showcase:** "AI coach, with a fallback that never breaks."

## Paste this (or just say "Run the builder.")
> Read AGENTS.md, docs/BUILDER.md, docs/REFERENCE.md, docs/PROGRESS.md and this file. Execute M08 only. Then run the After-Session Protocol and stop.

## Goal
Two serverless endpoints using the OpenAI API (hackathon credits) for (1) a short in-character pet reaction plus a tip after a workout, and (2) a 7-day starter plan from the user's profile. Both have deterministic fallbacks, strict validation, and credit protection.

## Prerequisites
M04 done. Human has `OPENAI_API_KEY` and `OPENAI_MODEL` set in Vercel (cheapest small model from the current OpenAI docs).

## Build tasks
1. `api/_lib/llm.ts`: call the OpenAI API server-side (use the official SDK or fetch per CURRENT docs). Request strict JSON output, 5-second timeout via AbortController, max tokens small, temperature moderate. Read `OPENAI_API_KEY`, `OPENAI_MODEL`, `LLM_ENABLED` from env; if disabled or missing, return a "fallback" signal.
2. `api/coach.ts`: input zod schema `{petName, species, stage, exerciseId, work, formScore, growthXp, streak, hunger}`. Output schema `{message: string<=140, tip: string<=140}`. No medical claims, no body-shaming, no pressure to exercise through pain; keep it playful and in the pet's voice.
3. `api/plan.ts`: input `{age, heightCm, weightKg, goal, level, injuries?}`. Output a 7-day plan `[{day, items:[{exerciseId, target}]}]` using ONLY exercise ids from the config (validate against the allowed list), with volume caps by level (beginner max 3 exercises/day, reps capped), at least 2 rest days for beginners, and a one-line safety note. Reject or sanitize anything else.
4. Credit protection: payload size limits, an in-memory best-effort rate limit per IP (for example 20 requests per hour), `LLM_ENABLED` kill switch, short max output, and client-side caching (one coach message per workout, one plan per profile hash in localStorage).
5. `src/lib/fallbacks.ts`: 40 templated coach messages keyed by exercise type, stage and result quality, plus 3 static plans (lose fat / build muscle / stay fit) per level. Pure and tested.
6. Client `src/lib/llm.ts`: call the endpoints, validate responses with zod again, fall back on any error, timeout or invalid shape. The UI must look identical with or without the API.
7. UI: coach speech bubble on the workout result screen; a "Your plan" card on Home generated after onboarding (and a regenerate button, rate-limited). Show a tiny "AI" or "template" badge only in `?debug=1`.
8. Never send raw health notes (injuries free text) beyond what the plan needs; do not log request bodies.

## Acceptance tests
- With no key: everything works using fallbacks.
- With a key: coach and plan return valid JSON; invalid or malicious model output is rejected by zod and replaced by fallback (unit test with bad inputs).
- Plans only contain valid exercise ids and respect caps (unit test).
- Rate limit returns a clear 429 and the client falls back.

## Human steps
Set env vars in Vercel and redeploy. Test once with the real key. Record M08.mp4.

## Cut list
Drop plan generation (keep static plans), keep only the coach bubble.

## Fail-safe
Unset `OPENAI_API_KEY` or set `LLM_ENABLED=false`; the UI is identical.
