# CYBERZERO — Project Instructions

## Stack
React 19, TypeScript 7, Vite 8, Tailwind CSS v4, Vitest 5 (jsdom), Oxlint, Lucide React, `lz-string`, `canvas-confetti`. Telegram launcher bot: Node ESM + `grammy` (`telegram-bot-template/bot.js`).

## Repo Map
- `src/components/` — UI views, Obsidian Instrument v2 shell (`Header.tsx`, Huginn avatar, VFS terminal, SIEM/Blitz/Curriculum views).
- `src/context/` — `GameContext.tsx` (profile state, XP, HP, streak, ranks, Telegram `CloudStorage` sync).
- `src/data/` — curriculum modules (`module01Data.ts`–`module15Data.ts`), `roadmapData.ts`, `incidentsData.ts`, `blitzData.ts`, `huginnDialogues.ts`. Avoid reading full content files unless authoring/fixing content.
- `src/types/index.ts` — canonical domain types (`UserProfile`, `LearningNode`, `PracticeCase`, `Blitz*`, `Curriculum*`).
- `src/utils/` — storage/CloudStorage, CLI parser, VFS/rubric, crypto hash validator, rank progression, case sharing.
- `src/tests/` — Vitest unit/integration suites (data integrity, content length, Huginn, telemetry, TMA diagnostics, regression).
- `telegram-bot-template/` — standalone Telegram launcher bot.
- `docs/marketing-prompts/` — CyberZero brand/marketing/editorial prompts (`cyberzero-*`), kept out of `.agents/skills/` for coding sessions.

## Sources of Truth
- [`ROADMAP.md`](./ROADMAP.md) — read before planning/implementing features, modules, or refactors (branching Common Core → Blue/Red/Purple curriculum and product stages). Update `[ ]` → `[x]` when completing a milestone.
- [`DESIGN.md`](./DESIGN.md) — read before any UI change (Obsidian Instrument v2 tokens, typography, 3 themes: `.theme-matrix` / `.theme-amber` / `.theme-cyan`, layout rules).
- [`FIELD_TEST.md`](./FIELD_TEST.md) — field-testing notes and TMA verification findings.
- [`CAMPAIGN_PLAN.md`](./CAMPAIGN_PLAN.md) — launch & acquisition plan (pair with `docs/marketing-prompts/`).

## Core Invariants (Not Enforced by Lint/Tests)
- **Single-source XP & idempotency (`src/context/GameContext.tsx`)**: `completeNode(id, customXp?)`, `completeCase(id, customXp?)`, and `incrementSolvedBlitz(customXp?)` are the only XP award paths; `saveReport` awards `0 XP` and deduplicates by `caseId`.
- **Telegram `CloudStorage` safety (`src/utils/storage.ts`, `GameContext.tsx`)**: never write to `CloudStorage` before async hydration finishes (`cloudHydratedRef`), merge functionally, and keep every `CloudStorage` value `<= 3900` UTF-8 bytes.
- **Telegram Mobile (`390x844`)**: zero horizontal overflow, Sound/Theme controls reachable on `<640px`, logs/IoCs remain text-selectable, and `Telegram.WebApp.BackButton` stays wired on sub-views.
- **Content policy**: write original Russian educational content grounded in open standards (OWASP, MITRE ATT&CK, NIST, CIS, RFC); never copy proprietary prose or third-party branding (e.g., `HTB CPTS`).
- **Chunk naming (`vite.config.ts`)**: keep `module01Data`–`module15Data` naming so manual Rollup chunks (`curriculum-sec0/1/2`) stay intact.

## Telegram Bot (`telegram-bot-template/bot.js`)
Standalone Node ESM `grammy` bot that loads `.env` natively (no dotenv package) and requires `BOT_TOKEN` + `https://` `WEB_APP_URL` (optional `ADMIN_CHAT_ID`).
Supports `/start` deep-links (`<case_id>`, `ref_<source>`, `<case_id>__ref_<source>`), `/feedback` (sanitized, forwarded to admin), `/stats` (admin-only, persisted in `ref-stats.json`), and `/help`.
Never read or commit `telegram-bot-template/.env`; validate edits with `node --check telegram-bot-template/bot.js`.

## Verification Gates
Every code change must pass:
```bash
npm run lint && npm test && npm run build && node --check telegram-bot-template/bot.js
```
For UI changes, also run the Playwright visual check (`390x844` & `1280x800`, 3 themes) via `.agents/skills/cyberzero-tma-qa/SKILL.md`.
