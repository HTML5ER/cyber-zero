---
name: cyberzero-tma-qa
description: Runbook for CyberZero UI and Telegram Mini App visual QA with Playwright across viewports and themes.
---

# CyberZero TMA QA Runbook

Use before shipping UI changes to verify Obsidian Instrument v2 (`DESIGN.md`) and Telegram Mini App layout.

## 1. Build & Serve Preview
```bash
npm run build && npx vite preview --host 127.0.0.1 --port 4173
```

## 2. Playwright Verification Matrix
Check both viewports:
- **Mobile / TMA**: `390x844`
- **Desktop**: `1280x800`

Check all 3 themes (toggle via theme switch or root class):
- `.theme-matrix` (Обсидиан, default)
- `.theme-amber` (Охра)
- `.theme-cyan` (Кобальт)

## 3. Pass Criteria
- **Zero horizontal overflow**: `document.documentElement.scrollWidth <= window.innerWidth` on every primary tab and open lesson/case view.
- **Zero runtime errors**: no `console.error` or uncaught `pageerror`.
- **Mobile reachability (`390x844`)**: Sound/Theme controls accessible, touch targets `>= 44px`, bottom nav doesn't cover content, logs/IoCs selectable, `BackButton` wired on sub-views.
- **Visual tokens (`DESIGN.md`)**: no neon glow/scanlines, no clipped text, `tabular-nums` on counters.

## 4. On-Demand Playwright MCP (Zero Background Quota Tax)
Antigravity `mcp_config.json` does not support a `"disabled": true` flag, so Playwright MCP is **not** kept active by default. When you need browser tools:

1. Add this entry temporarily to `~/.gemini/config/mcp_config.json` (pin a specific version instead of `@latest`, or install globally once with `npm i -g @playwright/mcp@0.0.28` and use `"command": "playwright-mcp"`):
```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": [
        "-y",
        "@playwright/mcp@0.0.28",
        "--headless",
        "--executable-path=/usr/bin/chromium"
      ]
    }
  }
}
```
2. Run `/mcp` in Antigravity CLI to reload/enable the server for the QA session, then disable or remove it after QA so tool schemas don't consume tokens in normal coding sessions.
