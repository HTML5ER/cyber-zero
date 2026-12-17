---
name: cyberzero-short-video
description: >-
  Faceless 9:16 short-form video production system (YouTube Shorts, Instagram Reels,
  TikTok, VK Clips) for CyberZero in the Obsidian Instrument aesthetic. Covers
  4-act cliffhanger scripting, platform safe zones, compact JSON scene specs,
  and local Playwright + FFmpeg rendering.
---

# CyberZero Short-Form Faceless Video Pipeline (9:16)

Always load `cyberzero-brand-voice` alongside this skill.

## 1. Visual Reference & Format Spec (ProtocolX / Motion-Infographic Style)
Reference video in repo root: `Download.mp4` (`@protocolx.studio`, Mirai 2016 breakdown — 73s, 9:16, 30fps).
This is **NOT** blurry generative AI video (Runway/Kling). It is **100% crisp vector HTML/SVG/Canvas motion graphics** rendered deterministically on a `#0c0d0f`–`#111214` obsidian stage via Playwright/Remotion + `ffmpeg`, matching CyberZero v2's Obsidian Instrument design code identically:

- **Resolution & FPS:** `1080×1920` (9:16), `30fps`, `H.264` (`yuv420p`, `-crf 18`, `-movflags +faststart`), audio `AAC 192k 48kHz`.
- **Target Duration:** **45–75 seconds** (storytelling arc with rapid visual beat changes every **2.0–3.5 seconds**).
- **60 / 40 Vertical Stage Split:**
  - **Top 58% (`y: 220..1240`):** Dedicated dark animated vector stage (`#111214` canvas, `#17191d` hairline cards, crisp SVG diagrams, counters, code windows, maps, evidence boards).
  - **Caption Strip (`y: 1280..1430`):** Bold, high-legibility 2–3 word kinetic captions (`IBM Plex Sans 700` or `600`, `56–64px`, uppercase or crisp display) centered cleanly inside safe width (`x: 72..900`): default `#f2f4f7`, **single keyword highlighted in Signal Copper `#ea8846` (or Amber `#e5a024`)**.
  - **Bottom 24% (`y: 1480..1920`):** Intentionally clean obsidian void to clear TikTok/Reels/Shorts/VK captions and controls.

### Core Reusable Vector Scene Library (Build Once in HTML/SVG, Reuse Across All 12+ Videos)
1. `device_stack` — 3 hairline device cards (`IP-КАМЕРА`, `РОУТЕР`, `СЕРВЕР`) with IP, red/copper status badge, and scanning progress bar.
2. `code_radar` — clean minimal code window (`worm.py` / `syncer.sh` / `auth.log`) paired with an animated radial sweep radar lighting up red target dots.
3. `counter_matrix` — giant `tabular-nums` rolling counter (`185 510`) above a live 20×10 dot matrix lighting up row-by-row in `#e05555`.
4. `attack_map` — minimalist vector map or network topology with animated glowing packet arcs converging on a single target node (`DNS`, `PLC`, `DB`).
5. `alert_wall` — 2×3 wall of dark monitors flipping to crimson `503 / НЕТ СВЯЗИ` / `BREACH` states with subtle silhouette row beneath.
6. `dossier_board` — tan/obsidian manila folder (`ДЕЛО №01 · ЧЁРНЫЙ АРХИВ`) + pinned artifact cards linked by thin `#e05555` investigation threads.
7. `huginn_outro` — sculpted matte-obsidian Huginn (`src/assets/huginn/huginn-calm.webp` / `huginn-alert.webp`) emerging above a clean CyberZero Telegram card with the case number and calm cliffhanger CTA.

