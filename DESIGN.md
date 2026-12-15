# CYBER//ZERO — Style Reference

## Tokens — Colors

Semantic CSS custom properties are defined in `src/index.css` on `:root` / `.theme-matrix` (default), `.theme-amber`, and `.theme-cyan`.

### Surface & Text Neutrals

| Role | Token | Matrix (`.theme-matrix`) | Amber (`.theme-amber`) | Cyan (`.theme-cyan`) | Where it's used |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Page background | `--bg-base` | `#060a08` | `#0a0805` | `#05090c` | `<body>` and root wrapper in `src/App.tsx` |
| Card / panel surface | `--bg-surface` | `#0b120e` | `#120e08` | `#0a1116` | Sticky header, mobile bottom bar, cards, panels |
| Elevated surface | `--bg-elevated` | `#111c16` | `#1c150c` | `#101b22` | Hover states, nested tiles, active list items |
| Terminal / code well | `--bg-terminal` | `#040705` | `#060503` | `#030608` | Footer, scrollbar track, CLI/log blocks |
| Subtle border | `--border-subtle` | `rgba(0, 230, 118, 0.18)` | `rgba(255, 176, 0, 0.2)` | `rgba(0, 216, 245, 0.2)` | Dividers, inactive card borders, nav borders |
| Strong border | `--border-strong` | `rgba(0, 230, 118, 0.42)` | `rgba(255, 176, 0, 0.45)` | `rgba(0, 216, 245, 0.45)` | Active cards, buttons, badges, inputs |
| Primary text | `--text-primary` | `#e6f1eb` | `#f5efe6` | `#e6f4f8` | Headings, body copy, primary values |
| Secondary text | `--text-secondary` | `#9bb5a8` | `#c2b299` | `#9bb8c4` | Supporting labels, inactive nav items (WCAG AA >= 4.5:1) |
| Muted text | `--text-muted` | `#718f80` | `#8f7f67` | `#6f8d99` | Footer metadata, timestamps, hints |

### Accent & Status

| Role | Token | Matrix | Amber | Cyan | Where it's used |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Primary accent | `--accent` | `#00e676` | `#ffb000` | `#00d8f5` | Active tab, primary CTAs, XP badge, focus ring |
| Accent RGB | `--accent-rgb` | `0, 230, 118` | `255, 176, 0` | `0, 216, 245` | Opacity-alpha tints via `rgba(var(--accent-rgb), ...)` |
| Bright accent | `--accent-bright` | `#69f0ae` | `#ffd166` | `#6be8fa` | Hover state on filled accent CTAs |
| Dim accent | `--accent-dim` | `#006633` | `#7a5200` | `#006b7a` | Scrollbar thumb |
| Ink on accent | `--accent-ink` | `#04110a` | `#04110a` | `#04110a` | Text/icon color inside filled `--accent` CTAs and `::selection` |
| Danger | `--status-danger` | `#ff4d6d` | `#ff4d6d` | `#ff4d6d` | HP (`lives`), muted sound icon, error states |
| Warning | `--status-warn` | `#ffb020` | `#ffb020` | `#ffb020` | Daily streak badge, caution alerts |
| Info | `--status-info` | `#38bdf8` | `#38bdf8` | `#38bdf8` | Informational callouts |
| Success | `--status-success` | `#22c55e` | `#22c55e` | `#22c55e` | Completed nodes, passed checks |

## Tokens — Typography

Fonts are loaded in `index.html` (with Cyrillic support) and mapped in `src/index.css` via `@theme`:

- **UI Sans (`--font-sans` / `font-sans`)**: `'IBM Plex Sans', system-ui, -apple-system, sans-serif` (weights `400`, `500`, `600`, `700`). Default body font for prose, descriptions, and UI labels.
- **Terminal Mono (`--font-mono` / `font-mono`)**: `'JetBrains Mono', ui-monospace, monospace` (weights `400`, `500`, `600`, `700`). Used for brand header, stats (`HP`, `Streak`, `XP`), CLI labs, logs, IoCs, and code snippets.

### Type Scale

- **Page / Section Heading**: `text-base` (`16px`) to `text-lg` (`18px`), `font-bold`, `leading-snug`.
- **Body / Prose**: `text-sm` (`14px`) to `text-xs` (`12px`), `font-sans`, `leading-relaxed`.
- **Labels, Badges & Nav**: `text-xs` (`12px`) minimum for all interactive labels, status pills, and navigation items (`font-medium` or `font-bold`).
- **ASCII Art Only**: `text-[7px]`–`text-[8px]` `leading-tight` `font-mono` (decorative, hidden on mobile).

## Tokens — Spacing & Shapes

