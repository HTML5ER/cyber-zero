# CYBER//ZERO — Project Instructions & Roadmap Reference

Read DESIGN.md before changing any UI.

Before planning or implementing new features, modules, or refactors in this repository, **always read [`ROADMAP.md`](./ROADMAP.md)** first. It is the single source of truth for:
- The **Branching Curriculum Roadmap** (`Common Core` SEC-0 + SEC-1 → user specialization fork after `SEC-1` into **Blue Team**, **Red Team / Web**, and **Purple / AppSec & Career**, reusing shared OS modules `M11`/`M12`).
- The **Product Roadmap** (Этап 1 MVP Launch → Этап 2 Specialization Fork & Analytics → Этап 3 New Modules → Этап 4 Backend).

When a milestone item in `ROADMAP.md` is completed, update its `[ ]` checkbox to `[x]`.

## Core Engineering & Content Invariants
- **Single-source XP & idempotency** (`src/context/GameContext.tsx`): `completeNode(id, customXp?)`, `completeCase(id, customXp?)`, and `incrementSolvedBlitz(customXp?)` are the single XP award paths; `saveReport` awards `0 XP` and deduplicates by `caseId`.
- **Telegram `CloudStorage` safety** (`src/utils/storage.ts`, `GameContext.tsx`): never write to `CloudStorage` before async hydration finishes (`cloudHydratedRef`), merge functionally, and keep each `CloudStorage` value ≤ 3900 UTF-8 bytes.
- **Telegram Mobile viewport (`390x844`)**: avoid horizontal overflow, keep Sound/Theme controls reachable on `<640px`, preserve text selectability for logs/IoCs, and keep `Telegram.WebApp.BackButton` wired on sub-views.
- **Content policy**: write original Russian educational content grounded in open standards (OWASP, MITRE ATT&CK, NIST, CIS, RFC); use external books/PDFs only as topic checklists, never copy proprietary prose or branding (e.g. `HTB CPTS`).
- **Verification gates**: every code change must pass `npm run lint`, `npm run build`, `npm test`, and `node --check telegram-bot-template/bot.js` (plus live browser checks on `1280x800` & `390x844` for UI changes).
