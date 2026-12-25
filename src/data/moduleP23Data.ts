import type { CurriculumModule } from '../types';

export const MODULE_P23_DATA: CurriculumModule = {
  moduleId: 'mod_p23',
  moduleNumber: 26,
  moduleCode: 'P23',
  sectorId: 5,
  track: 'purple',
  shortTitle: 'DevSecOps & Cloud',
  title: 'Модуль P23: DevSecOps: Docker, Kubernetes, CI/CD Supply Chain и Cloud IAM',
  subtitle: 'Безопасность GitHub Actions, Trivy/SBOM, K8s RBAC/Pod Security и Cloud IAM/S3',
  estimatedMinutes: 35,
  examXp: 600,
  lessons: [
    {
      lessonId: 'les_p23_1',
      title: 'Урок 1: Безопасность CI/CD, GitHub Actions и Supply Chain (SLSA)',
      screens: [
        {
          screenId: 'p23_1_1',
          title: 'Цепочка поставок ПО и фреймворк SLSA',
          content:
            'Компрометация CI/CD-пайплайна позволяет атакующему внедрить вредоносный код сразу в подписанный релиз. Фреймворк SLSA (Supply-chain Levels for Software Artifacts) задаёт уровни защиты сборки: воспроизводимость, криптографическая провенанс-подпись и минимальные права раннера.',
          bullets: [
            'Задавайте минимальные права `GITHUB_TOKEN`: `permissions: { contents: read }` на уровне workflow и расширяйте точечно на job.',
            'Фиксируйте сторонние Actions по полному commit SHA (`actions/checkout@<40-char-sha>`), а не по изменяемому тегу `@main` или `@v4`.',
            'Избегайте триггера `pull_request_target` с чекаутом недоверенного кода форка — он получает доступ к секретам репозитория.'
          ]
        },
        {
          screenId: 'p23_1_2',
          title: 'Инъекция скриптов в CI/CD и краткоживущие токены OIDC',
          content:
            'Прямая подстановка недоверенных полей (`github.event.pull_request.title`, `head_ref`) внутрь шага `run:` в GitHub Actions приводит к Script Injection в раннере. Для деплоя в облако вместо статических ключей используйте OIDC-федерацию.',
          bullets: [
            'Передавайте динамические значения через блок `env:` и обращайтесь к ним как к кавыченным переменным оболочки `"$PR_TITLE"`.',
            'OIDC (OpenID Connect) выдаёт временный токен облака только конкретной ветке/окружению без хранения долгосрочных секретов в GitHub.',
            'Защищайте production-ветки правилами Branch Protection, обязательным code review и подписанными коммитами.'
          ],
          callout: 'OWASP CI/CD Security Top 10: минимальные права токенов, пиннинг по SHA и защита от Script Injection.'
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Схема CI/CD пайплайна: PR -> Pinned Action (@sha) + permissions: read -> OIDC Token -> Cloud Deploy без статических ключей.',
        voiceoverText:
          'Пайплайн CI/CD — критическая цель для атак на цепочку поставок. Ограничивайте permissions токена, фиксируйте Actions по commit SHA и не подставляйте заголовки PR напрямую в run.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Аудит безопасности GitHub Actions workflow',
        cases: [
          {
            caseId: 'p23_case_1',
            title: 'Избыточные права GITHUB_TOKEN и незафиксированный Action',
            briefing:
              'В workflow тестирования PR выданы избыточные права и подключён внешний Action по плавающей ветке. Найдите опасную строку прав и выберите безопасный патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: '.github/workflows/ci.yml',
            standardRef: 'OWASP CI/CD-SEC-2 / SLSA',
            lines: [
              'name: CI Tests',
              'on: [pull_request]',
              'permissions: write-all',
              'jobs:',
              '  test:',
              '    runs-on: ubuntu-latest',
              '    steps:',
              '      - uses: actions/checkout@v4',
              '      - run: npm ci && npm test'
            ],
            vulnerableLineIndex: 2,
            vulnerabilityHint: 'Какие права получает GITHUB_TOKEN для обычного запуска юнит-тестов?',
            patches: [
              {
                patchId: 'p23_c1_p1',
                label: 'Ограничить permissions до contents: read и зафиксировать actions/checkout по полному commit SHA',
                codeDiff:
                  'permissions:\n  contents: read\n# uses: actions/checkout@<40-char-commit-sha>',
                isSecure: true,
                responsePreview: 'Токен имеет только право чтения репозитория; защита от подмены тега Action активна.',
                explanation:
                  'Принцип наименьших привилегий для GITHUB_TOKEN не позволяет скомпрометированному шагу запушить код или изменить релизы.'
              },
              {
                patchId: 'p23_c1_p2',
                label: 'Поменять runs-on на ubuntu-22.04, оставив permissions: write-all',
                codeDiff: 'runs-on: ubuntu-22.04',
                isSecure: false,
                responsePreview: 'GITHUB_TOKEN по-прежнему имеет права записи во все разделы репозитория.',
                explanation: 'Версия образа раннера не ограничивает полномочия выданного токена.'
              },
              {
                patchId: 'p23_c1_p3',
                label: 'Заменить npm ci на npm install',
                codeDiff: '- run: npm install && npm test',
                isSecure: false,
                responsePreview: 'Избыточные права токена остались, а детерминизм lock-файла потерян.',
                explanation: 'npm ci предпочтительнее для воспроизводимой сборки, но главное — урезать permissions.'
              }
            ]
          },
          {
            caseId: 'p23_case_2',
            title: 'Script Injection через заголовок Pull Request в шаге run',
            briefing:
              'Workflow логирует заголовок PR в shell-команде. Найдите строку с уязвимостью Script Injection и выберите безопасную передачу данных.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: '.github/workflows/pr-label.yml',
            standardRef: 'OWASP CI/CD-SEC-4 / CWE-78',
            lines: [
              'name: Check PR Title',
              'on: [pull_request]',
              'permissions: { contents: read }',
              'jobs:',
              '  lint-title:',
              '    runs-on: ubuntu-latest',
              '    steps:',
              '      - run: echo "Checking PR: ${{ github.event.pull_request.title }}"'
            ],
            vulnerableLineIndex: 7,
            vulnerabilityHint: 'Что произойдёт, если в заголовке PR окажутся кавычки и подстановка команды?',
            patches: [
              {
                patchId: 'p23_c2_p1',
                label: 'Передать значение через блок env: PR_TITLE и использовать "$PR_TITLE" в run',
                codeDiff:
                  '- env:\n    PR_TITLE: ${{ github.event.pull_request.title }}\n  run: printf "%s\\n" "$PR_TITLE"',
                isSecure: true,
                responsePreview: 'Значение передаётся как переменная окружения и не интерпретируется парсером shell.',
                explanation:
                  'Промежуточная переменная env предотвращает подстановку выражений GitHub прямо в текст исполняемого shell-скрипта.'
              },
              {
                patchId: 'p23_c2_p2',
                label: 'Заменить двойные кавычки вокруг выражения на одинарные',
                codeDiff: "- run: echo 'Checking PR: ${{ github.event.pull_request.title }}'",
                isSecure: false,
                responsePreview: 'Одинарная кавычка в заголовке PR всё равно закрывает строку и ломает команду.',
                explanation: 'Выражения ${{ ... }} подставляются до запуска оболочки, поэтому кавычки не защищают.'
              },
              {
                patchId: 'p23_c2_p3',
                label: 'Переключить триггер на pull_request_target',
                codeDiff: 'on: [pull_request_target]',
                isSecure: false,
                responsePreview: 'Риск вырос: инъекция теперь выполняется с доступом к секретам базового репозитория.',
                explanation: 'pull_request_target расширяет привилегии раннера для внешних форков.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_p23_2',
      title: 'Урок 2: Сканирование контейнеров (Trivy/SBOM) и подпись образов',
      screens: [
        {
          screenId: 'p23_2_1',
          title: 'Защита жизненного цикла Docker-образа',
          content:
            'Уязвимости в контейнерной инфраструктуре чаще всего попадают туда через тяжёлые базовые образы с десятками лишних пакетов и старыми CVE. Автоматическое сканирование перед публикацией в registry отсекает критические риски.',
          bullets: [
            'Используйте multi-stage builds и минимальные образы (`distroless`, `alpine`, `chainguard`) без компиляторов и лишних утилит.',
            'Сканируйте собранный образ в CI утилитой Trivy или Grype с флагом `--exit-code 1` для блокировки CRITICAL/HIGH CVE.',
            'Генерируйте SBOM (CycloneDX) для каждого образа и подписывайте артефакты (например, Sigstore Cosign).'
          ]
        },
        {
          screenId: 'p23_2_2',
          title: 'Политики допуска (Admission Control)',
          content:
            'Даже если разработчик забудет прогнать сканер локально, кластер Kubernetes должен проверять подпись и политику образа при деплое через Admission Controller (Kyverno или OPA Gatekeeper).',
          bullets: [
            'Запрещайте деплой образов по изменяемому тегу `:latest` — только по неизменяемому `@sha256:...` digest.',
            'Отклоняйте манифесты без `readOnlyRootFilesystem: true` и с запуском от root.',
            'Храните базовые образы в приватном проверенном registry (Golden Images).'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 35,
        visualDescription:
          'Конвейер контейнера: Multi-stage Dockerfile -> Trivy scan (--exit-code 1) -> CycloneDX SBOM -> Cosign sign -> Registry.',
        voiceoverText:
          'Собирайте минимальные образы, сканируйте их через Trivy в CI и выпускайте SBOM для прозрачного контроля зависимостей.'
      },
      interactive: {
        type: 'cli_builder',
        title: 'Практика DevSecOps: Trivy и генерация SBOM в CI',
        rounds: [
          {
            roundId: 'p23_cli_1',
            title: 'Блокирующее сканирование Docker-образа в CI',
            scenario:
              'Настройте команду Trivy для сканирования образа `registry.corp.example/api:1.4.2`, чтобы пайплайн падал с кодом `1` при наличии `HIGH,CRITICAL` уязвимостей и пропускал неисправленные CVE (`--ignore-unfixed`).',
            affinityTag: 'blue',
            terminalContext:
              '[CI] Docker build complete: registry.corp.example/api:1.4.2\n[POLICY] Fail build on fixable HIGH/CRITICAL vulnerabilities.',
            targetCommand:
              'trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 registry.corp.example/api:1.4.2',
            acceptedVariants: [
              'trivy image --exit-code 1 --severity HIGH,CRITICAL --ignore-unfixed registry.corp.example/api:1.4.2',
              'trivy image --ignore-unfixed --severity HIGH,CRITICAL --exit-code 1 registry.corp.example/api:1.4.2'
            ],
            tokensPool: [
              'trivy',
              'image',
              '--severity HIGH,CRITICAL',
              '--ignore-unfixed',
              '--exit-code 1',
              '--exit-code 0',
              '--skip-db-update',
              'registry.corp.example/api:1.4.2'
            ],
            successOutput:
              'registry.corp.example/api:1.4.2 (alpine 3.20)\nTotal: 0 (HIGH: 0, CRITICAL: 0)\n[+] Security gate PASSED.',
            explanation:
              'Связка `--severity HIGH,CRITICAL --ignore-unfixed --exit-code 1` реализует точный security gate без ложных падений на уязвимостях без патча.'
          },
          {
            roundId: 'p23_cli_2',
            title: 'Выпуск SBOM в формате CycloneDX для аудита поставок',
            scenario:
              'Сформируйте команду Trivy для генерации файла SBOM `sbom.json` в формате `cyclonedx` из образа `registry.corp.example/api:1.4.2`.',
            affinityTag: 'blue',
            terminalContext:
              '[CI] Release artifact verified. Export CycloneDX SBOM to sbom.json for compliance archive.',
            targetCommand:
              'trivy image --format cyclonedx --output sbom.json registry.corp.example/api:1.4.2',
            acceptedVariants: [
              'trivy image -f cyclonedx -o sbom.json registry.corp.example/api:1.4.2',
              'trivy image --output sbom.json --format cyclonedx registry.corp.example/api:1.4.2'
            ],
            tokensPool: [
              'trivy',
              'image',
              '--format cyclonedx',
              '--output sbom.json',
              '--format table',
              '--rm',
              'registry.corp.example/api:1.4.2'
            ],
            successOutput:
              '[+] SBOM generated: sbom.json (format: CycloneDX 1.5, components: 42).',
            explanation:
              'SBOM в стандарте CycloneDX позволяет мгновенно проверить, какие образы затронуты при выходе новой критической CVE.'
          }
        ]
      }
    },
    {
      lessonId: 'les_p23_3',
      title: 'Урок 3: Безопасность Kubernetes: RBAC, Pod Security и NetworkPolicy',
      screens: [
        {
          screenId: 'p23_3_1',
          title: 'Принцип наименьших привилегий в Kubernetes RBAC',
          content:
            'RBAC (Role-Based Access Control) определяет, какие действия (`verbs`) субъект может выполнять над ресурсами кластера. Выдача wildcard-прав (`"*"`) или права чтения `secrets` на уровне всего кластера (`ClusterRole`) превращает компрометацию одного пода в захват всего кластера.',
          bullets: [
            'Предпочитайте `Role` (внутри одного namespace) вместо `ClusterRole` везде, где это возможно.',
            'Отключайте `automountServiceAccountToken: false` для подов, которым не нужен доступ к Kubernetes API.',
            'Регулярно аудируйте биндинги к `cluster-admin` и права на `pods/exec`, `secrets` и `impersonate`.'
          ]
        },
        {
          screenId: 'p23_3_2',
          title: 'Pod Security Standards и NetworkPolicy',
          content:
            'По умолчанию в Kubernetes все поды могут общаться со всеми подами по сети, а контейнер без `securityContext` может получить избыточные Linux Capabilities. Профиль Pod Security `restricted` и `NetworkPolicy` (Default Deny) закрывают латеральное перемещение.',
          bullets: [
            'Запрещайте `hostNetwork: true`, `hostPID: true`, `hostPath` и `privileged: true` в рабочих подах.',
            'Задавайте `runAsNonRoot: true`, `allowPrivilegeEscalation: false` и `capabilities: { drop: ["ALL"] }`.',
            'Вводите Default-Deny `NetworkPolicy` в каждом namespace и открывайте только явно нужные порты между сервисами.'
          ],
          callout: 'CIS Kubernetes Benchmark: минимизируйте RBAC, изолируйте поды профилем Restricted и сегментируйте сеть.'
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Схема кластера Kubernetes: Namespace с Default-Deny NetworkPolicy, Restricted Pod securityContext и узкой Role без доступа к secrets.',
        voiceoverText:
          'В Kubernetes главные риски — широкие права RBAC, привилегированные поды и плоская сеть. Ограничивайте Role рамками namespace и применяйте профиль Pod Security Restricted.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Аудит манифестов Kubernetes (RBAC и Pod Security)',
        cases: [
          {
            caseId: 'p23_case_3',
            title: 'Избыточная ClusterRole для сервисного аккаунта мониторинга',
            briefing:
              'Агенту сбора метрик выдали ClusterRole с wildcard-правами на секреты. Найдите опасную строку и выберите корректное ограничение.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'metrics-rbac.yaml',
            standardRef: 'CIS Kubernetes Benchmark 5.1',
            lines: [
              'apiVersion: rbac.authorization.k8s.io/v1',
              'kind: ClusterRole',
              'metadata:',
              '  name: metrics-reader',
              'rules:',
              '  - apiGroups: [""]',
              '    resources: ["pods", "nodes", "secrets"]',
              '    verbs: ["get", "list", "watch", "create", "delete"]'
            ],
            vulnerableLineIndex: 6,
            vulnerabilityHint: 'Нужен ли доступ к ресурсу secrets и права на изменение для чтения метрик?',
            patches: [
              {
                patchId: 'p23_c3_p1',
                label: 'Убрать secrets из resources и оставить только read-only verbs ["get", "list", "watch"]',
                codeDiff: 'resources: ["pods", "nodes"]\nverbs: ["get", "list", "watch"]',
                isSecure: true,
                responsePreview: 'Агент читает только метаданные подов и узлов без доступа к секретам и модификации.',
                explanation:
                  'Исключение secrets и прав записи устраняет эскалацию привилегий при компрометации агента.'
              },
              {
                patchId: 'p23_c3_p2',
                label: 'Заменить список verbs на ["*"] для упрощения YAML',
                codeDiff: 'verbs: ["*"]',
                isSecure: false,
                responsePreview: 'Права стали ещё шире — полный контроль над перечисленными ресурсами.',
                explanation: 'Wildcard в RBAC нарушает принцип наименьших привилегий.'
              },
              {
                patchId: 'p23_c3_p3',
                label: 'Переименовать ClusterRole в internal-metrics',
                codeDiff: 'name: internal-metrics',
                isSecure: false,
                responsePreview: 'Изменение имени не влияет на выданные права доступа.',
                explanation: 'Необходимо урезать сами ресурсы и глаголы в rules.'
              }
            ]
          },
          {
            caseId: 'p23_case_4',
            title: 'Под с общим пространством процессов хоста (hostPID)',
            briefing:
              'Манифест веб-приложения включает доступ к пространству PID хостового узла. Найдите опасную настройку и выберите безопасный патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'webapp-pod.yaml',
            standardRef: 'Kubernetes Pod Security Restricted',
            lines: [
              'apiVersion: v1',
              'kind: Pod',
              'metadata:',
              '  name: billing-web',
              'spec:',
              '  hostPID: true',
              '  automountServiceAccountToken: false',
              '  containers:',
              '    - name: web',
              '      image: registry.corp.example/web@sha256:9f86d081884c'
            ],
            vulnerableLineIndex: 5,
            vulnerabilityHint: 'Какая директива ломает изоляцию процессов контейнера от хостового узла?',
            patches: [
              {
                patchId: 'p23_c4_p1',
                label: 'Удалить hostPID: true и добавить securityContext (runAsNonRoot: true, allowPrivilegeEscalation: false, drop ALL)',
                codeDiff:
                  'hostPID: false\nsecurityContext:\n  runAsNonRoot: true\n  allowPrivilegeEscalation: false\n  capabilities: { drop: ["ALL"] }',
                isSecure: true,
                responsePreview: 'Под изолирован от процессов хоста и соответствует профилю Pod Security Restricted.',
                explanation:
                  'Отключение hostPID и строгий securityContext блокируют просмотр процессов узла и попытки побега из контейнера.'
              },
              {
                patchId: 'p23_c4_p2',
                label: 'Включить automountServiceAccountToken: true',
                codeDiff: 'automountServiceAccountToken: true',
                isSecure: false,
                responsePreview: 'hostPID остался, а внутри пода ещё и появился токен API.',
                explanation: 'Автомонтирование токена расширяет поверхность атаки.'
              },
              {
                patchId: 'p23_c4_p3',
                label: 'Заменить digest образа на тег :latest',
                codeDiff: 'image: registry.corp.example/web:latest',
                isSecure: false,
                responsePreview: 'Изоляция хоста не восстановлена, а воспроизводимость образа потеряна.',
                explanation: 'Тег :latest нарушает неизменяемость развёртывания.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_p23_4',
      title: 'Урок 4: Cloud IAM, политика наименьших привилегий и защита S3',
      screens: [
        {
          screenId: 'p23_4_1',
          title: 'Опасность Wildcard в Cloud IAM',
          content:
            'В облачных платформах (AWS, GCP, Azure, Yandex Cloud) идентичность стала новым сетевым периметром. Политики IAM с `"Action": "*"` и `"Resource": "*"` означают полный административный контроль над облаком при утечке единственного ключа.',
          bullets: [
            'Ограничивайте каждое правило конкретным действием (`s3:GetObject`), конкретным ресурсом (ARN бакета) и условиями (`Condition` по IP/VPC/MFA).',
            'Используйте краткоживущие роли (IAM Roles / Service Accounts) вместо статических Access Key.',
            'Защищайте корневой аккаунт облака аппаратным MFA и не используйте его для повседневной работы.'
          ]
        },
        {
          screenId: 'p23_4_2',
          title: 'Защита объектных хранилищ (S3) и аудит CloudTrail',
          content:
            'Публично открытые S3-бакеты с резервными копиями и логами — одна из самых частых причин утечек данных. Защита строится на многоуровневом запрете публичного доступа, шифровании и непрерывном аудите.',
          bullets: [
            'Включайте `Block Public Access` на уровне всего облачного аккаунта и каждого бакета с приватными данными.',
            'Включайте шифрование на стороне сервера (SSE-KMS) и требование передачи только по HTTPS (`aws:SecureTransport: true`).',
            'Отправляйте события CloudTrail / Cloud Audit Logs в отдельный защищённый аккаунт безопасности (Log Archive).'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 40,
        visualDescription:
          'Сравнение опасной IAM Policy (Action: *, Resource: *) с точечной политикой (s3:GetObject на конкретный ARN + Condition SecureTransport).',
        voiceoverText:
          'В облаке идентичность заменяет периметр. Избегайте wildcard в IAM, блокируйте публичный доступ к S3 на уровне аккаунта и отправляйте аудит-логи в изолированный архив.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Аудит политик Cloud IAM и S3 Bucket Policy',
        cases: [
          {
            caseId: 'p23_case_5',
            title: 'Wildcard-права в политике IAM для воркера отчётов',
            briefing:
              'Воркеру нужно лишь загружать PDF-отчёты в один бакет `corp-reports-prod`. Найдите строку с критическим расширением прав и выберите точечный патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'reports-worker-iam.json',
            standardRef: 'CIS Cloud Foundations / Least Privilege',
            lines: [
              '{',
              '  "Version": "2012-10-17",',
              '  "Statement": [{',
              '    "Effect": "Allow",',
              '    "Action": "*",',
              '    "Resource": "*"',
              '  }]',
              '}'
            ],
            vulnerableLineIndex: 4,
            vulnerabilityHint: 'Какие действия и ресурсы разрешены воркеру отчётов?',
            patches: [
              {
                patchId: 'p23_c5_p1',
                label: 'Ограничить Action до ["s3:PutObject"] и Resource до "arn:aws:s3:::corp-reports-prod/reports/*"',
                codeDiff:
                  '"Action": ["s3:PutObject"], "Resource": "arn:aws:s3:::corp-reports-prod/reports/*"',
                isSecure: true,
                responsePreview: 'Воркер может только загружать файлы в выделенный префикс конкретного бакета.',
                explanation:
                  'Точечный ARN и единственное действие s3:PutObject минимизируют радиус поражения при компрометации воркера.'
              },
              {
                patchId: 'p23_c5_p2',
                label: 'Ограничить Action до "s3:*", но оставить Resource: "*"',
                codeDiff: '"Action": "s3:*", "Resource": "*"',
                isSecure: false,
                responsePreview: 'Воркер всё ещё может читать и удалять все бакеты в облачном аккаунте.',
                explanation: 'Необходимо ограничивать и набор действий, и конкретный целевой бакет.'
              },
              {
                patchId: 'p23_c5_p3',
                label: 'Добавить второй Statement с таким же Effect: Allow',
                codeDiff: '"Effect": "Allow", "Action": "s3:PutObject"',
                isSecure: false,
                responsePreview: 'Первый Statement с Action: * продолжает давать полные права администратора.',
                explanation: 'В IAM разрешения суммируются; нужно заменить исходный wildcard-блок.'
              }
            ]
          },
          {
            caseId: 'p23_case_6',
            title: 'Публичный доступ на чтение ко всему бакету резервных копий S3',
            briefing:
              'В политике бакета `corp-db-backups` обнаружено правило, открывающее доступ всему интернету. Найдите опасную строку и закройте утечку.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'backups-bucket-policy.json',
            standardRef: 'CIS AWS S3 / CWE-284',
            lines: [
              '{',
              '  "Version": "2012-10-17",',
              '  "Statement": [{',
              '    "Sid": "ReadBackups",',
              '    "Effect": "Allow",',
              '    "Principal": "*",',
              '    "Action": "s3:GetObject",',
              '    "Resource": "arn:aws:s3:::corp-db-backups/*"',
              '  }]',
              '}'
            ],
            vulnerableLineIndex: 5,
            vulnerabilityHint: 'Кому именно разрешено чтение резервных копий БД?',
            patches: [
              {
                patchId: 'p23_c6_p1',
                label: 'Заменить Principal на ARN роли резервного копирования, включить Block Public Access и требовать aws:SecureTransport',
                codeDiff:
                  '"Principal": { "AWS": "arn:aws:iam::123456789012:role/backup-restore-role" }, "Condition": { "Bool": { "aws:SecureTransport": "true" } }',
                isSecure: true,
                responsePreview: 'Доступ ограничен выделенной IAM-ролью только по HTTPS; публичный доступ заблокирован.',
                explanation:
                  'Замена Principal: "*" на конкретную роль и включение Block Public Access полностью закрывают публичную утечку бэкапов.'
              },
              {
                patchId: 'p23_c6_p2',
                label: 'Добавить действие s3:ListBucket при том же Principal: "*"',
                codeDiff: '"Action": ["s3:GetObject", "s3:ListBucket"]',
                isSecure: false,
                responsePreview: 'Теперь любой пользователь в интернете ещё и видит полный список файлов бэкапа.',
                explanation: 'Расширение действий при Principal: "*" усугубляет утечку.'
              },
              {
                patchId: 'p23_c6_p3',
                label: 'Переименовать Sid в PrivateReadBackups',
                codeDiff: '"Sid": "PrivateReadBackups"',
                isSecure: false,
                responsePreview: 'Sid — это лишь текстовая метка, политика по-прежнему публична.',
                explanation: 'Необходимо изменить Principal и настройки публичного доступа бакета.'
              }
            ]
          }
        ]
      }
    }
  ],
  quiz: [
    {
      id: 'q26_1',
      question: 'Зачем в GitHub Actions фиксировать сторонние Actions по полному 40-символьному commit SHA вместо тега @v4?',
      options: [
        'Теги не работают на раннерах Linux',
        'Теги и ветки изменяемы: при компрометации репозитория Action злоумышленник может подменить код под тем же тегом',
        'Commit SHA ускоряет клонирование в 10 раз',
        'Это автоматически шифрует все секреты в логах'
      ],
      correctIndex: 1,
      explanation: 'Фиксация по commit SHA гарантирует неизменяемость исполняемого кода Action и защищает цепочку поставок.',
      topicTags: ['cicd', 'supply-chain', 'github-actions']
    },
    {
      id: 'q26_2',
      question: 'Какую настройку permissions рекомендуется задавать по умолчанию для GITHUB_TOKEN в workflow запуска тестов?',
      options: [
        'permissions: write-all',
        'permissions: { contents: read }',
        'permissions: { admin: write }',
        'Не задавать permissions, чтобы оставить полные права'
      ],
      correctIndex: 1,
      explanation: 'Минимальные права только на чтение кода (contents: read) ограничивают ущерб при компрометации шага CI.',
      topicTags: ['cicd', 'least-privilege', 'github-actions']
    },
    {
      id: 'q26_3',
      question: 'Как правильно защитить шаг run: в GitHub Actions от Script Injection при работе с заголовком Pull Request?',
      options: [
        'Обернуть ${{ github.event.pull_request.title }} в одинарные кавычки',
        'Передать значение через блок env: и обращаться к переменной оболочки в двойных кавычках "$PR_TITLE"',
        'Использовать триггер pull_request_target',
        'Запускать workflow только по пятницам'
      ],
      correctIndex: 1,
      explanation: 'Передача через env отделяет недоверенные данные от текста исполняемого скрипта оболочки.',
      topicTags: ['cicd', 'script-injection', 'cwe-78']
    },
    {
      id: 'q26_4',
      question: 'В чём главное преимущество OIDC-федерации при деплое из CI/CD в облако?',
      options: [
        'Позволяет хранить статический Access Key прямо в README',
        'Выдаёт краткоживущие временные токены конкретному workflow/ветке без хранения долгосрочных секретов в CI',
        'Отключает TLS между CI и облаком',
        'Даёт права администратора всем разработчикам'
      ],
      correctIndex: 1,
      explanation: 'OIDC устраняет риск утечки постоянных облачных ключей из настроек CI.',
      topicTags: ['oidc', 'cloud-iam', 'cicd']
    },
    {
      id: 'q26_5',
      question: 'Для чего в команде trivy image используют связку флагов --severity HIGH,CRITICAL --exit-code 1?',
      options: [
        'Чтобы проигнорировать все критические уязвимости',
        'Чтобы завершить шаг CI с ошибкой и заблокировать релиз при обнаружении критичных и высоких CVE в образе',
        'Чтобы автоматически удалить Docker-демон',
        'Чтобы скрыть отчёт из консоли'
      ],
      correctIndex: 1,
      explanation: 'Код выхода 1 превращает сканирование в реальный security gate в конвейере сборки.',
      topicTags: ['trivy', 'docker', 'devsecops']
    },
    {
      id: 'q26_6',
      question: 'Почему в Kubernetes предпочтительно указывать образы по digest (@sha256:...) вместо тега :latest?',
      options: [
        'Тег :latest запрещён протоколом HTTP',
        'Digest криптографически фиксирует точное содержимое образа, исключая незаметную подмену при перезапуске пода',
        'Образ по digest занимает меньше места на диске',
        'Digest автоматически исправляет уязвимости внутри контейнера'
      ],
      correctIndex: 1,
      explanation: 'Неизменяемый digest гарантирует, что в проде запущен именно тот образ, который прошёл сканирование и подпись.',
      topicTags: ['kubernetes', 'supply-chain', 'docker']
    },
    {
      id: 'q26_7',
      question: 'Какой риск создаёт выдача прав verbs: ["get", "list"] на ресурс secrets в ClusterRole для обычного приложения?',
      options: [
        'Повышает расход CPU на kube-scheduler',
        'При компрометации пода злоумышленник сможет прочитать секреты и токены всех namespace кластера',
        'Запрещает поду выходить в интернет',
        'Никакого риска, если используется HTTPS'
      ],
      correctIndex: 1,
      explanation: 'Чтение всех secrets в кластере практически эквивалентно эскалации до cluster-admin.',
      topicTags: ['kubernetes', 'rbac', 'least-privilege']
    },
    {
      id: 'q26_8',
      question: 'Зачем в спецификации Pod указывать automountServiceAccountToken: false, если приложению не нужен Kubernetes API?',
      options: [
        'Чтобы сэкономить оперативную память узла',
        'Чтобы внутри контейнера не монтировался JWT-токен сервисного аккаунта, который атакующий мог бы использовать для разведки кластера',
        'Чтобы отключить DNS внутри кластера',
        'Чтобы разрешить запуск от root'
      ],
      correctIndex: 1,
      explanation: 'Отсутствие смонтированного токена убирает прямой путь к Kubernetes API при компрометации приложения.',
      topicTags: ['kubernetes', 'pod-security', 'hardening']
    },
    {
      id: 'q26_9',
      question: 'Чем опасна директива hostPID: true в манифесте рабочего пода Kubernetes?',
      options: [
        'Она отключает логирование контейнера',
        'Контейнер получает доступ к пространству процессов хостового узла, что упрощает разведку и побег из контейнера',
        'Она запрещает горизонтальное масштабирование',
        'Она замедляет работу NetworkPolicy'
      ],
      correctIndex: 1,
      explanation: 'Профиль Pod Security Restricted строго запрещает hostPID, hostIPC и hostNetwork.',
      topicTags: ['kubernetes', 'pod-security', 'container-escape']
    },
    {
      id: 'q26_10',
      question: 'Какую задачу решает Default-Deny NetworkPolicy в namespace Kubernetes?',
      options: [
        'Шифрует диски узлов',
        'Запрещает весь неавторизованный сетевой трафик между подами по умолчанию, оставляя только явно разрешённые потоки',
        'Блокирует установку пакетов через apt',
        'Заменяет аутентификацию пользователей в API'
      ],
      correctIndex: 1,
      explanation: 'Сетевая сегментация Default Deny ограничивает боковое перемещение (lateral movement) внутри кластера.',
      topicTags: ['kubernetes', 'network-policy', 'zero-trust']
    },
    {
      id: 'q26_11',
      question: 'Что делает Admission Controller (например, Kyverno или OPA Gatekeeper) в Kubernetes?',
      options: [
        'Собирает метрики CPU в Prometheus',
        'Перехватывает запросы к Kubernetes API и отклоняет манифесты, нарушающие политики безопасности (например, privileged или без подписи)',
        'Выполняет роль балансировщика L4',
        'Автоматически переписывает код на Go'
      ],
      correctIndex: 1,
      explanation: 'Policy-as-Code на уровне Admission Control гарантирует соблюдение стандартов безопасности даже при ручных деплоях.',
      topicTags: ['kubernetes', 'admission-control', 'devsecops']
    },
    {
      id: 'q26_12',
      question: 'Какой главный недостаток политики Cloud IAM с "Action": "*" и "Resource": "*"?',
      options: [
        'Она не проходит валидацию JSON',
        'Даёт неограниченные права администратора на все сервисы и ресурсы облака, нарушая принцип наименьших привилегий',
        'Она работает только 24 часа',
        'Она запрещает доступ к S3'
      ],
      correctIndex: 1,
      explanation: 'При компрометации такой роли или ключа атакующий получает полный контроль над всем облачным аккаунтом.',
      topicTags: ['cloud-iam', 'least-privilege', 'aws']
    },
    {
      id: 'q26_13',
      question: 'Что означает "Principal": "*" с "Effect": "Allow" и "Action": "s3:GetObject" в политике бакета S3?',
      options: [
        'Доступ разрешён только администраторам корпоративного аккаунта',
        'Любой анонимный пользователь в интернете может скачивать объекты из этого бакета (если не включён Block Public Access)',
        'Все объекты автоматически шифруются через KMS',
        'Доступ разрешён только из внутренней VPC'
      ],
      correctIndex: 1,
      explanation: 'Principal: "*" без строгих условий (Condition) открывает бакет на весь интернет.',
      topicTags: ['s3', 'cloud-security', 'cwe-284']
    },
    {
      id: 'q26_14',
      question: 'Зачем в политике S3 добавляют условие "aws:SecureTransport": "true" (или Deny при false)?',
      options: [
        'Чтобы ускорить загрузку больших архивов',
        'Чтобы принудительно требовать передачу всех запросов к бакету только по шифрованному HTTPS (TLS)',
        'Чтобы разрешить анонимный доступ',
        'Чтобы отключить версионирование объектов'
      ],
      correctIndex: 1,
      explanation: 'Условие SecureTransport блокирует любые попытки обратиться к объектам хранилища по открытому HTTP.',
      topicTags: ['s3', 'tls', 'cloud-security']
    },
    {
      id: 'q26_15',
      question: 'Куда рекомендуется отправлять аудит-логи облака (CloudTrail / Cloud Audit Logs) для защиты от сокрытия следов?',
      options: [
        'На локальный диск веб-сервера',
        'В отдельный изолированный аккаунт безопасности (Log Archive) с защитой от удаления и перезаписи (Object Lock / WORM)',
        'В публичный S3-бакет для быстрого доступа',
        'В комментарии к Pull Request'
      ],
      correctIndex: 1,
      explanation: 'Изолированный Log Archive с неизменяемым хранением не позволяет атакующему стереть следы даже при захвате рабочего аккаунта.',
      topicTags: ['cloudtrail', 'logging', 'cloud-security']
    }
  ]
};
