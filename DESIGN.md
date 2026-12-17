# CYBERZERO v2 — Obsidian Instrument Design Reference

## Direction

- **Product:** Практический русскоязычный тренажёр и рабочая станция по кибербезопасности для начинающих и джуниор-специалистов: модульное обучение, разбор SIEM-логов и VFS-инцидентов, блиц-сборка CLI и квалификационное досье.
- **Character:** Точный, собранный, полевой (exact, composed, field-ready).
- **World:** Ночная смена SOC и швейцарский промышленный полевой прибор: матовый графит и обсидиан корпусов, спокойные тонкие границы, алебастровые главные кнопки и один сдержанный медный сигнальный акцент вместо кислотного неона.
- **Moments:** (1) Живой инструментарий расследования — поток SIEM-логов, VFS-терминал и технические схемы (`CyberVisualScene` blueprints); (2) Ворон-разведчик HUGINN (`HuginnAvatar`) как скульптурный обсидианово-графитовый объект и сплит-шкала специализации Red / Blue / Purple в досье.
- **Signature:** Моноширинные координатные индексы и клавиши-кейкапы (`01`–`05`, `M01`, `L0`, `Tab`) + тонкий вертикальный маркер `2px` слева у активных операционных карточек и выбранных пунктов навигации.

---

## Tokens — Colors

Semantic CSS custom properties are defined in `src/index.css` on `:root` / `.theme-matrix` (default **Обсидиан** / `OBS`), `.theme-amber` (**Охра** / `OCH`), and `.theme-cyan` (**Кобальт** / `COB`). Surfaces stay calm, ultra-low-saturation dark graphite; color lives in one disciplined accent and real semantic states.

### Surface & Text Neutrals

| Role | Token | Обсидиан (`.theme-matrix`, default) | Охра (`.theme-amber`) | Кобальт (`.theme-cyan`) | Where it's used |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Deepest rail / code well | `--bg-rail` / `--bg-terminal` | `#0c0d0f` | `#0e0d0b` | `#0a0c10` | Desktop left rail, footer, CLI/log wells |
| Page background | `--bg-base` | `#111214` | `#141310` | `#0f1218` | `<body>` and root wrapper in `src/App.tsx` |
| Card / panel surface | `--bg-surface` | `#17191d` | `#1b1916` | `#151922` | Cards, mobile top/bottom bars, panels |
| Elevated surface | `--bg-elevated` | `#202329` | `#25221d` | `#1e2431` | Active rows, secondary buttons, inputs, nested tiles |
| Subtle hairline | `--border-subtle` | `rgba(242, 244, 247, 0.08)` | `rgba(242, 237, 228, 0.08)` | `rgba(238, 242, 248, 0.08)` | Card borders, dividers, inactive controls |
| Strong hairline | `--border-strong` | `rgba(242, 244, 247, 0.16)` | `rgba(242, 237, 228, 0.16)` | `rgba(238, 242, 248, 0.16)` | Focused inputs, active containers, secondary CTAs |
| Primary text | `--text-primary` | `#f2f4f7` | `#f2ede4` | `#eef2f8` | Headings, body copy, primary values, primary button fill |
| Secondary text | `--text-secondary` | `#9ca3af` | `#a8a093` | `#98a2b3` | Descriptions, inactive nav labels |
| Muted text & icons | `--text-muted` | `#727885` | `#7d766b` | `#707a8c` | Meta, coordinates (`01`–`05`), default icon color |

### Accent & Toned Semantic Status

| Role | Token | Обсидиан | Охра | Кобальт | Meaning |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Primary accent | `--accent` | `#ea8846` | `#d9a441` | `#5296f0` | Active nav `2px` bar, progress fill, focus ring, key metric |
| Accent RGB | `--accent-rgb` | `234, 136, 70` | `217, 164, 65` | `82, 150, 240` | Alpha tints (`rgba(var(--accent-rgb), ...)`) |
| Bright accent | `--accent-bright` | `#f29f66` | `#e6b963` | `#74aef5` | Subtle hover highlight on accent elements |
| Dim accent | `--accent-dim` | `#5c351b` | `#574118` | `#1d3c66` | Low-contrast accent fills |
| Ink on accent | `--accent-ink` | `#111214` | `#141008` | `#0a1019` | Text/icon color inside accent fills and `::selection` |
| Success | `--status-success` | `#3fb984` | `#3fb984` | `#3fb984` | Passed checks, completed lessons/cases |
| Danger | `--status-danger` | `#e05555` | `#e05555` | `#e05555` | Critical HP (`<= 2`), errors, Red Team track |
| Warning | `--status-warn` | `#d9a441` | `#d9a441` | `#d9a441` | Caution states, Purple track |
| Info | `--status-info` | `#5296f0` | `#5296f0` | `#5296f0` | Informational callouts, Blue Team track |

---

## Tokens — Typography (Cyrillic-native)

Loaded via Google Fonts in `index.html` and mapped in `src/index.css`:

- **UI & Prose (`--font-sans` / `font-sans`):** `'IBM Plex Sans', system-ui, -apple-system, sans-serif` — weights `400`, `500`, `600`.
- **Coordinates, Figures & Code (`--font-mono` / `font-mono`):** `'JetBrains Mono', ui-monospace, monospace` — weights `400`, `500`.

### Rules & Scale