- **Spacing steps**: `4px` (`gap-1`, `p-1`), `8px` (`gap-2`, `p-2`), `12px` (`px-3`, `gap-3`), `16px` (`p-4`, `space-y-4`), `24px` (`p-6`, `space-y-6`).
- **Corner radius**: Single radius personality — `rounded` (`4px`) for cards, buttons, badges, and inputs (`rounded-full` only for tiny status dots).
- **Borders**: `1px` solid (`border` with `--border-subtle` or `--border-strong`); `2px` bottom/top active indicator on navigation tabs.
- **Focus & Motion**: Global `*:focus-visible` uses `outline: 2px solid var(--accent); outline-offset: 2px;`. `@media (prefers-reduced-motion: reduce)` disables all animations and transitions.
- **CRT Effects**: `.crt-overlay` uses subtle `rgba(0, 0, 0, 0.09)` scanlines; `.crt-vignette` uses `rgba(0, 0, 0, 0.45)` on desktop and is disabled (`display: none`) below `768px`.

## Components

- **Top Header (`src/components/Header.tsx`)**: Sticky `bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)]`. Mobile single-row `h-12`, desktop `md:py-2`. Brand button + HP + Streak + Rank (desktop) + XP + Sound + Theme toggles. Interactive buttons have `min-w-[36px] min-h-[36px]`.
- **Desktop Navigation**: `hidden md:flex` horizontal tab bar inside `<header>`, `border-t border-[var(--border-subtle)]`, `aria-current="page"` on active tab.
- **Mobile Bottom Tab Bar**: `fixed bottom-0 inset-x-0 z-40 md:hidden bg-[var(--bg-surface)]/95 backdrop-blur border-t border-[var(--border-subtle)] safe-area-bottom`. 5 equal columns (`Status`, `Map`, `Cases`, `Blitz`, `Dossier`), `lucide-react` icons, `12px` (`text-xs`) labels, `min-h-[52px]` tap targets, `aria-current="page"`.
- **Cards**: `bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded p-4` (or `p-5`). Hover/active cards step up to `border-[var(--border-strong)]` or `bg-[var(--bg-elevated)]`.
- **Primary CTA**: Filled `bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-bright)] font-bold rounded`.
- **Secondary / Quiet Button**: `border border-[var(--border-strong)] text-[var(--accent)] hover:bg-[var(--accent)]/15 rounded`.
- **Icons**: `lucide-react` only (no UI emojis).

## Layout

- **Container**: Centered `max-w-4xl mx-auto` (`896px`).
- **Main Content Padding**: `px-3 sm:px-4 pt-4 sm:pt-6 pb-24 md:pb-8` (`pb-24` on mobile prevents the fixed Bottom Tab Bar from covering content).
- **Breakpoints**: Mobile-first (`390x844` Telegram Mini App viewport), `sm:` (`640px`), `md:` (`768px` switches from mobile bottom bar to desktop top nav bar and enables `.crt-vignette`).

## Do's and Don'ts

- **Do** use semantic CSS variables (`var(--bg-surface)`, `var(--text-primary)`, `var(--accent)`, etc.) for all colors.
- **Do** use `font-sans` for Russian prose/explanations and `font-mono` for terminal commands, logs, IoCs, and numeric counters.
- **Do** keep all interactive targets at least `36px` (header controls) or `52px` (bottom tab bar) and all UI labels at least `12px` (`text-xs`).
- **Don't** hardcode `#00ff66`, `#caffd8`, `#020804`, or `#00170a` in new or edited components.
- **Don't** use UI emojis in place of `lucide-react` icons.
- **Don't** add `crt-vignette` or heavy scanlines on mobile viewports (`< 768px`).

## Agent Prompt Guide

Read `DESIGN.md` before changing any UI. Use the semantic CSS variables from `src/index.css` (`--bg-base`, `--bg-surface`, `--bg-elevated`, `--border-subtle`, `--border-strong`, `--text-primary`, `--text-secondary`, `--accent`, `--accent-ink`, `--status-*`) so Matrix, Amber, and Cyan themes stay consistent with zero green leaks. Keep `rounded` (4px) corners, `IBM Plex Sans` for UI copy, `JetBrains Mono` for terminal/code, `lucide-react` icons, and `pb-24 md:pb-8` clearance for the mobile bottom tab bar.

## Open questions

- **Legacy hardcoded `#00ff66` utilities**: Remaining unmigrated files (`src/data/rankRegistry.ts` and unedited `src/components/curriculum/*` interactive labs) still contain legacy `#00ff66`, `#caffd8`, `#020804`, and `#00170a` Tailwind classes. `src/index.css` currently remaps them (including `border-l-[#00ff66]` and green `shadow-[...]` glows) for `.theme-amber` and `.theme-cyan`; migrate those remaining files to semantic `var(--...)` tokens incrementally.
- **Sub-12px micro-labels**: Older components still use `text-[10px]` / `text-[11px]` in a few secondary badges and captions; standardize them to `text-xs` (`12px`) as those views are updated.
