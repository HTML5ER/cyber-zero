# CYBERZERO — Органическая рекламная кампания ($0 бюджет · без VPS · 4 недели)

> **Цель:** органический рост подписчиков Telegram-канала и активных пользователей CyberZero Mini App без затрат на рекламу и сервер.
> **Продукт (актуальное состояние):** 28 модулей (`SEC-0`..`SEC-5`, 112 уроков, 420 экзаменационных вопросов), 3 ветки специализации (`Blue` / `Red` / `Purple`), `HttpInspectLab`, VFS-терминал Linux, SIEM-монитор, 6 готовых расследований `IncidentHub`, 6 сквозных Boss Raids, Конструктор кейсов и «Чёрный архив».
> **Аудитория:** студенты IT/ИБ, джуны, сисадмины и разработчики 16–28 лет, которые хотят разбирать реальные логи, HTTP и код вместо курсов со слайдами за 150 000 ₽.
> **Стратегия входа:** **Текст-first + мягкий вход в видео** (Telegram-канал `@cyberzero_lab` + инженерный лонгрид в Песочницу Хабра + загадка на Pikabu + нативные ответы в IT-чатах; параллельно 1–2 faceless-ролика в неделю на YouTube Shorts, VK Клипы и TikTok с озвучкой ElevenLabs).
> **Рабочие материалы запуска:** папка [docs/campaign/](./docs/campaign/).

---

## 1. Архитектура воронки без VPS (Direct Mini App + Invite-ссылки)

Без запущенного `bot.js` на VPS обычные ссылки `?start=...` ведут в пустой чат бота без ответа. Вместо этого кампания использует **Direct Mini App** (`https://t.me/cyber_zerobot/cyberzeroDeck?startapp=...`), который уже поддержан на клиенте в [src/utils/telemetry.ts](./src/utils/telemetry.ts) (`Telegram.WebApp.initDataUnsafe.start_param`) и [src/App.tsx](./src/App.tsx).

- **Приземление с Хабра и Pikabu:** два пути — основная ссылка в Telegram-канал (`@cyberzero_lab` через уникальную invite-ссылку для точного подсчёта подписок) + прямая кнопка запуска живого Дела №01 в Mini App (`?startapp=case_linux_suid_cron__ref_habr_01`).
- **Приземление из видео (YouTube Shorts / VK Клипы / TikTok):** строго в Telegram-канал через отдельную invite-ссылку на каждую площадку, чтобы копить базу подписчиков и видеть конверсию каждого канала в статистике Telegram.
- **Переход к VPS / `bot.js` (опционально позже):** когда потребуется централизованный `/stats` и `/feedback`, скрипт [telegram-bot-template/bot.js](./telegram-bot-template/bot.js) и systemd-юнит уже готовы.

### Таблица рабочих Direct Mini App ссылок и Invite-меток

