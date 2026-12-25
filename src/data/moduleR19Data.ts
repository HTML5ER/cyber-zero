import type { CurriculumModule } from '../types';

export const MODULE_R19_DATA: CurriculumModule = {
  moduleId: 'mod_r19',
  moduleNumber: 19,
  moduleCode: 'R19',
  shortTitle: 'SSRF, LFI, Upload, CmdI',
  sectorId: 3,
  track: 'red',
  title: 'Web Security 4: SSRF, Path Traversal, File Upload и Command Injection',
  subtitle:
    'Серверные классы уязвимостей по OWASP: подделка запросов на стороне сервера (SSRF, A10), выход за пределы каталога (LFI / Path Traversal), безопасная загрузка файлов и изоляция системных вызовов.',
  estimatedMinutes: 75,
  examXp: 550,
  completionMessage:
    'Модуль R19 освоен: вы умеете выявлять риски SSRF, Path Traversal, небезопасной загрузки файлов и инъекции команд ОС, а также применять строгую валидацию.',
  externalLab: {
    platform: 'PortSwigger',
    title: 'SSRF, Path Traversal & File Upload (Web Security Academy)',
    url: 'https://portswigger.net/web-security/ssrf',
    objective:
      'Изучите материалы и пройдите 2 бесплатные учебные лабораторные по SSRF и Path Traversal в PortSwigger Web Security Academy.',
    isFree: true
  },
  lessons: [
    {
      lessonId: 'les_r19_1',
      title: '1. SSRF (Server-Side Request Forgery) и защита внутренних сервисов',
      screens: [
        {
          screenId: 'r19_1_s1',
          title: 'Что такое SSRF (OWASP A10)',
          content:
            'SSRF возникает, когда веб-сервер выполняет исходящие HTTP-запросы к адресу, заданному пользователем (вебхуки, превью ссылок, генерация PDF), без проверки назначения.',
          bullets: [
            '**Граница доверия:** сервер находится внутри приватной сети и может обращаться к внутренним микросервисам, петлевым адресам (`127.0.0.1`) и облачной службе метаданных.',
            '**Облачный риск:** в облаках без IMDSv2 доступ к link-local сервису метаданных может раскрыть временные IAM-токены инстанса.',
            '**Ловушка редиректов:** даже если исходный URL прошёл проверку, ответ `302 Found` может перенаправить клиент на внутренний IP.'
          ],
          callout:
            'Для защиты от SSRF проверяйте не строку URL, а итоговый разрешённый IP-адрес после DNS-резолвинга и запрещайте редиректы.'
        },
        {
          screenId: 'r19_1_s2',
          title: 'Эшелонированная защита от SSRF',
          content:
            'Надёжная защита сочетает проверку на уровне приложения и сетевую сегментацию исходящего трафика (Egress Filtering).',
          bullets: [
            '**Белый список доменов и схем:** разрешайте только `https://` и заранее утверждённые хосты, когда бизнес-логика это позволяет.',
            '**Блокировка приватных диапазонов:** отбрасывайте RFC 1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), loopback (`127.0.0.0/8`), link-local (`169.254.0.0/16`) и IPv6 ULA.',
            '**Инфраструктурный уровень:** требуйте IMDSv2 с токеном сессии в облаке и изолируйте сервис загрузки URL в отдельной подсети без доступа к корпоративному периметру.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Схема прохождения исходящего запроса от публичного API к внутреннему сервису и блокировка на уровне DNS/IP-валидатора и egress-файрвола.',
        voiceoverText:
          'При SSRF злоумышленник использует ваш сервер как прокси внутрь закрытой сети. Защита строится на строгом белом списке хостов, проверке резолвленного IP и запрете редиректов.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Аудит и защита от SSRF',
        cases: [
          {
            caseId: 'r19_1_c1',
            title: 'Непроверенный URL в обработчике предпросмотра ссылок',
            briefing:
              'Сервис предпросмотра загружает URL из тела запроса напрямую. Найдите уязвимую строку и выберите надёжный патч.',
            affinityTag: 'red',
            mode: 'code_snippet',
            artifactName: 'src/routes/preview.ts',
            standardRef: 'OWASP A10 · CWE-918',
            lines: [
              'previewRouter.post("/api/preview", requireAuth, async (req, res) => {',
              '  const targetUrl = String(req.body.url || "");',
              '  if (!targetUrl.startsWith("http")) return res.status(400).end();',
              '  const upstream = await fetch(targetUrl, { redirect: "follow" });',
              '  const text = await upstream.text();',
              '  return res.json({ snippet: text.slice(0, 300) });',
              '});'
            ],
            vulnerableLineIndex: 3,
            vulnerabilityHint:
              'В строке 4 `fetch(targetUrl, { redirect: "follow" })` разрешает обращение к любым внутренним адресам и автоматически следует за HTTP-редиректами.',
            patches: [
              {
                patchId: 'r19_1_c1_p1',
                label: 'Проверять https-схему, резолвить DNS с блокировкой приватных IP и отключить редиректы',
                codeDiff:
                  'const url = await assertPublicHttpsUrl(targetUrl);\nconst upstream = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(3000) });',
                isSecure: true,
                responsePreview:
                  '[SSRF GUARD] Private/loopback/link-local IP rejected; HTTP redirects disabled.',
                explanation:
                  'Проверка резолвленного IP против приватных подсетей вместе с `redirect: "error"` и жёстким таймаутом закрывает базовый SSRF и обход через 302.'
              },
              {
                patchId: 'r19_1_c1_p2',
                label: 'Запретить подстроку "localhost" в строке targetUrl',
                codeDiff: 'if (targetUrl.includes("localhost")) return res.status(400).end();',
                isSecure: false,
                responsePreview:
                  '[BYPASS] Numeric loopback addresses, IPv6 ::1, or DNS records pointing to internal IPs bypass string checks.',
                explanation:
                  'Чёрный список подстрок легко обходится альтернативными записями IP, IPv6 или внешним DNS-именем с A-записью на приватный адрес.'
              },
              {
                patchId: 'r19_1_c1_p3',
                label: 'Оставить redirect: "follow" и проверять только домен в заголовке Host',
                codeDiff: 'if (!isAllowedHost(new URL(targetUrl).hostname)) return res.status(403).end();',
                isSecure: false,
                responsePreview:
                  '[ALERT] Allowed host with open redirect or 302 forwards fetch() to internal subnet.',
                explanation:
                  'Если не запретить редиректы или не перепроверять каждый hop, проверка только исходного URL обходится через 302-перенаправление.'
              }
            ]
          },
          {
            caseId: 'r19_1_c2',
            title: 'Запрос вебхука на внутренний адрес метаданных',
            briefing:
              'В логе API зафиксирована настройка вебхука, указывающего на служебный link-local адрес. Найдите опасную строку и выберите архитектурную меру защиты.',
            affinityTag: 'blue',
            mode: 'http_request',
            artifactName: 'POST /api/webhooks/test (HTTP/1.1)',
            standardRef: 'OWASP SSRF Prevention · IMDSv2',
            lines: [
              'POST /api/webhooks/test HTTP/1.1',
              'Host: app.corp.local',
              'Authorization: Bearer eyJhbGciOiJFUzI1NiJ9.valid.sig',
              'Content-Type: application/json',
              '',
              '{"callbackUrl":"http://169.254.169.254/latest/meta-data/"}'
            ],
            vulnerableLineIndex: 5,
            vulnerabilityHint:
              'В строке 6 параметр `callbackUrl` указывает на диапазон link-local (`169.254.169.254`), используемый облачными провайдерами для службы метаданных инстанса.',
            patches: [
              {
                patchId: 'r19_1_c2_p1',
                label: 'Заблокировать link-local/RFC1918 в egress-политике и принудительно включить IMDSv2',
                codeDiff:
                  'assertPublicIpRange(resolvedIp); // deny 169.254.0.0/16, 10.0.0.0/8, 127.0.0.0/8\n// Cloud instance: HttpTokens = required (IMDSv2)',
                isSecure: true,
                responsePreview:
                  'HTTP/1.1 400 Bad Request\n{"error":"Destination IP range is not permitted"}',
                explanation:
                  'Комбинация проверки IP-диапазона на бэкенде и принудительного IMDSv2 на уровне облачной ВМ защищает метаданные даже при ошибке приложения.'
              },
              {
                patchId: 'r19_1_c2_p2',
                label: 'Скрыть тело ответа вебхука и возвращать только код 200 OK',
                codeDiff: 'await fetch(callbackUrl); return res.json({ ok: true });',
                isSecure: false,
                responsePreview:
                  '[ALERT] Blind SSRF still allows internal port scanning and state-changing requests to internal APIs.',
                explanation:
                  'Скрытие ответа лишь превращает SSRF в Blind SSRF, но не мешает атаковать внутренние сервисы.'
              },
              {
                patchId: 'r19_1_c2_p3',
                label: 'Разрешить только порт 80 для callbackUrl',
                codeDiff: 'if (parsed.port && parsed.port !== "80") return res.status(400).end();',
                isSecure: false,
                responsePreview:
                  '[ALERT] Cloud metadata service listens on port 80 over plain HTTP.',
                explanation:
                  'Служба метаданных и многие внутренние сервисы работают именно на порту 80; для вебхуков следует требовать `https:` и публичный IP.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_r19_2',
      title: '2. Path Traversal и Local File Inclusion (LFI)',
      screens: [
        {
          screenId: 'r19_2_s1',
          title: 'Выход за пределы разрешённого каталога',
          content:
            'Path Traversal (CWE-22) возникает, когда имя файла из HTTP-параметра напрямую подставляется в файловый путь (`path.join(BASE, file)`), позволяя подняться выше базового каталога с помощью сегментов `../`.',
          bullets: [
            '**Последствия:** чтение конфигурационных файлов приложения, переменных окружения и ключей сервисов.',
            '**Варианты кодирования:** атакующие пробуют URL-кодирование (`%2e%2e%2f`), двойное кодирование и разделители `\\` на Windows.',
            '**LFI (Local File Inclusion):** если путь передаётся не в чтение файла, а в механизм подключения шаблонов/модулей, риск возрастает до исполнения кода.'
          ]
        },
        {
          screenId: 'r19_2_s2',
          title: 'Канонизация пути и идентификаторы вместо имён',
          content:
            'Наиболее надёжный подход — вообще не принимать файловый путь от клиента, а передавать непрозрачный ID (UUID), сопоставляемый с записью в базе данных.',
          bullets: [
            '**Если имя файла неизбежно:** используйте `path.basename()` или канонизируйте итоговый путь через `path.resolve(BASE_DIR, userFile)`.',
            '**Обязательная проверка префикса:** убедитесь, что `resolved.startsWith(BASE_DIR + path.sep)` (с завершающим разделителем каталога!).',
            '**Символические ссылки:** при работе с загружаемыми архивами проверяйте реальный путь через `fs.realpath`, чтобы не выйти наружу через symlink.'
          ],
          callout:
            'Проверка `resolved.startsWith("/srv/files")` без `/` на конце уязвима к соседнему каталогу `/srv/files_backup`.'
        }
      ],
      mediaSpec: {
        durationSec: 40,
        visualDescription:
          'Сравнение наивной склейки пути и канонизации через path.resolve + проверку строгого префикса BASE_DIR + path.sep.',
        voiceoverText:
          'Не пытайтесь вырезать две точки регулярным выражением. Канонизируйте путь через path.resolve и убедитесь, что он строго начинается с базового каталога со слэшем на конце.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Инспекция Path Traversal',
        cases: [
          {
            caseId: 'r19_2_c1',
            title: 'Скачивание отчёта по непроверенному имени файла',
            briefing:
              'Эндпоинт выгрузки PDF принимает параметр `name` и читает файл с диска. Найдите уязвимую строку и выберите надёжный патч.',
            affinityTag: 'red',
            mode: 'code_snippet',
            artifactName: 'src/routes/reports.ts',
            standardRef: 'OWASP A01 · CWE-22',
            lines: [
              'import path from "node:path";',
              'import fs from "node:fs";',
              'const REPORTS_DIR = path.resolve("/var/app/reports");',
              '',
              'reportsRouter.get("/api/report", requireAuth, (req, res) => {',
              '  const name = String(req.query.name || "");',
              '  const fullPath = path.join(REPORTS_DIR, name);',
              '  if (!fs.existsSync(fullPath)) return res.status(404).end();',
              '  return res.sendFile(fullPath);',
              '});'
            ],
            vulnerableLineIndex: 6,
            vulnerabilityHint:
              'В строке 7 `path.join(REPORTS_DIR, name)` нормализует сегменты `../` и позволяет выйти за пределы `/var/app/reports` к другим файлам сервера.',
            patches: [
              {
                patchId: 'r19_2_c1_p1',
                label: 'Канонизировать путь через path.resolve и проверить префикс REPORTS_DIR + path.sep',
                codeDiff:
                  'const fullPath = path.resolve(REPORTS_DIR, path.basename(name));\nif (!fullPath.startsWith(REPORTS_DIR + path.sep)) return res.status(400).end();',
                isSecure: true,
                responsePreview:
                  '[FS GUARD] Traversal segments stripped; resolved path verified strictly inside /var/app/reports/.',
                explanation:
                  'Сочетание `path.basename` (отсечение каталогов) и проверки канонического префикса с `path.sep` надёжно удерживает доступ в целевой директории.'
              },
              {
                patchId: 'r19_2_c1_p2',
                label: 'Выполнить однократную замену name.replace("../", "")',
                codeDiff: 'const safe = name.replace("../", "");',
                isSecure: false,
                responsePreview:
                  '[BYPASS] Nested pattern "....//" collapses into "../" after single replace.',
                explanation:
                  'Однократное удаление подстроки легко обходится вложенными последовательностями (`....//`) или обратными слэшами.'
              },
              {
                patchId: 'r19_2_c1_p3',
                label: 'Проверить fullPath.startsWith("/var/app/reports") без разделителя',
                codeDiff: 'if (!fullPath.startsWith("/var/app/reports")) return res.status(400).end();',
                isSecure: false,
                responsePreview:
                  '[BYPASS] Sibling directory "/var/app/reports_private/secrets.json" matches prefix.',
                explanation:
                  'Без завершающего `path.sep` проверка префикса пропускает соседние каталоги с похожим началом имени.'
              }
            ]
          },
          {
            caseId: 'r19_2_c2',
            title: 'Запрос чтения файла с закодированным обходом пути',
            briefing:
              'В HTTP-запросе к статическому прокси обнаружена попытка выйти из каталога документов. Найдите вредоносную строку и выберите архитектурный фикс.',
            affinityTag: 'blue',
            mode: 'http_request',
            artifactName: 'GET /download (HTTP/1.1)',
            standardRef: 'CWE-22 · Path Traversal',
            lines: [
              'GET /download?file=..%2f..%2fconfig%2fdatabase.yml HTTP/1.1',
              'Host: docs.corp.local',
              'Cookie: sid=774ac1e; HttpOnly',
              'Accept: */*',
              'Connection: close'
            ],
            vulnerableLineIndex: 0,
            vulnerabilityHint:
              'В строке 1 параметр `file` содержит URL-кодированный обход каталога (`..%2f..%2f`), направленный на чтение конфигурации приложения.',
            patches: [
              {
                patchId: 'r19_2_c2_p1',
                label: 'Перейти на непрозрачные UUID файлов из БД вместо передачи имени пути',
                codeDiff:
                  'const doc = await db.findDocumentByUuid(req.query.id, req.user.id);\nif (!doc) return res.status(404).end();',
                isSecure: true,
                responsePreview:
                  'HTTP/1.1 400 Bad Request\n{"error":"Invalid document UUID"}',
                explanation:
                  'Использование UUID с проверкой владельца в БД одновременно устраняет Path Traversal и IDOR.'
              },
              {
                patchId: 'r19_2_c2_p2',
                label: 'Проверять только сырой URL до декодирования на наличие "../"',
                codeDiff: 'if (req.originalUrl.includes("../")) return res.status(400).end();',
                isSecure: false,
                responsePreview:
                  '[BYPASS] Encoded "..%2f" does not match raw "../" before URL decoding.',
                explanation:
                  'Проверка до декодирования пропускает `%2f`, `%2e` и двойное кодирование.'
              },
              {
                patchId: 'r19_2_c2_p3',
                label: 'Отключить заголовок Accept в запросах скачивания',
                codeDiff: 'delete req.headers.accept;',
                isSecure: false,
                responsePreview:
                  '[ALERT] Accept header has no effect on filesystem path resolution.',
                explanation:
                  'Заголовок `Accept` не участвует в построении файлового пути на сервере.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_r19_3',
      title: '3. Безопасная загрузка файлов (File Upload Security)',
      screens: [
        {
          screenId: 'r19_3_s1',
          title: 'Почему проверки Content-Type недостаточно',
          content:
            'Загрузка пользовательских файлов (аватары, сканы, вложения) — частый источник критических инцидентов: от Stored XSS через SVG до исполнения загруженного скрипта на сервере.',
          bullets: [
            '**Поддельный MIME:** заголовок `Content-Type: image/png` в `multipart/form-data` полностью задаётся клиентом и легко подменяется.',
            '**Опасные форматы изображений:** файлы `.svg` являются XML-документами и могут содержать встроенный `<script>`, вызывая Stored XSS при открытии в том же Origin.',
            '**Исполнение в webroot:** хранение загрузок внутри публичного каталога веб-сервера с правами исполнения скриптов создаёт риск захвата сервера.'
          ]
        },
        {
          screenId: 'r19_3_s2',
          title: 'Чек-лист безопасного пайплайна загрузки',
          content:
            'Зрелый пайплайн загрузки никогда не доверяет имени, расширению и заголовкам от клиента.',
          bullets: [
            '**Переименование и белый список:** генерируйте случайное имя (UUID) и допускайте строгий список расширений (`.png`, `.jpg`, `.webp`, `.pdf`).',
            '**Проверка сигнатуры (Magic Bytes) и перекодирование:** проверяйте заголовок файла и по возможности пересохраняйте изображения библиотекой (Sharp/Pillow), удаляя метаданные.',
            '**Изолированное хранение и заголовки:** отдавайте файлы из объектного хранилища (S3) на отдельном домене с `Content-Disposition: attachment` и `X-Content-Type-Options: nosniff`.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 40,
        visualDescription:
          'Конвейер безопасной загрузки: ограничение размера -> проверка Magic Bytes -> переименование в UUID -> хранение вне webroot / на отдельном домене.',
        voiceoverText:
          'Никогда не сохраняйте загруженный файл под исходным именем внутри публичного каталога. Проверяйте сигнатуру байтов, переименовывайте в UUID и отдавайте с nosniff.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Аудит пайплайна загрузки файлов',
        cases: [
          {
            caseId: 'r19_3_c1',
            title: 'Загрузка файла с проверкой только заголовка Content-Type',
            briefing:
              'Обработчик загрузки аватаров доверяет `file.mimetype` и сохраняет файл под исходным именем в публичную папку. Найдите проблемную строку и выберите безопасный патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'src/routes/avatarUpload.ts',
            standardRef: 'OWASP File Upload Cheat Sheet',
            lines: [
              'uploadRouter.post("/api/avatar", requireAuth, upload.single("file"), async (req, res) => {',
              '  const file = req.file;',
              '  if (!file || !file.mimetype.startsWith("image/")) return res.status(400).end();',
              '  const dest = path.join("/var/www/public/uploads", file.originalname);',
              '  await fs.promises.writeFile(dest, file.buffer);',
              '  return res.json({ url: `/uploads/${file.originalname}` });',
              '});'
            ],
            vulnerableLineIndex: 3,
            vulnerabilityHint:
              'В строках 3–4 проверяется только клиентский `mimetype` (пропускает `image/svg+xml` и поддельные типы), а сохранение под `file.originalname` в публичный webroot открывает Path Traversal и Stored XSS.',
            patches: [
              {
                patchId: 'r19_3_c1_p1',
                label: 'Проверять Magic Bytes (PNG/JPEG/WebP), перекодировать и сохранять под UUID вне webroot',
                codeDiff:
                  'const safeBuf = await sanitizeRasterImage(file.buffer); // PNG/JPEG/WebP only\nconst key = `${crypto.randomUUID()}.webp`;\nawait objectStorage.put(key, safeBuf, { contentType: "image/webp" });',
                isSecure: true,
                responsePreview:
                  '[UPLOAD GUARD] SVG/polyglot rejected; raster image re-encoded and stored under random UUID.',
                explanation:
                  'Перекодирование растрового изображения, отказ от SVG для аватаров, случайный UUID и изолированное хранилище закрывают весь класс рисков загрузки.'
              },
              {
                patchId: 'r19_3_c1_p2',
                label: 'Запретить расширение .php через чёрный список',
                codeDiff: 'if (file.originalname.endsWith(".php")) return res.status(400).end();',
                isSecure: false,
                responsePreview:
                  '[BYPASS] ".svg", ".html", ".phtml", or uppercase ".PHP" bypasses narrow denylist.',
                explanation:
                  'Чёрный список расширений неполный: остаются `.svg`, `.html` (XSS) и альтернативные расширения.'
              },
              {
                patchId: 'r19_3_c1_p3',
                label: 'Ограничить размер файла до 2 МБ без смены логики сохранения',
                codeDiff: 'limits: { fileSize: 2 * 1024 * 1024 }',
                isSecure: false,
                responsePreview:
                  '[ALERT] Size limit helps against DoS, but SVG XSS and originalname traversal remain open.',
                explanation:
                  'Лимит размера нужен против переполнения диска, но сам по себе не проверяет тип и имя файла.'
              }
            ]
          },
          {
            caseId: 'r19_3_c2',
            title: 'Небезопасная отдача пользовательского вложения в браузер',
            briefing:
              'Сервер отдаёт загруженный пользователем файл вложения прямо в том же домене без защитных заголовков. Найдите уязвимую строку ответа и выберите верный патч.',
            affinityTag: 'blue',
            mode: 'http_response',
            artifactName: 'GET /files/ticket_attachment -> HTTP/1.1 200 OK',
            standardRef: 'OWASP File Upload · MIME Sniffing',
            lines: [
              'HTTP/1.1 200 OK',
              'Content-Type: application/octet-stream',
              'Content-Disposition: inline; filename="report.html"',
              'Cache-Control: private, max-age=600',
              '',
              '<!-- user uploaded attachment body -->'
            ],
            vulnerableLineIndex: 2,
            vulnerabilityHint:
              'В строке 3 `Content-Disposition: inline` без `X-Content-Type-Options: nosniff` позволяет браузеру открыть вложение внутри вкладки и выполнить активный контент в Origin приложения.',
            patches: [
              {
                patchId: 'r19_3_c2_p1',
                label: 'Задать Content-Disposition: attachment, X-Content-Type-Options: nosniff и sandbox CSP',
                codeDiff:
                  'Content-Disposition: attachment; filename="attachment.bin"\nX-Content-Type-Options: nosniff\nContent-Security-Policy: sandbox',
                isSecure: true,
                responsePreview:
                  '[BROWSER] File forced to download; MIME sniffing disabled; active content isolated.',
                explanation:
                  'Принудительное скачивание (`attachment`), запрет MIME-сниффинга (`nosniff`) и `CSP: sandbox` не дают браузеру исполнять скрипты из вложений.'
              },
              {
                patchId: 'r19_3_c2_p2',
                label: 'Поменять Cache-Control на no-cache',
                codeDiff: 'Cache-Control: no-cache',
                isSecure: false,
                responsePreview:
                  '[ALERT] Browser still renders inline attachment in application origin.',
                explanation:
                  'Запрет кэширования не мешает браузеру отрисовать HTML/SVG-вложение внутри домена приложения.'
              },
              {
                patchId: 'r19_3_c2_p3',
                label: 'Удалить заголовок Content-Type полностью',
                codeDiff: '// Omit Content-Type header',
                isSecure: false,
                responsePreview:
                  '[ALERT] Omitting Content-Type forces browser MIME sniffing, worsening XSS risk.',
                explanation:
                  'При отсутствии `Content-Type` браузер сам угадывает тип файла по содержимому, что облегчает XSS.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_r19_4',
      title: '4. OS Command Injection и безопасный запуск процессов',
      screens: [
        {
          screenId: 'r19_4_s1',
          title: 'Почему оболочка (shell) опасна для пользовательского ввода',
          content:
            'OS Command Injection (CWE-78) возникает, когда приложение передаёт строку с данными пользователя в системный интерпретатор (`/bin/sh -c`, `cmd.exe`), используя `exec()` или `os.system()`.',
          bullets: [
            '**Метасимволы оболочки:** символы `;`, `|`, `&&`, `||`, `` ` ``, `$(...)` интерпретируются оболочкой как разделители или подстановки команд.',
            '**Правило №1 — избегать CLI:** если задачу решает стандартная библиотека языка (DNS, архивация, работа с файлами), не вызывайте внешнюю утилиту.',
            '**Правило №2 — массив аргументов без shell:** используйте `execFile(bin, [arg1, arg2], { shell: false })` или `subprocess.run([...], shell=False)`.'
          ]
        },
        {
          screenId: 'r19_4_s2',
          title: 'Защита от Argument Injection',
          content:
            'Даже без оболочки (`shell: false`) передача пользовательской строки, начинающейся с `-`, может трактоваться утилитой как опасный флаг командной строки.',
          bullets: [
            '**Разделитель `--`:** многие POSIX-утилиты прекращают разбор флагов после `--`, трактуя дальнейшие аргументы строго как данные.',
            '**Строгая валидация формата:** перед передачей хоста или IP проверяйте его регулярным выражением (например, только допустимые символы домена или IPv4).',
            '**Изоляция среды:** запускайте внешние конвертеры (ImageMagick, FFmpeg) в непривилегированном контейнере с лимитами CPU/памяти и без доступа к секретам.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 40,
        visualDescription:
          'Сравнение exec("ping " + host) через /bin/sh и execFile("ping", ["-c", "1", "--", host], { shell: false }).',
        voiceoverText:
          'Главная защита от Command Injection — не вызывать системную оболочку. Передавайте аргументы массивом с shell: false, валидируйте формат и отделяйте флаги через двойной дефис.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Устранение OS Command Injection',
        cases: [
          {
            caseId: 'r19_4_c1',
            title: 'Вызов системной утилиты диагностики через exec()',
            briefing:
              'Инструмент сетевой диагностики проверяет доступность узла, склеивая строку команды. Найдите уязвимую строку и выберите безопасный патч.',
            affinityTag: 'red',
            mode: 'code_snippet',
            artifactName: 'src/services/netDiag.ts',
            standardRef: 'OWASP A03 · CWE-78',
            lines: [
              'import { exec } from "node:child_process";',
              '',
              'export function checkHost(hostname: string, cb: (out: string) => void) {',
              '  const trimmed = hostname.trim();',
              '  exec(`nslookup ${trimmed}`, (err, stdout) => {',
              '    cb(err ? "lookup_error" : stdout);',
              '  });',
              '}'
            ],
            vulnerableLineIndex: 4,
            vulnerabilityHint:
              'В строке 5 `exec()` запускает `/bin/sh -c` и подставляет `trimmed` прямо в командную строку — любой метасимвол оболочки выполнит постороннюю команду.',
            patches: [
              {
                patchId: 'r19_4_c1_p1',
                label: 'Заменить внешний вызов на встроенный модуль node:dns с валидацией имени хоста',
                codeDiff:
                  'import dns from "node:dns/promises";\nif (!/^[a-zA-Z0-9.-]{1,253}$/.test(trimmed)) throw new Error("invalid_host");\nconst records = await dns.lookup(trimmed);',
                isSecure: true,
                responsePreview:
                  '[CHECK] Native DNS API used; zero shell invocation; invalid characters rejected.',
                explanation:
                  'Использование нативного API языка (`node:dns`) полностью исключает запуск внешних процессов и риск Command Injection.'
              },
              {
                patchId: 'r19_4_c1_p2',
                label: 'Удалить из hostname только символ точки с запятой ";"',
                codeDiff: 'const safe = trimmed.replace(/;/g, "");',
                isSecure: false,
                responsePreview:
                  '[BYPASS] Shell metacharacters |, &&, $(), and newlines still split commands.',
                explanation:
                  'В оболочке POSIX существует множество разделителей команд помимо `;`; чёрный список символов ненадёжен.'
              },
              {
                patchId: 'r19_4_c1_p3',
                label: 'Вызвать execFile("nslookup", [trimmed], { shell: true })',
                codeDiff: 'execFile("nslookup", [trimmed], { shell: true }, cb);',
                isSecure: false,
                responsePreview:
                  '[ALERT] Setting shell: true re-enables command shell parsing and keeps injection open.',
                explanation:
                  'Флаг `shell: true` сводит на нет преимущество `execFile`, снова передавая аргументы через интерпретатор оболочки.'
              }
            ]
          },
          {
            caseId: 'r19_4_c2',
            title: 'Защита от Argument Injection при запуске внешней утилиты',
            briefing:
              'В Python-сервисе `shell=False` уже включён, но пользователь может передать значение, начинающееся с `-`, и подменить флаг утилиты. Найдите строку и выберите патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'services/git_info.py',
            standardRef: 'CWE-88 · Argument Injection',
            lines: [
              'import subprocess',
              '',
              'def show_tag(repo_dir: str, tag_name: str) -> str:',
              '    result = subprocess.run(',
              '        ["git", "-C", repo_dir, "show", tag_name],',
              '        shell=False, capture_output=True, text=True, timeout=5',
              '    )',
              '    return result.stdout'
            ],
            vulnerableLineIndex: 4,
            vulnerabilityHint:
              'В строке 5 `tag_name` передаётся без валидации и без разделителя `--`, поэтому значение, начинающееся с `--`, может быть воспринято `git` как опция командной строки.',
            patches: [
              {
                patchId: 'r19_4_c2_p1',
                label: 'Валидировать tag_name строгим шаблоном и поставить разделитель "--" перед параметром',
                codeDiff:
                  'if not re.fullmatch(r"[A-Za-z0-9._-]{1,64}", tag_name) or tag_name.startswith("-"):\n    raise ValueError("invalid tag")\nsubprocess.run(["git", "-C", repo_dir, "show", "--", tag_name], shell=False, ...)',
                isSecure: true,
                responsePreview:
                  '[CHECK] Option-like input rejected; "--" locks remaining arguments as positional data.',
                explanation:
                  'Валидация формата вместе с запретом ведущего дефиса и разделителем `--` закрывает Argument Injection.'
              },
              {
                patchId: 'r19_4_c2_p2',
                label: 'Переключить shell=True и обернуть tag_name в двойные кавычки',
                codeDiff: 'subprocess.run(f\'git show "{tag_name}"\', shell=True)',
                isSecure: false,
                responsePreview:
                  '[ALERT] Switching to shell=True introduces full OS Command Injection.',
                explanation:
                  'Переход на `shell=True` резко ухудшает безопасность, открывая инъекцию команд оболочки.'
              },
              {
                patchId: 'r19_4_c2_p3',
                label: 'Увеличить timeout с 5 до 30 секунд',
                codeDiff: 'timeout=30',
                isSecure: false,
                responsePreview:
                  '[ALERT] Timeout adjustment does not validate argument syntax.',
                explanation:
                  'Таймаут влияет только на длительность выполнения процесса, но не на интерпретацию флагов.'
              }
            ]
          }
        ]
      }
    }
  ],
  quiz: [
    {
      id: 'q19_1',
      question: 'В чём суть уязвимости SSRF (Server-Side Request Forgery, OWASP A10)?',
      options: [
        'Исполнение JavaScript в браузере пользователя',
        'Принуждение сервера выполнять исходящие запросы к произвольным внутренним или внешним адресам, контролируемым атакующим',
        'Подбор пароля к базе данных PostgreSQL',
        'Переполнение буфера в драйвере видеокарты'
      ],
      correctIndex: 1,
      explanation:
        'SSRF позволяет использовать доверенное сетевое расположение сервера для доступа к внутренним сервисам и облачным метаданным.',
      topicTags: ['ssrf', 'owasp-a10']
    },
    {
      id: 'q19_2',
      question: 'Какой диапазон IP-адресов в облачных средах используется службой метаданных инстанса и является частой целью SSRF?',
      options: ['8.8.8.8', '169.254.169.254', '1.1.1.1', '224.0.0.1'],
      correctIndex: 1,
      explanation:
        'Link-local адрес `169.254.169.254` обслуживает метаданные виртуальных машин в большинстве облачных платформ.',
      topicTags: ['ssrf', 'cloud']
    },
    {
      id: 'q19_3',
      question: 'Почему при защите от SSRF недостаточно проверить только доменное имя исходного URL без отключения редиректов?',
      options: [
        'DNS не поддерживает HTTPS',
        'Разрешённый внешний сервер может вернуть HTTP 302 Redirect на внутренний IP-адрес, и HTTP-клиент автоматически перейдёт по нему',
        'Редиректы отключают шифрование TLS',
        'Браузеры не поддерживают код 302'
      ],
      correctIndex: 1,
      explanation:
        'Автоматическое следование редиректам позволяет обойти первичную проверку хоста; нужно отключать редиректы или проверять резолвленный IP на каждом шаге.',
      topicTags: ['ssrf', 'defense']
    },
    {
      id: 'q19_4',
      question: 'Какая мера на уровне облачной инфраструктуры защищает службу метаданных от простых GET-запросов SSRF?',
      options: [
        'Переход на IMDSv2 (требование сессионного токена через PUT-запрос со специальным заголовком)',
        'Отключение HTTPS на публичном балансировщике',
        'Использование HTTP/1.0',
        'Открытие порта 22 для всего интернета'
      ],
      correctIndex: 0,
      explanation:
        'IMDSv2 требует предварительного `PUT`-запроса с кастомным заголовком для получения токена, что блокирует большинство SSRF-сценариев.',
      topicTags: ['ssrf', 'imdsv2', 'cloud']
    },
    {
      id: 'q19_5',
      question: 'Какой способ является наиболее надёжной защитой от Path Traversal (CWE-22) при скачивании документов?',
      options: [
        'Однократная замена "../" на пустую строку',
        'Использование непрозрачных идентификаторов (UUID) из БД или строгая проверка канонического пути `resolved.startsWith(BASE_DIR + path.sep)`',
        'Скрытие имени файла в CSS',
        'Проверка заголовка User-Agent'
      ],
      correctIndex: 1,
      explanation:
        'Сопоставление UUID с записью в БД или канонизация пути с обязательным завершающим разделителем каталога исключают выход за пределы базовой папки.',
      topicTags: ['path-traversal', 'cwe-22']
    },
    {
      id: 'q19_6',
      question: 'Почему проверка `resolvedPath.startsWith("/srv/files")` без завершающего `/` считается неполной?',
      options: [
        'Метод startsWith не работает с путями Linux',
        'Она ошибочно пропустит соседний каталог `/srv/files_secret/key.pem`, имя которого начинается с той же подстроки',
        'Она блокирует все файлы с расширением .pdf',
        'Она требует прав суперпользователя'
      ],
      correctIndex: 1,
      explanation:
        'Без завершающего разделителя каталога (`path.sep`) путь в соседнюю папку с общим префиксом пройдёт проверку.',
      topicTags: ['path-traversal', 'secure-coding']
    },
    {
      id: 'q19_7',
      question: 'Почему однократное удаление подстроки `../` (`name.replace("../", "")`) не защищает от Path Traversal?',
      options: [
        'Оно обходится вложенной последовательностью вида `....//`, которая после удаления середины снова образует `../`',
        'Символ точки запрещён в UTF-8',
        'Функция replace() работает только в браузере',
        'Оно удаляет расширение файла'
      ],
      correctIndex: 0,
      explanation:
        'Фильтрация строковых паттернов легко обходится вложенностью и кодированием; следует использовать канонизацию пути.',
      topicTags: ['path-traversal', 'bypass']
    },
    {
      id: 'q19_8',
      question: 'Почему при загрузке аватаров нельзя доверять исключительно заголовку `Content-Type: image/png`?',
      options: [
        'Потому что PNG не поддерживается мобильными браузерами',
        'Потому что `Content-Type` формируется клиентом и легко подменяется в любом HTTP-запросе',
        'Потому что сервер не умеет читать заголовки POST',
        'Потому что TLS удаляет Content-Type'
      ],
      correctIndex: 1,
      explanation:
        'Необходимо проверять реальную сигнатуру файла (Magic Bytes), ограничивать список форматов и перекодировать изображения.',
      topicTags: ['file-upload', 'mime']
    },
    {
      id: 'q19_9',
      question: 'Какую угрозу несёт разрешение загрузки файлов `.svg` с последующей отдачей в том же Origin?',
      options: [
        'Увеличение задержки DNS',
        'Stored XSS, так как SVG — это XML-формат, способный содержать встроенный JavaScript',
        'SQL-инъекцию в таблицу сессий',
        'Отключение заголовка HSTS'
      ],
      correctIndex: 1,
      explanation:
        'Открытие SVG в браузере в контексте основного домена позволяет выполнить внедрённый скрипт от имени пользователя.',
      topicTags: ['file-upload', 'svg', 'xss']
    },
    {
      id: 'q19_10',
      question: 'Какая пара HTTP-заголовков защищает при отдаче пользовательских вложений для скачивания?',
      options: [
        'Content-Disposition: attachment и X-Content-Type-Options: nosniff',
        'Content-Disposition: inline и Access-Control-Allow-Origin: *',
        'X-Powered-By: Express и Cache-Control: public',
        'Server: nginx и Connection: keep-alive'
      ],
      correctIndex: 0,
      explanation:
        '`attachment` заставляет браузер скачать файл вместо отрисовки в окне, а `nosniff` запрещает угадывать MIME-тип по содержимому.',
      topicTags: ['file-upload', 'headers']
    },
    {
      id: 'q19_11',
      question: 'Почему `execFile(bin, args, { shell: false })` безопаснее, чем `exec("cmd " + input)`?',
      options: [
        'Потому что аргументы передаются процессу напрямую как массив без вызова системной оболочки, поэтому метасимволы вроде `;` и `|` не исполняют новые команды',
        'Потому что execFile шифрует аргументы по AES',
        'Потому что execFile работает только в режиме чтения',
        'Потому что execFile отключает сетевой доступ процесса'
      ],
      correctIndex: 0,
      explanation:
        'Отсутствие посредника в лице `/bin/sh` или `cmd.exe` устраняет интерпретацию разделителей и подстановок оболочки.',
      topicTags: ['command-injection', 'cwe-78']
    },
    {
      id: 'q19_12',
      question: 'Какой приоритетный шаг рекомендуется предпринять, чтобы полностью исключить OS Command Injection при решении задачи (например, DNS-резолвинга или архивации)?',
      options: [
        'Использовать встроенный API или библиотеку языка вместо запуска внешней CLI-утилиты',
        'Обернуть команду в двойные кавычки',
        'Добавить задержку sleep(1)',
        'Запустить веб-сервер от имени root'
      ],
      correctIndex: 0,
      explanation:
        'Если функциональность доступна через нативную библиотеку языка, отказ от порождения дочернего процесса полностью снимает класс угроз Command Injection.',
      topicTags: ['command-injection', 'secure-coding']
    },
    {
      id: 'q19_13',
      question: 'Что такое Argument Injection (CWE-88) при вызове внешней программы с `shell=False`?',
      options: [
        'Передача значения, начинающегося с `-` или `--`, которое целевая утилита интерпретирует как собственный управляющий флаг',
        'Нехватка оперативной памяти при старте процесса',
        'Передача слишком длинного cookie',
        'Ошибка синтаксиса JSON в ответе API'
      ],
      correctIndex: 0,
      explanation:
        'Даже без оболочки значение вроде `--output=...` может изменить поведение CLI-утилиты; защита — валидация формата и разделитель `--`.',
      topicTags: ['argument-injection', 'cwe-88']
    },
    {
      id: 'q19_14',
      question: 'Зачем переименовывать загруженные пользователями файлы в случайный UUID при сохранении на сервере?',
      options: [
        'Чтобы предотвратить перезапись существующих файлов, Path Traversal в имени и угадывание имён загрузок',
        'Чтобы уменьшить размер файла вдвое',
        'Чтобы автоматически сконвертировать файл в PDF',
        'Чтобы обойти политику CORS'
      ],
      correctIndex: 0,
      explanation:
        'Генерация собственного имени на сервере полностью разрывает связь между пользовательской строкой и файловой системой.',
      topicTags: ['file-upload', 'hardening']
    },
    {
      id: 'q19_15',
      question: 'Какая мера защищает от выхода за пределы целевого каталога при распаковке загруженного ZIP-архива (Zip Slip)?',
      options: [
        'Проверка канонического пути каждого элемента архива перед записью, чтобы он оставался внутри каталога распаковки',
        'Проверка только имени самого ZIP-файла',
        'Использование пароля на архив',
        'Увеличение лимита RAM'
      ],
      correctIndex: 0,
      explanation:
        'В атаке Zip Slip вредоносные пути `../../` хранятся внутри заголовков записей архива, поэтому проверять нужно путь каждого извлекаемого файла.',
      topicTags: ['path-traversal', 'zip-slip']
    }
  ]
};