## 2. Platform Safe Zones (`1080×1920`)
All subtitles, log highlights, and Huginn frames MUST stay inside the universal safe box so UI chrome on TikTok / Reels / Shorts / VK never obscures text:
- **Top margin:** `>= 220px` (clears top tabs/search/status bar)
- **Bottom margin:** `>= 420px` (clears caption, audio bar, CTA pill)
- **Left margin:** `>= 72px`
- **Right margin:** `>= 180px` (clears like/comment/share/save column)
- **Subtitle placement:** Centered horizontally inside `x: 72..900`, `y: 1260..1440`, `IBM Plex Sans 500`, `44–50px`, max 2 lines, max 36 chars/line, sentence case, subtle `#111214/85` pill backdrop.

## 3. Mandatory 4-Act Story Architecture
1. **Act 1 — Hook (`0–3s`, <= 18 words):** Drop straight into a concrete anomaly, log line, or physical consequence. Zero intros (*"Всем привет"*, *"Сегодня разберём"* are banned).
2. **Act 2 — Anatomy of the Attack (`3–25s`):** 3–4 crisp beats walking through the real log lines or `CyberVisualScene` blueprint from CyberZero (`#ea8846` copper highlight on clue lines, `#e05555` crimson on compromise).
3. **Act 3 — Interactive Cliffhanger (`25–36s`):** Freeze on a real artifact/question with 1 concrete unknown (*"Какой именно файл выдал злоумышленника?"*, *"Где прячется командный сервер?"*). Hold a 1.5–2s beat so viewers pause or re-watch.
4. **Act 4 — Huginn Outro & Funnel CTA (`36–45s`):** Fade in sculpted obsidian Huginn (`huginn-calm.webp` or `huginn-alert.webp`) + calm card with case index + voiceover directing to the Telegram channel (*"Развязка, полный лог и живое расследование — в Telegram CyberZero. Ссылка в шапке и закрепе"*).

## 4. Compact JSON Scene Schema (for Token-Efficient Rendering)
Store each video as a single compact JSON file under `campaign/videos/<id>.json` so the local renderer produces `.mp4` on CPU without re-prompting an LLM:

```json
{
  "id": "v02_cron",
  "title": "Дело №01: Призрак в Cron",
  "caseId": "case_linux_suid_cron",
  "ref": "v02_cron",
  "huginnVariant": "alert",
  "voice": "ru-RU-DmitryNeural",
  "scenes": [
    {
      "id": "hook",
      "durationSec": 3.2,
      "type": "terminal_hook",
      "badge": "03:42 · prod-db-replica-02",
      "lines": ["CPU: 99.4% · auth.log", "Админ: «Сервер никто не трогал»"],
      "accentLine": 0,
      "voiceover": "Три часа ночи. Реплика базы грузит процессор на сто процентов. Админ клянётся, что сервер никто не трогал."
    }
  ]
}
```

## 5. Local Render Stack (Zero API Cost)
- **Visual capture:** Headless Chromium / Playwright renders an HTML/CSS 1080×1920 stage (using local `IBM Plex Sans`, `JetBrains Mono`, real CyberZero screenshots/DOM, and `src/assets/huginn/*.webp`) frame-by-frame or via `recordVideo` / deterministic `seek(t)` screenshots.
- **Voiceover:** Local `edge-tts --voice ru-RU-DmitryNeural --rate="-4%"` (or user-recorded WAV placed at `campaign/audio/<id>.wav`). Measure exact audio duration via `ffprobe` to lock scene timings before muxing.
- **Audio & Mux (`ffmpeg`):**
  - Mix voice (`0 dB`, gentle high-pass `80Hz` + loudness norm `I=-14`) + dark minimal ambient bed (`-22 dB`) + subtle terminal click SFX on scene transitions.
  - Export master `campaign/out/<id>.mp4` + 3 verification thumbnails (hook frame, mid log frame, Huginn outro frame) and visually inspect safe zones with `read_file` before publishing.

## 6. Cross-Post Packaging Checklist
For every rendered video, output a short companion block:
- **Title / Hook text** (<= 60 chars, sentence case, no `!`)
- **Caption** (2 lines max + CTA to Telegram)
- **Pinned comment** (repeats the riddle + points to TG channel)
- **5–7 focused tags** (`#кибербезопасность #информационнаябезопасность #linux #it #soc #cyberzero`)