- **Weights:** `400` (regular) and `500` (medium) across UI chrome; `600` (semibold) sparingly for logo wordmark or key callouts. No `700`/`font-bold` headings.
- **Case:** Sentence case everywhere in navigation, headings, buttons, badges, and labels (preserve genuine technical acronyms like `SIEM`, `VFS`, `CLI`, `IoC`, `CIA`, `XP`, `HP`, `SEC-0`, `M01`, `L0`). No `uppercase tracking-wider/widest`.
- **Figures:** Always apply `tabular-nums` to XP, HP, timers, counts, and percentages.
- **No italic in UI:** Style semantic `<em>` tags inside lesson prose with `not-italic font-medium text-[var(--text-primary)]`.
- **Scale:**
  - Meta / keycaps / mono indices: `12px` (`text-xs`), `leading-4`
  - Captions / secondary copy: `13px–14px` (`text-[13px]` / `text-sm`), `leading-5`
  - Body / nav / buttons: `14px–15px` (`text-sm` / `text-[15px]`), `leading-relaxed` for prose
  - Card / section title: `16px–18px` (`text-base` / `text-lg`), `font-medium`
  - Page title: `24px–28px` (`text-2xl`), `font-medium`, `tracking-[-0.015em]`
  - Hero figures: `28px–32px`, `font-medium font-mono tabular-nums`

---

## Tokens — Spacing, Nested Radii, Icons & Motion

- **4px Grid:** Strictly multiples of `4px` (`4, 8, 12, 16, 20, 24, 32` — `gap-1/2/3/4/6`, `p-3/4/5/6`, `space-y-4/6`). Touch targets `>= 44px` (`min-h-[44px]`), mobile bottom tab bar `min-h-[56px]`.
- **Nested Radii:**
  - Outer panels (`p-5` / `p-6`): `rounded-2xl` (`16px`, `--radius-panel`)
  - Compact cards (`p-4`): `rounded-xl` (`12px`, `--radius-card`)
  - Buttons, inputs, nav rows, inner cards: `rounded-lg` (`8px`, `--radius-control`)
  - Keycaps, mono indices, tags: `rounded-md` (`6px`, `--radius-chip`)
  - Status dots (`6px–8px`): `rounded-full`
- **Icons:** `lucide-react` exclusively, `w-4 h-4` (`16px`) or `w-[18px] h-[18px]` in primary rail nav, `strokeWidth={1.5}`, aligned in a fixed icon slot (`w-5`), taking `--text-muted` / `--text-secondary` (or `--accent` strictly on active nav). Zero UI emojis, zero `<Sparkles>`, zero decorative flanking icons.
- **Buttons:**
  - **Primary CTA (max 1 per view):** Alabaster fill `bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium rounded-lg active:scale-[0.98]`.
  - **Secondary CTA:** `bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)] rounded-lg`.
  - **Ghost / Quiet link:** `text-[var(--text-secondary)] hover:text-[var(--text-primary)]`.
- **Depth & Motion:**
  - Depth on dark comes from surface steps (`--bg-rail` -> `--bg-base` -> `--bg-surface` -> `--bg-elevated`) and hairlines. Zero CRT scanlines/flicker/vignettes, zero colored shadows (`shadow-[0_0_*]`), zero `.text-glow-*` / `.box-glow-*`.
  - Single easing curve: `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`. Durations: `150ms` hover/press, `200ms` popover, `300ms` view entrance (`.view-enter`). Never use `transition-all`, `animate-pulse`, `animate-ping`, `animate-spin` on decorative chrome, or `hover:scale`.
  - Global `*:focus-visible` uses `outline: 2px solid var(--accent); outline-offset: 2px;`. `@media (prefers-reduced-motion: reduce)` disables all animations and transitions.

---

## Layout Architecture

- **Desktop (`lg:` >= 1024px):** Full-viewport flex shell (`min-h-screen lg:flex`). Fixed `248px` left navigation rail (`<aside>` inside `Header.tsx`, `bg-[var(--bg-rail)] border-r border-[var(--border-subtle)]`) + fluid main content column (`flex-1 min-w-0 flex flex-col`) capped at `max-w-[1160px] mx-auto px-6 lg:px-8 py-6 lg:py-8`, with a quiet single-line footer pinned at column bottom.
- **Mobile / Telegram Mini App (`< lg`, tested at `390x844`):** Sticky `52px` top bar (`bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)]`) + fixed `56px` bottom 5-tab bar (`safe-area-bottom`), with `pb-24 lg:pb-8` bottom clearance on `<main>`.

---

## Do's and Don'ts

- **Do** use semantic CSS variables (`var(--bg-rail)`, `var(--bg-base)`, `var(--bg-surface)`, `var(--bg-elevated)`, `var(--border-subtle)`, `var(--border-strong)`, `var(--text-primary)`, `var(--text-secondary)`, `var(--text-muted)`, `var(--accent)`, `var(--status-*)`).
- **Do** use Alabaster (`bg-[var(--text-primary)] text-[var(--bg-base)]`) for the single primary CTA per view and reserve `--accent` for the active `2px` bar, progress fills, focus rings, and one key metric.
- **Do** write calm, exact Russian in sentence case with proper pluralization (`1 день / 2 дня / 5 дней`) and `tabular-nums` on all numbers.
- **Don't** re-introduce CRT scanlines, screen flicker, neon green `#00ff66`/`#00e676`, Tailwind `purple-*`, `shadow-[0_0_*]` glows, `transition-all`, `animate-pulse`, `font-bold`, `uppercase tracking-wider`, or exclamation marks in UI chrome.