Все ссылки настроены под `@cyber_zerobot` (`cyberzeroDeck`) и канал [`@cyberzero_lab`](https://t.me/cyberzero_lab).

| Площадка / актив | Тип ссылки | Рабочая ссылка | Куда приземляет |
| :--- | :--- | :--- | :--- |
| Хабр → Канал | Invite-ссылка TG | `https://t.me/+AFDd4GE9E2AxYWYy` | Telegram-канал (учёт подписок с Хабра) |
| Хабр → Дело №01 | Direct Mini App | `https://t.me/cyber_zerobot/cyberzeroDeck?startapp=case_linux_suid_cron__ref_habr_01` | Дело №01 (`auth.log` + `/etc/crontab`) в 1 клик |
| Pikabu → Канал | Invite-ссылка TG | `https://t.me/+1znv647viuozYTEy` | Telegram-канал (учёт подписок с Pikabu) |
| Pikabu → Дело №01 | Direct Mini App | `https://t.me/cyber_zerobot/cyberzeroDeck?startapp=case_linux_suid_cron__ref_pikabu_01` | Дело №01 в 1 клик |
| YouTube Shorts → Канал | Invite-ссылка TG | `https://t.me/+DccXQl_gzaQ5M2Ey` | Telegram-канал (учёт подписок с Shorts) |
| VK Клипы → Канал | Invite-ссылка TG | `https://t.me/+69vH7ucbaTkyZDJi` | Telegram-канал (учёт подписок с VK) |
| TikTok → Канал | Invite-ссылка TG | `https://t.me/+1d-02bypZtwxMWY6` | Telegram-канал (учёт подписок с TikTok) |
| IT-чаты → Канал | Invite-ссылка TG | `https://t.me/+63_Kt3E7tUI3ODFi` | Telegram-канал (учёт переходов из чатов) |
| Шапка / закреп канала | Direct Mini App | `https://t.me/cyber_zerobot/cyberzeroDeck?startapp=ref_tg_pin` | Главная панель (Модуль 1 / Выбор трека) |
| Пост: Stuxnet (2010) | Direct Mini App | `https://t.me/cyber_zerobot/cyberzeroDeck?startapp=dossier_stuxnet__ref_tg_stuxnet` | «Чёрный архив» (Stuxnet) |
| Пост: Дело №01 (Cron) | Direct Mini App | `https://t.me/cyber_zerobot/cyberzeroDeck?startapp=case_linux_suid_cron__ref_tg_c01` | Дело №01 «Призрак в Cron» |
| Пост: Дело №03 (SQLi) | Direct Mini App | `https://t.me/cyber_zerobot/cyberzeroDeck?startapp=case_web_sqli_webshell__ref_tg_c03` | Дело №03 «Тень в access.log» |
| Пост: Дело №04 (Phish) | Direct Mini App | `https://t.me/cyber_zerobot/cyberzeroDeck?startapp=case_phishing_email_powershell__ref_tg_c04` | Дело №04 «Письмо из бухгалтерии» |
| Пост: Дело №06 (AD) | Direct Mini App | `https://t.me/cyber_zerobot/cyberzeroDeck?startapp=case_ad_kerberoasting__ref_tg_c06` | Дело №06 «Билет на RC4» |
| UGC-челлендж недели | Direct Mini App | `https://t.me/cyber_zerobot/cyberzeroDeck?startapp=ref_ugc_week1` | Главная + Конструктор кейсов |

> **Интеграция в коде:** в [src/utils/caseSharing.ts](./src/utils/caseSharing.ts) и `.github/workflows/deploy-pages.yml` прописан реальный `VITE_TELEGRAM_BOT_URL=https://t.me/cyber_zerobot/cyberzeroDeck`, а внутри приложения (`ProfileView` и экран принятого отчёта `IncidentHub`) добавлена спокойная ссылка на `@cyberzero_lab`.

---

## 2. Faceless-продакшн (1–2 ролика в неделю · ElevenLabs)

Визуальный код роликов повторяет интерфейс CyberZero (**Obsidian Instrument v2**), без матричного зелёного неона, масок и капслок-криков.

- **Площадки старта:** YouTube Shorts + VK Клипы + TikTok (один и тот же мастер-файл 9:16; Reels подключается опционально на Неделе 3).
- **Формат:** 9:16 (`1080×1920`), **38–46 секунд**.
- **Палитра:** фон `#111214`, карточки `#17191d`, тонкие рамки `rgba(242,244,247,0.12)`, текст `#f2f4f7`, один акцент на кадре — сигнальная медь `#ea8846` (или `#e05555` на строке компрометации).
- **Шрифты:** `IBM Plex Sans Medium` (субтитры, sentence case, без `!` и капса) + `JetBrains Mono` (логи, IP, команды).
- **Озвучка (ElevenLabs):** спокойный, ровный мужской голос на чуть сниженной скорости (`stability ~0.55`, без рекламной интонации). Пауза `0.6–1.0 сек` на кульминации-загадке.
- **Структура кадра:**
  1. `0–3 сек` — хук (1 строка лога или факт + тихий клик SIEM).
  2. `3–25 сек` — скринкаст CyberZero (`IncidentHub`, `HttpInspectLab`, схемы `MediaSimCard`) с плавным зумом `100% → 108%`.
  3. `25–36 сек` — клиффхэнгер на конкретной аномалии лога.
  4. `36–44 сек` — появление обсидианового ворона (`huginn-calm.webp` / `huginn-alert.webp`) и спокойный CTA в Telegram-канал.

---

## 3. Календарь спринта (Текст-first · 4 недели)

| Неделя | Текстовые площадки (главный фокус) | Telegram-канал (3–4 поста) | Мягкий тест видео (1–2 ролика · Shorts + VK + TikTok) |
| :--- | :--- | :--- | :--- |
| **Неделя 1: Упаковка и старт** | 1. Настройка `/newapp`, канала и 5 invite-ссылок<br>2. **Публикация статьи #1 в Песочницу Хабра** (28 модулей, `CloudStorage <= 3900 B`, редизайн, Дело №01)<br>3. Дежурство в комментариях Хабра первые 3 часа | 1. Приветственный пост + закреп<br>2. Разбор Дела №01 («Призрак в Cron») со спойлером<br>3. Опрос «Какую ветку выберешь: Blue, Red или Purple» | **V01** — Дело №01 «Призрак в Cron» (скринкаст `auth.log` + озвучка ElevenLabs) |
| **Неделя 2: Pikabu и IT-чаты** | 1. **Пост-загадка на Pikabu** («12 строк из Linux-лога, которые пропускают на собеседовании»)<br>2. Нативные полезные ответы в 3–5 студенческих и IT-чатах (без спама) | 1. Развязка Stuxnet («Чёрный архив»)<br>2. Мини-загадка по `nginx access.log` (Дело №03)<br>3. Пост «Почему курсы за 150к учат слайдам, а не логам»<br>4. Старт UGC-челленджа Конструктора #1 | **V02** — Stuxnet (2010)<br>**V03** — Дело №03 «Тень в access.log» |
| **Неделя 3: Веб, Windows и взаимопиар** | 1. Подготовка статьи #2 для Хабра («5 реальных строк из логов и HTTP, которые пропускают джуны»)<br>2. 1–2 нативных взаимопиара с каналами по Linux/DevOps (1–5к подписчиков) | 1. Разбор Дела №04 (фишинг + PowerShell/Sysmon)<br>2. Разбор HTTP/Code Review из `HttpInspectLab` (`R16`/`P22`)<br>3. Итоги UGC-челленджа #1 | **V04** — Дело №04 «Письмо из бухгалтерии»<br>**V05** — SolarWinds SUNBURST |
| **Неделя 4: Масштабирование** | **Публикация статьи #2 на Хабре / Pikabu** + подведение итогов месяца и решение о подключении Reels/TikTok или VPS-бота | 1. Премьера лучшего UGC-кейса от подписчика<br>2. Разбор Дела №06 (AD Kerberoasting, Event ID 4769)<br>3. Итоги месяца: что зашло, планы по Этапу 4 | **V06** — Кейс победителя UGC-челленджа<br>**V07** — «Найдёшь уязвимую строку в коде за 10 секунд» (`HttpInspectLab`) |

---

## 4. Комплект готовых материалов в `docs/campaign/`

- [docs/campaign/botfather-checklist.md](./docs/campaign/botfather-checklist.md) — пошаговая настройка `/newapp` в `@BotFather`, создание TG-канала, 5 invite-ссылок и список плейсхолдеров для финальной подстановки.
- [docs/campaign/launch-pack-tg.md](./docs/campaign/launch-pack-tg.md) — шапка, bio, аватар, закреплённый навигатор и **7 готовых постов** для первых двух недель канала.
- [docs/campaign/habr-article-01.md](./docs/campaign/habr-article-01.md) — готовый к публикации черновик статьи #1 для **Песочницы Хабра** с местами вставки скриншотов.
- [docs/campaign/pikabu-and-chats.md](./docs/campaign/pikabu-and-chats.md) — пост-загадка для Pikabu + 3 нативных шаблона для профильных IT-чатов.
- `docs/campaign/assets/` — HiDPI-скриншоты актуального UI (`Dashboard`, `Roadmap SEC-5`, `IncidentHub`, `HttpInspectLab`) и квадратный аватар канала на базе `huginn-calm.webp`.

---

## 5. Метрики проверки (раз в неделю по воскресеньям)

Без VPS-бота метрики собираются бесплатно из трёх источников: **Invite Links в статистике Telegram-канала**, **статистика Хабра/Pikabu** (просмотры, закладки, карма) и **YouTube Studio / VK Видео / TikTok Analytics** (досмотры и переходы).

| Метрика | Базовый ориентир (4 недели) | Сигнал «залетает» | Что корректируем, если ниже |
| :--- | :--- | :--- | :--- |
| Хабр #1 (закладки / просмотры) | 3 000+ просмотров, 50+ закладок | 10 000+ просмотров, 200+ закладок | Делаем акцент на живых логах и разборе архитектуры без воды |
| Подписки по invite-ссылке Хабра/Pikabu | 1.5–3% от просмотров статьи | 4%+ | Усиливаем загадку в конце статьи и ценность разбора в канале |
| Досмотр тестовых роликов (Shorts / VK / TikTok) | >= 65% | >= 85% | Сокращаем до 35 сек, ускоряем смену кадров до 2.5 сек |
| Вовлечённость в TG-канале | 15–25% голосов/реакций на загадки | 35%+ и первые UGC-кейсы в комментах | Увеличиваем долю 10-строчных загадок по логам и `HttpInspectLab` |
| Порог перехода к Этапу 4 (бэкенд) | 200+ активных пользователей | Стабильный приток + запросы на лидерборд | Разворачиваем `bot.js` на VPS и проектируем лёгкий бэкенд |
