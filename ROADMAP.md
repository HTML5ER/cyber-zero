# CYBER//ZERO — Роадмап обучения и развития продукта

Этот документ — единый источник правды по двум направлениям:
1. **Роадмап обучения** (какой путь проходит пользователь от нуля и как устроена развилка специализации).
2. **Роадмап продукта** (что и в какой последовательности разрабатывать, не закапываясь в лишнее до релиза).

---

## 1. Видение продукта и границы

- **Формат:** Telegram Mini App с короткими учебными сессиями (3–5 минут), встроенным VFS-терминалом, SIEM/анализом инцидентов (`IncidentHub`), аркадой (`BlitzArcade`) и выходом на бесплатные живые полигоны (`externalLab`).
- **Точка входа:** пользователь с базовым владением ПК, без системного опыта в кибербезопасности.
- **Точка выхода:** уверенный **Junior (SOC L1 / Junior Pentester / база под AppSec)**, который понимает сети, ОС и веб изнутри, умеет читать логи и трафик, знает ключевые атаки и способы защиты, собрал портфолио разборов в `IncidentHub` и прошёл базовые внешние лабы.

---

## 2. Роадмап обучения с развилкой (Branching Curriculum)

```text
[SEC-0: Фундамент IT и ИБ (M01–M05)]
                 │
                 ▼
[SEC-1: Сети, протоколы, Nmap, трафик (M06–M10)]
                 │
                 ▼  ◀══ ТОЧКА РАЗВИЛКИ (выбор специализации пользователем)
        ┌────────┴────────┬────────────────────┐
        ▼                 ▼                    ▼
  🔵 BLUE TEAM       🔴 RED TEAM         🟣 PURPLE / AppSec (v2)
  SOC, DFIR,         Pentest, Web,       Crypto, Code Review,
  Threat Hunting     AD & PrivEsc        DevSecOps, GRC, Карьера
```

### Принцип работы развилки
- Пользователь **обязательно проходит общее ядро** (`SEC-0` и `SEC-1`), чтобы не приступать к атаке/защите без понимания сетей и базовых концепций ИБ.
- После завершения `SEC-1` открывается **выбор специализации** (`selectedTrack: 'blue' | 'red' | 'purple'`).
- **Выбор мягкий, а не блокирующий:** он настраивает основной маршрут в `RoadmapView`, «Следующий шаг» на `Dashboard`, приоритетные кейсы в `IncidentHub` и ветку рангов. Переключить трек или пройти все ветки до статуса **Purple Team Master (100%)** можно в любой момент.
- Общие модули по ОС (`M11` Linux и `M12` Windows/AD) помечаются как `shared` и переиспользуются в ветках без дублирования контента.

---

### Этап A. Общее ядро (`Common Core`)

#### `SEC-0` — Фундамент IT и ИБ *(готово: `M01`–`M05`)*
- `M01` Потребность в кибербезопасности: поверхность атаки, угрозы, триада CIA
- `M02` Атаки, концепции и техники: уязвимости, малварь, соц. инженерия, APT
- `M03` Защита данных и приватности: харденинг, Wi-Fi (WPA3), 3-2-1, хеши, зачистка дисков
- `M04` Защита организации: NGFW, IDS/IPS, AAA, SIEM, NetFlow, 5 фаз пентеста, NIST CSF
- `M05` Право, этика и роли в ИБ
- **Boss Raid 0:** экспертиза скомпрометированного Linux-хоста
- **Внешний полигон (`externalLab`):** OverTheWire Bandit (уровни 0–5)

#### `SEC-1` — Сети, разведка и анализ трафика *(готово: `M06`–`M10`)*
- `M06` Архитектура сетей и инкапсуляция: OSI/TCP-IP, 3-way handshake, заголовки пакетов
- `M07` IP-адресация, маски CIDR, NAT, ARP/DHCP (spoofing/starvation)
- `M08` Ключевые сетевые протоколы и сервисы: DNS/AXFR, FTP, SSH, SMB, SNMP, SPF/DKIM/DMARC, NTLM Relay
- `M09` Активная разведка: OSINT vs Active Enumeration, Nmap, NSE, снятие отпечатков
- `M10` Перехват трафика и пивотинг: Wireshark, `tshark` BPF, SSH Port Forwarding `-L`/`-D`, детект EDR/DLP
- **Boss Raid 1:** анализ перехваченного PCAP-дампа сетевой атаки
- **Внешний полигон (`externalLab`):** TryHackMe (бесплатные сетевые комнаты) / OverTheWire

---

### Этап B. Ветки после развилки

