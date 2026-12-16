# CYBER//ZERO — Telegram-бот (`HUGINN // RECON_AI`)

Минималистичный long-polling бот на `grammy` без лишних зависимостей для запуска Telegram Mini App **CYBER//ZERO** (с поддержкой deep-link `/start <case_id>`, `/help` и `/feedback`).

---

## 1. Быстрый локальный запуск (Field Test)

Требования: **Node.js 20+** (рекомендуется Node 22).

```bash
cd telegram-bot-template
npm install
cp .env.example .env
```

Откройте `.env` и заполните переменные:

- `BOT_TOKEN` — токен от `@BotFather`.
- `WEB_APP_URL` — HTTPS-адрес развернутого Mini App (по умолчанию `https://html5er.github.io/cyber-zero/`).
- `ADMIN_CHAT_ID` — *(опционально)* ваш числовой Telegram ID для получения сообщений из `/feedback`.

Запуск:

```bash
npm start
```

Остановка — `Ctrl+C` (поддерживается graceful shutdown по `SIGINT`/`SIGTERM`).

---

## 2. Деплой 24/7 на Linux VPS (`systemd`)

1. Скопируйте файлы бота на сервер в `/opt/cyber-zero-bot`:

   ```bash
   sudo mkdir -p /opt/cyber-zero-bot
   sudo cp bot.js package.json package-lock.json .env.example /opt/cyber-zero-bot/ 2>/dev/null || sudo cp bot.js package.json .env.example /opt/cyber-zero-bot/
   cd /opt/cyber-zero-bot
   sudo npm install --omit=dev
   ```

2. Создайте `/opt/cyber-zero-bot/.env` на базе `.env.example` и ограничьте права доступа:

   ```bash
   sudo cp /opt/cyber-zero-bot/.env.example /opt/cyber-zero-bot/.env
   sudo nano /opt/cyber-zero-bot/.env
   sudo chmod 600 /opt/cyber-zero-bot/.env
   ```

3. Установите и запустите unit `cyber-zero-bot.service`:

   ```bash
   sudo cp cyber-zero-bot.service /etc/systemd/system/cyber-zero-bot.service
   sudo systemctl daemon-reload
   sudo systemctl enable --now cyber-zero-bot
   ```

4. Проверка статуса и логов:

   ```bash
   sudo systemctl status cyber-zero-bot
   sudo journalctl -u cyber-zero-bot -f
   ```

---

## 3. Настройка Menu Button в `@BotFather`

Чтобы кнопка открытия Mini App отображалась прямо рядом с полем ввода в Telegram:

1. Откройте `@BotFather` и выполните `/mybots`.
2. Выберите вашего бота → **Bot Settings** → **Menu Button** → **Configure menu button** (или команду `/setmenubutton`).
3. Укажите URL:
   `https://html5er.github.io/cyber-zero/`
4. Задайте название кнопки, например:
   `CYBER//ZERO`
