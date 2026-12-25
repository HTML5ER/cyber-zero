---
name: cyberzero-curriculum-author
description: Checklist for adding or editing CyberZero curriculum modules, incident cases, and blitz tasks with test verification.
---

# CyberZero Curriculum Author

Use when creating or updating `src/data/module*Data.ts`, `src/data/incidentsData.ts`, `src/data/blitzData.ts`, or `src/data/roadmapData.ts`.

## Checklist
1. **Check contracts first**: read `ROADMAP.md` (track placement: `core`/`shared`/`blue`/`red`/`purple`) and relevant interfaces in `src/types/index.ts`. Do not dump unrelated data files into context.
2. **Original Russian content**: ground material in open standards (OWASP, MITRE ATT&CK, NIST, CIS, RFC); never copy proprietary text or branding. Keep calm, exact Russian prose (sentence case, no exclamation marks in UI labels).
3. **Chunk & ID consistency**:
   - Modules follow `module01Data.ts`–`module15Data.ts` naming (`vite.config.ts` manualChunks).
   - Unique IDs across nodes, quiz questions, cases, tasks, and blitz items; valid `correctIndex` and `topicTags`.
   - Practice/CTF flags use accepted SHA-256 hashes (no plaintext secrets required for validation).
4. **Update roadmap**: flip `[ ]` → `[x]` in `ROADMAP.md` if a milestone is completed.

## Verification
Run targeted content suites first, then full gates:
```bash
npx vitest run src/tests/dataIntegrity.test.ts src/tests/contentLength.test.ts
npm run lint && npm test && npm run build
```
