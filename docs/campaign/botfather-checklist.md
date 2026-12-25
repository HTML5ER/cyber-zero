# Чек-лист настройки перед публикацией (`@BotFather` + Telegram-канал)

- **Direct Mini App (настроено):** `https://t.me/cyber_zerobot/cyberzeroDeck`
- **Telegram-канал (настроено):** [`@cyberzero_lab`](https://t.me/cyberzero_lab)

---

## Шаг 1. Direct Mini App в `@BotFather` (`/newapp`) — выполнено

Обычные ссылки `t.me/<bot>?start=...` требуют запущенного сервера `bot.js`. Ссылки формата **Direct Mini App** (`https://t.me/cyber_zerobot/cyberzeroDeck?startapp=...`) открывают CyberZero напрямую в клиенте Telegram 24/7 без VPS, а параметр `startapp` уже обрабатывается в `src/utils/telemetry.ts` и `src/App.tsx`.

- **Бот:** `@cyber_zerobot`
- **Short name:** `cyberzeroDeck`
- **Web App URL:** `https://html5er.github.io/cyber-zero/`
- **Тест в 1 клик (проверить с телефона из Избранного Telegram):**
  `https://t.me/cyber_zerobot/cyberzeroDeck?startapp=case_linux_suid_cron__ref_smoke`
  - Приложение должно открыться сразу во вкладке **«Кейсы»** на **Деле №01 («Призрак в Cron»)** без окна подтверждения.
  - В `Профиль → Диагностика TMA` в поле `lastTouchRef` должно отобразиться `smoke`.

---

## Шаг 2. Упаковка Telegram-канала (`@cyberzero_lab`)

1. Проверьте оформление канала [https://t.me/cyberzero_lab](https://t.me/cyberzero_lab):
   - **Название:** `CYBERZERO · Полевая ИБ и логи`
   - **Юзернейм:** `@cyberzero_lab`
   - **Аватар:** `docs/campaign/assets/tg-avatar-huginn.png`
   - **Описание (Bio):** скопируйте из [launch-pack-tg.md](./launch-pack-tg.md).
2. Включите **комментарии** (привяжите группу обсуждений) и **реакции** (👍 🔥 👀 ⚡ 🤔).
3. Опубликуйте **Пост #1 (Навигатор)** из `launch-pack-tg.md` и закрепите его.
4. Перед выходом в Песочницу Хабра опубликуйте ещё **2 поста** (Пост #2 — Дело №01 и Пост #3 — Опрос Red/Blue/Purple), чтобы первые гости из статьи не пришли в пустой канал.

---

## Шаг 3. 6 уникальных Invite-ссылок (настроено)

| Название ссылки в TG | Рабочая ссылка | Где используется |
| :--- | :--- | :--- |
| `Habr Article 01` | `https://t.me/+AFDd4GE9E2AxYWYy` | Статья #1 в Песочнице Хабра |
| `Pikabu Riddle 01` | `https://t.me/+1znv647viuozYTEy` | Пост-загадка на Pikabu |
| `YouTube Shorts` | `https://t.me/+DccXQl_gzaQ5M2Ey` | Шапка канала и закреплённый комментарий под Shorts |
| `VK Clips` | `https://t.me/+69vH7ucbaTkyZDJi` | Описание и комментарий под VK Клипами |
| `TikTok` | `https://t.me/+1d-02bypZtwxMWY6` | Ссылка в профиле TikTok и закреп под роликами |
| `IT Chats` | `https://t.me/+63_Kt3E7tUI3ODFi` | Нативные ответы в профильных и студенческих чатах |

---

## Шаг 4. Интеграция ссылок в материалы и код — выполнено

1. Все реальные ссылки и TikTok-канал прописаны в `CAMPAIGN_PLAN.md`, `launch-pack-tg.md`, `habr-article-01.md` и `pikabu-and-chats.md`.
2. Обновлён `VITE_TELEGRAM_BOT_URL=https://t.me/cyber_zerobot/cyberzeroDeck` в `.github/workflows/deploy-pages.yml` и дефолт в `src/utils/caseSharing.ts`.
3. Внутри Mini App (`ProfileView` и карточка принятого отчёта в `IncidentHub`) добавлена спокойная ссылка на `@cyberzero_lab`.
