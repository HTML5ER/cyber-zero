import type { CurriculumModule } from '../types';

export const MODULE_P21_DATA: CurriculumModule = {
  moduleId: 'mod_p21',
  moduleNumber: 24,
  moduleCode: 'P21',
  sectorId: 5,
  track: 'purple',
  shortTitle: 'Криптография и PKI',
  title: 'Модуль P21: Прикладная криптография и PKI/TLS',
  subtitle: 'AES-GCM vs ECB, Argon2id, HMAC, X.509/mTLS, TLS 1.3 и KMS',
  estimatedMinutes: 35,
  examXp: 600,
  externalLab: {
    platform: 'PortSwigger',
    title: 'JWT & Cryptographic Flaws Learning Path',
    url: 'https://portswigger.net/web-security/jwt',
    objective:
      'Отработать выявление ошибок криптографической проверки подписей, слабых секретов и некорректной валидации ключей в веб-приложениях.',
    isFree: true
  },
  lessons: [
    {
      lessonId: 'les_p21_1',
      title: 'Урок 1: Симметричное шифрование, режимы AES-GCM и ошибки с IV/Nonce',
      screens: [
        {
          screenId: 'p21_1_1',
          title: 'Зачем нужен режим AEAD (AES-GCM)',
          content:
            'На практике взламывают не сам алгоритм AES, а его неправильный режим работы. Режим ECB шифрует одинаковые блоки открытого текста в одинаковые блоки шифртекста, раскрывая структуру данных, а CBC без MAC уязвим к атакам на подмену блоков.',
          bullets: [
            'AEAD (Authenticated Encryption with Associated Data) — AES-256-GCM и ChaCha20-Poly1305 одновременно обеспечивают конфиденциальность и проверку целостности.',
            'ECB (Electronic Codebook) недопустим для шифрования данных длиннее одного блока: повторяющиеся поля остаются видимыми.',
            'CBC требует отдельного HMAC по схеме Encrypt-then-MAC и строгой защиты от оракула дополнения (Padding Oracle).'
          ],
          callout: 'Стандарт NIST SP 800-38D: для нового кода выбирайте AES-256-GCM или ChaCha20-Poly1305.'
        },
        {
          screenId: 'p21_1_2',
          title: 'Уникальность Nonce и длина ключей',
          content:
            'Безопасность AES-GCM критически зависит от уникальности вектора инициализации (Nonce, 96 бит) для каждого сообщения под одним ключом. Повторное использование пары (Key, Nonce) позволяет восстановить XOR открытых текстов и подделать тег аутентификации.',
          bullets: [
            'Nonce генерируется криптостойким ГПСЧ (CSPRNG) на каждую операцию шифрования и передаётся рядом с шифртекстом — он не является секретом.',
            'Никогда не хардкодьте статичный IV/Nonce в исходном коде или переменных окружения.',
            'При большом объёме сообщений под одним ключом планируйте ротацию ключа через KMS.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Сравнение режимов ECB (виден силуэт пингвина/структура блоков) и AES-GCM (равномерный шум + Auth Tag + уникальный 96-bit Nonce).',
        voiceoverText:
          'Алгоритм AES надёжен, но режим ECB раскрывает структуру данных. Используйте AEAD-режим AES-256-GCM с уникальным случайным Nonce на каждое сообщение.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Ревью криптографии: режимы AES и генерация Nonce',
        cases: [
          {
            caseId: 'p21_case_1',
            title: 'Шифрование токенов сессии в режиме ECB',
            briefing:
              'Сервис шифрует JSON-сессии пользователей перед сохранением в кэш. Найдите строку с небезопасным режимом шифрования и выберите корректный патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'sessionCipher.ts',
            standardRef: 'NIST SP 800-38D / CWE-327',
            lines: [
              'import crypto from "node:crypto";',
              'const KEY = Buffer.from(process.env.SESSION_KEY_HEX!, "hex");',
              'export function encryptSession(payload: string) {',
              '  const cipher = crypto.createCipheriv("aes-256-ecb", KEY, null);',
              '  const encrypted = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);',
              '  return encrypted.toString("base64");',
              '}'
            ],
            vulnerableLineIndex: 3,
            vulnerabilityHint: 'Обратите внимание на алгоритм и режим, переданный в createCipheriv.',
            patches: [
              {
                patchId: 'p21_c1_p1',
                label: 'Перейти на AES-256-GCM со случайным 12-байтным nonce и authTag',
                codeDiff:
                  'const iv = crypto.randomBytes(12); const cipher = crypto.createCipheriv("aes-256-gcm", KEY, iv); // + cipher.getAuthTag()',
                isSecure: true,
                responsePreview: 'AEAD-шифрование активно: шифртекст защищён от анализа повторов и подмены.',
                explanation:
                  'AES-256-GCM с уникальным 96-битным nonce обеспечивает и конфиденциальность, и проверку целостности через тег аутентификации.'
              },
              {
                patchId: 'p21_c1_p2',
                label: 'Заменить aes-256-ecb на aes-128-ecb ради ускорения',
                codeDiff: 'const cipher = crypto.createCipheriv("aes-128-ecb", KEY.subarray(0, 16), null);',
                isSecure: false,
                responsePreview: 'Уязвимость сохраняется: детерминированный режим ECB всё ещё раскрывает блоки.',
                explanation: 'Смена длины ключа не устраняет структурную слабость режима ECB.'
              },
              {
                patchId: 'p21_c1_p3',
                label: 'Перекодировать вывод в hex вместо base64',
                codeDiff: 'return encrypted.toString("hex");',
                isSecure: false,
                responsePreview: 'Формат кодирования не влияет на криптографическую стойкость.',
                explanation: 'Hex и Base64 — это лишь кодировки представления, а не защита данных.'
              }
            ]
          },
          {
            caseId: 'p21_case_2',
            title: 'Статичный Nonce в AES-256-GCM',
            briefing:
              'Разработчик перевёл модуль шифрования на AES-GCM, но оставил критическую ошибку в инициализации вектора. Найдите проблемную строку и исправьте её.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'vaultEncrypt.ts',
            standardRef: 'CWE-329 / NIST SP 800-38D',
            lines: [
              'import crypto from "node:crypto";',
              'const KEY = Buffer.from(process.env.VAULT_KEY_HEX!, "hex");',
              'const STATIC_NONCE = Buffer.from("00112233445566778899aabb", "hex");',
              'export function sealSecret(plain: string) {',
              '  const cipher = crypto.createCipheriv("aes-256-gcm", KEY, STATIC_NONCE);',
              '  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);',
              '  return { ct: ct.toString("hex"), tag: cipher.getAuthTag().toString("hex") };',
              '}'
            ],
            vulnerableLineIndex: 2,
            vulnerabilityHint: 'Проверьте, откуда берётся nonce для каждой операции шифрования.',
            patches: [
              {
                patchId: 'p21_c2_p1',
                label: 'Генерировать новый nonce = crypto.randomBytes(12) внутри sealSecret и возвращать его с ct и tag',
                codeDiff:
                  'const nonce = crypto.randomBytes(12); // возвращаем { nonce, ct, tag }',
                isSecure: true,
                responsePreview: 'Каждое сообщение получает уникальный 96-битный nonce из CSPRNG.',
                explanation:
                  'Уникальный случайный nonce на каждый вызов предотвращает компрометацию ключевого потока GCM и тега аутентификации.'
              },
              {
                patchId: 'p21_c2_p2',
                label: 'Перенести STATIC_NONCE в переменную окружения .env',
                codeDiff: 'const STATIC_NONCE = Buffer.from(process.env.GCM_NONCE!, "hex");',
                isSecure: false,
                responsePreview: 'Все сообщения по-прежнему шифруются с одним и тем же nonce.',
                explanation: 'Секретность nonce не спасает от его повторного использования в режиме GCM.'
              },
              {
                patchId: 'p21_c2_p3',
                label: 'Увеличить длину STATIC_NONCE до 32 байт',
                codeDiff: 'const STATIC_NONCE = Buffer.alloc(32, 1);',
                isSecure: false,
                responsePreview: 'Повторное использование константного nonce по-прежнему ломает GCM.',
                explanation: 'Для AES-GCM оптимален 12-байтный уникальный nonce; константа любой длины небезопасна.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_p21_2',
      title: 'Урок 2: Хеширование паролей (Argon2id), HMAC и защита от Timing Attacks',
      screens: [
        {
          screenId: 'p21_2_1',
          title: 'Почему MD5 и SHA-256 не подходят для паролей',
          content:
            'Обычные криптографические хеши (MD5, SHA-1, SHA-256) спроектированы быть максимально быстрыми. При утечке базы данных злоумышленник перебирает миллиарды паролей в секунду на GPU. Для паролей нужны медленные memory-hard функции с уникальной солью.',
          bullets: [
            'Argon2id (рекомендация OWASP Password Storage Cheat Sheet) устойчив к перебору на GPU и ASIC за счёт требований к памяти.',
            'Допустимые альтернативы для legacy-систем: scrypt, bcrypt (cost >= 12) или PBKDF2-HMAC-SHA256 с высоким числом итераций.',
            'Соль (минимум 16 байт CSPRNG) уникальна для каждого пользователя и блокирует радужные таблицы и поиск одинаковых паролей.'
          ]
        },
        {
          screenId: 'p21_2_2',
          title: 'HMAC и сравнение за постоянное время',
          content:
            'Для проверки целостности вебхуков и API-подписей используется HMAC-SHA256, а не простая конкатенация `sha256(secret + message)`, уязвимая к атаке удлинения длины (Length Extension). Сравнивать подписи нужно только функцией постоянного времени.',
          bullets: [
            'Обычный оператор `===` прерывает сравнение на первом несовпадающем байте, создавая канал утечки по времени (Timing Attack).',
            'Используйте `crypto.timingSafeEqual(bufA, bufB)` (Node.js) или `hmac.compare_digest(a, b)` (Python).',
            'Перед `timingSafeEqual` обязательно проверяйте совпадение длины буферов, иначе функция выбросит исключение.'
          ],
          callout: 'OWASP ASVS 2.4: пароли хранятся только в виде Argon2id/bcrypt/scrypt, а MAC-подписи сверяются через constant-time compare.'
        }
      ],
      mediaSpec: {
        durationSec: 40,
        visualDescription:
          'Сравнение скорости перебора SHA-256 (миллиарды/сек на GPU) против Argon2id (десятки/сек за счёт расхода ОЗУ) + диаграмма timingSafeEqual.',
        voiceoverText:
          'Быстрые хеши вроде MD5 и SHA-256 подходят для файлов, но опасны для паролей. Используйте Argon2id с уникальной солью и проверяйте HMAC через timingSafeEqual.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Ревью аутентификации: пароли и проверка HMAC-вебхуков',
        cases: [
          {
            caseId: 'p21_case_3',
            title: 'Хранение паролей через MD5 без соли',
            briefing:
              'В сервисе регистрации обнаружен устаревший способ хеширования паролей. Найдите уязвимую строку и выберите современный стандарт.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'authService.ts',
            standardRef: 'OWASP Password Storage / CWE-916',
            lines: [
              'import crypto from "node:crypto";',
              'export async function registerUser(email: string, password: string) {',
              '  const normalizedEmail = email.trim().toLowerCase();',
              '  const passwordHash = crypto.createHash("md5").update(password).digest("hex");',
              '  await db.users.insert({ email: normalizedEmail, passwordHash });',
              '  return { ok: true };',
              '}'
            ],
            vulnerableLineIndex: 3,
            vulnerabilityHint: 'Проверьте алгоритм, которым вычисляется passwordHash.',
            patches: [
              {
                patchId: 'p21_c3_p1',
                label: 'Использовать Argon2id (argon2.hash с memoryCost и уникальной солью)',
                codeDiff:
                  'const passwordHash = await argon2.hash(password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2 });',
                isSecure: true,
                responsePreview: 'Пароль защищён memory-hard функцией Argon2id с автоматической уникальной солью.',
                explanation:
                  'Argon2id резко замедляет офлайн-перебор на GPU/ASIC и исключает совпадение хешей одинаковых паролей.'
              },
              {
                patchId: 'p21_c3_p2',
                label: 'Заменить MD5 на одиночный SHA-256 без соли',
                codeDiff:
                  'const passwordHash = crypto.createHash("sha256").update(password).digest("hex");',
                isSecure: false,
                responsePreview: 'SHA-256 вычисляется слишком быстро на GPU и уязвим к словарному перебору.',
                explanation: 'Быстрые криптохеши без KDF и соли не защищают пользовательские пароли.'
              },
              {
                patchId: 'p21_c3_p3',
                label: 'Применить MD5 дважды: md5(md5(password))',
                codeDiff:
                  'const pass1 = crypto.createHash("md5").update(password).digest("hex"); const passwordHash = crypto.createHash("md5").update(pass1).digest("hex");',
                isSecure: false,
                responsePreview: 'Двойной MD5 по-прежнему мгновенно перебирается на видеокартах.',
                explanation: 'Повторный вызов устаревшего алгоритма не даёт стойкости KDF.'
              }
            ]
          },
          {
            caseId: 'p21_case_4',
            title: 'Небезопасное сравнение HMAC-подписи вебхука',
            briefing:
              'Платёжный вебхук проверяет подпись X-Signature обычным оператором сравнения. Найдите строку с утечкой по времени и исправьте её.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'webhookVerify.ts',
            standardRef: 'CWE-208 / OWASP API Security',
            lines: [
              'import crypto from "node:crypto";',
              'export function verifyWebhook(rawBody: string, headerSig: string, secret: string) {',
              '  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");',
              '  if (expected === headerSig) {',
              '    return true;',
              '  }',
              '  return false;',
              '}'
            ],
            vulnerableLineIndex: 3,
            vulnerabilityHint: 'Как сравниваются ожидаемый и полученный HMAC-дайджесты?',
            patches: [
              {
                patchId: 'p21_c4_p1',
                label: 'Проверить длину буферов и использовать crypto.timingSafeEqual',
                codeDiff:
                  'const a = Buffer.from(expected, "utf8"); const b = Buffer.from(headerSig, "utf8"); return a.length === b.length && crypto.timingSafeEqual(a, b);',
                isSecure: true,
                responsePreview: 'Сравнение выполняется за постоянное время без утечки префикса подписи.',
                explanation:
                  'timingSafeEqual исключает побайтовую утечку времени отклика при сверке криптографических подписей.'
              },
              {
                patchId: 'p21_c4_p2',
                label: 'Привести обе строки к нижнему регистру перед ===',
                codeDiff: 'if (expected.toLowerCase() === headerSig.toLowerCase()) return true;',
                isSecure: false,
                responsePreview: 'Оператор === всё ещё завершает сравнение на первом несовпадении.',
                explanation: 'Нормализация регистра не устраняет side-channel по времени.'
              },
              {
                patchId: 'p21_c4_p3',
                label: 'Проверять только первые 8 символов подписи',
                codeDiff: 'if (expected.slice(0, 8) === headerSig.slice(0, 8)) return true;',
                isSecure: false,
                responsePreview: 'Усечение HMAC до 32 бит критически снижает стойкость к подбору.',
                explanation: 'Укорачивание подписи облегчает перебор и не решает проблему timing-атаки.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_p21_3',
      title: 'Урок 3: PKI, сертификаты X.509, TLS 1.3 и взаимная аутентификация (mTLS)',
      screens: [
        {
          screenId: 'p21_3_1',
          title: 'Цепочка доверия X.509 и проверка отзыва',
          content:
            'Инфраструктура открытых ключей (PKI) связывает открытый ключ сервиса с его доменным именем через цифровую подпись удостоверяющего центра (CA). Клиент проверяет подпись по цепочке до корневого Root CA, срок действия и совпадение SAN (Subject Alternative Name).',
          bullets: [
            'Промежуточные центры (Intermediate CA) защищают офлайн-ключ корневого Root CA от компрометации.',
            'Отзыв скомпрометированных сертификатов проверяется через CRL, OCSP и OCSP Stapling.',
            'Отключение валидации сертификата (`rejectUnauthorized: false` / `verify=False`) полностью открывает соединение для MITM.'
          ]
        },
        {
          screenId: 'p21_3_2',
          title: 'TLS 1.3 и mTLS в микросервисах',
          content:
            'TLS 1.3 (RFC 8446) убрал устаревшие шифры (RC4, 3DES, CBC, статический RSA) и оставил только AEAD-наборы с Perfect Forward Secrecy (ECDHE). Для межсервисного трафика в Zero Trust применяется mTLS — обе стороны предъявляют сертификаты.',
          bullets: [
            'Отключайте TLS 1.0 и TLS 1.1 на всех балансировщиках и обратных прокси; оставляйте только TLS 1.2 (с ECDHE+GCM) и TLS 1.3.',
            'Включайте заголовок `Strict-Transport-Security` (HSTS) для защиты от downgrade-атак на HTTP.',
            'mTLS гарантирует криптографическую идентификацию каждого микросервиса независимо от IP-адреса.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Цепочка сертификатов Root CA -> Intermediate CA -> Leaf Certificate (SAN), плюс схема TLS 1.3 handshake с mTLS.',
        voiceoverText:
          'PKI строит доверие от корневого центра сертификации к конечному серверу. Используйте TLS 1.3, никогда не отключайте проверку сертификатов и применяйте mTLS между сервисами.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Аудит TLS и проверки сертификатов X.509',
        cases: [
          {
            caseId: 'p21_case_5',
            title: 'Отключённая проверка сертификата в HTTPS-клиенте',
            briefing:
              'Внутренний интеграционный клиент общается с платёжным шлюзом. Найдите строку, которая делает соединение уязвимым к MITM-перехвату.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'gatewayClient.ts',
            standardRef: 'CWE-295 / OWASP ASVS 9.2',
            lines: [
              'import https from "node:https";',
              'const agent = new https.Agent({',
              '  keepAlive: true,',
              '  rejectUnauthorized: false,',
              '  minVersion: "TLSv1.2"',
              '});',
              'export const fetchBilling = (url: string) => https.get(url, { agent });'
            ],
            vulnerableLineIndex: 3,
            vulnerabilityHint: 'Какая опция отключает проверку цепочки доверия и имени хоста?',
            patches: [
              {
                patchId: 'p21_c5_p1',
                label: 'Включить rejectUnauthorized: true и при необходимости передать корпоративный CA в опции ca',
                codeDiff: 'rejectUnauthorized: true, ca: fs.readFileSync("/etc/ssl/corp-root-ca.pem")',
                isSecure: true,
                responsePreview: 'Клиент валидирует подпись CA, срок действия и SAN сертификата шлюза.',
                explanation:
                  'Для самоподписанных внутренних сервисов нужно доверять конкретному корпоративному CA, а не отключать проверку TLS.'
              },
              {
                patchId: 'p21_c5_p2',
                label: 'Отключить keepAlive, оставив rejectUnauthorized: false',
                codeDiff: 'keepAlive: false, rejectUnauthorized: false',
                isSecure: false,
                responsePreview: 'Соединение остаётся уязвимым к подмене сертификата.',
                explanation: 'Keep-Alive управляет переиспользованием TCP-сокета, а не проверкой X.509.'
              },
              {
                patchId: 'p21_c5_p3',
                label: 'Понизить minVersion до TLSv1',
                codeDiff: 'rejectUnauthorized: false, minVersion: "TLSv1"',
                isSecure: false,
                responsePreview: 'Конфигурация стала ещё слабее из-за устаревшего протокола TLS 1.0.',
                explanation: 'Понижение версии протокола добавляет уязвимости downgrade-атак.'
              }
            ]
          },
          {
            caseId: 'p21_case_6',
            title: 'Устаревшие протоколы TLS в конфигурации Nginx',
            briefing:
              'При аудите периметрового балансировщика обнаружена слабая конфигурация TLS. Найдите проблемную директиву и выберите безопасную настройку.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'nginx-tls.conf',
            standardRef: 'RFC 8446 / Mozilla TLS Intermediate',
            lines: [
              'server {',
              '  listen 443 ssl http2;',
              '  server_name api.corp.example;',
              '  ssl_certificate /etc/ssl/certs/api.crt;',
              '  ssl_certificate_key /etc/ssl/private/api.key;',
              '  ssl_protocols TLSv1 TLSv1.1 TLSv1.2;',
              '  add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;',
              '}'
            ],
            vulnerableLineIndex: 5,
            vulnerabilityHint: 'Какие версии протокола TLS разрешены на сервере?',
            patches: [
              {
                patchId: 'p21_c6_p1',
                label: 'Оставить только TLSv1.2 и TLSv1.3 с современными AEAD-шифрами',
                codeDiff: 'ssl_protocols TLSv1.2 TLSv1.3;',
                isSecure: true,
                responsePreview: 'Устаревшие TLS 1.0/1.1 отключены, поддерживается TLS 1.3 с PFS.',
                explanation:
                  'TLS 1.0 и 1.1 официально устарели (RFC 8996) и запрещены современными стандартами безопасности (PCI DSS, NIST).'
              },
              {
                patchId: 'p21_c6_p2',
                label: 'Добавить SSLv3 для совместимости со старыми клиентами',
                codeDiff: 'ssl_protocols SSLv3 TLSv1 TLSv1.1 TLSv1.2;',
                isSecure: false,
                responsePreview: 'SSLv3 уязвим к атаке POODLE и полностью небезопасен.',
                explanation: 'Расширение списка устаревших протоколов ухудшает защиту периметра.'
              },
              {
                patchId: 'p21_c6_p3',
                label: 'Удалить заголовок Strict-Transport-Security',
                codeDiff: '# HSTS removed',
                isSecure: false,
                responsePreview: 'TLS 1.0/1.1 остались включёнными, а клиенты потеряли защиту HSTS.',
                explanation: 'HSTS защищает от отката на HTTP; его удаление ослабляет защиту.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_p21_4',
      title: 'Урок 4: Безопасная генерация токенов, JWT (RS256/EdDSA) и KMS',
      screens: [
        {
          screenId: 'p21_4_1',
          title: 'CSPRNG против Math.random()',
          content:
            'Токены сброса пароля, идентификаторы сессий и CSRF-токены должны генерироваться только криптографически стойким генератором случайных чисел (CSPRNG). Обычный `Math.random()` или `random.random()` предсказуем по внутреннему состоянию.',
          bullets: [
            'Используйте `crypto.randomBytes(32).toString("base64url")` в Node.js или `secrets.token_urlsafe(32)` в Python.',
            'Минимум 128 бит (лучше 256 бит) энтропии для любых секретных токенов и API-ключей.',
            'Не используйте UUID v1/v4 на базе слабого ГПСЧ в качестве секретного ключа доступа.'
          ]
        },
        {
          screenId: 'p21_4_2',
          title: 'Жизненный цикл ключей и KMS',
          content:
            'Даже идеальный алгоритм бесполезен, если приватный ключ закоммичен в Git или годами не меняется. Зрелая архитектура разделяет хранение ключей и код приложения через KMS (Key Management Service) или HashiCorp Vault.',
          bullets: [
            'Envelope Encryption: данные шифруются локальным DEK, а сам DEK оборачивается мастер-ключом KEK внутри KMS.',
            'Для JWT в распределённых системах предпочтительны асимметричные подписи RS256/ES256/EdDSA: публичный ключ (`JWKS`) можно раздать всем сервисам.',
            'Обязательно задавайте `algorithms: ["ES256"]` при верификации JWT и проводите плановую ротацию ключей по `kid`.'
          ],
          callout: 'NIST SP 800-57: никогда не храните секреты и приватные ключи в исходном коде или образах контейнеров.'
        }
      ],
      mediaSpec: {
        durationSec: 40,
        visualDescription:
          'Схема Envelope Encryption (KEK в KMS -> DEK в памяти -> зашифрованные данные) и ротация JWT-ключей через JWKS endpoint.',
        voiceoverText:
          'Генерируйте токены только через CSPRNG, выносите ключи в KMS и используйте асимметричные подписи JWT с явным белым списком алгоритмов.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Ревью генерации токенов и хранения секретов JWT',
        cases: [
          {
            caseId: 'p21_case_7',
            title: 'Предсказуемый токен сброса пароля через Math.random()',
            briefing:
              'Функция выпуска одноразовой ссылки сброса пароля использует некриптостойкий ГПСЧ. Найдите уязвимую строку и выберите безопасный патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'passwordReset.ts',
            standardRef: 'CWE-338 / OWASP ASVS 2.6',
            lines: [
              'export async function createResetToken(userId: string) {',
              '  const expiresAt = Date.now() + 15 * 60 * 1000;',
              '  const token = Math.random().toString(36).slice(2) + Date.now().toString(36);',
              '  await db.resetTokens.insert({ userId, token, expiresAt });',
              '  return token;',
              '}'
            ],
            vulnerableLineIndex: 2,
            vulnerabilityHint: 'Оцените источник энтропии при создании переменной token.',
            patches: [
              {
                patchId: 'p21_c7_p1',
                label: 'Генерировать 32 байта через crypto.randomBytes и хранить в БД его SHA-256 хеш',
                codeDiff:
                  'const token = crypto.randomBytes(32).toString("base64url"); const tokenHash = crypto.createHash("sha256").update(token).digest("hex");',
                isSecure: true,
                responsePreview: 'Токен обладает 256-битной криптостойкой энтропией и не лежит в БД в открытом виде.',
                explanation:
                  'CSPRNG исключает предсказание токена, а хранение его хеша в БД защищает активные ссылки при утечке таблицы.'
              },
              {
                patchId: 'p21_c7_p2',
                label: 'Склеить два вызова Math.random()',
                codeDiff: 'const token = Math.random().toString(36) + Math.random().toString(36);',
                isSecure: false,
                responsePreview: 'Несколько вызовов PRNG всё равно выводятся из одного состояния генератора.',
                explanation: 'Math.random() не предназначен для криптографии независимо от числа вызовов.'
              },
              {
                patchId: 'p21_c7_p3',
                label: 'Закодировать userId и expiresAt в Base64',
                codeDiff: 'const token = Buffer.from(`${userId}:${expiresAt}`).toString("base64");',
                isSecure: false,
                responsePreview: 'Токен полностью предсказуем для любого атакующего.',
                explanation: 'Base64 — обратимая кодировка без секрета и энтропии.'
              }
            ]
          },
          {
            caseId: 'p21_case_8',
            title: 'Захардкоженный секрет и отсутствие списка алгоритмов при проверке JWT',
            briefing:
              'Сервис авторизации проверяет JWT-токен со слабым фоллбэк-секретом в коде. Найдите опасную строку и исправьте валидацию.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'jwtMiddleware.ts',
            standardRef: 'CWE-798 / RFC 8725',
            lines: [
              'import jwt from "jsonwebtoken";',
              'const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-123";',
              'export function verifyAccessToken(token: string) {',
              '  return jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });',
              '}'
            ],
            vulnerableLineIndex: 1,
            vulnerabilityHint: 'Что произойдёт, если переменная окружения JWT_SECRET не задана на проде?',
            patches: [
              {
                patchId: 'p21_c8_p1',
                label: 'Убрать дефолтный секрет, падать при старте без ключа из KMS/Vault и использовать асимметричный публичный ключ (ES256/RS256)',
                codeDiff:
                  'const PUBLIC_KEY = process.env.JWT_PUBLIC_KEY; if (!PUBLIC_KEY) throw new Error("Missing JWT_PUBLIC_KEY");',
                isSecure: true,
                responsePreview: 'Fail-closed при отсутствии ключа; исключён подбор известного дефолтного секрета.',
                explanation:
                  'Жёсткий fail-closed при старте и хранение ключа вне кода устраняют риск компрометации через дефолтный секрет.'
              },
              {
                patchId: 'p21_c8_p2',
                label: 'Заменить дефолтную строку на более длинную константу в коде',
                codeDiff: 'const JWT_SECRET = process.env.JWT_SECRET || "super-long-fallback-secret-2026";',
                isSecure: false,
                responsePreview: 'Секрет всё ещё хранится в репозитории и доступен всем читателям кода.',
                explanation: 'Любой секрет в исходном коде считается скомпрометированным.'
              },
              {
                patchId: 'p21_c8_p3',
                label: 'Убрать опцию algorithms из jwt.verify',
                codeDiff: 'return jwt.verify(token, JWT_SECRET);',
                isSecure: false,
                responsePreview: 'Убрана защита от подмены алгоритма, а дефолтный секрет остался.',
                explanation: 'Список разрешённых алгоритмов обязателен по RFC 8725.'
              }
            ]
          }
        ]
      }
    }
  ],
  quiz: [
    {
      id: 'q24_1',
      question: 'Почему режим шифрования AES-ECB считается небезопасным для шифрования структурированных данных?',
      options: [
        'Одинаковые блоки открытого текста дают одинаковые блоки шифртекста, раскрывая паттерны',
        'AES-ECB поддерживает ключи длиной только 56 бит',
        'AES-ECB нельзя расшифровать без приватного ключа RSA',
        'AES-ECB работает только поверх протокола UDP'
      ],
      correctIndex: 0,
      explanation: 'Детерминированность ECB сохраняет повторения блоков открытого текста в шифртексте и не защищает целостность.',
      topicTags: ['cryptography', 'aes-ecb', 'aead']
    },
    {
      id: 'q24_2',
      question: 'Какое преимущество даёт режим AEAD (например, AES-256-GCM или ChaCha20-Poly1305)?',
      options: [
        'Позволяет использовать один и тот же Nonce бесконечно долго',
        'Одновременно обеспечивает конфиденциальность шифртекста и проверку его целостности (Auth Tag)',
        'Убирает необходимость хранить секретный ключ',
        'Сжимает данные в 10 раз перед шифрованием'
      ],
      correctIndex: 1,
      explanation: 'AEAD-режимы объединяют шифрование и аутентификацию данных (и связанных заголовков AAD) в одной операции.',
      topicTags: ['cryptography', 'aes-gcm', 'aead']
    },
    {
      id: 'q24_3',
      question: 'К чему приводит повторное использование одинакового Nonce с одним и тем же ключом в AES-GCM?',
      options: [
        'Лишь немного замедляет расшифровку на клиенте',
        'Позволяет злоумышленнику восстановить XOR открытых текстов и подделать тег аутентификации',
        'Автоматически переводит соединение на TLS 1.3',
        'Никакого влияния нет, если Nonce хранится в .env'
      ],
      correctIndex: 1,
      explanation: 'В счетчиковом режиме GCM повтор пары (Key, Nonce) катастрофически разрушает и конфиденциальность, и целостность.',
      topicTags: ['cryptography', 'nonce', 'aes-gcm']
    },
    {
      id: 'q24_4',
      question: 'Какой алгоритм рекомендован OWASP в первую очередь для хранения хешей пользовательских паролей?',
      options: ['MD5 с солью', 'SHA-256', 'Argon2id', 'AES-256-CBC'],
      correctIndex: 2,
      explanation: 'Argon2id — memory-hard функция формирования ключа (KDF), устойчивая к офлайн-перебору на GPU и ASIC.',
      topicTags: ['password-hashing', 'argon2id', 'owasp']
    },
    {
      id: 'q24_5',
      question: 'Какую основную задачу решает уникальная криптографическая соль (salt) при хешировании паролей?',
      options: [
        'Делает хеш обратимым для службы поддержки',
        'Защищает от предвычисленных радужных таблиц и скрывает совпадение одинаковых паролей у разных пользователей',
        'Заменяет необходимость HTTPS при передаче пароля',
        'Уменьшает размер таблицы пользователей в базе данных'
      ],
      correctIndex: 1,
      explanation: 'Уникальная соль гарантирует разные хеши для одинаковых паролей и делает бесполезными глобальные предвычисленные таблицы.',
      topicTags: ['password-hashing', 'salt']
    },
    {
      id: 'q24_6',
      question: 'Зачем при проверке HMAC-подписи вебхука использовать timingSafeEqual / hmac.compare_digest вместо обычного ==?',
      options: [
        'Обычный оператор == не поддерживает строки длиннее 32 символов',
        'Для защиты от атаки по времени (Timing Attack), использующей досрочный выход на первом несовпадающем байте',
        'timingSafeEqual автоматически исправляет опечатки в JSON',
        'Чтобы пропустить проверку при пустом заголовке'
      ],
      correctIndex: 1,
      explanation: 'Сравнение за постоянное время не раскрывает по задержке ответа, сколько первых байт подписи совпало.',
      topicTags: ['hmac', 'timing-attack', 'secure-coding']
    },
    {
      id: 'q24_7',
      question: 'Почему для аутентификации сообщений нужно использовать HMAC-SHA256, а не простую конструкцию SHA256(secret + message)?',
      options: [
        'SHA-256 не принимает строки в UTF-8',
        'Конструкция SHA256(secret + message) уязвима к атаке удлинения длины (Length Extension Attack)',
        'HMAC-SHA256 не требует секретного ключа',
        'SHA-256 работает только в браузерах'
      ],
      correctIndex: 1,
      explanation: 'Хеш-функции на базе Merkle-Damgard (SHA-256, SHA-1, MD5) допускают удлинение сообщения без знания секрета; HMAC устраняет эту проблему.',
      topicTags: ['hmac', 'cryptography']
    },
    {
      id: 'q24_8',
      question: 'Какую роль выполняет Intermediate CA (промежуточный удостоверяющий центр) в инфраструктуре PKI?',
      options: [
        'Шифрует весь HTTP-трафик вместо веб-сервера',
        'Изолирует корневой ключ Root CA в офлайне и позволяет отозвать скомпрометированную ветку без замены Root CA у всех клиентов',
        'Заменяет DNS-серверы при разрешении имён',
        'Отменяет проверку срока действия сертификатов'
      ],
      correctIndex: 1,
      explanation: 'Многоуровневая иерархия PKI защищает корневой ключ от ежедневного использования в онлайне.',
      topicTags: ['pki', 'x509', 'ca']
    },
    {
      id: 'q24_9',
      question: 'К чему приводит установка опции rejectUnauthorized: false (или verify=False) в TLS-клиенте на проде?',
      options: [
        'Ускоряет TLS 1.3 рукопожатие без потери безопасности',
        'Отключает проверку подлинности сертификата сервера и открывает соединение для MITM-перехвата',
        'Включает принудительный mTLS',
        'Блокирует самоподписанные сертификаты'
      ],
      correctIndex: 1,
      explanation: 'Без валидации цепочки CA и имени хоста клиент примет любой поддельный сертификат атакующего.',
      topicTags: ['tls', 'x509', 'mitm']
    },
    {
      id: 'q24_10',
      question: 'Что обеспечивает свойство Perfect Forward Secrecy (PFS) в TLS 1.3 (через эфемерный ECDHE)?',
      options: [
        'Компрометация долгосрочного приватного ключа сервера в будущем не позволит расшифровать ранее записанный трафик',
        'Сертификат сервера никогда не истекает',
        'Клиент может подключаться без проверки DNS',
        'Отключает необходимость шифровать заголовки HTTP'
      ],
      correctIndex: 0,
      explanation: 'Сессионные ключи вырабатываются эфемерно для каждой сессии и не зависят от статического ключа сертификата.',
      topicTags: ['tls', 'pfs', 'ecdhe']
    },
    {
      id: 'q24_11',
      question: 'В чём отличие mTLS (Mutual TLS) от классического одностороннего TLS?',
      options: [
        'mTLS работает без сертификатов X.509',
        'В mTLS и сервер, и клиент предъявляют и проверяют сертификаты друг друга',
        'mTLS использует только протокол TLS 1.0',
        'mTLS применяется исключительно для шифрования локальных дисков'
      ],
      correctIndex: 1,
      explanation: 'Взаимная аутентификация mTLS подтверждает личность обоих узлов и широко используется в Zero Trust и Service Mesh.',
      topicTags: ['mtls', 'pki', 'zero-trust']
    },
    {
      id: 'q24_12',
      question: 'Почему Math.random() нельзя использовать для генерации токенов сброса пароля и API-ключей?',
      options: [
        'Math.random() возвращает слишком длинные строки',
        'Это некриптостойкий генератор (PRNG), чьё состояние можно предсказать по нескольким наблюдаемым значениям',
        'Math.random() работает только на сервере, но не в браузере',
        'Math.random() всегда возвращает ноль в Node.js'
      ],
      correctIndex: 1,
      explanation: 'Для секретных токенов обязателен системный CSPRNG (crypto.randomBytes, secrets.token_urlsafe).',
      topicTags: ['csprng', 'tokens', 'cwe-338']
    },
    {
      id: 'q24_13',
      question: 'Как работает схема Envelope Encryption (конвертное шифрование) с использованием KMS?',
      options: [
        'Все данные отправляются в KMS для шифрования по сети целиком',
        'Данные шифруются локальным ключом DEK, а сам DEK шифруется мастер-ключом KEK внутри KMS',
        'Ключ шифрования записывается в начало файла в открытом виде',
        'Используется только хеширование SHA-512 без ключей'
      ],
      correctIndex: 1,
      explanation: 'Envelope Encryption сочетает высокую скорость локального шифрования и централизованную защиту мастер-ключа KEK в KMS.',
      topicTags: ['kms', 'key-management', 'cryptography']
    },
    {
      id: 'q24_14',
      question: 'Для чего используется механизм OCSP Stapling на веб-сервере?',
      options: [
        'Чтобы сервер сам прикладывал подписанный CA ответ о статусе отзыва сертификата во время TLS-рукопожатия',
        'Чтобы отключить проверку сроков действия сертификатов',
        'Чтобы заменить алгоритм AES на RSA',
        'Чтобы выдавать бесплатные домены'
      ],
      correctIndex: 0,
      explanation: 'OCSP Stapling ускоряет проверку отзыва сертификата и повышает приватность клиента, избавляя его от прямого запроса в CA.',
      topicTags: ['pki', 'ocsp', 'tls']
    },
    {
      id: 'q24_15',
      question: 'Какая практика проверки JWT-токенов в микросервисах соответствует RFC 8725?',
      options: [
        'Брать алгоритм проверки из заголовка alg самого токена без ограничений',
        'Использовать асимметричную подпись (ES256/RS256/EdDSA), задавать явный белый список algorithms и получать публичные ключи через JWKS с ротацией по kid',
        'Хранить общий HS256-секрет в коде каждого сервиса с дефолтным значением',
        'Не проверять поля exp и aud, чтобы токены не истекали'
      ],
      correctIndex: 1,
      explanation: 'Асимметричная схема разделяет право выпуска и проверки токенов, а явный белый список алгоритмов защищает от alg-confusion атак.',
      topicTags: ['jwt', 'rfc-8725', 'key-management']
    }
  ]
};
