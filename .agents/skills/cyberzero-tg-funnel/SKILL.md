---
name: cyberzero-tg-funnel
description: >-
  Telegram channel content templates, spoiler cliffhanger posts, UGC case-builder
  contests, cross-promo pitches, and deep-link conversion rules for CyberZero.
  Use when drafting Telegram posts, pinned navigators, polls, or bot funnel copy.
---

# CyberZero Telegram Funnel & Community Engine

Always load `cyberzero-brand-voice` alongside this skill.

## 1. Funnel Mechanics
- Every vertical video drives viewers to the **Telegram channel** (using 1 separate Telegram invite link per platform: Shorts, Reels, TikTok, VK — free native source attribution).
- Inside the channel, **every 2nd–3rd post** links directly into a specific CyberZero case or dossier via `/start <case_id>__ref_<source>`, tracked automatically by `telegram-bot-template/bot.js` (`/stats` for admin) and `src/utils/telemetry.ts`.

## 2. Five Core Post Formats (Weekly Cadence: 4–5 Posts)

### Format A — Video Payoff / Cliffhanger Resolution (Mon / Wed / Fri)
- **Goal:** Reward viewers arriving from a short video and convert them into Mini App launches.
- **Structure:**
  1. Bold calm header matching the video title (`Развязка дела №01: «Призрак в Cron»`).
  2. 1-line invitation to solve it hands-on FIRST with direct deep-link (`case_id__ref_vXX`).
  3. Exact technical breakdown hidden inside Telegram spoiler tags `||...||` (3 bullet points: Entry → Persistence → Artifact/IoC).
  4. 1 discussion prompt for comments (*«За сколько секунд нашли IP командного сервера?»*).
- **Length:** 600–900 characters max (reads on one mobile screen without scrolling wall-of-text).

### Format B — 10-Line Log Riddle (Tue / Thu)
- **Goal:** High saves, forwards to IT friends, and comment engagement.
- **Structure:**
  1. 1-sentence incident setup.
  2. Monospace code block (6–12 real lines from Linux `auth.log`, `nginx access.log`, `crontab`, or Windows Event Log).
  3. Single question (*«Какая строка здесь лишняя и почему?»*).
  4. Answer hidden in `||spoiler||` or posted 4 hours later with link to the related CyberZero module/case.

### Format C — Red vs Blue Tactical Poll (1x / week)
- **Goal:** Activate silent subscribers and mirror CyberZero's Red/Blue/Purple Affinity mechanic.
- **Structure:** Native Telegram Poll with 3–4 realistic SOC/pentest choices + brief comment breakdown linking to the relevant track in CyberZero.

### Format D — Sunday Case-Builder UGC Contest (Weekly)
- **Goal:** Viral loop powered by CyberZero's built-in Scenario Constructor (`Кейсы → Конструктор`) and `#case=` sharing.
- **Structure:**
  1. Weekly theme (e.g., *«Подозрительный лог Linux до 15 строк»*, *«Фишинговое письмо с ловушкой»*).
  2. Simple rules: build case in CyberZero → drop share link in comments before Saturday 20:00.
  3. Reward: winning case becomes next week's Shorts/Reels/TikTok video with full credit to the author's handle + dedicated channel post.

### Format E — Cross-Promo Pitch (for $0 Growth with 1k–10k IT/Linux/DevOps Channels)
- Never pitch generic ads. Pitch a **native value swap**:
  - Give the partner channel a sharp 10-line log riddle tailored to their niche (Linux, Python, DevOps, student IT) with 1 quiet line at the bottom: *«Разбор и интерактивный тренажёр с логами — в канале @<CHANNEL>»*.
  - Offer them an equally useful mention in your channel's weekly digest.

## 3. Pre-Publish Post Checklist
- [ ] Zero `!` exclamation marks, zero ALL-CAPS shouting, zero clickbait emojis.
- [ ] Fits cleanly on mobile without walls of text (paragraphs <= 3 lines).
- [ ] Deep-link uses valid built-in `case_id` + unique lowercase `ref` token.
- [ ] Spoiler tags `||...||` wrap the solution so users click into CyberZero first.
