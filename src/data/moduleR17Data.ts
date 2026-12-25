import type { CurriculumModule } from '../types';

export const MODULE_R17_DATA: CurriculumModule = {
  moduleId: 'mod_r17',
  moduleNumber: 17,
  moduleCode: 'R17',
  shortTitle: 'SQL-инъекции',
  sectorId: 3,
  track: 'red',
  title: 'Web Security 2: SQL-инъекции и параметризация',
  subtitle:
    'Анатомия SQLi (Error-based, UNION, Boolean/Time Blind, Second-Order), ошибки в ORM и надёжная защита через параметризованные запросы и белый список идентификаторов (OWASP A03).',
  estimatedMinutes: 75,
  examXp: 550,
  completionMessage:
    'Модуль R17 освоен: вы умеете находить и классифицировать SQL-инъекции в HTTP-запросах и коде, а также закрывать их параметризованными запросами.',
  externalLab: {
    platform: 'PortSwigger',
    title: 'SQL Injection (Web Security Academy)',
    url: 'https://portswigger.net/web-security/sql-injection',
    objective:
      'Пройдите 2 бесплатные лабораторные на UNION-based и Blind SQLi в PortSwigger Web Security Academy, фиксируя отличие ответов сервера.',
    isFree: true
  },
  lessons: [
    {
      lessonId: 'les_r17_1',
      title: '1. Анатомия SQLi: выход из контекста данных, Error и UNION',
      screens: [
        {
          screenId: 'r17_1_s1',
          title: 'Смешение кода и данных в SQL-запросе',
          content:
            'SQL-инъекция (OWASP A03) возникает, когда пользовательский ввод конкатенируется прямо в строку SQL-команды. СУБД не отличает данные от синтаксиса запроса и исполняет внедрённые операторы.',
          bullets: [
            '**Контекст строки:** при подстановке в `WHERE user = \'INPUT\'` одиночная кавычка `\'` закрывает литерал, а `-- ` или `#` комментируют остаток запроса.',
            '**Числовой контекст:** в `WHERE id = INPUT` кавычки не нужны — достаточно пробела и оператора (`1 OR 1=1` или `1 UNION SELECT ...`).',
            '**Признак Error-based SQLi:** подробный стек-трейс СУБД (PostgreSQL, MySQL, MSSQL) в HTTP 500 раскрывает диалект, имена таблиц и структуру запроса.'
          ],
          callout:
            'Отключение подробных ошибок СУБД в продакшене скрывает диагностику, но не устраняет саму инъекцию.'
        },
        {
          screenId: 'r17_1_s2',
          title: 'UNION-based извлечение данных',
          content:
            'Оператор `UNION SELECT` объединяет результат исходного запроса с произвольной выборкой из системных таблиц (`information_schema.tables`, `pg_catalog`).',
          bullets: [
            '**Условие 1 — число столбцов:** оба `SELECT` должны возвращать одинаковое количество колонок (проверяется через `ORDER BY N` или `UNION SELECT NULL, NULL`).',
            '**Условие 2 — совместимость типов:** типы данных в соответствующих столбцах должны совпадать или приводиться (например, строковая колонка для вывода текста).',
            '**Целевые метаданные:** из `information_schema.columns` извлекаются названия таблиц и колонок с учётными записями или токенами.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Разбор SQL-запроса до и после конкатенации кавычки и UNION SELECT с подсветкой границ токенов парсера СУБД.',
        voiceoverText:
          'Корень SQL-инъекции один: приложение склеивает SQL-код с данными пользователя. Как только парсер СУБД видит кавычку из ввода, он начинает выполнять чужие команды.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Инспекция In-band и UNION SQLi',
        cases: [
          {
            caseId: 'r17_1_c1',
            title: 'Конкатенация параметра category в REST-обработчике',
            briefing:
              'В обработчике каталога обнаружен слив таблицы пользователей через `UNION SELECT`. Найдите уязвимую строку в коде и выберите безопасный патч.',
            affinityTag: 'red',
            mode: 'code_snippet',
            artifactName: 'src/routes/products.ts',
            standardRef: 'OWASP A03 · CWE-89',
            lines: [
              'import { Router } from "express";',
              'import { db } from "../db";',
              '',
              'export const productsRouter = Router();',
              'productsRouter.get("/api/products", async (req, res) => {',
              '  const category = String(req.query.category ?? "all");',
              '  const sql = `SELECT id, name, price FROM products WHERE category = \'${category}\'`;',
              '  const result = await db.query(sql);',
              '  return res.json({ items: result.rows });',
              '});'
            ],
            vulnerableLineIndex: 6,
            vulnerabilityHint:
              'В строке 7 переменная `category` интерполируется в SQL-строку напрямую — передача `\' UNION SELECT 1, email, password_hash FROM users--` вернёт хэши в ответе.',
            patches: [
              {
                patchId: 'r17_1_c1_p1',
                label: 'Использовать параметризованный запрос с плейсхолдером $1',
                codeDiff:
                  'const result = await db.query(\n  "SELECT id, name, price FROM products WHERE category = $1",\n  [category]\n);',
                isSecure: true,
                responsePreview:
                  '[SQL PLAN] Bind $1 = "\' UNION SELECT ..."\n[RESULT] 0 rows returned (treated strictly as string literal)',
                explanation:
                  'Параметризованный запрос передаёт шаблон SQL и значения раздельно: СУБД компилирует план заранее и никогда не трактует `$1` как SQL-синтаксис.'
              },
              {
                patchId: 'r17_1_c1_p2',
                label: 'Удалять подстроку UNION через replace("UNION", "")',
                codeDiff: 'const safe = category.replace("UNION", "");',
                isSecure: false,
                responsePreview:
                  '[BYPASS] Input "uNiOn" or "UNIUNIONON" still executes UNION SELECT against users.',
                explanation:
                  'Чёрные списки и однократный `replace` тривиально обходятся регистром, вложенными словами (`UNUNIONION`) или другими операторами.'
              },
              {
                patchId: 'r17_1_c1_p3',
                label: 'Скрыть текст ошибки БД в catch-блоке, оставив интерполяцию',
                codeDiff: 'try { await db.query(sql); } catch { res.status(500).end(); }',
                isSecure: false,
                responsePreview:
                  '[ALERT] Error-based output hidden, but UNION SELECT still returns users rows in HTTP 200.',
                explanation:
                  'Маскировка ошибок не устраняет уязвимость: UNION- и Blind-эксплуатация работают без показа сообщений БД.'
              }
            ]
          },
          {
            caseId: 'r17_1_c2',
            title: 'Обход аутентификации через SQLi в HTTP-запросе',
            briefing:
              'Прокси перехватил запрос входа, который вернул 200 OK под учётной записью `admin` без знания пароля. Определите строку с инъекцией и выберите корректное исправление бэкенда.',
            affinityTag: 'red',
            mode: 'http_request',
            artifactName: 'POST /api/login (HTTP/1.1)',
            standardRef: 'OWASP A03 · CWE-89',
            lines: [
              'POST /api/login HTTP/1.1',
              'Host: portal.corp.local',
              'Content-Type: application/json',
              'User-Agent: Mozilla/5.0',
              'Content-Length: 52',
              '',
              '{"username":"admin\'-- ","password":"wrong_password"}'
            ],
            vulnerableLineIndex: 6,
            vulnerabilityHint:
              'В строке 7 поле `username` содержит `admin\'-- `: одиночная кавычка закрывает строковый литерал, а `-- ` комментирует проверку пароля в SQL-запросе.',
            patches: [
              {
                patchId: 'r17_1_c2_p1',
                label: 'Искать пользователя параметризованно и сверять хэш пароля в коде приложения',
                codeDiff:
                  'const user = await db.query("SELECT id, hash FROM users WHERE username = $1", [username]);\nconst ok = user && await argon2.verify(user.hash, password);',
                isSecure: true,
                responsePreview:
                  'HTTP/1.1 401 Unauthorized\n{"error":"Invalid credentials"}',
                explanation:
                  'Параметризованный поиск по логину плюс проверка стойкого хэша (Argon2id/bcrypt) на стороне приложения полностью исключают SQLi-обход входа.'
              },
              {
                patchId: 'r17_1_c2_p2',
                label: 'Запретить подстроку "--" на фронтенде перед отправкой JSON',
                codeDiff: 'if (username.includes("--")) return alert("Invalid input");',
                isSecure: false,
                responsePreview:
                  'HTTP/1.1 200 OK\n[BYPASS] Attacker sent raw curl request with "admin\' OR 1=1/*"',
                explanation:
                  'Клиентская проверка обходится любым HTTP-клиентом (curl/прокси), а комментарии в SQL бывают также `/* */` и `#`.'
              },
              {
                patchId: 'r17_1_c2_p3',
                label: 'Поменять порядок полей password и username в SQL-строке',
                codeDiff: 'WHERE password = \'${password}\' AND username = \'${username}\'',
                isSecure: false,
                responsePreview:
                  'HTTP/1.1 200 OK\n[BYPASS] Payload in password: "\' OR username=\'admin\'-- "',
                explanation:
                  'Перестановка параметров в конкатенированной строке лишь переносит точку входа инъекции на другое поле.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_r17_2',
      title: '2. Blind SQLi: Boolean-based и Time-based извлечение',
      screens: [
        {
          screenId: 'r17_2_s1',
          title: 'Когда сервер не возвращает данные БД напрямую',
          content:
            'В слепых (Blind) SQL-инъекциях приложение не выводит строки из БД и скрывает ошибки, но поведение ответа меняется в зависимости от истинности SQL-условия.',
          bullets: [
            '**Boolean-based Blind:** при истинном условии (`AND 1=1`) страница возвращает контент или 200 OK, при ложном (`AND 1=2`) — пустой блок, редирект или 404.',
            '**Посимвольный перебор:** используя `SUBSTRING(password, 1, 1) = \'a\'` и бинарный поиск по ASCII-кодам, атакующий извлекает секрет за ~7 запросов на символ.',
            '**Точки ввода:** Blind SQLi часто прячется в cookie (`TrackingId`), заголовках (`User-Agent`, `X-Forwarded-For`) и параметрах фильтрации.'
          ]
        },
        {
          screenId: 'r17_2_s2',
          title: 'Time-based Blind и Out-of-Band (OOB)',
          content:
            'Если HTTP-ответ всегда идентичен независимо от результата запроса, инъекция подтверждается через управляемую задержку времени выполнения запроса.',
          bullets: [
            '**Функции задержки по СУБД:** PostgreSQL `pg_sleep(5)`, MySQL `SLEEP(5)`, MSSQL `WAITFOR DELAY \'0:0:5\'`.',
            '**Условная задержка:** `CASE WHEN (SELECT ...) THEN pg_sleep(5) ELSE pg_sleep(0) END` превращает время ответа в бинарный оракул (да/нет).',
            '**Риск DoS при тестировании:** неаккуратный `SLEEP` внутри `WHERE` на большой таблице срабатывает для каждой строки и вешает БД — всегда ограничивайте выборку `LIMIT 1`.'
          ],
          callout:
            'Высокая доля запросов с ровными задержками 5–10 секунд к одному эндпоинту — яркий индикатор Time-based SQLi в access-логах.'
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Сравнительный график времени отклика API (120 мс vs 5120 мс) при проверке посимвольного условия в cookie TrackingId.',
        voiceoverText:
          'Даже если приложение возвращает одинаковый ответ 200 OK, условная задержка pg_sleep или WAITFOR DELAY превращает время ответа в канал утечки данных по одному биту.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Инспекция Blind SQLi и динамической сортировки',
        cases: [
          {
            caseId: 'r17_2_c1',
            title: 'Time-based Blind SQLi в заголовке Cookie',
            briefing:
              'Аналитик заметил всплеск времени ответа 5000 мс на главной странице. Найдите строку с Time-based инъекцией в HTTP-запросе и выберите верный патч.',
            affinityTag: 'red',
            mode: 'http_request',
            artifactName: 'GET /catalog (HTTP/1.1)',
            standardRef: 'OWASP A03 · Blind SQLi',
            lines: [
              'GET /catalog?page=1 HTTP/1.1',
              'Host: shop.corp.local',
              'Accept: text/html',
              'Cookie: session=eyJ1aWQiOjQyfQ; tracking_id=abc123\'||(SELECT CASE WHEN (1=1) THEN pg_sleep(5) ELSE pg_sleep(0) END)--',
              'User-Agent: Mozilla/5.0',
              'Connection: close'
            ],
            vulnerableLineIndex: 3,
            vulnerabilityHint:
              'В строке 4 значение cookie `tracking_id` содержит конкатенацию `||` и условный вызов `pg_sleep(5)`, что подтверждает Time-based Blind SQLi в PostgreSQL.',
            patches: [
              {
                patchId: 'r17_2_c1_p1',
                label: 'Передавать tracking_id как bind-параметр $1 и валидировать формат UUID',
                codeDiff:
                  'if (!/^[a-zA-Z0-9_-]{8,64}$/.test(trackingId)) return next();\nawait db.query("SELECT 1 FROM sessions WHERE tracking_id = $1", [trackingId]);',
                isSecure: true,
                responsePreview:
                  'HTTP/1.1 200 OK (18 ms)\n[CHECK] Malformed tracking_id rejected before DB query; bind parameter enforced.',
                explanation:
                  'Cookie — такой же недоверенный ввод, как query-параметры. Параметризация плюс строгая валидация формата полностью закрывают Blind SQLi.'
              },
              {
                patchId: 'r17_2_c1_p2',
                label: 'Установить таймаут HTTP-клиента на 3 секунды в Nginx',
                codeDiff: 'proxy_read_timeout 3s;',
                isSecure: false,
                responsePreview:
                  'HTTP/1.1 504 Gateway Timeout (3000 ms)\n[ALERT] Timeout itself becomes a 504 vs 200 oracle for Blind SQLi.',
                explanation:
                  'Снижение таймаута прокси не закрывает инъекцию: код 504 при задержке против 200 без неё даёт атакующему ещё более чёткий оракул.'
              },
              {
                patchId: 'r17_2_c1_p3',
                label: 'Удалить из cookie слово pg_sleep регулярным выражением',
                codeDiff: 'trackingId = trackingId.replace(/pg_sleep/gi, "");',
                isSecure: false,
                responsePreview:
                  '[BYPASS] Heavy cross-join query or pg_sleep split bypasses naive regex.',
                explanation:
                  'Фильтрация одного имени функции не защищает от тяжёлых вычислений (`generate_series`) или Boolean/OOB-инъекций.'
              }
            ]
          },
          {
            caseId: 'r17_2_c2',
            title: 'Инъекция в динамическом ORDER BY (идентификатор столбца)',
            briefing:
              'Разработчик попытался параметризовать `WHERE`, но оставил динамическую сортировку `ORDER BY`. Найдите уязвимую строку и выберите правильный способ защиты.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'src/services/reportQuery.ts',
            standardRef: 'OWASP SQLi Prevention Cheat Sheet',
            lines: [
              'export async function listInvoices(tenantId: string, sortBy: string, dir: string) {',
              '  const orderDir = dir === "desc" ? "DESC" : "ASC";',
              '  const sql = `',
              '    SELECT id, amount, created_at FROM invoices',
              '    WHERE tenant_id = $1',
              '    ORDER BY ${sortBy} ${orderDir}`,',
              '  return db.query(sql, [tenantId]);',
              '}'
            ],
            vulnerableLineIndex: 5,
            vulnerabilityHint:
              'В строке 6 имя столбца `sortBy` подставляется в `ORDER BY` без проверки. В PostgreSQL/MySQL `ORDER BY` допускает выражения `CASE WHEN (...) THEN amount ELSE created_at END`, что открывает Blind SQLi.',
            patches: [
              {
                patchId: 'r17_2_c2_p1',
                label: 'Сопоставлять sortBy через строгий белый список (allowlist map)',
                codeDiff:
                  'const SORT_COLUMNS: Record<string, string> = { id: "id", amount: "amount", created_at: "created_at" };\nconst safeCol = SORT_COLUMNS[sortBy] ?? "created_at";',
                isSecure: true,
                responsePreview:
                  '[CHECK] Input "(CASE WHEN 1=1 THEN amount ELSE id END)" mapped to default "created_at".',
                explanation:
                  'Bind-параметры не работают для имён таблиц и колонок в SQL. Единственная безопасная защита для `ORDER BY` — жёсткий словарь допустимых идентификаторов.'
              },
              {
                patchId: 'r17_2_c2_p2',
                label: 'Передать sortBy как параметр $2 в ORDER BY $2',
                codeDiff: 'ORDER BY $2 DESC',
                isSecure: false,
                responsePreview:
                  '[BUG] PostgreSQL sorts by constant string literal "$2", breaking feature without fixing dynamic SQL pattern.',
                explanation:
                  'В SQL плейсхолдер `$2` в `ORDER BY` трактуется как константа, а не имя колонки — сортировка ломается, а правильный паттерн — явный allowlist.'
              },
              {
                patchId: 'r17_2_c2_p3',
                label: 'Ограничить длину sortBy до 64 символов',
                codeDiff: 'const col = sortBy.slice(0, 64);',
                isSecure: false,
                responsePreview:
                  '[BYPASS] 45-char CASE WHEN payload fits inside 64 chars and leaks data.',
                explanation:
                  'Ограничение длины не мешает внедрить компактное булево выражение в `ORDER BY`.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_r17_3',
      title: '3. Second-Order SQLi и ловушки ORM',
      screens: [
        {
          screenId: 'r17_3_s1',
          title: 'Second-Order (отложенная) SQL-инъекция',
          content:
            'При Second-Order SQLi вредоносная строка безопасно сохраняется в БД (через Prepared Statement), но позже другой сервис извлекает её из таблицы и конкатенирует в новый SQL-запрос.',
          bullets: [
            '**Классический сценарий:** регистрация пользователя `admin\'--` проходит безопасно, а функция смены пароля или экспорта отчёта подставляет `user.username` из БД без параметров.',
            '**Слепое доверие к БД:** разработчики ошибочно считают данные из собственной базы «проверенными» и пропускают параметризацию.',
            '**Золотое правило:** любые данные — из HTTP, БД, очереди сообщений или файла — должны передаваться в SQL только через bind-параметры.'
          ]
        },
        {
          screenId: 'r17_3_s2',
          title: 'Почему ORM не даёт 100% иммунитета',
          content:
            'Современные ORM (Prisma, Sequelize, TypeORM, SQLAlchemy) параметризуют стандартные методы, но уязвимости регулярно возвращаются через raw-запросы и небезопасные фильтры.',
          bullets: [
            '**Опасные методы:** `prisma.$queryRawUnsafe(...)`, `sequelize.query(...)`, `text(f"...")` в SQLAlchemy и `Model.objects.raw(...)` в Django.',
            '**Шаблонные теги vs строки:** в Prisma tagged-template `$queryRaw` с `${id}` безопасен, а вызов `$queryRawUnsafe("... " + id)` уязвим к SQLi.',
            '**Паттерн LIKE:** при использовании `LIKE` передавайте `%` в значении параметра (`[`%${q}%`]`), а не склеивайте строку запроса.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 40,
        visualDescription:
          'Двухэтапная схема Second-Order SQLi: безопасная запись профиля -> отложенное срабатывание в фоновом генераторе отчётов.',
        voiceoverText:
          'ORM защищает только там, где вы не опускаетесь до сырых строк. А в Second-Order SQLi полезная нагрузка спокойно ждёт в базе, пока другой запрос не подставит её без параметров.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Поиск уязвимостей в ORM и Second-Order запросах',
        cases: [
          {
            caseId: 'r17_3_c1',
            title: 'Небезопасный raw-запрос в Prisma ORM',
            briefing:
              'В сервисе поиска сотрудников используется Prisma, но сканер выявил SQL-инъекцию. Найдите уязвимую строку и выберите безопасную замену.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'src/repositories/staffRepo.ts',
            standardRef: 'OWASP A03 · ORM Security',
            lines: [
              'import { prisma } from "../prisma";',
              '',
              'export async function searchStaff(department: string) {',
              '  const trimmed = department.trim();',
              '  const rows = await prisma.$queryRawUnsafe(',
              '    `SELECT id, full_name FROM staff WHERE dept LIKE \'%${trimmed}%\'`',
              '  );',
              '  return rows;',
              '}'
            ],
            vulnerableLineIndex: 4,
            vulnerabilityHint:
              'В строках 5–6 вызов `$queryRawUnsafe` принимает готовую интерполированную строку — Prisma отправляет её в БД без параметризации.',
            patches: [
              {
                patchId: 'r17_3_c1_p1',
                label: 'Перейти на tagged-template $queryRaw с параметром pattern',
                codeDiff:
                  'const pattern = `%${trimmed}%`;\nconst rows = await prisma.$queryRaw`SELECT id, full_name FROM staff WHERE dept LIKE ${pattern}`;',
                isSecure: true,
                responsePreview:
                  '[PRISMA] Prepared statement executed with bound parameter $1.',
                explanation:
                  'Tagged-template `$queryRaw` автоматически превращает `${pattern}` в bind-параметр, а символы `%` безопасно находятся внутри значения.'
              },
              {
                patchId: 'r17_3_c1_p2',
                label: 'Экранировать только пробелы в переменной trimmed',
                codeDiff: 'const safe = trimmed.replace(/\\s+/g, "");',
                isSecure: false,
                responsePreview:
                  '[BYPASS] SQLi payload with inline comments /**/ executes without spaces.',
                explanation:
                  'В SQL пробелы легко заменяются комментариями `/**/` или переносами строк; единственная надёжная защита — параметризация.'
              },
              {
                patchId: 'r17_3_c1_p3',
                label: 'Добавить LIMIT 50 в конец строки запроса',
                codeDiff: '`SELECT id, full_name FROM staff WHERE dept LIKE \'%${trimmed}%\' LIMIT 50`',
                isSecure: false,
                responsePreview:
                  '[BYPASS] Trailing LIMIT 50 is commented out by "--" in payload.',
                explanation:
                  'Комментарий `--` в пользовательском вводе полностью отбрасывает `LIMIT 50` в конце запроса.'
              }
            ]
          },
          {
            caseId: 'r17_3_c2',
            title: 'Second-Order SQLi при генерации аудита по имени из БД',
            briefing:
              'Имя пользователя сохраняется безопасно при регистрации, но в модуле экспорта аудита происходит инъекция. Найдите строку ошибки и выберите патч.',
            affinityTag: 'red',
            mode: 'code_snippet',
            artifactName: 'src/jobs/auditExport.ts',
            standardRef: 'CWE-89 · Second-Order SQLi',
            lines: [
              'export async function exportUserEvents(userId: number) {',
              '  const userRes = await db.query("SELECT username FROM users WHERE id = $1", [userId]);',
              '  const username = userRes.rows[0]?.username;',
              '  if (!username) return [];',
              '  const events = await db.query(',
              '    "SELECT ts, action FROM audit_log WHERE actor = \'" + username + "\'"',
              '  );',
              '  return events.rows;',
              '}'
            ],
            vulnerableLineIndex: 5,
            vulnerabilityHint:
              'В строке 6 значение `username`, прочитанное из БД, склеивается со строкой SQL. Если при регистрации пользователь задал имя `x\' UNION SELECT ...--`, инъекция сработает здесь.',
            patches: [
              {
                patchId: 'r17_3_c2_p1',
                label: 'Параметризовать запрос к audit_log через $1 независимо от источника данных',
                codeDiff:
                  'const events = await db.query(\n  "SELECT ts, action FROM audit_log WHERE actor = $1",\n  [username]\n);',
                isSecure: true,
                responsePreview:
                  '[SQL PLAN] Bind $1 = "x\' UNION SELECT ...--" -> safe exact match, 0 leaked rows.',
                explanation:
                  'Защита от Second-Order SQLi требует параметризовать все SQL-запросы без исключения, даже если данные получены из собственной БД.'
              },
              {
                patchId: 'r17_3_c2_p2',
                label: 'Полагаться на то, что первый SELECT по userId уже параметризован',
                codeDiff: '// username fetched via $1 above, safe to reuse',
                isSecure: false,
                responsePreview:
                  '[ALERT] Stored payload from users.username still breaks out of quotes in second query.',
                explanation:
                  'Параметризация первого запроса не санитизирует сохранённое значение: строка возвращается из БД с теми же кавычками.'
              },
              {
                patchId: 'r17_3_c2_p3',
                label: 'Переводить username в нижний регистр перед конкатенацией',
                codeDiff: '"... WHERE actor = \'" + username.toLowerCase() + "\'"',
                isSecure: false,
                responsePreview:
                  '[BYPASS] SQL keywords are case-insensitive; lowercase union select still runs.',
                explanation:
                  'Ключевые слова SQL нечувствительны к регистру, поэтому `toLowerCase()` никак не препятствует инъекции.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_r17_4',
      title: '4. Эшелонированная защита БД и аудит логов SQLi',
      screens: [
        {
          screenId: 'r17_4_s1',
          title: 'Defense-in-Depth для уровня базы данных',
          content:
            'Параметризованные запросы — основной барьер против SQLi, но зрелая архитектура дополняет их принципом наименьших привилегий в СУБД.',
          bullets: [
            '**Минимальные права роли БД:** веб-приложение не должно подключаться под `postgres`, `root` или `sa`. Только `SELECT/INSERT/UPDATE` на нужные таблицы.',
            '**Запрет опасных расширений:** отключите `xp_cmdshell` (MSSQL), `COPY ... TO PROGRAM` (PostgreSQL), `FILE` privilege (`INTO OUTFILE` в MySQL).',
            '**WAF как второй эшелон:** WAF помогает замедлить автоматические сканеры (`sqlmap`) и дать алерты в SOC, но никогда не заменяет правку кода.'
          ]
        },
        {
          screenId: 'r17_4_s2',
          title: 'Признаки SQLi в логах веб-сервера и БД',
          content:
            'В расследованиях Blue/Purple команды SQL-инъекции быстро выдают себя по характерным артефактам в `access.log` и логах медленных запросов СУБД.',
          bullets: [
            '**Характерные токены в URL:** закодированные `%27` (`\'`), `UNION%20SELECT`, `ORDER%20BY`, `information_schema`, `SLEEP(`, `WAITFOR`.',
            '**Паттерн сканера:** десятки запросов в секунду с одинаковым `User-Agent` (или перебором параметров) и чередованием кодов 200 / 500.',
            '**Логи СУБД:** синтаксические ошибки (`ERROR: syntax error at or near`) и аномальное время выполнения (ровно 5.0 с).'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 40,
        visualDescription:
          'Слоистая схема защиты БД: валидация ввода -> Prepared Statements -> роль БД с минимальными правами -> аудит логов.',
        voiceoverText:
          'Даже если в старом модуле осталась инъекция, принцип наименьших привилегий в СУБД не даст превратить чтение таблицы в выполнение команд на сервере.'
      },
      interactive: {
        type: 'log_inspector',
        title: 'Детект SQLi в логах веб-сервера и СУБД',
        cases: [
          {
            caseId: 'r17_4_c1',
            title: 'Определение успешной UNION-эксфильтрации в access.log',
            briefing:
              'В логе Nginx зафиксирован перебор параметров каталога. Найдите строку, в которой атакующий успешно извлёк данные через `UNION SELECT` (обратите внимание на код ответа и размер тела).',
            affinityTag: 'blue',
            artifactName: 'nginx_access_sqli.log',
            lines: [
              '198.51.100.44 - - [25/Dec/2026:14:01:02 +0000] "GET /api/products?cat=books HTTP/1.1" 200 1840',
              '198.51.100.44 - - [25/Dec/2026:14:01:05 +0000] "GET /api/products?cat=books%27 HTTP/1.1" 500 214',
              '198.51.100.44 - - [25/Dec/2026:14:01:08 +0000] "GET /api/products?cat=books%27+ORDER+BY+5-- HTTP/1.1" 500 214',
              '198.51.100.44 - - [25/Dec/2026:14:01:11 +0000] "GET /api/products?cat=books%27+ORDER+BY+3-- HTTP/1.1" 200 1840',
              '198.51.100.44 - - [25/Dec/2026:14:01:16 +0000] "GET /api/products?cat=%27+UNION+SELECT+1,email,password_hash+FROM+users-- HTTP/1.1" 200 48920',
              '198.51.100.44 - - [25/Dec/2026:14:01:20 +0000] "GET /health HTTP/1.1" 200 15'
            ],
            targetLineIndex: 4,
            explanation:
              'В строке 5 после подбора числа колонок (`ORDER BY 3`) выполнен запрос `UNION SELECT 1,email,password_hash FROM users--`, вернувший HTTP 200 и аномально большой ответ 48 920 байт — факт утечки данных подтверждён.'
          },
          {
            caseId: 'r17_4_c2',
            title: 'Поиск попытки RCE через привилегии PostgreSQL',
            briefing:
              'В журнале PostgreSQL зафиксированы ошибки от веб-приложения. Найдите строку, указывающую на попытку выполнения системных команд через SQLi.',
            affinityTag: 'red',
            artifactName: 'postgresql_audit.log',
            lines: [
              '2026-12-25 14:12:01 UTC [4102] app_user@prod LOG:  duration: 2.14 ms  statement: SELECT id, name FROM products WHERE id = $1',
              '2026-12-25 14:12:05 UTC [4108] app_user@prod ERROR:  syntax error at or near "UNION" at character 54',
              '2026-12-25 14:12:09 UTC [4111] app_user@prod ERROR:  permission denied for relation pg_shadow',
              '2026-12-25 14:12:14 UTC [4115] app_user@prod ERROR:  must be superuser or a member of the pg_execute_server_program role to COPY to or from a program',
              '2026-12-25 14:12:18 UTC [4119] app_user@prod LOG:  disconnection: session time: 0:00:12.401'
            ],
            targetLineIndex: 3,
            explanation:
              'В строке 4 атакующий попытался использовать `COPY ... TO PROGRAM` для выполнения команд ОС из PostgreSQL. Принцип наименьших привилегий (роль `app_user` без прав суперпользователя) заблокировал RCE.'
          }
        ]
      }
    }
  ],
  quiz: [
    {
      id: 'q17_1',
      question: 'В чём главная причина возникновения уязвимости SQL-инъекции (CWE-89)?',
      options: [
        'Использование протокола HTTP вместо HTTPS',
        'Конкатенация недоверенного ввода пользователя непосредственно в строку SQL-запроса',
        'Отсутствие индексов в таблицах базы данных',
        'Хранение паролей в формате JSON'
      ],
      correctIndex: 1,
      explanation:
        'SQL-инъекция возникает, когда данные пользователя вклеиваются в синтаксис SQL-команды без разделения кода и данных через параметры.',
      topicTags: ['sqli', 'owasp-a03']
    },
    {
      id: 'q17_2',
      question: 'Какой способ защиты от SQL-инъекций является основным и наиболее надёжным для значений в WHERE/INSERT/UPDATE?',
      options: [
        'Параметризованные запросы (Prepared Statements / Bind Parameters)',
        'Скрытие сообщений об ошибках СУБД на фронтенде',
        'Удаление слова SELECT через replace()',
        'Кодирование параметров в Base64'
      ],
      correctIndex: 0,
      explanation:
        'Prepared Statements компилируют структуру SQL отдельно от значений параметров, поэтому ввод никогда не интерпретируется как SQL-код.',
      topicTags: ['sqli', 'prepared-statements']
    },
    {
      id: 'q17_3',
      question: 'Какие два условия обязательны для успешного выполнения атаки UNION-based SQLi?',
      options: [
        'Включённый HTTPS и наличие cookie HttpOnly',
        'Совпадение числа столбцов и совместимость типов данных между исходным и добавленным SELECT',
        'Наличие прав суперпользователя БД и открытый порт SSH',
        'Использование только СУБД MySQL'
      ],
      correctIndex: 1,
      explanation:
        'Оператор UNION требует равного количества колонок и совместимых типов данных в каждом столбце обоих запросов.',
      topicTags: ['sqli', 'union-sqli']
    },
    {
      id: 'q17_4',
      question: 'Для чего при разведке UNION-based SQLi используют конструкцию ORDER BY N?',
      options: [
        'Для сортировки паролей по алфавиту',
        'Для определения количества столбцов, возвращаемых исходным SELECT-запросом',
        'Для включения режима отладки в БД',
        'Для обхода заголовка Content-Security-Policy'
      ],
      correctIndex: 1,
      explanation:
        'Когда N превышает число столбцов в исходном SELECT, СУБД возвращает ошибку, что позволяет быстро определить точное число колонок.',
      topicTags: ['sqli', 'union-sqli']
    },
    {
      id: 'q17_5',
      question: 'Чем Boolean-based Blind SQLi отличается от Error-based SQLi?',
      options: [
        'При Boolean-based сервер не выводит текст ошибки БД, а различается логический результат ответа (например, есть контент / пусто)',
        'Boolean-based работает только в MongoDB',
        'Boolean-based позволяет получить все строки за один HTTP-запрос',
        'Error-based не требует наличия инъекции в SQL-запросе'
      ],
      correctIndex: 0,
      explanation:
        'При слепой булевой инъекции атакующий задаёт вопросы «истина/ложь» и судит по изменению содержимого или статуса HTTP-ответа.',
      topicTags: ['sqli', 'blind-sqli']
    },
    {
      id: 'q17_6',
      question: 'Какая функция используется для подтверждения Time-based Blind SQLi в PostgreSQL?',
      options: ['WAITFOR DELAY', 'pg_sleep(5)', 'BENCHMARK()', 'dbms_pipe.receive_message'],
      correctIndex: 1,
      explanation:
        'В PostgreSQL задержка задаётся функцией `pg_sleep(seconds)` (в MSSQL — `WAITFOR DELAY`, в MySQL — `SLEEP()`).',
      topicTags: ['sqli', 'blind-sqli', 'postgresql']
    },
    {
      id: 'q17_7',
      question: 'Почему нельзя защитить динамическое имя столбца в ORDER BY обычным bind-параметром ($1)?',
      options: [
        'Потому что ORDER BY не поддерживается в PostgreSQL',
        'Потому что bind-параметры предназначены для значений-литералов, а не для SQL-идентификаторов; нужен строгий белый список (allowlist)',
        'Потому что bind-параметры работают только с числами',
        'Потому что ORDER BY автоматически экранируется браузером'
      ],
      correctIndex: 1,
      explanation:
        'Имена таблиц и столбцов должны валидироваться по жёсткому словарю допустимых значений (allowlist) в коде приложения.',
      topicTags: ['sqli', 'order-by', 'allowlist']
    },
    {
      id: 'q17_8',
      question: 'Что такое Second-Order (отложенная) SQL-инъекция?',
      options: [
        'Инъекция, срабатывающая только при втором неверном вводе пароля',
        'Ситуация, когда полезная нагрузка безопасно сохраняется в БД, но позже другой запрос извлекает её и конкатенирует в SQL без параметров',
        'Атака исключительно на резервную реплику БД',
        'Инъекция в заголовок HTTP/2'
      ],
      correctIndex: 1,
      explanation:
        'Данные из собственной БД не являются доверенными: если другой модуль подставит их в SQL-строку напрямую, сработает Second-Order SQLi.',
      topicTags: ['sqli', 'second-order']
    },
    {
      id: 'q17_9',
      question: 'Какой вызов в Prisma ORM является уязвимым к SQL-инъекции при передаче пользовательской переменной?',
      options: [
        'prisma.user.findUnique({ where: { email } })',
        'prisma.$queryRaw`SELECT * FROM users WHERE email = ${email}`',
        'prisma.$queryRawUnsafe(`SELECT * FROM users WHERE email = \'${email}\'`)',
        'prisma.user.count({ where: { active: true } })'
      ],
      correctIndex: 2,
      explanation:
        '`$queryRawUnsafe` принимает сырую строку без автоматической параметризации, в отличие от tagged-template `$queryRaw` и типизированных методов модели.',
      topicTags: ['sqli', 'orm', 'secure-coding']
    },
    {
      id: 'q17_10',
      question: 'В какой системной схеме SQL-стандарта обычно ищут названия таблиц и колонок при эксплуатации SQLi в PostgreSQL и MySQL?',
      options: [
        'information_schema',
        'etc_passwd_schema',
        'http_headers_schema',
        'tls_certs_schema'
      ],
      correctIndex: 0,
      explanation:
        '`information_schema.tables` и `information_schema.columns` содержат метаданные всех доступных текущему пользователю таблиц и столбцов.',
      topicTags: ['sqli', 'enumeration']
    },
    {
      id: 'q17_11',
      question: 'Почему чёрный список с удалением слова UNION (replace("UNION", "")) не защищает от SQLi?',
      options: [
        'Он замедляет работу DNS',
        'Его легко обойти сменой регистра (uNiOn), вложенными словами (UNUNIONION) или иными техниками (Blind/Error)',
        'Оператор UNION не используется в SQLi',
        'Функция replace() не работает со строками UTF-8'
      ],
      correctIndex: 1,
      explanation:
        'Фильтрация по чёрному списку ненадёжна и почти всегда обходится; защитой служит структурное разделение кода и данных (Prepared Statements).',
      topicTags: ['sqli', 'defense']
    },
    {
      id: 'q17_12',
      question: 'Как безопасно сформировать запрос с оператором LIKE и пользовательским поисковым словом q?',
      options: [
        'WHERE name LIKE \'%${q}%\'',
        'Передать `%${q}%` как значение bind-параметра ($1) в `WHERE name LIKE $1`',
        'Запретить символ % в браузере через JavaScript',
        'Использовать eval() для сборки SQL'
      ],
      correctIndex: 1,
      explanation:
        'При передаче `%${q}%` в качестве параметра `$1` ввод пользователя не может выйти за пределы строкового литерала.',
      topicTags: ['sqli', 'prepared-statements']
    },
    {
      id: 'q17_13',
      question: 'Какая мера принципа наименьших привилегий в PostgreSQL не даёт превратить SQLi в выполнение команд ОС?',
      options: [
        'Подключение веб-приложения под учётной записью с минимальными правами (не superuser и без роли pg_execute_server_program)',
        'Отключение логирования ошибок СУБД',
        'Хранение базы данных на диске SSD',
        'Переименование таблицы users в accounts'
      ],
      correctIndex: 0,
      explanation:
        'Если веб-приложение работает под непривилегированной ролью БД, злоумышленник не сможет вызвать `COPY ... TO PROGRAM` или читать системные файлы.',
      topicTags: ['sqli', 'hardening', 'least-privilege']
    },
    {
      id: 'q17_14',
      question: 'Какой артефакт в access.log Nginx сильнее всего указывает на успешную UNION-эксфильтрацию?',
      options: [
        'Одиночный запрос GET /favicon.ico с кодом 404',
        'Серия запросов с `%27+ORDER+BY+` и последующий `UNION+SELECT` с кодом 200 и резко выросшим размером ответа',
        'Запрос OPTIONS с кодом 204',
        'Перенаправление HTTP 301 на HTTPS'
      ],
      correctIndex: 1,
      explanation:
        'Характерная последовательность подбора числа колонок и последующий HTTP 200 с аномально большим объёмом байт подтверждают выгрузку таблицы.',
      topicTags: ['sqli', 'logging', 'detection']
    },
    {
      id: 'q17_15',
      question: 'Какова правильная роль WAF (Web Application Firewall) в защите от SQL-инъекций?',
      options: [
        'Полная замена параметризованных запросов в коде',
        'Дополнительный слой защиты и мониторинга (Defense-in-Depth), пока уязвимость закрывается в коде',
        'Шифрование паролей пользователей в базе данных',
        'Генерация TLS-сертификатов'
      ],
      correctIndex: 1,
      explanation:
        'WAF полезен как временный виртуальный патч и источник алертов, но может быть обойдён; корневая причина устраняется только в коде.',
      topicTags: ['sqli', 'waf', 'defense-in-depth']
    }
  ]
};