#### 🔵 Ветка BLUE TEAM — SOC Analyst / DFIR / Threat Hunting
- `M11` *(shared, готово)* Внутренности Linux, Bash, права/SUID/Capabilities, `auditd`, харденинг по CIS
- `M12` *(shared, готово)* Внутренности Windows, PowerShell, NTFS, системные процессы, защита AD
- `M15` *(готово)* Форензика (DFIR), Windows Event Logs / Sysmon, SIEM, MITRE ATT&CK, NIST IR
- `B16` *(готово)* Threat Hunting и правила детекта (Sigma, YARA, базовый поиск по логам)
- `B17` *(готово)* Плейбуки реагирования на инциденты (NIST SP 800-61: Containment, Eradication, Recovery)
- `B18` *(готово)* Харденинг инфраструктуры (CIS Benchmarks, Zero Trust) и защита контейнеров/облака
- **Финал ветки:** Blue Boss Raid *(готово)* (расследование и сдерживание APT + отчёт) + `externalLab`: CyberDefenders / LetsDefend (бесплатные кейсы).

#### 🔴 Ветка RED TEAM — Penetration Tester / Offensive & Web
- `M11` *(shared, готово)* Внутренности Linux, Bash и эскалация привилегий (SUID, cron, Capabilities)
- `M12` *(shared, готово)* Windows, боевой PowerShell и атаки на Active Directory (Kerberoasting, BloodHound)
- `M13` *(готово)* Оболочки, пейлоады, LOLBins и Metasploit Framework
- `M14` *(готово)* Атаки на пароли, криптоанализ хешей (Hashcat/John) и Pass-the-Hash
- `R16` *(готово)* Web Security 1: HTTP/TLS, аутентификация, сессии, JWT и Broken Access Control (IDOR)
- `R17` *(готово)* Web Security 2: SQL-инъекции (Union, Blind, Error-based) и параметризация запросов
- `R18` *(готово)* Web Security 3: XSS (Reflected/Stored/DOM), CSRF, CORS, CSP
- `R19` *(готово)* Web Security 4: SSRF, LFI/Path Traversal, File Upload, Command Injection
- `R20` *(готово)* Web Recon (ffuf/прокси) и OWASP API Security Top 10
- **Финал ветки:** Red Boss Raid *(готово)* (цепочка Web → Host → AD → отчёт пентестера) + `externalLab`: PortSwigger Web Security Academy.

#### 🟣 Ветка PURPLE / AppSec, Cloud & Career *(готово — 3-я опция или следующий шаг после Blue/Red)*
- `P21` *(готово)* Прикладная криптография и PKI/TLS
- `P22` *(готово)* Secure Coding и поиск уязвимостей в коде (Code Review)
- `P23` *(готово)* DevSecOps: безопасность Docker, Kubernetes, CI/CD и Cloud IAM
- `P24` *(готово)* GRC на практике: NIST CSF, ISO 27001, управление рисками
- `P25` *(готово)* Сборка портфолио из кейсов, резюме и подготовка к джун-собеседованию
- **Финал ветки:** Purple Master Boss Raid *(готово)* (сквозной аудит: код API → CI/CD → Cloud IAM/S3 → GRC-отчёт).

---

### Техническая модель развилки (контракт для реализации)
1. В `src/types/index.ts`, `GameContext.tsx`, `storage.ts`: добавить `selectedTrack?: 'core' | 'blue' | 'red' | 'purple'` в `UserProfile` (миграция со старых сохранений по умолчанию в `'core'`).
2. В `src/types/index.ts` и `curriculumRegistry.ts`: добавить `track?: 'core' | 'shared' | 'blue' | 'red' | 'purple'` на `CurriculumModule` и функции фильтрации модулей для активной ветки без дублирования `M11`/`M12`.
3. В `RoadmapView.tsx` и `Dashboard.tsx`: показать карточку выбора специализации после завершения `SEC-1` + переключатель ветки в профиле и на карте.

---

## 3. Роадмап разработки проекта (`CYBER//ZERO`)

Главное правило: **сначала выкат и живые пользователи на уже готовых 15 модулях, затем расширение контента по реальному фидбеку**.

### Этап 0 — Фундамент и стабилизация *(завершено)*
- [x] Базовый клиентский движок: 15 модулей (`M01`–`M15`), VFS-терминал, SIEM-генератор, `IncidentHub`, `BlitzArcade`, `ConstructZero`.
- [x] Полный аудит и исправление критических/высоких багов (гонка CloudStorage + лимит 4 КБ, 0-HP блокировка, единый контракт XP/бейджей, ReDoS-защита, мобильный адаптив `390x844`, шаблон бота).
- [x] Регрессионные автотесты (473+ автотестов) + живое QA в Playwright (Desktop + Mobile).

