---
name: cyberzero-brand-voice
description: >-
  Brand book, visual tokens, editorial voice, and deep-link attribution rules for
  CyberZero v2 ("Obsidian Instrument" + Huginn). Use whenever writing copy, posts,
  video scripts, articles, thumbnails, or marketing graphics for CyberZero.
---

# CyberZero Brand Voice & Visual Code (v2 — Obsidian Instrument)

## 1. Positioning (One Sentence)
CyberZero is a free Russian-language practical cybersecurity workstation and SOC/CLI trainer inside Telegram Mini App and Web — real SIEM logs, real attack postmortems, VFS sandbox, and zero bloated slides.

## 2. Visual System (Mandatory for Thumbnails, Video Overlays & Cards)
Never regress to "Matrix green neon", CRT scanlines, Guy Fawkes masks, purple gradients, or glowing text. Every visual asset must match the product UI (`DESIGN.md`):

| Role | Token / Value | Usage |
| :--- | :--- | :--- |
| Canvas | `#111214` | Primary dark background |
| Surface | `#17191d` | Cards, log panels, Huginn backdrop |
| Elevated | `#202329` | Controls, active rows, keycaps |
| Hairline | `rgba(242, 244, 247, 0.08)` / `0.16` | Subtle 1px dividers & borders |
| Text Primary | `#f2f4f7` | Headlines, primary UI text, alabaster CTAs |
| Text Secondary | `#9ca3af` | Body prose, subtitles |
| Text Muted | `#727885` | Timestamps, meta, coordinates |
| Primary Accent | `#ea8846` (Signal Copper) | Used sparingly: 2px left active bar, key highlight, Huginn lens glint |
| Alert Semantic | `#e05555` | Confirmed compromise / malicious line / alert lens only |
| Success Semantic | `#3fb984` | Verified flag / clean check only |

- **Typography:** `IBM Plex Sans` (`400`/`500`/`600`, Cyrillic) for all Russian text and subtitles; `JetBrains Mono` (`400`/`500`) for logs, IPs, CLI commands, coordinates (`01`, `M01`, `L0`) and keycaps.
- **Signature Visual Motif:** `2px` left accent bar (`#ea8846` or `#e05555`) on active cards/callouts + clean monochrome coordinates.
- **Mascot (Huginn):** Always use the matte-obsidian sculpted raven renders in `src/assets/huginn/` (`huginn-calm.webp`, `huginn-proud.webp`, `huginn-alert.webp`, `huginn-sovereign.webp`) or the angular vector raven mark (`public/favicon.svg`). Never use cartoon birds or wireframe clipart.

## 3. Editorial Voice (Russian)
- **Character:** Точный, собранный, полевой (exact, composed, field-ready). Like a senior SOC analyst on night shift explaining a real incident to a sharp junior.
- **Huginn Persona:** Dry, concise, lightly ironic, never clownish or spammy. No "Кар!", no anime/cyberpunk cosplay.
- **Hard Bans:**
  - Zero `!` exclamation marks in titles, subtitles, CTAs, and badges (use calm periods or none).
  - Zero ALL-CAPS shouting (`СРОЧНО`, `ВЗЛОМ ВЕКА`) and zero decorative `//` slash spam.
  - Zero infobiz hype: *«стань хакером за 3 дня»*, *«секретная методика»*, *«прокачай карьеру в 10 раз»*, *«уникальный AI-курс»*.
  - Zero fake movie handles (`zero_cool`, `acid_burn`, `Silverhand`).
- **Good vs Bad Examples:**
  - Bad: `🔥 КАК ХАКЕРЫ ВЗЛОМАЛИ СЕРВЕР!! СМОТРИ ДО КОНЦА И ЗАЛЕТАЙ В БОТА!!`
  - Good: `Три часа ночи. Реплика БД грузит CPU на 100%, а админ клянётся, что сервер никто не трогал. Открываем auth.log.`

## 4. Real Case IDs & Deep-Link Attribution Rules
Every external link into CyberZero MUST carry a clean lowercase `ref` token (`^[a-z0-9_-]{1,64}$`, zero PII).

- Bot launch with source only: `https://t.me/<BOT_USERNAME>?start=ref_<source>`
- Bot launch directly into a built-in case (opens in 1 click without confirm):
  `https://t.me/<BOT_USERNAME>?start=<case_id>__ref_<source>`

### Built-In IDs (`src/data/incidentsData.ts`)
- **Black Archive Dossiers:** `dossier_stuxnet`, `dossier_solarwinds`, `dossier_equifax`
- **Practice Range Cases:**
  - `case_linux_suid_cron` — Дело №01: «Призрак в Cron» (`auth.log`, `/etc/crontab`, SUID)
  - `case_windows_registry_persistence` — Дело №02: «Анафема в реестре» (Windows Persistence)
  - `case_web_sqli_webshell` — Дело №03: «Тень в access.log» (SQLi & Webshell)
  - `case_phishing_email_powershell` — Дело №04: «Письмо из бухгалтерии» (Phishing + Sysmon PowerShell)
  - `case_ssh_cron_persistence` — Дело №05: «Скрытый ключ в Cron» (SSH Brute-Force)
  - `case_ad_kerberoasting` — Дело №06: «Билет на RC4» (AD Kerberoasting, Event ID 4769)

### Source Naming Convention (`<source>`)
- Vertical video: `v01_stuxnet`, `v02_cron`, `v03_solarwinds`, etc. (prefix `yt_`, `ig_`, `tt_`, `vk_` if split per platform).
- Telegram channel: `tg_pin`, `tg_post_01`, `ugc_week1`.
- Longreads: `habr_01`, `pikabu_01`.
