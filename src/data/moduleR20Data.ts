import type { CurriculumModule } from '../types';

export const MODULE_R20_DATA: CurriculumModule = {
  moduleId: 'mod_r20',
  moduleNumber: 20,
  moduleCode: 'R20',
  shortTitle: 'Recon & OWASP API',
  sectorId: 3,
  track: 'red',
  title: 'Web Security 5: Web Recon и OWASP API Security Top 10',
  subtitle:
    'Инвентаризация поверхности атаки через HTTP-прокси и фаззинг каталогов (ffuf), а также ключевые риски REST/GraphQL API по OWASP API Security Top 10: BOLA, BOPLA, Mass Assignment и Rate Limiting.',
  estimatedMinutes: 75,
  examXp: 550,
  completionMessage:
    'Модуль R20 освоен: вы умеете картировать поверхность веб-приложений и выявлять ключевые уязвимости OWASP API Security Top 10.',
  externalLab: {
    platform: 'PortSwigger',
    title: 'API Testing & Information Disclosure (Web Security Academy)',
    url: 'https://portswigger.net/web-security/api-testing',
    objective:
      'Пройдите 2 бесплатные лабораторные по тестированию API и анализу документации OpenAPI/Swagger в PortSwigger Web Security Academy.',
    isFree: true
  },
  lessons: [
    {
      lessonId: 'les_r20_1',
      title: '1. Web Recon: инвентаризация поверхности атаки и HTTP-прокси',
      screens: [
        {
          screenId: 'r20_1_s1',
          title: 'Зачем нужен системный Web Recon',
          content:
            'Перед аудитом кода или тестированием безопасности команда фиксирует полную карту поверхности атаки (Attack Surface): поддомены, скрытые маршруты, старые версии API (`/api/v1/`), документацию OpenAPI и открытые диагностические эндпоинты.',
          bullets: [
            '**Перехватывающий HTTP-прокси:** инструменты вроде OWASP ZAP или Burp Suite Community показывают реальные запросы SPA, заголовки авторизации и скрытые JSON-поля.',
            '**Технологический профиль:** заголовки ответов, структура ошибок и JS-бандлы раскрывают фреймворк, маршруты фронтенда и схемы API.',
            '**Правила скоупа:** любой активный рекон выполняется строго в рамках письменного разрешения (Rules of Engagement) с ограничением частоты запросов (`-rate`).'
          ]
        },
        {
          screenId: 'r20_1_s2',
          title: 'Аккуратная фильтрация шума в ffuf и curl',
          content:
            'Многие приложения возвращают `200 OK` даже на несуществующие маршруты (Soft 404 в SPA). Без фильтрации по размеру ответа (`-fs`) или числу слов (`-fw`) аудит тонет в ложных срабатываниях.',
          bullets: [
            '**Базовый калибровочный запрос:** сначала проверьте заведомо несуществующий путь через `curl -i`, чтобы узнать длину и код заглушки.',
            '**Фильтры `ffuf`:** `-mc` задаёт нужные коды ответа, `-fs` / `-fw` отсекают размер заглушки, `-rate` ограничивает нагрузку на целевой сервер.',
            '**Защита от разведки:** отключайте публичный доступ к `/swagger`, `/metrics`, `/actuator` и `.git` на периметре.'
          ],
          callout:
            'В OWASP API9 (Improper Inventory Management) старые неподдерживаемые версии `/api/v1/` часто лишены проверок авторизации и rate limiting.'
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Рабочий процесс Web Recon: карта маршрутов в HTTP-прокси -> калибровка Soft 404 -> контролируемое сканирование с лимитом скорости.',
        voiceoverText:
          'Грамотный рекон начинается с калибровки и уважения к скоупу. Настройте фильтры Soft 404 и ограничение скорости, чтобы видеть реальные забытые эндпоинты без перегрузки сервиса.'
      },
      interactive: {
        type: 'cli_builder',
        title: 'Сборка контролируемой команды инвентаризации маршрутов',
        rounds: [
          {
            roundId: 'r20_1_r1',
            title: 'Инвентаризация API-маршрутов с фильтром Soft 404 и лимитом скорости',
            scenario:
              'На учебном стенде `https://staging.corp.local` все несуществующие пути возвращают 200 OK размером ровно 1420 байт. Соберите команду `ffuf` для поиска маршрутов по словарю `api.txt` с отсечением 1420 байт и лимитом 20 запросов/с.',
            affinityTag: 'red',
            terminalContext:
              '$ curl -s -o /dev/null -w "%{http_code} %{size_download}\\n" https://staging.corp.local/nonexistent_check\n200 1420',
            targetCommand: 'ffuf -u https://staging.corp.local/FUZZ -w api.txt -fs 1420 -rate 20',
            acceptedVariants: [
              'ffuf -w api.txt -u https://staging.corp.local/FUZZ -fs 1420 -rate 20',
              'ffuf -u https://staging.corp.local/FUZZ -w api.txt -rate 20 -fs 1420'
            ],
            tokensPool: [
              'ffuf',
              '-u https://staging.corp.local/FUZZ',
              '-w api.txt',
              '-fs 1420',
              '-rate 20',
              '-mc 500',
              '-t 500'
            ],
            successOutput:
              'api/v1/docs     [Status: 200, Size: 8412]\nhealth          [Status: 200, Size: 34]\n[+] Обнаружен незащищённый Swagger-документ /api/v1/docs.',
            explanation:
              'Флаг `-fs 1420` отфильтровывает Soft 404 заглушку, а `-rate 20` удерживает нагрузку в безопасных рамках скоупа (в отличие от агрессивного `-t 500`).'
          },
          {
            roundId: 'r20_1_r2',
            title: 'Проверка заголовков ответа и методов API через curl',
            scenario:
              'Проверьте только HTTP-заголовки (HEAD-запрос) эндпоинта `https://staging.corp.local/api/v1/docs` без загрузки тела и без вывода прогресс-бара.',
            affinityTag: 'blue',
            terminalContext:
              'Задача аудитора: убедиться, что закрытый Swagger не отдаёт 200 OK и проверить заголовки безопасности.',
            targetCommand: 'curl -s -I https://staging.corp.local/api/v1/docs',
            acceptedVariants: [
              'curl -I -s https://staging.corp.local/api/v1/docs',
              'curl -sI https://staging.corp.local/api/v1/docs'
            ],
            tokensPool: [
              'curl',
              '-s',
              '-I',
              'https://staging.corp.local/api/v1/docs',
              '-X DELETE',
              '--insecure'
            ],
            successOutput:
              'HTTP/2 200\ncontent-type: application/json\ncache-control: public, max-age=3600\n[!] OpenAPI schema exposed without authentication.',
            explanation:
              'Флаг `-I` отправляет `HEAD`-запрос и выводит заголовки ответа, `-s` убирает служебный прогресс-бар. Безопасный аудит не использует разрушительные методы вроде `-X DELETE`.'
          }
        ]
      }
    },
    {
      lessonId: 'les_r20_2',
      title: '2. OWASP API1 & API3: BOLA и BOPLA (Mass Assignment)',
      screens: [
        {
          screenId: 'r20_2_s1',
          title: 'API1: Broken Object Level Authorization (BOLA)',
          content:
            'BOLA (IDOR в мире API) — уязвимость №1 в OWASP API Security Top 10. Эндпоинт проверяет валидность JWT-токена (аутентификация), но не проверяет, принадлежит ли объект `orderId` текущему пользователю (авторизация).',
          bullets: [
            '**Где встречается:** в `GET/PUT/DELETE /api/orders/:id`, вложенных путях `/api/orgs/:orgId/members` и GraphQL-запросах по `node(id)`.',
            '**Почему UUID недостаточно:** замена `1042` на UUID затрудняет перебор, но не исправляет BOLA — утечка чужого UUID в логах или ответах сразу открывает доступ.',
            '**Единственное решение:** в каждом запросе к БД включать условие владельца/тенанта (`WHERE id = $1 AND tenant_id = $2`).'
          ]
        },
        {
          screenId: 'r20_2_s2',
          title: 'API3: Broken Object Property Level Authorization (BOPLA)',
          content:
            'BOPLA объединяет две зеркальные ошибки работы с полями объекта: чрезмерную выдачу данных (Excessive Data Exposure) и массовое присваивание (Mass Assignment).',
          bullets: [
            '**Excessive Data Exposure:** сервер возвращает полный объект модели БД (`passwordHash`, `internalNotes`, `totpSecret`), рассчитывая, что фронтенд скроет лишнее.',
            '**Mass Assignment:** обработчик передаёт весь `req.body` прямо в `user.update(req.body)`, позволяя пользователю подставить `{"role":"admin","balance":99999}`.',
            '**Защита:** явные DTO-схемы (Zod/Pydantic) на вход и на выход — разрешайте только конкретные редактируемые и публичные поля.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Схема фильтрации полей API: сырой JSON с лишним полем role:"admin" -> DTO allowlist (Zod) -> обновление только displayName и bio.',
        voiceoverText:
          'Никогда не передавайте req.body напрямую в ORM и не отдавайте сырую модель базы данных в ответе. Явные DTO на вход и выход закрывают BOPLA.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Инспекция BOLA и Mass Assignment (BOPLA)',
        cases: [
          {
            caseId: 'r20_2_c1',
            title: 'Mass Assignment при обновлении профиля пользователя',
            briefing:
              'Эндпоинт редактирования профиля позволяет пользователю повысить себе роль до `admin`. Найдите уязвимую строку и выберите безопасный патч.',
            affinityTag: 'red',
            mode: 'code_snippet',
            artifactName: 'src/controllers/profileController.ts',
            standardRef: 'OWASP API3:2023 · BOPLA',
            lines: [
              'export async function updateProfile(req: AuthRequest, res: Response) {',
              '  const userId = req.user.id;',
              '  const updated = await prisma.user.update({',
              '    where: { id: userId },',
              '    data: req.body,',
              '  });',
              '  return res.json(updated);',
              '}'
            ],
            vulnerableLineIndex: 4,
            vulnerabilityHint:
              'В строке 5 весь `req.body` передаётся в `data`, что позволяет перезаписать `role`, `isVerified` или `planTier`. Кроме того, `res.json(updated)` возвращает все поля модели.',
            patches: [
              {
                patchId: 'r20_2_c1_p1',
                label: 'Принимать только белый список полей (displayName, bio) и возвращать публичный DTO',
                codeDiff:
                  'const { displayName, bio } = ProfileUpdateSchema.parse(req.body);\nconst updated = await prisma.user.update({\n  where: { id: userId },\n  data: { displayName, bio },\n  select: { id: true, displayName: true, bio: true }\n});',
                isSecure: true,
                responsePreview:
                  'HTTP/1.1 200 OK\n{"id":42,"displayName":"Alex","bio":"Analyst"}\n[CHECK] Extra field "role":"admin" ignored; sensitive columns excluded.',
                explanation:
                  'Явная схема валидации на вход и `select` на выход одновременно закрывают Mass Assignment и Excessive Data Exposure.'
              },
              {
                patchId: 'r20_2_c1_p2',
                label: 'Удалить из req.body только ключ role через delete req.body.role',
                codeDiff: 'delete req.body.role;\nawait prisma.user.update({ where: { id: userId }, data: req.body });',
                isSecure: false,
                responsePreview:
                  '[BYPASS] Other sensitive fields like isAdmin, creditBalance, or tenantId remain writable.',
                explanation:
                  'Чёрный список полей устаревает при каждом добавлении новой колонки в модель; всегда используйте белый список.'
              },
              {
                patchId: 'r20_2_c1_p3',
                label: 'Скрыть поле role на форме фронтенда',
                codeDiff: '// Removed <input name="role" /> from React form',
                isSecure: false,
                responsePreview:
                  '[ALERT] Direct API call via curl still sends {"role":"admin"} to backend.',
                explanation:
                  'Фронтенд не является границей безопасности — клиент может отправить любые поля JSON напрямую.'
              }
            ]
          },
          {
            caseId: 'r20_2_c2',
            title: 'BOLA при скачивании счёта чужой организации',
            briefing:
              'Аутентифицированный пользователь из организации `org_10` успешно получил счёт организации `org_99`. Найдите строку с пропущенной проверкой авторизации.',
            affinityTag: 'red',
            mode: 'code_snippet',
            artifactName: 'src/routes/invoices.ts',
            standardRef: 'OWASP API1:2023 · BOLA',
            lines: [
              'invoicesRouter.get("/api/invoices/:id", requireJwt, async (req, res) => {',
              '  const invoiceId = req.params.id;',
              '  const invoice = await db.invoices.findUnique({ where: { id: invoiceId } });',
              '  if (!invoice) return res.status(404).end();',
              '  return res.json(invoice);',
              '});'
            ],
            vulnerableLineIndex: 2,
            vulnerabilityHint:
              'В строке 3 запрос к БД ищет счёт только по `id`, не сверяя `invoice.orgId` с `req.user.orgId` из проверенного JWT.',
            patches: [
              {
                patchId: 'r20_2_c2_p1',
                label: 'Ограничить выборку идентификатором организации из JWT (id + orgId)',
                codeDiff:
                  'const invoice = await db.invoices.findFirst({\n  where: { id: invoiceId, orgId: req.user.orgId }\n});',
                isSecure: true,
                responsePreview:
                  'HTTP/1.1 404 Not Found\n[CHECK] Cross-tenant invoice access denied without leaking existence.',
                explanation:
                  'Фильтрация по `orgId` из серверного контекста сессии на уровне запроса к БД надёжно пресекает BOLA и не раскрывает наличие чужих ID.'
              },
              {
                patchId: 'r20_2_c2_p2',
                label: 'Передавать orgId дополнительным query-параметром ?orgId=10 от клиента',
                codeDiff: 'where: { id: invoiceId, orgId: req.query.orgId }',
                isSecure: false,
                responsePreview:
                  '[BYPASS] Attacker passes ?orgId=99 and still reads another tenant invoice.',
                explanation:
                  'Идентификатор тенанта или владельца должен браться исключительно из проверенного токена/сессии, но не из параметров запроса.'
              },
              {
                patchId: 'r20_2_c2_p3',
                label: 'Перейти с числовых ID на Base64-кодирование числа',
                codeDiff: 'const invoiceId = Buffer.from(req.params.id, "base64").toString();',
                isSecure: false,
                responsePreview:
                  '[BYPASS] Base64 is trivially decoded and enumerated; authorization check is still missing.',
                explanation:
                  'Кодирование идентификатора не заменяет проверку прав доступа к объекту.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_r20_3',
      title: '3. OWASP API4 & API5: Rate Limiting, BFLA и GraphQL',
      screens: [
        {
          screenId: 'r20_3_s1',
          title: 'API4 (Unrestricted Resource Consumption) и API5 (BFLA)',
          content:
            'Даже при корректной проверке владельца объектов API уязвимо, если нет квот на ресурсы и разграничения прав между ролями на уровне функций.',
          bullets: [
            '**API4 — отсутствие лимитов:** без rate limiting, лимита размера страницы (`limit <= 100`) и квот на тяжёлые операции API открыто для перебора OTP/паролей и DoS.',
            '**API5 — Broken Function Level Authorization (BFLA):** обычный пользователь вызывает административный метод (`DELETE /api/admin/users/5` или меняет `GET` на `PUT`), потому что роль проверяется только в UI.',
            '**Защита от BFLA:** централизованный middleware проверки ролей/разрешений (`requireRole("admin")`) с политикой запрета по умолчанию (Deny by Default).'
          ]
        },
        {
          screenId: 'r20_3_s2',
          title: 'Особенности безопасности GraphQL API',
          content:
            'GraphQL даёт клиенту гибкость выборки через единый эндпоинт `/graphql`, но при дефолтных настройках создаёт специфические риски.',
          bullets: [
            '**Introspection в продакшене:** открытая схема позволяет мгновенно увидеть все типы, мутации и скрытые поля; отключайте её в боевой среде.',
            '**Глубина и стоимость запросов:** вложенные циклические запросы (`user -> friends -> user -> ...`) вызывают лавинообразную нагрузку на БД без `maxDepth` и `queryComplexity`.',
            '**Batching и перебор:** отправка массива из сотен мутаций входа в одном HTTP-запросе обходит наивный rate limiter, считающий только HTTP-запросы.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Схема защиты API-шлюза: Rate Limiter -> Проверка JWT -> Middleware ролей (BFLA) -> Ограничение пагинации/глубины GraphQL.',
        voiceoverText:
          'Защита API строится на четырёх опорах: лимиты частоты и объёма выборки, централизованная проверка ролей для каждой функции и контроль сложности GraphQL-запросов.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Инспекция BFLA и ограничений ресурсов API',
        cases: [
          {
            caseId: 'r20_3_c1',
            title: 'BFLA на административном маршруте экспорта пользователей',
            briefing:
              'Обычный пользователь с валидным JWT смог выгрузить базу всех аккаунтов через `/api/admin/export`. Найдите ошибку и выберите корректный патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'src/routes/admin.ts',
            standardRef: 'OWASP API5:2023 · BFLA',
            lines: [
              'import { Router } from "express";',
              'import { requireJwt } from "../middleware/auth";',
              '',
              'export const adminRouter = Router();',
              'adminRouter.get("/api/admin/export", requireJwt, async (req, res) => {',
              '  const users = await db.users.findMany({ select: { id: true, email: true, role: true } });',
              '  return res.json({ count: users.length, users });',
              '});'
            ],
            vulnerableLineIndex: 4,
            vulnerabilityHint:
              'В строке 5 подключён только `requireJwt` (проверяет факт входа), но отсутствует проверка роли администратора (`requireRole("admin")`).',
            patches: [
              {
                patchId: 'r20_3_c1_p1',
                label: 'Добавить серверный middleware requireRole("admin") и пагинацию выборки',
                codeDiff:
                  'adminRouter.get("/api/admin/export", requireJwt, requireRole("admin"), async (req, res) => {\n  const take = Math.min(Number(req.query.limit) || 50, 100);',
                isSecure: true,
                responsePreview:
                  'HTTP/1.1 403 Forbidden (for non-admin JWT)\n[CHECK] Admin role enforced; page size capped at 100.',
                explanation:
                  'Явная проверка роли на сервере закрывает BFLA, а ограничение `limit <= 100` дополнительно защищает от API4.'
              },
              {
                patchId: 'r20_3_c1_p2',
                label: 'Переименовать маршрут в /api/internal_9x72/export',
                codeDiff: 'adminRouter.get("/api/internal_9x72/export", requireJwt, ...)',
                isSecure: false,
                responsePreview:
                  '[ALERT] Hidden route name leaks in JS bundle or logs; authorization is still missing.',
                explanation:
                  'Скрытие URL не является контролем доступа — любой аутентифицированный пользователь с этим путём получит данные.'
              },
              {
                patchId: 'r20_3_c1_p3',
                label: 'Проверять заголовок X-Admin-UI: true',
                codeDiff: 'if (req.headers["x-admin-ui"] !== "true") return res.status(403).end();',
                isSecure: false,
                responsePreview:
                  '[BYPASS] Any client can add header X-Admin-UI: true in curl.',
                explanation:
                  'Кастомные клиентские заголовки легко подделываются; роль должна проверяться по подписанному токену или серверной сессии.'
              }
            ]
          },
          {
            caseId: 'r20_3_c2',
            title: 'Неограниченный параметр limit в списке транзакций (API4)',
            briefing:
              'Один запрос `GET /api/transactions?limit=9999999` вызвал переполнение памяти (OOM) микросервиса. Найдите уязвимую строку и выберите патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'src/routes/transactions.ts',
            standardRef: 'OWASP API4:2023 · Resource Consumption',
            lines: [
              'txRouter.get("/api/transactions", requireJwt, async (req, res) => {',
              '  const limit = Number(req.query.limit) || 20;',
              '  const rows = await db.transactions.findMany({',
              '    where: { userId: req.user.id },',
              '    take: limit,',
              '  });',
              '  return res.json({ rows });',
              '});'
            ],
            vulnerableLineIndex: 1,
            vulnerabilityHint:
              'В строке 2 параметр `limit` не имеет верхней и нижней границы: передача `limit=10000000` заставит БД и Node.js выгрузить миллионы строк в ОЗУ.',
            patches: [
              {
                patchId: 'r20_3_c2_p1',
                label: 'Ограничить limit диапазоном 1..100 и подключить rate limiting',
                codeDiff:
                  'const raw = Number(req.query.limit);\nconst limit = Number.isInteger(raw) ? Math.min(Math.max(raw, 1), 100) : 20;',
                isSecure: true,
                responsePreview:
                  '[CHECK] Input limit=9999999 clamped to 100; memory footprint bounded.',
                explanation:
                  'Жёсткий потолок пагинации (`Math.min(..., 100)`) и лимит запросов в минуту защищают API от исчерпания ресурсов.'
              },
              {
                patchId: 'r20_3_c2_p2',
                label: 'Установить значение по умолчанию 20, оставив верхнюю границу открытой',
                codeDiff: 'const limit = Number(req.query.limit ?? 20);',
                isSecure: false,
                responsePreview:
                  '[ALERT] Explicit ?limit=9999999 still bypasses default and triggers OOM.',
                explanation:
                  'Значение по умолчанию срабатывает только при отсутствии параметра, но не ограничивает явно переданное число.'
              },
              {
                patchId: 'r20_3_c2_p3',
                label: 'Включить gzip-сжатие ответа в Nginx',
                codeDiff: 'gzip on;',
                isSecure: false,
                responsePreview:
                  '[ALERT] Database and Node.js heap still exhaust RAM before Nginx compresses response.',
                explanation:
                  'Сжатие уменьшает сетевой трафик, но не снижает нагрузку на БД и память приложения при выборке миллионов строк.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_r20_4',
      title: '4. Триаж находок веб-аудита и приоритезация исправлений',
      screens: [
        {
          screenId: 'r20_4_s1',
          title: 'От единичного бага к цепочке атаки',
          content:
            'Зрелый специалист по веб-безопасности оценивает не только отдельные находки, но и то, как они складываются в реальный бизнес-риск.',
          bullets: [
            '**Цепочка эскалации:** открытый `/swagger` (Low) + BOLA (High) + утечка токена администратора = полный захват системы (Critical).',
            '**Принцип приоритезации:** в первую очередь закрываются уязвимости без аутентификации (Pre-Auth RCE/SQLi), затем нарушения авторизации (BOLA/BFLA) и клиентские атаки (XSS/CORS).',
            '**Качественный отчёт:** содержит воспроизводимые шаги (HTTP-запрос/ответ), оценку влияния и конкретный патч со ссылкой на OWASP.'
          ]
        },
        {
          screenId: 'r20_4_s2',
          title: 'Системные фиксы вместо точечных костылей',
          content:
            'Если в API найдено три BOLA на разных маршрутах, исправлять нужно не только эти три эндпоинта, а сам паттерн доступа к данным и тесты.',
          bullets: [
            '**Системный уровень:** внедрите общие middleware авторизации, строгие DTO-схемы и автоматические регрессионные тесты прав доступа в CI.',
            '**Инвентаризация (API9):** регулярно выводите из эксплуатации устаревшие версии `/api/v1/` и проверяйте, что на периметре нет забытых тестовых стендов.',
            '**Готовность к Red Boss Raid:** теперь у вас есть полный стек знаний `R16`–`R20` для прохождения финального рейда сектора 3.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 40,
        visualDescription:
          'Матрица приоритезации находок веб-аудита: Critical (Pre-Auth / BOLA на тенанты) -> High -> Medium -> Системный фикс в CI.',
        voiceoverText:
          'Хороший отчёт не просто перечисляет баги, а показывает реальный импакт и предлагает системный патч, который закрывает сразу весь класс ошибок.'
      },
      interactive: {
        type: 'vector_triage',
        title: 'Приоритезация находок API-аудита',
        scenarios: [
          {
            scenarioId: 'r20_4_s1',
            title: 'Выбор системного плана исправления после аудита REST API',
            roleBadge: 'BLUE TEAM // REMEDIATION',
            affinityTag: 'blue',
            context:
              'В ходе аудита SaaS-платформы выявлены: BOLA в 4 эндпоинтах `/api/v2/orgs/*`, забытый `/api/v1/` без rate limiting и отсутствие `X-Content-Type-Options` на статике. Какой план действий оптимален?',
            options: [
              {
                optionId: 'r20_4_s1_o1',
                label: 'Внедрить обязательный скоуп tenantId в слой репозитория + отключить /api/v1/ + добавить тесты авторизации в CI',
                metricsBadge: 'Системный фикс | Риск: -95%',
                isOptimal: true,
                consequenceLog:
                  '[+] Межтенантные запросы заблокированы на уровне слоя данных; устаревший /api/v1/ выведен из эксплуатации; CI ловит регрессии BOLA.',
                explanation:
                  'Устранение корневой причины в слое доступа к данным и вывод устаревшей версии API закрывают критические риски API1 и API9 системно.'
              },
              {
                optionId: 'r20_4_s1_o2',
                label: 'Сначала добавить X-Content-Type-Options и сменить числовые ID на Base64',
                metricsBadge: 'Косметика | Риск: -5%',
                isOptimal: false,
                consequenceLog:
                  '[!] BOLA в 4 эндпоинтах и незащищённый /api/v1/ остаются доступными для эксплуатации.',
                explanation:
                  'Base64 не защищает от BOLA, а исправление низкоприоритетного заголовка не должно откладывать закрытие критических проблем авторизации.'
              },
              {
                optionId: 'r20_4_s1_o3',
                label: 'Скрыть документацию Swagger и не трогать код эндпоинтов',
                metricsBadge: 'Security by Obscurity | Риск: -10%',
                isOptimal: false,
                consequenceLog:
                  '[!] Маршруты по-прежнему видны в JS-бандле фронтенда и уязвимы к BOLA.',
                explanation:
                  'Закрытие Swagger полезно, но не устраняет отсутствие проверок авторизации на сервере.'
              }
            ]
          },
          {
            scenarioId: 'r20_4_s2',
            title: 'Оценка критической цепочки на веб-периметре',
            roleBadge: 'RED TEAM // EXPLOIT PLAN',
            affinityTag: 'red',
            context:
              'В рамках авторизованного аудита обнаружены: (A) открытый `/api/v1/swagger.json` с описанием админ-маршрута, (B) отсутствие проверки роли (BFLA) на `POST /api/v1/users/invite`, (C) отсутствие заголовка `Referrer-Policy` на лендинге. Что формирует наивысший подтверждённый бизнес-риск для отчёта?',
            options: [
              {
                optionId: 'r20_4_s2_o1',
                label: 'Цепочка A + B: обнаружение скрытого эндпоинта через Swagger и создание привилегированной учётной записи из-за BFLA',
                metricsBadge: 'Impact: Critical | Воспроизводимость: 100%',
                isOptimal: true,
                consequenceLog:
                  '[+] В отчёте зафиксирована воспроизводимая цепочка API9 + API5 с высоким бизнес-влиянием и чётким патчем.',
                explanation:
                  'Связка открытой спецификации (API9) и отсутствия проверки роли (API5) даёт прямой и измеримый критический риск компрометации.'
              },
              {
                optionId: 'r20_4_s2_o2',
                label: 'Сфокусировать отчёт на отсутствии Referrer-Policy на маркетинговом лендинге',
                metricsBadge: 'Impact: Low | Недостаточный приоритет',
                isOptimal: false,
                consequenceLog:
                  '[!] Критическая проблема авторизации API остаётся без внимания руководства.',
                explanation:
                  'Находка уровня Low/Info не должна заслонять критическую ошибку контроля доступа.'
              },
              {
                optionId: 'r20_4_s2_o3',
                label: 'Запустить агрессивный стресс-тест на 10 000 RPS против продакшена, чтобы доказать наличие API4',
                metricsBadge: 'Ущерб: Высокий | Нарушение скоупа',
                isOptimal: false,
                consequenceLog:
                  '[!] Сервис упал, нарушены Rules of Engagement.',
                explanation:
                  'Нарушение доступности продакшена без отдельного согласования недопустимо; отсутствие rate limiting доказывается аккуратным тестом в рамках скоупа.'
              }
            ]
          }
        ]
      }
    }
  ],
  quiz: [
    {
      id: 'q20_1',
      question: 'Что означает уязвимость BOLA (Broken Object Level Authorization, OWASP API1)?',
      options: [
        'Сервер проверяет аутентификацию пользователя, но не проверяет, имеет ли он право на доступ к конкретному объекту по его ID',
        'Отсутствие TLS-сертификата на балансировщике',
        'Использование JSON вместо XML',
        'Слишком медленный ответ базы данных'
      ],
      correctIndex: 0,
      explanation:
        'BOLA — это IDOR на уровне API: аутентифицированный клиент подставляет чужой идентификатор объекта и получает доступ к чужим данным.',
      topicTags: ['api-security', 'bola', 'owasp-api1']
    },
    {
      id: 'q20_2',
      question: 'Почему переход с числовых ID на UUID сам по себе не устраняет BOLA?',
      options: [
        'UUID не работает в PostgreSQL',
        'UUID лишь усложняет угадывание, но при отсутствии проверки владельца любая утечка UUID (логи, ссылки, общие списки) всё равно открывает чужой объект',
        'UUID передаётся только в заголовке Cookie',
        'UUID запрещён стандартом RFC 9110'
      ],
      correctIndex: 1,
      explanation:
        'UUID — хорошее дополнение против перебора, но единственной полноценной защитой от BOLA является серверная проверка прав владельца/тенанта.',
      topicTags: ['api-security', 'bola']
    },
    {
      id: 'q20_3',
      question: 'Что относится к классу BOPLA (Broken Object Property Level Authorization, OWASP API3)?',
      options: [
        'Excessive Data Exposure (выдача лишних полей модели) и Mass Assignment (перезапись служебных полей вроде role через req.body)',
        'Ошибки настройки DNSSEC',
        'Перехват Wi-Fi трафика WPA2',
        'Атаки на протокол BGP'
      ],
      correctIndex: 0,
      explanation:
        'BOPLA охватывает контроль доступа на уровне отдельных свойств объекта как при чтении, так и при записи.',
      topicTags: ['api-security', 'bopla', 'mass-assignment']
    },
    {
      id: 'q20_4',
      question: 'Как правильно защитить эндпоинт обновления профиля от Mass Assignment?',
      options: [
        'Передавать весь req.body в ORM и удалять только поле role',
        'Явно валидировать и извлекать только белый список разрешённых полей через DTO-схему (например, Zod/Pydantic)',
        'Скрыть поля на фронтенде через CSS',
        'Сжимать JSON с помощью gzip'
      ],
      correctIndex: 1,
      explanation:
        'Белый список полей в DTO гарантирует, что новые служебные колонки БД никогда не станут редактируемыми клиентом.',
      topicTags: ['api-security', 'mass-assignment', 'secure-coding']
    },
    {
      id: 'q20_5',
      question: 'Чем BFLA (API5) отличается от BOLA (API1)?',
      options: [
        'BFLA — это отсутствие проверки роли/прав на вызов самой функции (например, админ-эндпоинта), а BOLA — доступ к чужому экземпляру объекта в рамках своей роли',
        'BFLA касается только мобильных приложений',
        'BOLA возникает только в GraphQL',
        'Разницы между ними нет'
      ],
      correctIndex: 0,
      explanation:
        'При BOLA обычный пользователь читает чужой заказ; при BFLA обычный пользователь вызывает функцию администратора (например, экспорт всех аккаунтов).',
      topicTags: ['api-security', 'bfla', 'bola']
    },
    {
      id: 'q20_6',
      question: 'Какая проблема описывается в OWASP API4 (Unrestricted Resource Consumption)?',
      options: [
        'Отсутствие ограничений на частоту запросов (Rate Limiting), размер выборки (limit) и объём загружаемых данных, ведущее к DoS или перебору кодов',
        'Использование устаревшего алгоритма MD5',
        'Отсутствие заголовка Strict-Transport-Security',
        'Хранение токенов в sessionStorage'
      ],
      correctIndex: 0,
      explanation:
        'Без квот и лимитов пагинации API уязвимо к исчерпанию памяти/CPU и автоматизированному перебору OTP/паролей.',
      topicTags: ['api-security', 'rate-limiting', 'owasp-api4']
    },
    {
      id: 'q20_7',
      question: 'Зачем в команде `ffuf` используют флаг `-fs <bytes>` при инвентаризации веб-маршрутов?',
      options: [
        'Для фильтрации ответов Soft 404 с одинаковым размером заглушки',
        'Для включения шифрования TLS 1.3',
        'Для ускорения перебора до 10 000 потоков',
        'Для автоматического исправления багов'
      ],
      correctIndex: 0,
      explanation:
        'SPA и многие фреймворки возвращают 200 OK фиксированной длины на любой несуществующий URL; `-fs` отсекает этот шум.',
      topicTags: ['web-recon', 'ffuf']
    },
    {
      id: 'q20_8',
      question: 'Для чего при авторизованном тестировании в `ffuf` указывают параметр `-rate`?',
      options: [
        'Чтобы ограничить число запросов в секунду и не перегрузить целевой сервис',
        'Чтобы обойти аутентификацию JWT',
        'Чтобы сохранять результат в формате PDF',
        'Чтобы подменить IP-адрес источника'
      ],
      correctIndex: 0,
      explanation:
        'Контроль скорости запросов — обязательная часть профессиональной гигиены и соблюдения Rules of Engagement.',
      topicTags: ['web-recon', 'ffuf', 'roe']
    },
    {
      id: 'q20_9',
      question: 'Какой риск описывает категория OWASP API9 (Improper Inventory Management)?',
      options: [
        'Наличие забытых старых версий API (`/api/v1/`), тестовых стендов и открытой документации без актуальных мер защиты',
        'Использование слишком длинных паролей',
        'Применение подготовленных SQL-запросов',
        'Наличие заголовка Content-Security-Policy'
      ],
      correctIndex: 0,
      explanation:
        'Недокументированные и устаревшие версии API часто обходят новые WAF-правила, rate limiting и исправления авторизации.',
      topicTags: ['api-security', 'owasp-api9', 'inventory']
    },
    {
      id: 'q20_10',
      question: 'Почему в продакшене рекомендуется отключать GraphQL Introspection?',
      options: [
        'Чтобы не раскрывать внешним пользователям полную карту всех типов, скрытых полей и административных мутаций',
        'Потому что Introspection отключает HTTPS',
        'Потому что без отключения не работают SQL-запросы',
        'Чтобы уменьшить размер cookie'
      ],
      correctIndex: 0,
      explanation:
        'Открытая интроспекция мгновенно отдаёт всю схему API, упрощая поиск забытых или слабо защищённых мутаций.',
      topicTags: ['graphql', 'api-security']
    },
    {
      id: 'q20_11',
      question: 'Как защитить GraphQL API от DoS через глубоко вложенные циклические запросы?',
      options: [
        'Ограничить максимальную глубину (`maxDepth`) и расчётную сложность (`queryComplexity`) запроса на сервере',
        'Отключить метод POST',
        'Перенести GraphQL на порт 8080',
        'Запретить заголовок User-Agent'
      ],
      correctIndex: 0,
      explanation:
        'Ограничение глубины и стоимости запроса не даёт одному JSON-запросу породить тысячи рекурсивных обращений к БД.',
      topicTags: ['graphql', 'dos', 'owasp-api4']
    },
    {
      id: 'q20_12',
      question: 'Как злоумышленник может обойти наивный rate limiter на GraphQL-эндпоинте, считающий только количество HTTP-запросов?',
      options: [
        'Отправить пакет (batching) из десятков алиасов/мутаций внутри одного HTTP POST-запроса',
        'Добавить пробел в заголовок Host',
        'Использовать браузер в режиме инкогнито',
        'Отправить запрос по HTTP/1.0'
      ],
      correctIndex: 0,
      explanation:
        'Для GraphQL лимиты нужно применять к числу операций/стоимости внутри запроса и ограничивать batching.',
      topicTags: ['graphql', 'rate-limiting']
    },
    {
      id: 'q20_13',
      question: 'Откуда сервер должен брать идентификатор организации (`orgId`) при проверке прав доступа к объекту?',
      options: [
        'Из проверенной серверной сессии или криптографически валидированного JWT-токена',
        'Из query-параметра `?orgId=` в URL',
        'Из заголовка `Referer`',
        'Из скрытого поля формы на фронтенде'
      ],
      correctIndex: 0,
      explanation:
        'Любой параметр от клиента можно подменить; контекст тенанта и пользователя берётся строго из доверенной серверной сессии или валидного JWT.',
      topicTags: ['api-security', 'bola', 'authz']
    },
    {
      id: 'q20_14',
      question: 'Какая функция `curl` позволяет быстро проверить только HTTP-заголовки ответа эндпоинта без скачивания тела?',
      options: ['curl -I', 'curl -X DELETE', 'curl --upload-file', 'curl -T'],
      correctIndex: 0,
      explanation:
        'Флаг `-I` (`--head`) отправляет безопасный `HEAD`-запрос и выводит статус и заголовки ответа.',
      topicTags: ['web-recon', 'curl']
    },
    {
      id: 'q20_15',
      question: 'Какой подход к исправлению нескольких однотипных BOLA-уязвимостей в одном API считается зрелым?',
      options: [
        'Внедрить обязательный скоуп владельца/тенанта на уровне слоя данных (repository/ORM) и автоматические тесты авторизации в CI',
        'Заменить числовые ID на Base64 в одном маршруте',
        'Отключить логирование ошибок 403',
        'Скрыть кнопки редактирования в интерфейсе'
      ],
      correctIndex: 0,
      explanation:
        'Системный контроль на уровне доступа к данным плюс регрессионные тесты в CI предотвращают повторное появление BOLA в новых эндпоинтах.',
      topicTags: ['api-security', 'appsec', 'remediation']
    }
  ]
};
