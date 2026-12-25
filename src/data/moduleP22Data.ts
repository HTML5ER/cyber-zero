import type { CurriculumModule } from '../types';

export const MODULE_P22_DATA: CurriculumModule = {
  moduleId: 'mod_p22',
  moduleNumber: 25,
  moduleCode: 'P22',
  sectorId: 5,
  track: 'purple',
  shortTitle: 'Secure Coding & Review',
  title: 'Модуль P22: Secure Coding и Code Review (SAST/DAST)',
  subtitle: 'Аудит JS/TS, Python и SQL, защита от десериализации и SAST/SCA в PR',
  estimatedMinutes: 35,
  examXp: 600,
  externalLab: {
    platform: 'PortSwigger',
    title: 'Prototype Pollution & Access Control Code Review Labs',
    url: 'https://portswigger.net/web-security/prototype-pollution',
    objective:
      'Закрепить навыки поиска опасных паттернов в клиентском и серверном коде и выбора минимально инвазивных безопасных исправлений.',
    isFree: true
  },
  lessons: [
    {
      lessonId: 'les_p22_1',
      title: 'Урок 1: Безопасный Code Review на JavaScript и TypeScript',
      screens: [
        {
          screenId: 'p22_1_1',
          title: 'Опасные приёмники (Sinks) в JS/TS',
          content:
            'При аудите JS/TS-кода ревьюер отслеживает путь недоверенных данных (Sources: req.body, req.query, location.search) до опасных приёмников (Sinks). Типовые классы багов — DOM XSS, Prototype Pollution и ReDoS.',
          bullets: [
            'Любая вставка пользовательской строки в `innerHTML`, `dangerouslySetInnerHTML` или `document.write` без строгой санитизации ведёт к XSS.',
            'Рекурсивное слияние объектов без фильтрации ключей `__proto__`, `constructor` и `prototype` вызывает Prototype Pollution.',
            'Сложные регулярные выражения с вложенными квантификаторами (`(a+)+`) на пользовательском вводе приводят к блокировке event loop (ReDoS).'
          ]
        },
        {
          screenId: 'p22_1_2',
          title: 'Защитные паттерны TypeScript',
          content:
            'Статическая типизация TypeScript защищает только на этапе компиляции — в рантайме JSON из сети может иметь любую форму. Поэтому все внешние границы должны валидироваться схемами (Zod, Valibot, JSON Schema).',
          bullets: [
            'Используйте `Object.create(null)` или `Map` для словарей с пользовательскими ключами.',
            'Валидируйте структуру и типы входных DTO на границе контроллера, отбрасывая лишние поля (`strict()`).',
            'Выбирайте `textContent` и стандартный JSX-рендер вместо сырого HTML.'
          ],
          callout: 'OWASP Secure Coding Practices: валидация схемой на входе + безопасное кодирование на выходе.'
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Диаграмма Taint Analysis: Source (req.body) -> Validation (Zod) -> Safe Sink (Map / textContent) против Unsafe Sink (merge / innerHTML).',
        voiceoverText:
          'При код-ревью JavaScript отслеживайте путь входных данных до опасных приёмников: защищайте merge от Prototype Pollution и не передавайте сырой ввод в HTML.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'AppSec Code Review: TypeScript и React',
        cases: [
          {
            caseId: 'p22_case_1',
            title: 'Prototype Pollution при слиянии пользовательских настроек',
            briefing:
              'Утилита объединяет дефолтные настройки профиля с JSON из запроса пользователя. Найдите уязвимую строку и выберите безопасный патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'mergeSettings.ts',
            standardRef: 'CWE-1321 / OWASP Prototype Pollution',
            lines: [
              'export function applyUserSettings(target: Record<string, any>, input: Record<string, any>) {',
              '  for (const key of Object.keys(input)) {',
              '    if (typeof input[key] === "object" && input[key] !== null) {',
              '      target[key] = applyUserSettings(target[key] || {}, input[key]);',
              '    } else {',
              '      target[key] = input[key];',
              '    }',
              '  }',
              '  return target;',
              '}'
            ],
            vulnerableLineIndex: 1,
            vulnerabilityHint: 'Какие специальные имена ключей могут прийти в Object.keys(input)?',
            patches: [
              {
                patchId: 'p22_c1_p1',
                label: 'Явно разрешить только белый список ключей (или блокировать __proto__, constructor, prototype) и валидировать схемой',
                codeDiff:
                  'const ALLOWED = new Set(["theme", "locale", "notifications"]); for (const key of Object.keys(input)) { if (!ALLOWED.has(key)) continue; ... }',
                isSecure: true,
                responsePreview: 'Попытка передать служебные ключи прототипа игнорируется на входе.',
                explanation:
                  'Белый список разрешённых полей (allowlist) надёжно закрывает и Prototype Pollution, и Mass Assignment.'
              },
              {
                patchId: 'p22_c1_p2',
                label: 'Заменить Object.keys(input) на цикл for..in',
                codeDiff: 'for (const key in input) { ... }',
                isSecure: false,
                responsePreview: 'for..in перебирает ещё и унаследованные свойства, усугубляя риск.',
                explanation: 'Цикл for..in не фильтрует опасные ключи и захватывает свойства цепочки прототипов.'
              },
              {
                patchId: 'p22_c1_p3',
                label: 'Привести target к типу unknown перед возвратом',
                codeDiff: 'return target as unknown;',
                isSecure: false,
                responsePreview: 'TypeScript-приведение типов исчезает в рантайме и не меняет поведение.',
                explanation: 'Статические типы не влияют на выполнение JS-кода в рантайме.'
              }
            ]
          },
          {
            caseId: 'p22_case_2',
            title: 'Небезопасный рендер HTML в React-компоненте',
            briefing:
              'Компонент выводит краткое описание инцидента, введённое пользователем. Найдите строку с риском XSS и выберите корректное исправление.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'IncidentNoteCard.tsx',
            standardRef: 'CWE-79 / OWASP XSS Prevention',
            lines: [
              'interface Props { author: string; noteHtml: string; }',
              'export function IncidentNoteCard({ author, noteHtml }: Props) {',
              '  return (',
              '    <article className="card">',
              '      <h4>{author}</h4>',
              '      <div dangerouslySetInnerHTML={{ __html: noteHtml }} />',
              '    </article>',
              '  );',
              '}'
            ],
            vulnerableLineIndex: 5,
            vulnerabilityHint: 'Где именно пользовательская строка вставляется в DOM без экранирования?',
            patches: [
              {
                patchId: 'p22_c2_p1',
                label: 'Рендерить обычный текст через JSX {noteText} (или строго санитизировать через DOMPurify с минимальным профилем)',
                codeDiff: '<div className="whitespace-pre-line">{noteText}</div>',
                isSecure: true,
                responsePreview: 'React автоматически экранирует текст; выполнение скриптов в DOM исключено.',
                explanation:
                  'Отказ от dangerouslySetInnerHTML в пользу текстового рендера полностью устраняет XSS-приёмник.'
              },
              {
                patchId: 'p22_c2_p2',
                label: 'Вырезать подстроку "<script>" через replace()',
                codeDiff: 'dangerouslySetInnerHTML={{ __html: noteHtml.replace("<script>", "") }}',
                isSecure: false,
                responsePreview: 'Обход возможен через регистр, атрибуты обработчиков событий и другие теги.',
                explanation: 'Наивные чёрные списки строк никогда не защищают от XSS.'
              },
              {
                patchId: 'p22_c2_p3',
                label: 'Добавить атрибут title={author} к элементу div',
                codeDiff: '<div title={author} dangerouslySetInnerHTML={{ __html: noteHtml }} />',
                isSecure: false,
                responsePreview: 'Опасный приёмник dangerouslySetInnerHTML остался без изменений.',
                explanation: 'Дополнительный атрибут не влияет на парсинг HTML внутри элемента.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_p22_2',
      title: 'Урок 2: Безопасный Code Review на Python (десериализация и subprocess)',
      screens: [
        {
          screenId: 'p22_2_1',
          title: 'Небезопасная десериализация в Python',
          content:
            'Модули `pickle` и небезопасные загрузчики PyYAML (`yaml.load` с `Loader=yaml.Loader` или `UnsafeLoader`) умеют конструировать произвольные Python-объекты во время парсинга. Передача недоверенных данных туда приводит к выполнению произвольного кода.',
          bullets: [
            'Для YAML всегда вызывайте `yaml.safe_load(data)` — он разрешает только базовые типы (строки, числа, списки, словари).',
            'Никогда не используйте `pickle.loads` для данных от клиента, из Redis/очередей или внешних API — переходите на JSON с валидацией.',
            'При ревью проверяйте также `eval()`, `exec()` и динамическую компиляцию шаблонов Jinja2.'
          ]
        },
        {
          screenId: 'p22_2_2',
          title: 'Безопасный запуск системных утилит',
          content:
            'Если бэкенд вынужден вызывать внешнюю утилиту (например, конвертер или сканер), передача команды одной строкой с `shell=True` открывает Command Injection. Правильный подход — передача аргументов массивом с `shell=False` и строгой валидацией.',
          bullets: [
            'Используйте `subprocess.run(["/usr/bin/tool", "--input", safe_path], shell=False, check=True)`.',
            'Отделяйте флаги от пользовательских значений разделителем `--`, чтобы имя файла вида `-f` не сработало как флаг.',
            'Проверяйте входной параметр строгим белым списком символов и задавайте `timeout`.'
          ],
          callout: 'CWE-78 & CWE-502: две самые критичные категории багов при аудите Python-бэкендов.'
        }
      ],
      mediaSpec: {
        durationSec: 40,
        visualDescription:
          'Сравнение небезопасного yaml.load / subprocess(shell=True) с безопасными yaml.safe_load и argv-списком при shell=False.',
        voiceoverText:
          'В Python главные источники критических уязвимостей — небезопасная десериализация и вызов оболочки shell=True. Всегда используйте safe_load и передачу аргументов списком.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'AppSec Code Review: Python-сервисы',
        cases: [
          {
            caseId: 'p22_case_3',
            title: 'Небезопасный парсинг пользовательского YAML',
            briefing:
              'Сервис импортирует YAML-конфигурацию дашборда от пользователя. Найдите строку с риском небезопасной десериализации и выберите патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'import_config.py',
            standardRef: 'CWE-502 / OWASP Deserialization',
            lines: [
              'import yaml',
              'def parse_dashboard_config(raw_yaml: str) -> dict:',
              '    if len(raw_yaml) > 32768:',
              '        raise ValueError("Config too large")',
              '    data = yaml.load(raw_yaml, Loader=yaml.UnsafeLoader)',
              '    if not isinstance(data, dict):',
              '        raise ValueError("Root must be mapping")',
              '    return data'
            ],
            vulnerableLineIndex: 4,
            vulnerabilityHint: 'Какой загрузчик PyYAML используется для разбора недоверенной строки?',
            patches: [
              {
                patchId: 'p22_c3_p1',
                label: 'Заменить на yaml.safe_load(raw_yaml) с последующей проверкой схемы (Pydantic)',
                codeDiff: 'data = yaml.safe_load(raw_yaml)',
                isSecure: true,
                responsePreview: 'Парсер разрешает только примитивные типы YAML без инстанцирования Python-объектов.',
                explanation:
                  'yaml.safe_load полностью блокирует конструкцию произвольных Python-объектов через YAML-теги.'
              },
              {
                patchId: 'p22_c3_p2',
                label: 'Уменьшить лимит размера raw_yaml до 4096 байт',
                codeDiff: 'if len(raw_yaml) > 4096: raise ValueError("Config too large")',
                isSecure: false,
                responsePreview: 'Опасный YAML-тег легко помещается в 100 байт.',
                explanation: 'Лимит длины не защищает от небезопасного загрузчика.'
              },
              {
                patchId: 'p22_c3_p3',
                label: 'Заменить yaml.load на pickle.loads',
                codeDiff: 'data = pickle.loads(raw_yaml.encode())',
                isSecure: false,
                responsePreview: 'pickle.loads столь же опасен для недоверенных данных.',
                explanation: 'Модуль pickle категорически нельзя применять к пользовательскому вводу.'
              }
            ]
          },
          {
            caseId: 'p22_case_4',
            title: 'Запуск системной утилиты через shell=True',
            briefing:
              'Воркер проверяет доступность домена клиента через утилиту dig. Найдите уязвимую строку и выберите безопасный вариант вызова.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'dns_check.py',
            standardRef: 'CWE-78 / OS Command Injection',
            lines: [
              'import subprocess',
              'def lookup_txt_record(domain: str) -> str:',
              '    cmd = f"dig +short TXT {domain}"',
              '    res = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=5)',
              '    return res.stdout.strip()'
            ],
            vulnerableLineIndex: 3,
            vulnerabilityHint: 'Проверьте способ передачи команды и значение флага shell.',
            patches: [
              {
                patchId: 'p22_c4_p1',
                label: 'Валидировать domain строгим regex (RFC 1123) и передавать список аргументов с shell=False',
                codeDiff:
                  'if not DOMAIN_RE.fullmatch(domain): raise ValueError("Bad domain"); res = subprocess.run(["dig", "+short", "TXT", "--", domain], shell=False, capture_output=True, text=True, timeout=5)',
                isSecure: true,
                responsePreview: 'Оболочка не запускается, разделитель -- блокирует подмену флагов, ввод валидирован.',
                explanation:
                  'Сочетание строгой валидации, списка аргументов, shell=False и разделителя -- полностью закрывает OS Command Injection.'
              },
              {
                patchId: 'p22_c4_p2',
                label: 'Увеличить timeout до 30 секунд',
                codeDiff: 'res = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=30)',
                isSecure: false,
                responsePreview: 'Инъекция команд через shell=True сохраняется.',
                explanation: 'Изменение таймаута не устраняет интерпретацию метасимволов оболочки.'
              },
              {
                patchId: 'p22_c4_p3',
                label: 'Обернуть domain в двойные кавычки внутри f-строки',
                codeDiff: 'cmd = f\'dig +short TXT "{domain}"\'',
                isSecure: false,
                responsePreview: 'Двойные кавычки не блокируют подстановки и экранирование внутри shell.',
                explanation: 'Ручное квотирование в shell=True ненадёжно; нужно отказаться от shell=True.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_p22_3',
      title: 'Урок 3: Безопасная работа с БД, обработка ошибок и защита PII',
      screens: [
        {
          screenId: 'p22_3_1',
          title: 'Параметризация даже внутри ORM',
          content:
            'Использование ORM (Prisma, SQLAlchemy, TypeORM) не гарантирует 100% защиты от SQL-инъекций: разработчики часто прибегают к сырым запросам (`$queryRawUnsafe`, `text(f"...")`) для сложных отчётов и динамической сортировки.',
          bullets: [
            'Для значений всегда используйте плейсхолдеры (`$1`, `:param`, `?`) и безопасные тегированные шаблоны ORM.',
            'Имена столбцов в `ORDER BY` нельзя параметризовать через `?` — сопоставляйте их со строгим белым списком (`Map` или `switch`).',
            'Выдавайте учётной записи приложения в БД минимальные права: запретите `DROP`, `SUPER` и доступ к чужим схемам.'
          ]
        },
        {
          screenId: 'p22_3_2',
          title: 'Безопасная обработка ошибок и логирование',
          content:
            'Подробные стектрейсы в HTTP-ответах раскрывают клиенту версии фреймворков, пути к файлам и структуру SQL-таблиц. В логах же нельзя сохранять пароли, токены `Authorization` и номера банковских карт.',
          bullets: [
            'Возвращайте клиенту нейтральное сообщение и `requestId`, а полную трассировку пишите во внутренний структурированный лог.',
            'Маскируйте (redact) чувствительные поля (`password`, `token`, `cookie`, `secret`) на уровне логгера.',
            'Фильтруйте поля сериализации DTO (explicit select), чтобы скрытые столбцы БД (`passwordHash`, `isAdmin`) не попали в JSON-ответ.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 40,
        visualDescription:
          'Сравнение утечки SQL-запроса и stack trace в HTTP 500 против безопасного ответа с correlationId и маскированием PII в логах.',
        voiceoverText:
          'Даже при использовании ORM проверяйте сырые SQL-вызовы и динамический ORDER BY. Возвращайте клиенту только нейтральный код ошибки, а секреты и PII маскируйте в логах.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Ревью запросов к БД и обработки ошибок API',
        cases: [
          {
            caseId: 'p22_case_5',
            title: 'Динамический ORDER BY без белого списка',
            briefing:
              'Эндпоинт списка заказов позволяет клиенту выбирать поле сортировки. Найдите уязвимую строку и выберите правильный патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'ordersRepo.ts',
            standardRef: 'CWE-89 / OWASP SQL Injection Prevention',
            lines: [
              'export async function listOrders(tenantId: string, sortBy: string) {',
              '  const query = `SELECT id, total, created_at FROM orders WHERE tenant_id = $1 ORDER BY ${sortBy} DESC LIMIT 50`;',
              '  const { rows } = await db.query(query, [tenantId]);',
              '  return rows;',
              '}'
            ],
            vulnerableLineIndex: 1,
            vulnerabilityHint: 'tenantId параметризован через $1, а как подставляется sortBy?',
            patches: [
              {
                patchId: 'p22_c5_p1',
                label: 'Сопоставить sortBy со строгим белым списком допустимых столбцов',
                codeDiff:
                  'const SORT_MAP: Record<string, string> = { created_at: "created_at", total: "total" }; const safeCol = SORT_MAP[sortBy] ?? "created_at";',
                isSecure: true,
                responsePreview: 'В ORDER BY попадает только проверенный идентификатор столбца из словаря.',
                explanation:
                  'Идентификаторы столбцов нельзя передать через $1, поэтому единственный надёжный способ — строгий маппинг по белому списку.'
              },
              {
                patchId: 'p22_c5_p2',
                label: 'Удалить пробелы из sortBy методом trim()',
                codeDiff: 'const safeCol = sortBy.trim();',
                isSecure: false,
                responsePreview: 'trim() убирает только крайние пробелы и не блокирует SQL-выражения.',
                explanation: 'Обрезка пробелов не препятствует подстановке произвольных SQL-конструкций.'
              },
              {
                patchId: 'p22_c5_p3',
                label: 'Добавить LIMIT 100 вместо LIMIT 50',
                codeDiff: '... LIMIT 100',
                isSecure: false,
                responsePreview: 'Инъекция в секции ORDER BY осталась без изменений.',
                explanation: 'Лимит выборки не влияет на синтаксическую инъекцию в ORDER BY.'
              }
            ]
          },
          {
            caseId: 'p22_case_6',
            title: 'Утечка стектрейса и внутренних деталей БД в HTTP 500',
            briefing:
              'Глобальный обработчик ошибок Express отправляет внутреннее исключение напрямую в ответ клиенту. Найдите уязвимую строку и исправьте её.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'errorHandler.ts',
            standardRef: 'CWE-209 / OWASP ASVS 7.4',
            lines: [
              'export function errorHandler(err: Error, req: Request, res: Response) {',
              '  logger.error({ requestId: req.id, err: err.message });',
              '  res.status(500).json({',
              '    error: err.message,',
              '    stack: err.stack,',
              '    sql: (err as any).query',
              '  });',
              '}'
            ],
            vulnerableLineIndex: 4,
            vulnerabilityHint: 'Какие внутренние поля исключения утекают внешнему клиенту?',
            patches: [
              {
                patchId: 'p22_c6_p1',
                label: 'Возвращать только общее сообщение и requestId, оставляя стектрейс во внутреннем логе',
                codeDiff:
                  'res.status(500).json({ error: "Internal server error", requestId: req.id });',
                isSecure: true,
                responsePreview: 'Клиент получает correlation ID для поддержки без раскрытия внутренней архитектуры.',
                explanation:
                  'Скрытие stack trace и SQL-текста лишает атакующего разведывательной информации об ошибках и структуре БД.'
              },
              {
                patchId: 'p22_c6_p2',
                label: 'Поменять HTTP-статус с 500 на 200',
                codeDiff: 'res.status(200).json({ error: err.message, stack: err.stack });',
                isSecure: false,
                responsePreview: 'Стектрейс и внутренние детали по-прежнему передаются клиенту.',
                explanation: 'Смена кода ответа не устраняет утечку чувствительной диагностической информации.'
              },
              {
                patchId: 'p22_c6_p3',
                label: 'Отключить logger.error, чтобы не тратить место на диске',
                codeDiff: '// logger.error removed',
                isSecure: false,
                responsePreview: 'Потерян аудит ошибок, а утечка в HTTP-ответе осталась.',
                explanation: 'Логирование нужно для SOC и отладки, утечку нужно убирать из внешнего ответа.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_p22_4',
      title: 'Урок 4: SAST, DAST, SCA и культура Security Code Review в PR',
      screens: [
        {
          screenId: 'p22_4_1',
          title: 'Триада автоматизации AppSec: SAST, SCA и DAST',
          content:
            'Ручной ревью не масштабируется на сотни коммитов в день. Автоматические сканеры встраиваются в CI/CD, чтобы отсеивать типовые баги до попадания в основную ветку (Shift-Left Security).',
          bullets: [
            'SAST (Semgrep, CodeQL) анализирует исходный код без запуска: ищет SQLi, XSS, хардкод секретов и небезопасные API.',
            'SCA (Trivy, Grype, Dependabot) проверяет сторонние зависимости и формирует SBOM (CycloneDX/SPDX) на известные CVE.',
            'DAST (OWASP ZAP, Nuclei) тестирует уже развёрнутый стенд снаружи, выявляя ошибки заголовков, CORS и конфигурации.'
          ]
        },
        {
          screenId: 'p22_4_2',
          title: 'Как внедрять гейты без паралича разработки',
          content:
            'Если включить строгий блокирующий SAST сразу на весь легаси-репозиторий с 500 предупреждениями, разработчики начнут обходить проверки. Зрелый подход — дифференциальный анализ (только новые строки в PR) и приоритизация по реальной эксплуатируемости.',
          bullets: [
            'Блокируйте мерж (Fail Build) только на High/Critical находках с высокой точностью (High Confidence) в изменённом коде PR.',
            'Для найденных багов в легаси заводите задачи в бэклог с SLA по критичности (например, Critical — 7 дней, High — 30 дней).',
            'Ложные срабатывания (False Positive) фиксируйте через кастомные правила или аннотации с обязательным обоснованием ревьюера.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 40,
        visualDescription:
          'Воронка PR: Diff-only SAST (Semgrep) + SCA/SBOM + Secret Scan -> Security Gate -> Staging DAST -> Production.',
        voiceoverText:
          'Сочетайте SAST, SCA и DAST на разных этапах CI/CD. Блокируйте PR только на точных критических находках в новом коде, а легаси закрывайте по SLA.'
      },
      interactive: {
        type: 'vector_triage',
        title: 'Практика AppSec: настройка гейтов и триаж находок SAST/SCA',
        scenarios: [
          {
            scenarioId: 'p22_vt_1',
            title: 'Запуск SAST (Semgrep) в репозитории с 5-летним легаси',
            roleBadge: 'BLUE TEAM // REMEDIATION',
            affinityTag: 'blue',
            context:
              'Команда внедряет Semgrep в GitHub Actions. Первый полный прогон нашёл 340 старых предупреждений (в основном Medium/Info). Релизы должны идти каждый день. Как настроить security gate?',
            options: [
              {
                optionId: 'p22_vt_1_opt1',
                label: 'Включить diff-aware режим на PR с блокировкой только High/Critical, а старые 340 находок перевести в бэклог с триажем по риску',
                metricsBadge: 'Эффективность: 10 | Friction: Низкий | Риск: Контролируемый',
                isOptimal: true,
                consequenceLog:
                  '[CI] Diff-scan активен: новые критичные баги блокируются в PR, команда планомерно закрывает легаси по SLA.',
                explanation:
                  'Дифференциальный режим останавливает появление новых уязвимостей без остановки релизов и выгорания разработчиков.'
              },
              {
                optionId: 'p22_vt_1_opt2',
                label: 'Заблокировать все PR до полного ручного исправления всех 340 старых предупреждений',
                metricsBadge: 'Эффективность: 3 | Friction: Критический | Простой: 3 недели',
                isOptimal: false,
                consequenceLog:
                  '[ALERT] Релизы заморожены; разработчики просят руководство отключить сканер целиком.',
                explanation:
                  'Жёсткая блокировка на старом шуме убивает доверие к AppSec-инструментам.'
              },
              {
                optionId: 'p22_vt_1_opt3',
                label: 'Отключить SAST полностью и полагаться на ежегодный внешний пентест',
                metricsBadge: 'Эффективность: 2 | Friction: 0 | Риск: Высокий',
                isOptimal: false,
                consequenceLog:
                  '[WARN] Новые SQLi и утечки секретов попадают в прод месяцами до следующего аудита.',
                explanation:
                  'Редкий пентест не заменяет непрерывную обратную связь в каждом Pull Request.'
              }
            ]
          },
          {
            scenarioId: 'p22_vt_2',
            title: 'Триаж критической CVE в транзитивной зависимости (SCA)',
            roleBadge: 'BLUE TEAM // REMEDIATION',
            affinityTag: 'blue',
            context:
              'SCA-сканер Trivy сообщил о CVE с CVSS 9.1 в библиотеке парсинга XML, которая используется в публичном сервисе импорта счетов. Есть патч в минорной версии библиотеки.',
            options: [
              {
                optionId: 'p22_vt_2_opt1',
                label: 'Подтвердить достижимость (reachability) в сервисе импорта, обновить зависимость в PR, прогнать автотесты и выкатить хотфикс по SLA',
                metricsBadge: 'Риск: Закрыт | Время: < 4 часов | Системный фикс',
                isOptimal: true,
                consequenceLog:
                  '[SCA] Зависимость обновлена, SBOM пересобран, уязвимость закрыта в проде без даунтайма.',
                explanation:
                  'Проверка достижимости + минорное обновление с автотестами — образцовый процесс управления уязвимостями зависимостей.'
              },
              {
                optionId: 'p22_vt_2_opt2',
                label: 'Добавить CVE в .trivyignore на год, потому что библиотека транзитивная',
                metricsBadge: 'Риск: Критический | Ущерб: Компрометация сервиса',
                isOptimal: false,
                consequenceLog:
                  '[BREACH] Через публичный импорт счетов проэксплуатирована известная уязвимость парсера.',
                explanation:
                  'Транзитивные зависимости выполняются в том же процессе и столь же опасны, если функция достижима.'
              },
              {
                optionId: 'p22_vt_2_opt3',
                label: 'Переписать весь сервис импорта с нуля на другой язык программирования',
                metricsBadge: 'Время: 4 месяца | Риск открыт всё время переписывания',
                isOptimal: false,
                consequenceLog:
                  '[WARN] Пока идёт переписывание, старый сервис остаётся уязвимым в проде.',
                explanation:
                  'При наличии безопасного патча обновление зависимости в разы быстрее и надёжнее переписывания.'
              }
            ]
          }
        ]
      }
    }
  ],
  quiz: [
    {
      id: 'q25_1',
      question: 'Что такое Source и Sink в контексте анализа защищённости кода (Taint Analysis)?',
      options: [
        'Source — место ввода недоверенных данных, Sink — опасная функция, где эти данные исполняются или рендерятся',
        'Source — исходный код на GitHub, Sink — корзина удалённых файлов',
        'Source — база данных, Sink — резервная копия',
        'Source — фронтенд, Sink — балансировщик нагрузки'
      ],
      correctIndex: 0,
      explanation: 'Taint Analysis отслеживает поток данных от точек входа (Sources) до чувствительных операций (Sinks) и проверяет наличие валидации/санитизации на пути.',
      topicTags: ['sast', 'taint-analysis', 'code-review']
    },
    {
      id: 'q25_2',
      question: 'Какие имена ключей в JSON-объекте чаще всего приводят к уязвимости Prototype Pollution в JavaScript?',
      options: [
        'id, name, email',
        '__proto__, constructor и prototype',
        'null, undefined, NaN',
        'get, post, put'
      ],
      correctIndex: 1,
      explanation: 'Запись по этим ключам при рекурсивном слиянии объектов изменяет Object.prototype для всего процесса.',
      topicTags: ['prototype-pollution', 'javascript', 'cwe-1321']
    },
    {
      id: 'q25_3',
      question: 'Почему статическая типизация TypeScript сама по себе не защищает сервер от невалидного JSON в HTTP-запросе?',
      options: [
        'TypeScript не поддерживает тип string',
        'Типы TypeScript стираются на этапе компиляции и не проверяют данные в рантайме без валидатора схем',
        'JSON всегда передаётся в зашифрованном виде',
        'TypeScript работает только в браузере'
      ],
      correctIndex: 1,
      explanation: 'Для защиты границ API в рантайме необходимо валидировать входящие payload схемами (например, Zod или JSON Schema).',
      topicTags: ['typescript', 'input-validation', 'secure-coding']
    },
    {
      id: 'q25_4',
      question: 'Какой способ безопасного разбора пользовательского YAML в Python исключает выполнение произвольного кода?',
      options: [
        'yaml.load(data, Loader=yaml.UnsafeLoader)',
        'yaml.safe_load(data)',
        'pickle.loads(data)',
        'eval(data)'
      ],
      correctIndex: 1,
      explanation: 'yaml.safe_load ограничивает парсинг только базовыми структурами данных YAML.',
      topicTags: ['python', 'deserialization', 'cwe-502']
    },
    {
      id: 'q25_5',
      question: 'Почему вызов subprocess.run(cmd, shell=True) с пользовательским вводом опасен?',
      options: [
        'Он запрещён в Linux',
        'Оболочка интерпретирует метасимволы (;, |, $(), &&), что позволяет внедрить произвольные команды ОС',
        'Он не возвращает код завершения процесса',
        'Он отключает HTTPS на сервере'
      ],
      correctIndex: 1,
      explanation: 'Безопасный вызов использует список аргументов и shell=False в сочетании со строгой валидацией параметров.',
      topicTags: ['python', 'command-injection', 'cwe-78']
    },
    {
      id: 'q25_6',
      question: 'Зачем при передаче пользовательского аргумента в системную утилиту через argv ставят разделитель "--"?',
      options: [
        'Чтобы ускорить запуск процесса',
        'Чтобы утилита не восприняла значение, начинающееся с дефиса, как дополнительный флаг (Argument Injection)',
        'Чтобы включить режим отладки',
        'Чтобы зашифровать аргумент'
      ],
      correctIndex: 1,
      explanation: 'Разделитель `--` сообщает утилитам POSIX, что дальнейшие аргументы являются позиционными данными, а не опциями.',
      topicTags: ['argument-injection', 'secure-coding']
    },
    {
      id: 'q25_7',
      question: 'Как безопасно реализовать динамическую сортировку (ORDER BY) в SQL-запросе?',
      options: [
        'Подставлять строку из req.query напрямую в ORDER BY',
        'Сопоставить входной параметр со строгим белым списком допустимых имён столбцов',
        'Вырезать пробелы с помощью trim()',
        'Передавать имя столбца в Base64'
      ],
      correctIndex: 1,
      explanation: 'Плейсхолдеры ($1/?) работают для значений, а идентификаторы столбцов безопасно подставляются только через allowlist-маппинг.',
      topicTags: ['sqli', 'order-by', 'cwe-89']
    },
    {
      id: 'q25_8',
      question: 'Какую угрозу несёт возврат поля err.stack и текста SQL-запроса в HTTP 500 ответе API?',
      options: [
        'Снижение скорости рендера CSS',
        'Утечку внутренней архитектуры, версий библиотек, путей файловой системы и структуры БД (CWE-209)',
        'Автоматическое удаление базы данных',
        'Блокировку CORS-заголовков'
      ],
      correctIndex: 1,
      explanation: 'Клиенту достаточно нейтрального сообщения и идентификатора корреляции (requestId); детали должны оставаться в защищённых логах.',
      topicTags: ['error-handling', 'cwe-209', 'api-security']
    },
    {
      id: 'q25_9',
      question: 'В чём принципиальная разница между SAST и DAST?',
      options: [
        'SAST анализирует исходный код без запуска (White-box), а DAST тестирует работающее приложение снаружи (Black-box)',
        'SAST работает только для Python, а DAST — только для Java',
        'DAST ищет уязвимости до написания кода',
        'SAST заменяет брандмауэр WAF на проде'
      ],
      correctIndex: 0,
      explanation: 'Инструменты дополняют друг друга: SAST находит баги рано в коде, а DAST проверяет реальную конфигурацию и рантайм.',
      topicTags: ['sast', 'dast', 'appsec']
    },
    {
      id: 'q25_10',
      question: 'Какую задачу решает SCA (Software Composition Analysis) и файл SBOM?',
      options: [
        'Проверяет стиль форматирования кода',
        'Инвентаризирует сторонние библиотеки и выявляет известные уязвимости (CVE) и лицензионные риски в зависимостях',
        'Шифрует трафик между микросервисами',
        'Оптимизирует SQL-индексы в PostgreSQL'
      ],
      correctIndex: 1,
      explanation: 'SCA отслеживает прямые и транзитивные зависимости, а SBOM фиксирует точный перечень компонентов релиза.',
      topicTags: ['sca', 'sbom', 'supply-chain']
    },
    {
      id: 'q25_11',
      question: 'Что такое ReDoS (Regular Expression Denial of Service)?',
      options: [
        'Атака на DNS-серверы через переполнение кэша',
        'Катастрофический откат (backtracking) сложного регулярного выражения на специально подобранной строке, вешающий CPU/поток',
        'Повторная отправка платёжного запроса',
        'Отказ в обслуживании из-за истечения TLS-сертификата'
      ],
      correctIndex: 1,
      explanation: 'Вложенные квантификаторы вроде `(a+)+` вызывают экспоненциальный рост времени матчинга и блокируют однопоточный Node.js.',
      topicTags: ['redos', 'dos', 'secure-coding']
    },
    {
      id: 'q25_12',
      question: 'Почему в React опасна прямая передача пользовательского текста в dangerouslySetInnerHTML?',
      options: [
        'Она замедляет сборку Vite',
        'Она обходит встроенное экранирование JSX и позволяет внедрить произвольный HTML/JS (XSS)',
        'Она удаляет все CSS-классы на странице',
        'Она не работает в TypeScript 5+'
      ],
      correctIndex: 1,
      explanation: 'Если форматированный HTML не нужен, используйте обычный текстовый рендер JSX; иначе обязательна строгая санитизация (DOMPurify).',
      topicTags: ['xss', 'react', 'cwe-79']
    },
    {
      id: 'q25_13',
      question: 'Как правильно внедрять блокирующий SAST в крупный существующий проект?',
      options: [
        'Сразу заблокировать все коммиты из-за сотен старых предупреждений',
        'Включить дифференциальную проверку новых строк в PR с блокировкой точных High/Critical, а легаси разбирать по SLA',
        'Запускать SAST раз в год вручную перед аудитом',
        'Игнорировать все предупреждения уровня High'
      ],
      correctIndex: 1,
      explanation: 'Diff-aware подход останавливает регрессии без остановки разработки и сохраняет доверие инженеров к AppSec.',
      topicTags: ['sast', 'devsecops', 'shift-left']
    },
    {
      id: 'q25_14',
      question: 'Что нужно делать с полями password, token и Authorization при записи HTTP-логов?',
      options: [
        'Сохранять в открытом виде для удобства отладки',
        'Маскировать (redact) или полностью исключать из логов до записи',
        'Кодировать в Base64 перед записью в лог',
        'Записывать их в заголовки ответа клиенту'
      ],
      correctIndex: 1,
      explanation: 'Секреты в логах часто утекают через агрегаторы логов и отчёты об ошибках; их необходимо вырезать на уровне логгера.',
      topicTags: ['logging', 'pii', 'owasp-asvs']
    },
    {
      id: 'q25_15',
      question: 'Зачем при триаже CVE из SCA-сканера оценивать достижимость (reachability) уязвимой функции?',
      options: [
        'Чтобы никогда не обновлять библиотеки',
        'Чтобы в первую очередь срочно патчить уязвимости, реально вызываемые из кода сервиса, и точно расставлять приоритеты SLA',
        'Чтобы уменьшить размер файла package.json',
        'Чтобы отключить все автотесты'
      ],
      correctIndex: 1,
      explanation: 'Анализ достижимости помогает отделить немедленно эксплуатируемые CVE от фонового шума и сфокусировать команду на главном риске.',
      topicTags: ['sca', 'vulnerability-management', 'appsec']
    }
  ]
};
