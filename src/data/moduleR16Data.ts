import type { CurriculumModule } from '../types';

export const MODULE_R16_DATA: CurriculumModule = {
  moduleId: 'mod_r16',
  moduleNumber: 16,
  moduleCode: 'R16',
  shortTitle: 'HTTP, JWT & IDOR',
  sectorId: 3,
  track: 'red',
  title: 'Web Security 1: HTTP/TLS, сессии, JWT и IDOR',
  subtitle:
    'Анатомия HTTP/1.1 и TLS, защитные флаги Cookie, механика сессий, типовые ошибки проверки JWT и горизонтальная/вертикальная эскалация привилегий (OWASP A01 / A07).',
  estimatedMinutes: 75,
  examXp: 550,
  completionMessage:
    'Модуль R16 освоен: вы умеете разбирать сырые HTTP-запросы, находить ошибки Cookie/JWT и закрывать Broken Access Control (IDOR) серверными проверками.',
  externalLab: {
    platform: 'PortSwigger',
    title: 'Access Control & JWT Attacks (Web Security Academy)',
    url: 'https://portswigger.net/web-security/access-control',
    objective:
      'Пройдите 2 бесплатные лабораторные на IDOR и подмену JWT-подписи в PortSwigger Web Security Academy, перехватывая запросы через HTTP-прокси.',
    isFree: true
  },
  lessons: [
    {
      lessonId: 'les_r16_1',
      title: '1. HTTP/TLS, заголовки безопасности и Cookie-флаги',
      screens: [
        {
          screenId: 'r16_1_s1',
          title: 'Сырой HTTP-запрос и граница доверия',
          content:
            'HTTP — текстовый (в 1.1) и бинарно-фреймовый (в 2/3) протокол без сохранения состояния. Для атакующего любой байт запроса — метод, путь, заголовки `Host`, `Origin`, `Cookie` и тело — полностью контролируется клиентом.',
          bullets: [
            '**Request Line и Host:** заголовок `Host` определяет виртуальный хост; без белого списка возможен Host Header Injection (отравление ссылок сброса пароля).',
            '**TLS и HSTS:** HTTPS шифрует транспорт, но без `Strict-Transport-Security: max-age=31536000; includeSubDomains` первый запрос по `http://` уязвим к SSL Strip.',
            '**Безопасность по умолчанию:** сервер обязан валидировать каждый входной параметр на стороне бэкенда, а не полагаться на скрытые поля формы.'
          ],
          callout:
            'RFC 9110: клиент может подменить любой заголовок, включая `X-Forwarded-For` и `Referer` — не используйте их для авторизации.'
        },
        {
          screenId: 'r16_1_s2',
          title: 'Защитные атрибуты Cookie (RFC 6265)',
          content:
            'Сессионный идентификатор чаще всего передаётся в заголовке `Cookie`. Отсутствие защитных атрибутов в `Set-Cookie` превращает простую XSS или сетевой перехват в полный захват учётной записи.',
          bullets: [
            '**`HttpOnly`:** запрещает чтение cookie из `document.cookie` в JavaScript, отрезая кражу сессии при XSS.',
            '**`Secure`:** разрешает отправку cookie браузером только по шифрованному соединению HTTPS.',
            '**`SameSite=Lax` или `Strict`:** ограничивает отправку cookie в кросс-сайтовых запросах, снижая риск CSRF-атак.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Схема прохождения сырого HTTP-запроса через TLS-терминацию и обратный прокси к API-шлюзу с подсветкой заголовков Host, Set-Cookie и HSTS.',
        voiceoverText:
          'В веб-безопасности всё начинается с сырого HTTP-пакета. Любой заголовок, параметр и cookie контролируются клиентом, поэтому защита строится на строгих флагах ответа и серверной проверке.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Инспекция HTTP-заголовков и Cookie',
        cases: [
          {
            caseId: 'r16_1_c1',
            title: 'Небезопасная выдача сессионного Cookie',
            briefing:
              'После входа администратора сервер вернул следующий HTTP-ответ. Найдите строку с небезопасной конфигурацией сессии и выберите корректный патч.',
            affinityTag: 'red',
            mode: 'http_response',
            artifactName: 'POST /api/auth/login -> HTTP/1.1 200 OK',
            standardRef: 'OWASP A07 · RFC 6265',
            lines: [
              'HTTP/1.1 200 OK',
              'Date: Fri, 25 Dec 2026 11:20:04 GMT',
              'Content-Type: application/json; charset=utf-8',
              'Strict-Transport-Security: max-age=31536000; includeSubDomains',
              'X-Content-Type-Options: nosniff',
              'Set-Cookie: sid=9f8a7c6b5e4d3a21; Path=/; SameSite=None',
              'Cache-Control: no-store',
              '',
              '{"status":"authenticated","role":"admin"}'
            ],
            vulnerableLineIndex: 5,
            vulnerabilityHint:
              'В строке 6 cookie `sid` выставлена без флагов `HttpOnly` и `Secure`, да ещё и с `SameSite=None` — её можно украсть через XSS, перехватить по HTTP и отправить в кросс-сайтовом запросе.',
            patches: [
              {
                patchId: 'r16_1_c1_p1',
                label: 'Добавить HttpOnly, Secure и SameSite=Lax к сессионному cookie',
                codeDiff: 'Set-Cookie: sid=9f8a7c6b5e4d3a21; Path=/; HttpOnly; Secure; SameSite=Lax',
                isSecure: true,
                responsePreview:
                  'HTTP/1.1 200 OK\n[CHECK] document.cookie -> "" (HttpOnly active)\n[CHECK] HTTP downgrade blocked (Secure)\n[CHECK] Cross-site POST blocked (SameSite=Lax)',
                explanation:
                  'Комбинация `HttpOnly; Secure; SameSite=Lax` (или `Strict`) защищает сессию одновременно от чтения из JS, передачи в открытом виде и базового CSRF.'
              },
              {
                patchId: 'r16_1_c1_p2',
                label: 'Закодировать значение sid в Base64 без изменения флагов',
                codeDiff: 'Set-Cookie: sid=OWY4YTdjNmI1ZTRkM2EyMQ==; Path=/; SameSite=None',
                isSecure: false,
                responsePreview:
                  'HTTP/1.1 200 OK\n[ALERT] document.cookie still exposes sid token to any XSS payload.',
                explanation:
                  'Base64 — это кодирование, а не защита транспорта или изоляция от JavaScript. Без `HttpOnly` и `Secure` токен по-прежнему крадётся.'
              },
              {
                patchId: 'r16_1_c1_p3',
                label: 'Убрать заголовок Cache-Control, оставив cookie как есть',
                codeDiff: 'Set-Cookie: sid=9f8a7c6b5e4d3a21; Path=/',
                isSecure: false,
                responsePreview:
                  'HTTP/1.1 200 OK\n[ALERT] Missing HttpOnly/Secure flags and response may be cached by proxies.',
                explanation:
                  'Удаление `Cache-Control: no-store` ухудшает безопасность, а отсутствие `HttpOnly` и `Secure` оставляет сессию открытой для перехвата.'
              }
            ]
          },
          {
            caseId: 'r16_1_c2',
            title: 'Отравление заголовка Host при сбросе пароля',
            briefing:
              'Сервис формирует ссылку восстановления пароля из входящего заголовка запроса. Найдите подменённую строку в сыром HTTP-запросе и выберите безопасный патч.',
            affinityTag: 'red',
            mode: 'http_request',
            artifactName: 'POST /api/auth/forgot-password (HTTP/1.1)',
            standardRef: 'OWASP A01 · Host Header Injection',
            lines: [
              'POST /api/auth/forgot-password HTTP/1.1',
              'Host: evil-attacker.example',
              'User-Agent: Mozilla/5.0',
              'Content-Type: application/json',
              'Accept: application/json',
              'Content-Length: 31',
              '',
              '{"email":"ceo@corp.internal"}'
            ],
            vulnerableLineIndex: 1,
            vulnerabilityHint:
              'В строке 2 передан подконтрольный атакующему `Host: evil-attacker.example`. Если сервер строит URL сброса как `https://${req.headers.host}/reset?token=...`, жертва перейдёт на домен злоумышленника и отдаст токен.',
            patches: [
              {
                patchId: 'r16_1_c2_p1',
                label: 'Использовать жёстко заданный `PUBLIC_APP_ORIGIN` из конфига сервера',
                codeDiff:
                  'const resetUrl = `${process.env.PUBLIC_APP_ORIGIN}/reset?token=${token}`;',
                isSecure: true,
                responsePreview:
                  '[MAILER] Reset link generated: https://portal.corp.internal/reset?token=...\n[CHECK] Untrusted Host header ignored.',
                explanation:
                  'Доверенный домен для критических ссылок (сброс пароля, OAuth redirect) должен браться из конфигурации сервера, а не из заголовков запроса `Host` или `X-Forwarded-Host`.'
              },
              {
                patchId: 'r16_1_c2_p2',
                label: 'Брать домен из заголовка `X-Forwarded-Host` вместо `Host`',
                codeDiff:
                  'const host = req.headers["x-forwarded-host"] || req.headers.host;\nconst resetUrl = `https://${host}/reset?token=${token}`;',
                isSecure: false,
                responsePreview:
                  '[ALERT] Attacker sends X-Forwarded-Host: evil-attacker.example and still hijacks reset token.',
                explanation:
                  '`X-Forwarded-Host` точно так же подделывается клиентом, если не вырезается и не перезаписывается доверенным обратным прокси.'
              },
              {
                patchId: 'r16_1_c2_p3',
                label: 'Запретить только слово "evil" в заголовке Host',
                codeDiff:
                  'if (String(req.headers.host).includes("evil")) return res.status(400).end();',
                isSecure: false,
                responsePreview:
                  '[ALERT] Bypassed trivially with Host: corp-reset-support.example.',
                explanation:
                  'Чёрный список подстрок обходится любым другим доменом. Работает только белый список доменов или фиксированный конфиг.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_r16_2',
      title: '2. Аутентификация, сессии и фиксация токенов',
      screens: [
        {
          screenId: 'r16_2_s1',
          title: 'Жизненный цикл безопасной сессии',
          content:
            'Stateful-сессия хранит данные пользователя на сервере (Redis/БД), а клиенту выдаёт криптографически случайный идентификатор длиной не менее 128 бит. Ошибки на этапах логина и выхода ведут к Session Fixation и повторному использованию токенов.',
          bullets: [
            '**Регенерация ID при логине:** после успешной аутентификации сервер обязан выдать новый `sid`, иначе навязанный заранее идентификатор даст атакующему доступ (Session Fixation).',
            '**Запрет токенов в URL:** передача `?sid=...` или `?token=...` в query-строке приводит к утечке в логи Nginx, историю браузера и заголовок `Referer`.',
            '**Инвалидация при выходе:** `logout` должен удалять сессию в серверном хранилище, а не просто очищать cookie в браузере.'
          ]
        },
        {
          screenId: 'r16_2_s2',
          title: 'Уязвимости проверки учётных данных',
          content:
            'Даже надёжный транспорт не спасёт, если эндпоинт входа допускает перебор, раскрывает существование аккаунта или сравнивает секреты посимвольно с утечкой по времени (Timing Attack).',
          bullets: [
            '**Хеширование паролей:** храните пароли через медленные KDF (`Argon2id` или `bcrypt`) с уникальной солью — никогда в открытом виде или через голый `SHA-256`.',
            '**Constant-time сравнение:** для сравнения API-ключей и HMAC-подписей используйте `crypto.timingSafeEqual`, а не оператор `===`.',
            '**Защита от перебора:** применяйте rate limiting по IP и аккаунту, а также единое сообщение об ошибке «Неверный логин или пароль».'
          ],
          callout:
            'OWASP ASVS: после смены пароля или прав доступа все активные сессии пользователя должны немедленно отзываться.'
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Диаграмма цикла сессии: выдача 128-битного sid из CSPRNG, регенерация ID после входа, хранение в Redis с TTL и принудительный отзыв при logout.',
        voiceoverText:
          'Сессия безопасна только тогда, когда идентификатор непредсказуем, никогда не попадает в URL, обновляется при входе и реально удаляется на сервере при выходе.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Аудит сессий и логики входа',
        cases: [
          {
            caseId: 'r16_2_c1',
            title: 'Утечка сессионного токена через URL',
            briefing:
              'В логе веб-сервера обнаружен запрос к личному кабинету. Найдите строку с утечкой сессионного токена и выберите безопасный патч.',
            affinityTag: 'blue',
            mode: 'http_request',
            artifactName: 'GET /account/profile (HTTP/1.1)',
            standardRef: 'OWASP A07 · CWE-598',
            lines: [
              'GET /account/profile?sid=f4a19c8e7b2d10a4c9e87f6543210fed HTTP/1.1',
              'Host: app.corp.internal',
              'User-Agent: Mozilla/5.0',
              'Accept: text/html,application/xhtml+xml',
              'Referer: https://app.corp.internal/dashboard',
              'Accept-Language: ru-RU,ru;q=0.9',
              'Connection: keep-alive'
            ],
            vulnerableLineIndex: 0,
            vulnerabilityHint:
              'В строке 1 идентификатор сессии `sid` передаётся прямо в URL query string. Он осядет в `access.log`, прокси-логах, истории браузера и может утечь через `Referer`.',
            patches: [
              {
                patchId: 'r16_2_c1_p1',
                label: 'Передавать sid исключительно в Cookie с HttpOnly и Secure',
                codeDiff:
                  'GET /account/profile HTTP/1.1\nCookie: sid=f4a19c8e7b2d10a4c9e87f6543210fed',
                isSecure: true,
                responsePreview:
                  '[NGINX] GET /account/profile 200 OK (no secrets in URI)\n[CHECK] Query-string session auth rejected.',
                explanation:
                  'Перенос идентификатора из URL в защищённый заголовок `Cookie` (или `Authorization: Bearer` для API) исключает его попадание в веб-логи и историю браузера.'
              },
              {
                patchId: 'r16_2_c1_p2',
                label: 'Переименовать параметр `sid` в `s` для маскировки',
                codeDiff: 'GET /account/profile?s=f4a19c8e7b2d10a4c9e87f6543210fed HTTP/1.1',
                isSecure: false,
                responsePreview:
                  '[ALERT] Session token still logged in plaintext inside Nginx access.log and browser history.',
                explanation:
                  'Смена имени параметра (security through obscurity) не мешает URL логироваться на сервере и в браузере.'
              },
              {
                patchId: 'r16_2_c1_p3',
                label: 'Отключить логирование access.log на веб-сервере',
                codeDiff: 'access_log off;',
                isSecure: false,
                responsePreview:
                  '[ALERT] SOC loses HTTP visibility while token still leaks via browser history and Referer.',
                explanation:
                  'Отключение логов лишает Blue Team видимости и всё равно не защищает от утечки URL на клиенте и промежуточных прокси.'
              }
            ]
          },
          {
            caseId: 'r16_2_c2',
            title: 'Session Fixation в обработчике логина',
            briefing:
              'Проверьте код Express-обработчика входа. Найдите строку, где отсутствует регенерация сессии перед выдачей привилегий, и выберите верный патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'src/routes/authLogin.ts',
            standardRef: 'OWASP A07 · CWE-384',
            lines: [
              'app.post("/api/login", async (req, res) => {',
              '  const user = await verifyCredentials(req.body.email, req.body.password);',
              '  if (!user) {',
              '    return res.status(401).json({ error: "Invalid credentials" });',
              '  }',
              '  req.session.userId = user.id;',
              '  req.session.role = user.role;',
              '  return res.json({ ok: true });',
              '});'
            ],
            vulnerableLineIndex: 5,
            vulnerabilityHint:
              'В строке 6 права авторизованного пользователя записываются в старую анонимную `req.session` без вызова `req.session.regenerate()`. Если атакующий навязал старый ID, он получит доступ.',
            patches: [
              {
                patchId: 'r16_2_c2_p1',
                label: 'Вызвать `req.session.regenerate()` перед записью `userId` и `role`',
                codeDiff:
                  'req.session.regenerate((err) => {\n  if (err) return res.status(500).end();\n  req.session.userId = user.id;\n  req.session.role = user.role;\n  res.json({ ok: true });\n});',
                isSecure: true,
                responsePreview:
                  '[AUTH] Old pre-auth sid invalidated.\n[AUTH] Fresh 128-bit sid issued with userId & role.',
                explanation:
                  'Регенерация сессии сразу после проверки учётных данных делает любые ранее известные атакующему идентификаторы бесполезными.'
              },
              {
                patchId: 'r16_2_c2_p2',
                label: 'Добавить `req.session.lastLogin = Date.now()` перед ответом',
                codeDiff:
                  'req.session.userId = user.id;\nreq.session.lastLogin = Date.now();',
                isSecure: false,
                responsePreview:
                  '[ALERT] Session ID unchanged; attacker with pre-auth sid gains authenticated access.',
                explanation:
                  'Запись дополнительных полей не меняет сам идентификатор сессии — уязвимость Session Fixation остаётся.'
              },
              {
                patchId: 'r16_2_c2_p3',
                label: 'Вернуть `user.role` в заголовке ответа `X-User-Role`',
                codeDiff: 'res.setHeader("X-User-Role", user.role);',
                isSecure: false,
                responsePreview:
                  '[ALERT] Session ID still not rotated after authentication.',
                explanation:
                  'Отправка роли в заголовке ответа никак не защищает от фиксации сессионного идентификатора.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_r16_3',
      title: '3. JSON Web Tokens (JWT): подпись, alg: none и слабые ключи',
      screens: [
        {
          screenId: 'r16_3_s1',
          title: 'Анатомия JWT (RFC 7519)',
          content:
            'JWT состоит из трёх частей, разделённых точкой: `Header.Payload.Signature`. Первые две части — обычный JSON в кодировке Base64Url. Любой может прочитать `Payload` без ключа, а подлинность гарантирует только криптографическая `Signature`.',
          bullets: [
            '**Не храните секреты в Payload:** пароли, ключи и персональные данные внутри JWT читаются в 1 клик через Base64-декодер.',
            '**Симметричный (`HS256`) vs Асимметричный (`RS256`/`ES256`):** при `HS256` один секрет подписывает и проверяет токен; при `RS256` подписывает приватный ключ, а проверяет публичный.',
            '**Клеймы времени жизни:** всегда проверяйте `exp` (истечение), `iss` (издатель) и `aud` (получатель), задавая короткий TTL.'
          ]
        },
        {
          screenId: 'r16_3_s2',
          title: 'Классические атаки на JWT',
          content:
            'Большинство взломов JWT связано не с математикой SHA-256/RSA, а с доверчивой валидацией заголовка `alg` и использованием `decode()` вместо `verify()` на стороне сервера.',
          bullets: [
            '**Атака `alg: none`:** атакующий меняет заголовок на `{"alg":"none"}`, правит `"role":"admin"` и обрезает подпись. Уязвимая библиотека принимает токен без проверки.',
            '**Algorithm Confusion (`RS256` → `HS256`):** если сервер не закрепил алгоритм, атакующий подписывает токен `HS256`, используя публичный RSA-ключ сервера как HMAC-секрет.',
            '**Слабый секрет `HS256`:** ключ вроде `secret123` подбирается офлайн в `hashcat -m 16500` за секунды; секрет должен быть минимум 256 бит случайных байт.'
          ],
          callout:
            'Правило RFC 8725 (JWT Best Practices): всегда передавайте явный белый список алгоритмов, например `algorithms: ["RS256"]`, и никогда не вызывайте `jwt.decode()` для авторизации.'
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Разбор токена Header.Payload.Signature: подмена поля alg на none и role на admin с последующим отклонением на сервере при жёстком whitelist алгоритмов.',
        voiceoverText:
          'JWT защищён ровно настолько, насколько строго сервер проверяет его подпись и допустимый алгоритм. Вызов decode вместо verify полностью отключает криптографическую проверку.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Инспекция JWT и кода верификации',
        cases: [
          {
            caseId: 'r16_3_c1',
            title: 'Отключённая проверка подписи (`jwt.decode`)',
            briefing:
              'Middleware проверяет Bearer-токен перед доступом к админ-панели. Найдите критически уязвимую строку кода и выберите безопасный патч.',
            affinityTag: 'red',
            mode: 'code_snippet',
            artifactName: 'src/middleware/requireAdmin.ts',
            standardRef: 'OWASP A07 · RFC 8725',
            lines: [
              'export function requireAdmin(req: Request, res: Response, next: NextFunction) {',
              '  const auth = req.headers.authorization || "";',
              '  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";',
              '  if (!token) return res.status(401).json({ error: "No token" });',
              '  const payload = jwt.decode(token) as { sub?: string; role?: string } | null;',
              '  if (!payload || payload.role !== "admin") {',
              '    return res.status(403).json({ error: "Forbidden" });',
              '  }',
              '  req.user = payload;',
              '  next();',
              '}'
            ],
            vulnerableLineIndex: 4,
            vulnerabilityHint:
              'В строке 5 используется `jwt.decode(token)`, который лишь декодирует Base64 без проверки подписи и `exp`. Атакующий может сгенерировать любой токен с `"role":"admin"`.',
            patches: [
              {
                patchId: 'r16_3_c1_p1',
                label: 'Заменить `jwt.decode` на `jwt.verify` с явным `algorithms: ["RS256"]` и `try/catch`',
                codeDiff:
                  'const payload = jwt.verify(token, PUBLIC_KEY, {\n  algorithms: ["RS256"],\n  issuer: "auth.corp.internal"\n});',
                isSecure: true,
                responsePreview:
                  '[JWT] Forged alg:none token -> 401 JsonWebTokenError: jwt signature is required\n[JWT] Valid RS256 admin token -> 200 OK',
                explanation:
                  '`jwt.verify` с жёстким списком алгоритмов `["RS256"]` и проверкой `issuer` отклоняет неподписанные токены, просроченные токены и атаки Algorithm Confusion.'
              },
              {
                patchId: 'r16_3_c1_p2',
                label: 'Проверить `token.split(".").length === 3` перед `jwt.decode`',
                codeDiff:
                  'if (token.split(".").length !== 3) return res.status(401).end();\nconst payload = jwt.decode(token);',
                isSecure: false,
                responsePreview:
                  '[ALERT] Token with arbitrary fake signature "aaa.bbb.ccc" still passes decode() as admin.',
                explanation:
                  'Проверка числа точек не валидирует криптографическую подпись — любая случайная третья часть обойдёт такую проверку.'
              },
              {
                patchId: 'r16_3_c1_p3',
                label: 'Вызвать `jwt.verify(token, PUBLIC_KEY)` без ограничения `algorithms`',
                codeDiff: 'const payload = jwt.verify(token, PUBLIC_KEY);',
                isSecure: false,
                responsePreview:
                  '[ALERT] Without explicit algorithms whitelist, legacy verifiers risk RS256-to-HS256 confusion.',
                explanation:
                  'Без явного параметра `algorithms` часть библиотек доверяет заголовку `alg` из самого токена, что открывает путь к Algorithm Confusion.'
              }
            ]
          },
          {
            caseId: 'r16_3_c2',
            title: 'Перехват поддельного JWT с `alg: none`',
            briefing:
              'В HTTP-запросе к закрытому API передан подозрительный токен без третьей секции подписи (декодированный заголовок: `{"alg":"none","typ":"JWT"}`). Найдите строку атаки и выберите патч на стороне API.',
            affinityTag: 'red',
            mode: 'http_request',
            artifactName: 'GET /api/v2/admin/audit-export (HTTP/1.1)',
            standardRef: 'OWASP A07 · CWE-347',
            lines: [
              'GET /api/v2/admin/audit-export HTTP/1.1',
              'Host: api.corp.internal',
              'Accept: application/json',
              'Authorization: Bearer eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiI0MiIsInJvbGUiOiJhZG1pbiJ9.',
              'X-Request-Id: 8d2f1a9c-3b11-40e2-991a',
              'Connection: close'
            ],
            vulnerableLineIndex: 3,
            vulnerabilityHint:
              'В строке 4 передан JWT с пустой подписью после второй точки (`eyJhbGciOiJub25lIi...` декодируется в `{"alg":"none"}`). Сервер не должен принимать неподписанные токены.',
            patches: [
              {
                patchId: 'r16_3_c2_p1',
                label: 'Отклонять любые алгоритмы кроме `ES256` и требовать непустую подпись',
                codeDiff:
                  'jwt.verify(token, ECDSA_PUBLIC_KEY, { algorithms: ["ES256"], complete: false });',
                isSecure: true,
                responsePreview:
                  'HTTP/1.1 401 Unauthorized\n{"error":"Invalid token algorithm or signature"}',
                explanation:
                  'Строгий whitelist (`["ES256"]`) гарантированно блокирует `alg: none` и любые подмены алгоритма.'
              },
              {
                patchId: 'r16_3_c2_p2',
                label: 'Добавить в ответ заголовок `X-JWT-Checked: true`',
                codeDiff: 'res.setHeader("X-JWT-Checked", "true");',
                isSecure: false,
                responsePreview:
                  'HTTP/1.1 200 OK\n[ALERT] Unsigned token still granted access to /admin/audit-export.',
                explanation:
                  'Декоративный заголовок ответа не выполняет криптографическую проверку токена.'
              },
              {
                patchId: 'r16_3_c2_p3',
                label: 'Проверять только наличие поля `exp` в декодированном Payload',
                codeDiff: 'if (!payload.exp || payload.exp < Date.now() / 1000) return res.status(401).end();',
                isSecure: false,
                responsePreview:
                  '[ALERT] Attacker simply sets exp=9999999999 inside unsigned alg:none payload.',
                explanation:
                  'Без проверки подписи атакующий свободно выставит любое значение `exp` в будущем.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_r16_4',
      title: '4. Broken Access Control и IDOR (OWASP A01)',
      screens: [
        {
          screenId: 'r16_4_s1',
          title: 'Аутентификация ≠ Авторизация',
          content:
            'Broken Access Control стабильно занимает 1-е место в OWASP Top 10. Самая частая ошибка разработчиков: проверить, что пользователь вошёл в систему (аутентификация), но забыть проверить, имеет ли он право на конкретный объект (авторизация).',
          bullets: [
            '**Горизонтальная эскалация (IDOR / BOLA):** пользователь `id=105` запрашивает `GET /api/invoices/104` и читает чужой счёт.',
            '**Вертикальная эскалация:** обычный пользователь вызывает `POST /api/admin/users/delete`, скрытый в интерфейсе, но не защищённый проверкой роли на бэкенде.',
            '**UUID не заменяет авторизацию:** случайные UUIDv4 усложняют перебор, но при утечке ID в логах или ответах API объект всё равно доступен без проверки владельца.'
          ]
        },
        {
          screenId: 'r16_4_s2',
          title: 'Как тестировать и закрывать IDOR',
          content:
            'На пентесте проверка IDOR выполняется с двумя тестовыми аккаунтами (User A и User B): запрос User A повторяется с токеном User B для проверки, отдаст ли API чужой ресурс.',
          bullets: [
            '**Привязка к субъекту из токена:** всегда фильтруйте выборку по `req.user.id` из проверенной сессии/JWT (`WHERE id = $1 AND owner_id = $2`), а не берите `userId` из тела запроса.',
            '**Единая политика доступа (Deny by Default):** централизуйте проверки ролей и владения в middleware/policy-слое.',
            '**Осторожно с кодами ответа:** возвращайте `403 Forbidden` или `404 Not Found` единообразно, не раскрывая метаданные чужих записей.'
          ],
          callout:
            'Никогда не доверяйте полям `userId`, `ownerId` или `isAdmin` из JSON-тела запроса — личность субъекта берётся только из серверной сессии или проверенного JWT.'
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Сравнение уязвимого API-запроса GET /api/v2/invoices/1042 без проверки owner_id и защищённого запроса с фильтром WHERE id = $1 AND owner_id = req.user.id.',
        voiceoverText:
          'IDOR возникает там, где сервер проверяет факт входа, но не проверяет право владения объектом. Надёжная защита — всегда привязывать выборку к идентификатору субъекта из проверенной сессии.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Поиск и закрытие IDOR / Broken Access Control',
        cases: [
          {
            caseId: 'r16_4_c1',
            title: 'Горизонтальный IDOR в эндпоинте счетов',
            briefing:
              'Авторизованный пользователь `user_id=105` отправляет запрос на скачивание чужого счёта и подменяет `accountId` в пути. Найдите строку с вектором IDOR и выберите серверный патч.',
            affinityTag: 'red',
            mode: 'http_request',
            artifactName: 'GET /api/v2/invoices/1042 (User 105)',
            standardRef: 'OWASP A01:2025 · IDOR / BOLA',
            lines: [
              'GET /api/v2/invoices/1042 HTTP/1.1',
              'Host: billing.corp.internal',
              'Authorization: Bearer <valid_jwt_sub_105>',
              'Accept: application/json',
              'User-Agent: Mozilla/5.0',
              'X-Client-Version: 2.4.0'
            ],
            vulnerableLineIndex: 0,
            vulnerabilityHint:
              'В строке 1 запрашивается прямой числовой идентификатор чужого ресурса `/invoices/1042` с токеном пользователя `105`. Если бэкенд ищет счёт только по `id`, происходит утечка чужих финансовых данных.',
            patches: [
              {
                patchId: 'r16_4_c1_p1',
                label: 'Фильтровать запрос в БД по `id` и `owner_id = req.user.sub`',
                codeDiff:
                  'const inv = await db.query(\n  "SELECT * FROM invoices WHERE id = $1 AND owner_id = $2",\n  [req.params.id, req.user.sub]\n);\nif (!inv) return res.status(404).json({ error: "Not found" });',
                isSecure: true,
                responsePreview:
                  'HTTP/1.1 404 Not Found\n{"error":"Not found"}\n[CHECK] Cross-tenant invoice access blocked at query level.',
                explanation:
                  'Привязка выборки к `req.user.sub` из проверенного токена гарантирует, что пользователь увидит только свои счета, а чужие ID вернут `404`.'
              },
              {
                patchId: 'r16_4_c1_p2',
                label: 'Скрыть кнопку чужих счетов во фронтенде React',
                codeDiff: '{invoice.ownerId === currentUser.id && <DownloadButton />}',
                isSecure: false,
                responsePreview:
                  'HTTP/1.1 200 OK\n{"id":1042,"owner_id":104,"amount":94000,"iban":"..."}',
                explanation:
                  'Проверка только в UI легко обходится прямым вызовом `curl` или через HTTP-прокси. Авторизация обязана жить на сервере.'
              },
              {
                patchId: 'r16_4_c1_p3',
                label: 'Кодировать номер счёта `1042` в Base64 (`MTA0Mg==`)',
                codeDiff: 'GET /api/v2/invoices/MTA0Mg== HTTP/1.1',
                isSecure: false,
                responsePreview:
                  'HTTP/1.1 200 OK\n[ALERT] Attacker encodes 1043 -> MTA0Mw== and enumerates all invoices.',
                explanation:
                  'Обфускация ID в Base64 не является контролем доступа — любой клиент декодирует и переберёт значения.'
              }
            ]
          },
          {
            caseId: 'r16_4_c2',
            title: 'Доверие `userId` из тела запроса при обновлении профиля',
            briefing:
              'Проведите код-ревью обработчика обновления email. Найдите уязвимую строку, позволяющую изменить почту любому пользователю, и выберите безопасный патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'src/routes/updateProfile.ts',
            standardRef: 'OWASP A01:2025 · CWE-639',
            lines: [
              'app.patch("/api/profile/email", requireAuth, async (req, res) => {',
              '  const { userId, newEmail } = req.body;',
              '  if (!isValidEmail(newEmail)) {',
              '    return res.status(400).json({ error: "Invalid email" });',
              '  }',
              '  await db.users.update({ where: { id: userId }, data: { email: newEmail } });',
              '  return res.json({ status: "updated" });',
              '});'
            ],
            vulnerableLineIndex: 5,
            vulnerabilityHint:
              'В строке 6 обновление выполняется по `userId` из `req.body`, полностью контролируемому атакующим, вместо доверенного `req.user.id` из `requireAuth`.',
            patches: [
              {
                patchId: 'r16_4_c2_p1',
                label: 'Обновлять запись строго по `req.user.id` из проверенной сессии/JWT',
                codeDiff:
                  'await db.users.update({\n  where: { id: req.user.id },\n  data: { email: newEmail }\n});',
                isSecure: true,
                responsePreview:
                  '[AUTHZ] Target bound to authenticated subject req.user.id.\n[CHECK] Arbitrary userId in req.body ignored.',
                explanation:
                  'Использование `req.user.id` из middleware аутентификации полностью исключает подмену целевого аккаунта через тело запроса.'
              },
              {
                patchId: 'r16_4_c2_p2',
                label: 'Проверить `typeof userId === "number"` перед обновлением',
                codeDiff:
                  'if (typeof userId !== "number") return res.status(400).end();\nawait db.users.update({ where: { id: userId }, data: { email: newEmail } });',
                isSecure: false,
                responsePreview:
                  '[ALERT] Attacker sends {"userId": 1, "newEmail": "pwn@evil.test"} and hijacks admin account.',
                explanation:
                  'Валидация типа не проверяет права доступа: числовой ID администратора `1` спокойно пройдёт проверку типа.'
              },
              {
                patchId: 'r16_4_c2_p3',
                label: 'Перенести `userId` из тела JSON в заголовок `X-User-Id`',
                codeDiff:
                  'const userId = req.headers["x-user-id"];\nawait db.users.update({ where: { id: userId }, data: { email: newEmail } });',
                isSecure: false,
                responsePreview:
                  '[ALERT] Client trivially spoofs X-User-Id: 1 header.',
                explanation:
                  'Заголовки клиента так же ненадёжны, как и тело запроса — идентификатор пользователя берётся только из проверенной сессии или подписи JWT.'
              }
            ]
          }
        ]
      }
    }
  ],
  quiz: [
    {
      id: 'q16_1',
      question: 'Какой атрибут заголовка `Set-Cookie` запрещает чтение сессионного токена через `document.cookie` в JavaScript?',
      options: ['Secure', 'HttpOnly', 'SameSite=Lax', 'Path=/'],
      correctIndex: 1,
      explanation: 'Флаг `HttpOnly` изолирует cookie от JavaScript-движка браузера, предотвращая кражу сессии при XSS.',
      topicTags: ['http', 'cookies', 'xss-defense']
    },
    {
      id: 'q16_2',
      question: 'Для чего нужен заголовок ответа `Strict-Transport-Security` (HSTS)?',
      options: [
        'Запрещает выполнение inline-скриптов на странице',
        'Указывает браузеру обращаться к домену исключительно по HTTPS в течение заданного срока',
        'Шифрует тело JSON-ответа симметричным ключом AES',
        'Отключает кэширование статических файлов'
      ],
      correctIndex: 1,
      explanation: 'HSTS заставляет браузер автоматически переводить запросы к домену на HTTPS, снижая риск атак SSL Strip.',
      topicTags: ['http', 'tls', 'hsts']
    },
    {
      id: 'q16_3',
      question: 'К какой уязвимости приводит формирование ссылки сброса пароля из невалидированного заголовка `req.headers.host`?',
      options: ['SQL Injection', 'Host Header Injection (перехват токена сброса)', 'Buffer Overflow', 'ARP Spoofing'],
      correctIndex: 1,
      explanation: 'Злоумышленник подставляет свой домен в `Host`, и жертва получает письмо со ссылкой, ведущей на сервер атакующего вместе с токеном сброса.',
      topicTags: ['http', 'host-header', 'auth']
    },
    {
      id: 'q16_4',
      question: 'Почему опасно передавать идентификатор сессии в URL (`GET /profile?sid=...`)?',
      options: [
        'Браузер не поддерживает параметры в GET-запросах',
        'Токен попадает в логи веб-сервера, прокси, историю браузера и заголовок Referer',
        'URL ограничивает длину строки до 8 символов',
        'Параметры URL автоматически шифруются слабым ключом'
      ],
      correctIndex: 1,
      explanation: 'Query-параметры фиксируются в `access.log`, кэшах прокси и истории браузера (CWE-598).',
      topicTags: ['sessions', 'http', 'logging']
    },
    {
      id: 'q16_5',
      question: 'Какое действие на сервере обязательно для защиты от атаки Session Fixation при входе пользователя?',
      options: [
        'Сжать cookie алгоритмом gzip',
        'Сгенерировать новый идентификатор сессии (regenerate) после успешной аутентификации',
        'Увеличить время жизни cookie до 1 года',
        'Разрешить CORS со всех доменов'
      ],
      correctIndex: 1,
      explanation: 'Смена идентификатора сессии сразу после логина делает навязанный ранее pre-auth `sid` недействительным.',
      topicTags: ['sessions', 'session-fixation', 'auth']
    },
    {
      id: 'q16_6',
      question: 'Из каких трёх частей состоит стандартный JSON Web Token (JWS / JWT)?',
      options: [
        'Method.Path.Body',
        'Header.Payload.Signature',
        'Salt.Hash.Nonce',
        'Issuer.Certificate.Ciphertext'
      ],
      correctIndex: 1,
      explanation: 'JWT (RFC 7519) состоит из закодированных в Base64Url заголовка, полезной нагрузки и криптографической подписи.',
      topicTags: ['jwt', 'rfc7519']
    },
    {
      id: 'q16_7',
      question: 'Можно ли хранить конфиденциальные данные (например, пароль или ключ API) в обычном подписанном JWT (`JWS`)?',
      options: [
        'Да, потому что подпись HS256 шифрует Payload',
        'Нет, Payload лишь закодирован в Base64Url и свободно читается без ключа',
        'Да, если установлен флаг `exp`',
        'Да, если используется алгоритм `RS256`'
      ],
      correctIndex: 1,
      explanation: 'Подпись защищает целостность, но не конфиденциальность: Base64Url декодируется любым клиентом мгновенно.',
      topicTags: ['jwt', 'confidentiality']
    },
    {
      id: 'q16_8',
      question: 'В чём суть атаки `alg: none` на JWT?',
      options: [
        'Подбор пароля администратора через словарь',
        'Подмена заголовка на `alg: none` и удаление подписи, чтобы уязвимый сервер принял модифицированный Payload без проверки',
        'Переполнение буфера в парсере JSON',
        'Перехват DNS-запросов сервера авторизации'
      ],
      correctIndex: 1,
      explanation: 'Если сервер доверяет `alg` из токена и не задаёт строгий белый список алгоритмов, токен с `alg: none` и пустой подписью может быть принят.',
      topicTags: ['jwt', 'alg-none', 'auth']
    },
    {
      id: 'q16_9',
      question: 'В чём опасность вызова `jwt.decode(token)` вместо `jwt.verify(token, key, { algorithms })` для авторизации?',
      options: [
        '`decode()` работает медленнее',
        '`decode()` не проверяет криптографическую подпись и срок действия токена',
        '`decode()` удаляет поле `role` из объекта',
        '`decode()` требует подключения к базе данных'
      ],
      correctIndex: 1,
      explanation: '`jwt.decode` лишь парсит Base64Url JSON без проверки подписи — злоумышленник может подделать любые клеймы.',
      topicTags: ['jwt', 'code-review', 'auth']
    },
    {
      id: 'q16_10',
      question: 'Как работает атака Algorithm Confusion (`RS256` → `HS256`) на JWT?',
      options: [
        'Сервер подписывает токен алгоритмом MD5 вместо SHA-256',
        'Атакующий меняет `alg` на `HS256` и подписывает токен публичным RSA-ключом сервера как HMAC-секретом',
        'Браузер автоматически конвертирует JWT в XML',
        'Клиент удаляет заголовок `Authorization` из запроса'
      ],
      correctIndex: 1,
      explanation: 'При отсутствии белого списка алгоритмов сервер передаёт публичный RSA-ключ в функцию проверки HMAC `HS256`, и поддельный токен проходит проверку.',
      topicTags: ['jwt', 'algorithm-confusion']
    },
    {
      id: 'q16_11',
      question: 'Что такое IDOR (Insecure Direct Object Reference / BOLA) в веб-приложениях?',
      options: [
        'Ошибка маршрутизации BGP между провайдерами',
        'Доступ к чужим объектам путём подмены идентификатора в запросе из-за отсутствия серверной проверки прав владения',
        'Выполнение произвольного JavaScript в браузере жертвы',
        'Отказ в обслуживании из-за исчерпания памяти'
      ],
      correctIndex: 1,
      explanation: 'IDOR относится к OWASP A01 (Broken Access Control): бэкенд отдаёт или изменяет объект по ID без проверки, принадлежит ли он текущему пользователю.',
      topicTags: ['idor', 'bola', 'owasp-a01']
    },
    {
      id: 'q16_12',
      question: 'Достаточно ли заменить числовые ID (`1042`) на случайные `UUIDv4`, чтобы полностью устранить Broken Access Control?',
      options: [
        'Да, UUID полностью заменяет проверку авторизации',
        'Нет: UUID усложняет перебор, но при утечке идентификатора чужой объект всё равно будет доступен без серверной проверки прав',
        'Да, если дополнительно включить HTTPS',
        'Нет, потому что UUIDv4 всегда идут последовательно'
      ],
      correctIndex: 1,
      explanation: 'UUID снижает риск слепого перебора, но не заменяет проверку владения (`owner_id = req.user.id`) на стороне сервера.',
      topicTags: ['idor', 'owasp-a01', 'uuid']
    },
    {
      id: 'q16_13',
      question: 'Откуда сервер должен брать `userId` при изменении настроек профиля в `PATCH /api/profile`?',
      options: [
        'Из поля `req.body.userId` JSON-запроса',
        'Из заголовка `X-User-Id`, переданного клиентом',
        'Из проверенной серверной сессии или верифицированного JWT (`req.user.id`)',
        'Из параметра `Referer`'
      ],
      correctIndex: 2,
      explanation: 'Идентификатор субъекта должен извлекаться только из доверенного серверного контекста аутентификации, а не из пользовательского ввода.',
      topicTags: ['idor', 'access-control', 'code-review']
    },
    {
      id: 'q16_14',
      question: 'Какой механизм лучше всего защищает сравнение секретных API-ключей от атак по времени (Timing Attack)?',
      options: [
        'Обычный оператор `===` в JavaScript',
        'Функция сравнения за постоянное время (`crypto.timingSafeEqual`)',
        'Приведение обеих строк к нижнему регистру',
        'Кодирование ключа в URL-encoding'
      ],
      correctIndex: 1,
      explanation: 'Обычное сравнение прерывается на первом несовпадающем байте, позволяя по задержке подобрать секрет; `timingSafeEqual` всегда проверяет буфер целиком.',
      topicTags: ['auth', 'timing-attack', 'crypto']
    },
    {
      id: 'q16_15',
      question: 'Какой метод тестирования IDOR является эталонным при аудите веб-приложения?',
      options: [
        'Отправка 10 000 пакетов SYN на порт 443',
        'Создание двух тестовых аккаунтов (User A и User B) и попытка доступа к ресурсам User A с токеном User B',
        'Проверка только валидности TLS-сертификата домена',
        'Поиск комментариев в CSS-файлах'
      ],
      correctIndex: 1,
      explanation: 'Дифференциальное тестирование с двумя учётными записями надёжно выявляет как горизонтальную (IDOR), так и вертикальную эскалацию привилегий.',
      topicTags: ['idor', 'pentest', 'owasp-a01']
    }
  ]
};