### Этап 1 — Выкат MVP и первые тестеры *(завершено)*
- [x] **Code-splitting бандла:** добавлен `manualChunks` в `vite.config.ts` (`vendor-react`, `vendor-ui`, `curriculum-sec0`–`sec2`, `roadmap-data`) и ленивая загрузка вторичных экранов (`RoadmapView`, `ActiveLesson`, `IncidentHub`, `BlitzArcade`, `ProfileView`) через `React.lazy` + `Suspense` в `src/App.tsx`.
- [x] **Юридическая и ссылочная гигиена:** убраны прямые упоминания сторонних закрытых/брендовых курсов (`HTB CPTS`, `Cisco`) и перепроверены ссылки `externalLab`.
- [x] **Деплой:** фронтенд развёрнут на GitHub Pages (`https://html5er.github.io/cyber-zero/`) и подключён через Menu Button Telegram-бота. *(Скрипт `telegram-bot-template/bot.js` и `systemd`-юнит с `/start` deep-link, `/feedback` и `/stats` готовы к запуску на VPS перед стартом кампании).*
- [x] **Полевой тест в Telegram:** проверено вживую на мобильных клиентах Telegram (свой телефон и устройства друзей), критических проблем не выявлено. *(Чек-лист `FIELD_TEST.md` и диагностика TMA в `ProfileView` остаются для последующих релизов).*

### Этап 2 — Развилка, удержание и усиление `IncidentHub` *(завершено)*
- [x] Реализовать развилку специализации (`selectedTrack`, экран выбора после `SEC-1`, фильтрация маршрута и «Следующего шага»).
- [x] Подключить лёгкую анонимную телеметрию воронки (5 событий: `app_open`, `lesson_start`, `lesson_complete`, `incident_submit`, `blitz_finish`), чтобы видеть, где отваливаются ученики.
- [x] Добавить 4 новых практических расследования в `IncidentHub` (добавлены реальные кейсы: `Web SQLi / access.log`, `фишинг + PowerShell/Sysmon`, `SSH/cron персистентность`, `AD Kerberoasting` — всего 6 готовых кейсов).
- [x] Ужать длинные текстовые блоки для комфортного чтения с мобильного экрана. *(Все теоретические `content` и `bullets` во всех 15 модулях `M01`–`M15` сжаты или разбиты до `<= 500` символов без потери терминов и флагов, что закреплено регрессионным тестом `src/tests/contentLength.test.ts`, + включён `whitespace-pre-line` для подсписков).*

### Этап 3 — Новые модули веток (Web Security + Defense + Purple) *(текущий фокус)*
- [x] Добавить интерактивный компонент `HttpInspectLab` (разбор сырого HTTP-запроса / уязвимого фрагмента кода / выбор патча). *(Реализован `src/components/curriculum/HttpInspectLab.tsx`, динамические сектора `SEC-3`..`SEC-5`, lossless-сжатие `CloudStorage <= 3900 B`, чанки `curriculum-red/blue/purple` и первые 2+4+2 unit-тестов).*
- [x] Запустить ветку Red Web Security (`R16`–`R20`, OWASP + интеграция с PortSwigger Web Security Academy). *(Реализованы все 5 модулей `R16`–`R20`, Red Boss Raid `boss_fight_3` с рубрикой отчёта и автотесты сектора 3).*
- [x] Запустить ветку Blue Defense (`B16`–`B18`, Sigma/YARA, NIST IR, CIS/Cloud). *(Реализованы все 3 модуля `B16`–`B18`, Blue Boss Raid `boss_fight_4` с рубрикой отчёта и автотесты сектора 4).*
- [x] Запустить ветку Purple / AppSec & Career (`P21`–`P25`) и итоговый комплексный Boss Raid. *(Реализованы все 5 модулей `P21`–`P25`, итоговый Purple Boss Raid `boss_fight_5` с рубрикой отчёта и автотесты сектора 5).*

### Этап 4 — Бэкенд и виральность *(только при 200+ активных пользователях)*
- [ ] Лёгкий бэкенд (Supabase или Cloudflare Workers + D1) с обязательной серверной HMAC-SHA256 проверкой `Telegram.WebApp.initData`.
- [ ] Реальный рейтинг/лидерборд и облачное хранение портфолио без ограничения 4 КБ Telegram CloudStorage.
- [ ] Публичный каталог пользовательских расследований для `IncidentHub` и генерация красивой карточки прогресса для шаринга в Telegram.

---

## 4. Принципы контента и разработки

1. **Авторский контент на открытых стандартах:** теория и задания опираются на OWASP, MITRE ATT&CK, NIST, CIS Benchmarks и RFC. Сторонние курсы и PDF служат только ориентиром списка тем — без копирования текстов и чужих брендов.
2. **Mobile-first микроформат:** короткие экраны (без «стен текста»), чередование объяснения, схемы/лога и практики.
3. **Обязательная проверка изменений:** после любой правки должны проходить `npm run lint`, `npm run build`, `npm test`, `node --check telegram-bot-template/bot.js`, а для изменений интерфейса — живой прогон в браузере (Desktop + `390x844` Mobile).
