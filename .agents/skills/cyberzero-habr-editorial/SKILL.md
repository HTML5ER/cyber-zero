---
name: cyberzero-habr-editorial
description: >-
  Technical longread and interactive postmortem writing guide for Habr and Pikabu.
  Enforces engineering value first, anti-promotional discipline, real log dumps,
  before/after design storytelling, and subtle attribution links for CyberZero.
---

# CyberZero Habr & Pikabu Editorial Guide

Always load `cyberzero-brand-voice` alongside this skill.

## 1. The Golden Rule of Habr / Pikabu
Habr and Pikabu readers immediately downvote anything that smells like a landing page, press release, or SaaS pitch. An article succeeds ONLY if it remains genuinely useful, technically rigorous, and interesting **even if the reader never clicks a single link**.

## 2. Proven High-Karma Formats for CyberZero
1. **Engineering & UX Postmortem (Article #1):**
   - Angle: How a zero-backend cybersecurity trainer was built inside Telegram Mini App (`lz-string` P2P case sharing, `4096 B` CloudStorage compaction, in-browser VFS shell, rubric report evaluator) + honest **Before/After** breakdown of killing "TikTok hacker neon" for a readable dark workstation (`Obsidian Instrument`).
   - Why Habr loves it: Real trade-offs, concrete byte budgets, honest mistakes, visual proof.
2. **Interactive Log Forensics Quiz (Article #2 & Pikabu):**
   - Angle: *«5 реальных паттернов в Linux/веб-логах, которые пропускают на джуниор-собеседованиях»*.
   - Structure: Raw log snippet → reader tries to spot the IoC → collapsible `<spoiler>` with exact explanation, MITRE ATT&CK technique, and remediation command.
3. **Historical Attack Deep Dive ("Чёрный архив"):**
   - Angle: Technical kill-chain dissection (Stuxnet, SolarWinds, Equifax) stripped of pop-science myths, focused on what defenders could have detected in logs/telemetry.

## 3. Article Structure & Proportion Budget
- **90% pure engineering / forensics / UX craft.**
- **<= 10% product context**, woven naturally into how a problem was solved — never a "Features" marketing list.
- **Title:** Specific, engineering-led, zero hype or `!`.
  - Good: *«Как я уложил тренажёр SOC-аналитика с VFS-терминалом в 4 КБ Telegram CloudStorage и переписал его UI без „матричного неона“»*
- **Link Placement (Strictly Controlled):**
  - Maximum **1 quiet link** in the conclusion (or inside the interactive sandbox callout): *«Попробовать разобрать этот же дамп в живой песочнице можно бесплатно в [Telegram-боте CyberZero](https://t.me/<BOT_USERNAME>?start=case_linux_suid_cron__ref_habr_01) или в веб-версии»*.
  - Mention the Telegram channel once calmly as *«разборы новых кейсов выкладываю в канале»*.
- **Hubs (Habr):** Pick 3–5 exact hubs (e.g. `Информационная безопасность`, `UI/UX`, `Разработка под Telegram`, `Обучение IT`, `Личный опыт`).

## 4. Comment Section Playbook (First 3 Hours Are Critical)
- Stay online for the first 3 hours after publishing.
- Welcome harsh technical nitpicks openly (*«Хорошее замечание по поводу `chmod 4755`, поправил формулировку в статье и в самом кейсе»*) — Habr rewards humble, responsive engineers with karma and bookmarks.
- Never argue defensively about design taste or spam links in replies.

## 5. Pre-Publish Anti-Ad Audit
- [ ] Would a senior Linux/Infosec engineer bookmark this even without opening CyberZero?
- [ ] Every command, log line, IP (use RFC 5737 / realistic non-PII examples), and byte count is technically accurate.
- [ ] Zero marketing buzzwords, zero `!`, zero "подписывайтесь ставьте лайки".
- [ ] Images are crisp PNG/WebP with readable `>= 12px` text (no blurry screenshots).
- [ ] Deep-link carries the exact `ref` tag (`habr_01`, `pikabu_01`, etc.).
