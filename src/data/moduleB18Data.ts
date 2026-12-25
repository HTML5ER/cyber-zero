import type { CurriculumModule } from '../types';

export const MODULE_B18_DATA: CurriculumModule = {
  moduleId: 'mod_b18',
  moduleNumber: 23,
  moduleCode: 'B18',
  shortTitle: 'CIS & Cloud Hardening',
  sectorId: 4,
  track: 'blue',
  title: 'Харденинг инфраструктуры (CIS, Zero Trust) и защита контейнеров',
  subtitle:
    'Практическое укрепление систем по CIS Benchmarks (Linux/SSH), архитектура Zero Trust (NIST SP 800-207), безопасность Dockerfile/runtime, Kubernetes Pod Security и принцип наименьших привилегий в Cloud IAM.',
  estimatedMinutes: 75,
  examXp: 550,
  completionMessage:
    'Модуль B18 освоен: вы умеете закрывать типовые мисконфигурации SSH, контейнеров Docker/Kubernetes и облачного IAM по стандартам CIS и Zero Trust.',
  externalLab: {
    platform: 'CyberDefenders',
    title: 'Cloud, Container & Linux Hardening Practice (CyberDefenders)',
    url: 'https://cyberdefenders.org/blueteam-ctf-challenges/',
    objective:
      'Изучите 1–2 бесплатных сценария по анализу мисконфигураций Linux/контейнеров и примените чек-лист CIS Benchmarks к учебному хосту.',
    isFree: true
  },
  lessons: [
    {
      lessonId: 'les_b18_1',
      title: '1. CIS Benchmarks и практический харденинг Linux / SSH',
      screens: [
        {
          screenId: 'b18_1_s1',
          title: 'Зачем нужны CIS Benchmarks',
          content:
            'CIS Benchmarks — открытые стандарты безопасной конфигурации для Linux, Windows, Docker, Kubernetes и облаков. Они сокращают поверхность атаки ещё до того, как атакующий доберётся до приложения.',
          bullets: [
            '**Уровень 1 (Level 1):** базовый практичный харденинг с минимальным влиянием на функциональность — обязательный минимум для любого продакшена.',
            '**Уровень 2 (Level 2):** усиленный профиль для критичных сред (Defense-in-Depth), требующий более строгих ограничений.',
            '**Автоматизация:** базовые проверки CIS регулярно прогоняют через OpenSCAP, Lynis или Ansible, чтобы не допускать дрейфа конфигурации.'
          ]
        },
        {
          screenId: 'b18_1_s2',
          title: 'Критичные директивы `/etc/ssh/sshd_config`',
          content:
            'SSH — главный канал администрирования Linux и цель №1 для автоматических сканеров и перебора паролей.',
          bullets: [
            '**`PermitRootLogin no`:** запрещает прямой вход под `root`; администраторы входят под именными УЗ и используют `sudo` с аудитом.',
            '**`PasswordAuthentication no` и `PubkeyAuthentication yes`:** перевод исключительно на SSH-ключи (Ed25519) закрывает перебор паролей.',
            '**Минимизация поверхности:** `MaxAuthTries 3`, `AllowUsers` / `AllowGroups`, отключение ненужного `AllowTcpForwarding no` и `X11Forwarding no`.'
          ],
          callout:
            'Перед перезапуском `sshd` всегда проверяйте синтаксис через `sshd -t` и держите открытую резервную сессию, чтобы не потерять доступ к серверу.'
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Сравнение дефолтного sshd_config и профиля CIS Level 1 с подсветкой PermitRootLogin, PasswordAuthentication и AllowGroups.',
        voiceoverText:
          'Харденинг по CIS Benchmarks закрывает десятки типовых векторов без покупки дорогих систем. В SSH достаточно запретить root-вход, отключить пароли и ограничить список групп.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Харденинг Linux SSH и sudoers по CIS',
        cases: [
          {
            caseId: 'b18_1_c1',
            title: 'Небезопасная конфигурация OpenSSH на боевом сервере',
            briefing:
              'Аудит CIS Level 1 выявил критическую настройку в `/etc/ssh/sshd_config`, разрешающую прямой вход root и перебор паролей. Найдите опасную строку и выберите корректный патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: '/etc/ssh/sshd_config',
            standardRef: 'CIS Ubuntu Linux Benchmark · 5.2',
            lines: [
              'Port 22',
              'Protocol 2',
              'PubkeyAuthentication yes',
              'PermitRootLogin yes',
              'PasswordAuthentication yes',
              'X11Forwarding no',
              'MaxAuthTries 3',
              'ClientAliveInterval 300'
            ],
            vulnerableLineIndex: 3,
            vulnerabilityHint:
              'В строках 4–5 разрешены `PermitRootLogin yes` и `PasswordAuthentication yes` — сервер открыт для прямого брутфорса учётной записи root по паролю.',
            patches: [
              {
                patchId: 'b18_1_c1_p1',
                label: 'Запретить PermitRootLogin и PasswordAuthentication, ограничив вход через AllowGroups',
                codeDiff:
                  'PermitRootLogin no\nPasswordAuthentication no\nAllowGroups ssh-admins',
                isSecure: true,
                responsePreview:
                  '[CIS CHECK] Direct root login disabled; key-only auth enforced for ssh-admins group.',
                explanation:
                  'Вход только по ключам для именных аккаунтов из `ssh-admins` и запрет прямого входа `root` — базовый стандарт CIS Level 1.'
              },
              {
                patchId: 'b18_1_c1_p2',
                label: 'Сменить Port 22 на Port 2222, оставив PermitRootLogin yes и пароли',
                codeDiff: 'Port 2222\nPermitRootLogin yes\nPasswordAuthentication yes',
                isSecure: false,
                responsePreview:
                  '[ALERT] Port scan finds 2222 in seconds; root password brute-force remains open.',
                explanation:
                  'Смена порта уменьшает лишь фоновый шум, но не является защитой аутентификации.'
              },
              {
                patchId: 'b18_1_c1_p3',
                label: 'Увеличить MaxAuthTries до 20',
                codeDiff: 'MaxAuthTries 20',
                isSecure: false,
                responsePreview:
                  '[ALERT] Raising MaxAuthTries accelerates password guessing per connection.',
                explanation:
                  'Увеличение числа попыток за одно соединение облегчает перебор паролей.'
              }
            ]
          },
          {
            caseId: 'b18_1_c2',
            title: 'Избыточные права NOPASSWD ALL в файле sudoers',
            briefing:
              'Сервисная учётная запись `deploy` должна только перезапускать службу `nginx`, но ей выдали полные права root без пароля. Найдите уязвимую строку и выберите патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: '/etc/sudoers.d/deploy',
            standardRef: 'CIS Linux · Least Privilege',
            lines: [
              '# Managed by ops team',
              'Defaults use_pty',
              'Defaults logfile="/var/log/sudo.log"',
              'deploy ALL=(ALL) NOPASSWD: ALL'
            ],
            vulnerableLineIndex: 3,
            vulnerabilityHint:
              'В строке 4 `NOPASSWD: ALL` даёт пользователю `deploy` мгновенный беспарольный доступ ко всем командам от имени `root`, превращая любую компрометацию деплоя в полный захват хоста.',
            patches: [
              {
                patchId: 'b18_1_c2_p1',
                label: 'Ограничить sudo точным абсолютным путём и аргументом перезапуска nginx',
                codeDiff: 'deploy ALL=(root) NOPASSWD: /usr/bin/systemctl reload nginx',
                isSecure: true,
                responsePreview:
                  '[SUDO AUDIT] User deploy can only run "/usr/bin/systemctl reload nginx"; all other root commands denied.',
                explanation:
                  'Принцип наименьших привилегий в `sudoers` требует указывать точный абсолютный путь бинарника и допустимые аргументы без подстановок `*`.'
              },
              {
                patchId: 'b18_1_c2_p2',
                label: 'Разрешить deploy запуск /usr/bin/vim без пароля',
                codeDiff: 'deploy ALL=(root) NOPASSWD: /usr/bin/vim',
                isSecure: false,
                responsePreview:
                  '[ALERT] vim allows spawning an interactive root shell via :!sh (GTFOBins).',
                explanation:
                  'Редакторы и интерактивные утилиты вроде `vim`, `less`, `find` позволяют мгновенно получить root-оболочку при наличии прав sudo.'
              },
              {
                patchId: 'b18_1_c2_p3',
                label: 'Убрать строку Defaults logfile="/var/log/sudo.log"',
                codeDiff: '# Disabled sudo logging',
                isSecure: false,
                responsePreview:
                  '[ALERT] Excessive root rights remain and audit visibility is now lost.',
                explanation:
                  'Отключение аудита `sudo` лишает SOC критически важных логов повышения привилегий.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_b18_2',
      title: '2. Архитектура Zero Trust (NIST SP 800-207) и микросегментация',
      screens: [
        {
          screenId: 'b18_2_s1',
          title: 'Конец модели «крепость и ров»',
          content:
            'Традиционный периметр («внутри VPN все свои») ломается после первого же фишинга: попав на одну рабочую станцию, атакующий свободно сканирует всю плоскую сеть.',
          bullets: [
            '**Никогда не доверяй, всегда проверяй (Never Trust, Always Verify):** сетевое расположение (LAN/VPN) больше не даёт автоматических прав доступа.',
            '**Контекстная авторизация на каждый запрос:** решение о доступе учитывает личность (MFA), состояние устройства (Device Posture) и минимально необходимый скоуп.',
            '**Шифрование внутри сети (mTLS):** сервисы взаимно аутентифицируют друг друга по коротким сертификатам, исключая перехват и спуфинг в LAN.'
          ]
        },
        {
          screenId: 'b18_2_s2',
          title: 'Микросегментация и ограничение Blast Radius',
          content:
            'Микросегментация делит инфраструктуру на изолированные зоны с политикой Default Deny между ними, чтобы компрометация одного узла не вела к падению всей сети.',
          bullets: [
            '**Восток-Запад (East-West) контроль:** веб-фронтенд может обращаться только к порту API, API — только к своей БД, но не к серверам бухгалтерии или контроллеру домена.',
            '**Изоляция Tier-0:** контроллеры домена, хранилища секретов (Vault) и серверы бэкапов выделяются в отдельные сегменты с доступом только через защищённый бастион (PAW).',
            '**Политики в Kubernetes:** `NetworkPolicy` с правилом `default-deny-all` на namespace запрещает случайные соединения между подами.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Сравнение плоской корпоративной сети (свободный lateral movement) и сегментированной Zero Trust среды с mTLS и Default Deny.',
        voiceoverText:
          'Zero Trust не отменяет файрвол — он убирает слепое доверие внутри сети. Даже если злоумышленник проник на один узел, микросегментация и mTLS не дадут ему двинуться дальше.'
      },
      interactive: {
        type: 'vector_triage',
        title: 'Проектирование Zero Trust и микросегментации',
        scenarios: [
          {
            scenarioId: 'b18_2_s1',
            title: 'Ограничение доступа подрядчика к внутреннему веб-инструменту',
            roleBadge: 'BLUE TEAM // REMEDIATION',
            affinityTag: 'blue',
            context:
              'Внешнему подрядчику нужен доступ только к одному внутреннему порталу тикетов (`tickets.corp.local`). Как выдать доступ по принципам Zero Trust (NIST SP 800-207)?',
            options: [
              {
                optionId: 'b18_2_s1_o1',
                label: 'Опубликовать портал через Identity-Aware Proxy (ZTNA) с обязательным MFA, проверкой устройства и доступом строго к одному приложению',
                metricsBadge: 'Zero Trust | Blast Radius: Минимальный',
                isOptimal: true,
                consequenceLog:
                  '[+] Подрядчик работает с tickets.corp.local через ZTNA; сканирование остальных подсетей и сервисов физически невозможно.',
                explanation:
                  'ZTNA предоставляет доступ на уровне конкретного приложения после проверки личности и контекста, не открывая сетевой доступ ко всей подсети.'
              },
              {
                optionId: 'b18_2_s1_o2',
                label: 'Выдать подрядчику полный L3 VPN-доступ в корпоративную подсеть 10.0.0.0/8',
                metricsBadge: 'Плоский периметр | Высокий риск',
                isOptimal: false,
                consequenceLog:
                  '[!] Подрядчик получил сетевую видимость серверов БД, AD и внутренних CI-раннеров.',
                explanation:
                  'Полный сетевой VPN нарушает принцип наименьших привилегий и резко расширяет поверхность бокового перемещения.'
              },
              {
                optionId: 'b18_2_s1_o3',
                label: 'Выставить tickets.corp.local в интернет без MFA, закрыв доступ по паролю',
                metricsBadge: 'Уязвимость периметра',
                isOptimal: false,
                consequenceLog:
                  '[!] Портал сразу попал под перебор паролей и Credential Stuffing из интернета.',
                explanation:
                  'Прямая публикация внутреннего инструмента без MFA и прокси-проверки создаёт критический риск.'
              }
            ]
          },
          {
            scenarioId: 'b18_2_s2',
            title: 'Защита базы данных в микросервисной архитектуре',
            roleBadge: 'BLUE TEAM // REMEDIATION',
            affinityTag: 'blue',
            context:
              'В кластере работают 15 сервисов, но доступ к PostgreSQL нужен только сервису биллинга (`billing-api`). Какая сетевая политика соответствует Zero Trust?',
            options: [
              {
                optionId: 'b18_2_s2_o1',
                label: 'Применить политику Default Deny для БД, разрешить порт 5432 только от billing-api и включить TLS/mTLS + индивидуальную роль БД',
                metricsBadge: 'Default Deny + mTLS | Оптимально',
                isOptimal: true,
                consequenceLog:
                  '[+] Компрометация маркетингового сервиса не даёт даже сетевого доступа к порту 5432 биллинговой БД.',
                explanation:
                  'Сочетание сетевой микросегментации, шифрования транспорта и раздельной аутентификации изолирует критичные данные.'
              },
              {
                optionId: 'b18_2_s2_o2',
                label: 'Открыть порт 5432 для всей подсети кластера, положившись на один общий пароль БД',
                metricsBadge: 'Широкий Blast Radius',
                isOptimal: false,
                consequenceLog:
                  '[!] Любой взломанный контейнер в кластере может напрямую подключаться к базе биллинга.',
                explanation:
                  'Отсутствие сегментации и общие учётные данные превращают локальный баг в одном сервисе в компрометацию всей БД.'
              },
              {
                optionId: 'b18_2_s2_o3',
                label: 'Запретить только ICMP (ping) до сервера БД, оставив TCP 5432 открытым для всех',
                metricsBadge: 'Бесполезная мера',
                isOptimal: false,
                consequenceLog:
                  '[!] Порт 5432 по-прежнему доступен всем хостам сети.',
                explanation:
                  'Блокировка ping не ограничивает доступ к рабочему TCP-порту базы данных.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_b18_3',
      title: '3. Харденинг контейнеров: Dockerfile и Docker runtime',
      screens: [
        {
          screenId: 'b18_3_s1',
          title: 'Безопасная сборка образов (Dockerfile)',
          content:
            'Контейнер — это не полноценная виртуальная машина, а изолированный процесс с общим ядром хоста. Ошибки в `Dockerfile` часто ведут к запуску под `root` и утечке секретов в слоях образа.',
          bullets: [
            '**Непривилегированный пользователь:** всегда задавайте `USER appuser` (non-root) перед `CMD`/`ENTRYPOINT`.',
            '**Фиксация версий и минимальная база:** используйте конкретный тег/digest (не `:latest`) и минимальные образы (`distroless`, `alpine`) без лишних утилит.',
            '**Секреты вне образа:** никогда не передавайте пароли и токены через `ENV` или `ARG` — они навсегда остаются в истории слоёв (`docker history`).'
          ]
        },
        {
          screenId: 'b18_3_s2',
          title: 'Опасные флаги запуска контейнера (Runtime)',
          content:
            'Даже идеально собранный образ можно превратить в полный доступ к хосту одной строкой в `docker-compose.yml`.',
          bullets: [
            '**`privileged: true`:** снимает почти всю изоляцию Linux namespaces/capabilities и позволяет смонтировать диск хоста.',
            '**Монтирование `/var/run/docker.sock`:** даёт контейнеру полный контроль над демоном Docker — это фактически права `root` на хостовой машине.',
            '**Безопасный профиль runtime:** `read_only: true`, `cap_drop: [ALL]`, `security_opt: ["no-new-privileges:true"]` и лимиты CPU/RAM.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Сравнение уязвимого Dockerfile/compose (root, privileged, docker.sock) и защищённого профиля (non-root, cap_drop ALL, read_only).',
        voiceoverText:
          'Флаг privileged и проброс docker.sock фактически отдают контейнеру права root на хосте. Запускайте процессы от non-root, сбрасывайте capabilities и включайте read-only корень.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Аудит Dockerfile и docker-compose.yml',
        cases: [
          {
            caseId: 'b18_3_c1',
            title: 'Запуск контейнера от root с зашитым секретом в Dockerfile',
            briefing:
              'В `Dockerfile` микросервиса обнаружены нарушения CIS Docker Benchmark. Найдите опасную строку и выберите безопасный патч.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'Dockerfile',
            standardRef: 'CIS Docker Benchmark · 4.1 / 4.10',
            lines: [
              'FROM node:22-alpine',
              'WORKDIR /app',
              'COPY package*.json ./',
              'RUN npm ci --omit=dev',
              'COPY dist/ ./dist/',
              'ENV DB_PASSWORD=ProdSecretPassword2026!',
              'EXPOSE 3000',
              'CMD ["node", "dist/server.js"]'
            ],
            vulnerableLineIndex: 5,
            vulnerabilityHint:
              'В строке 6 пароль БД зашит прямо в слой образа через `ENV` (виден через `docker inspect`/`history`), а отсутствие директивы `USER` запускает процесс от `root`.',
            patches: [
              {
                patchId: 'b18_3_c1_p1',
                label: 'Убрать секрет из Dockerfile (передавать через runtime secrets) и переключить процесс на USER node',
                codeDiff:
                  '# DB_PASSWORD injected at runtime via Vault/Docker secrets\nUSER node\nEXPOSE 3000\nCMD ["node", "dist/server.js"]',
                isSecure: true,
                responsePreview:
                  '[CIS DOCKER] No hardcoded secrets in image layers; container runs as non-root UID 1000 (node).',
                explanation:
                  'Секреты передаются только во время запуска (secrets manager), а директива `USER node` лишает процесс в контейнере прав `root`.'
              },
              {
                patchId: 'b18_3_c1_p2',
                label: 'Заменить ENV DB_PASSWORD на ARG DB_PASSWORD',
                codeDiff: 'ARG DB_PASSWORD=ProdSecretPassword2026!',
                isSecure: false,
                responsePreview:
                  '[ALERT] Build ARG values still leak in docker history and CI build logs.',
                explanation:
                  'Значения `ARG` не защищены и видны в метаданных сборки и логах CI.'
              },
              {
                patchId: 'b18_3_c1_p3',
                label: 'Заменить node:22-alpine на node:latest',
                codeDiff: 'FROM node:latest',
                isSecure: false,
                responsePreview:
                  '[ALERT] Mutable :latest tag increases image size and breaks reproducibility; secret and root remain.',
                explanation:
                  'Плавающий тег `:latest` и тяжёлый базовый образ только ухудшают безопасность.'
              }
            ]
          },
          {
            caseId: 'b18_3_c2',
            title: 'Опасные runtime-привилегии в docker-compose.yml',
            briefing:
              'Веб-приложение запущено с избыточными правами, открывающими побег из контейнера на хост. Найдите критичную строку и выберите безопасную конфигурацию.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'docker-compose.yml',
            standardRef: 'CIS Docker Benchmark · 5.4 / 5.25',
            lines: [
              'services:',
              '  web-api:',
              '    image: registry.corp.local/web-api:1.4.2',
              '    privileged: true',
              '    ports:',
              '      - "127.0.0.1:8080:8080"',
              '    restart: unless-stopped'
            ],
            vulnerableLineIndex: 3,
            vulnerabilityHint:
              'В строке 4 `privileged: true` отключает защиту Linux capabilities и cgroups, давая скомпрометированному контейнеру полный доступ к устройствам и ядру хоста.',
            patches: [
              {
                patchId: 'b18_3_c2_p1',
                label: 'Убрать privileged, сбросить все capabilities, включить read_only и no-new-privileges',
                codeDiff:
                  '    read_only: true\n    cap_drop:\n      - ALL\n    security_opt:\n      - no-new-privileges:true',
                isSecure: true,
                responsePreview:
                  '[RUNTIME CHECK] Container hardened: no capabilities, read-only rootfs, privilege escalation blocked.',
                explanation:
                  'Сброс всех capabilities (`cap_drop: ALL`), `no-new-privileges` и `read_only: true` резко ограничивают последствия взлома приложения внутри контейнера.'
              },
              {
                patchId: 'b18_3_c2_p2',
                label: 'Убрать privileged: true, но смонтировать /var/run/docker.sock внутрь контейнера',
                codeDiff: '    volumes:\n      - /var/run/docker.sock:/var/run/docker.sock',
                isSecure: false,
                responsePreview:
                  '[ALERT] Access to docker.sock grants equivalent host root control.',
                explanation:
                  'Доступ к сокету Docker позволяет создать новый привилегированный контейнер с монтированием корневого диска хоста.'
              },
              {
                patchId: 'b18_3_c2_p3',
                label: 'Поменять restart: unless-stopped на restart: always',
                codeDiff: '    restart: always',
                isSecure: false,
                responsePreview:
                  '[ALERT] Restart policy does not affect container privilege isolation.',
                explanation:
                  'Политика перезапуска не снимает флаг `privileged: true`.'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_b18_4',
      title: '4. Безопасность Kubernetes (Pod Security) и Cloud IAM',
      screens: [
        {
          screenId: 'b18_4_s1',
          title: 'Kubernetes Pod Security Standards (Restricted)',
          content:
            'Kubernetes предоставляет встроенный стандарт Pod Security Admission с тремя профилями (`privileged`, `baseline`, `restricted`). Для прикладных сервисов целевой стандарт — `restricted`.',
          bullets: [
            '**`runAsNonRoot: true`:** запрещает запуск контейнера с UID 0 (`root`).',
            '**`allowPrivilegeEscalation: false` и `capabilities.drop: ["ALL"]`:** блокирует повышение привилегий через SUID и лишние системные вызовы.',
            '**`readOnlyRootFilesystem: true` и `automountServiceAccountToken: false`:** запрещает запись в корень ФС и убирает лишний API-токен пода, если сервису не нужен доступ к Kubernetes API.'
          ]
        },
        {
          screenId: 'b18_4_s2',
          title: 'Принцип наименьших привилегий в Cloud IAM',
          content:
            'В облачных средах (AWS/GCP/Azure/Yandex Cloud) ошибки IAM — главная причина утечек бакетов и захвата аккаунтов.',
          bullets: [
            '**Отказ от звёздочек (`*`):** политика `"Action": "*"`, `"Resource": "*"` превращает любой утёкший ключ в права администратора всего облака.',
            '**Гранулярные права:** указывайте конкретные действия (`s3:GetObject`) и конкретный ARN ресурса (`arn:aws:s3:::corp-reports-prod/*`).',
            '**Короткоживущие токены:** используйте роли (OIDC/Workload Identity) вместо долгоживущих статических Access Key.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription:
          'Манифест Kubernetes securityContext (profile Restricted) и сужение Cloud IAM policy с Action:* до конкретного ресурса.',
        voiceoverText:
          'В Kubernetes и облаке безопасность держится на двух правилах: профиль Pod Security Restricted для контейнеров и никаких звёздочек в IAM-политиках.'
      },
      interactive: {
        type: 'http_inspect',
        title: 'Харденинг Kubernetes Pod и Cloud IAM Policy',
        cases: [
          {
            caseId: 'b18_4_c1',
            title: 'Небезопасный securityContext в манифесте Kubernetes',
            briefing:
              'Манифест микросервиса нарушает профиль Kubernetes Pod Security Restricted. Найдите небезопасную строку и выберите защищённую конфигурацию.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'k8s/deployment-api.yaml',
            standardRef: 'CIS Kubernetes Benchmark · Pod Security Restricted',
            lines: [
              'spec:',
              '  containers:',
              '    - name: payments-api',
              '      image: registry.corp.local/payments:2.1.0',
              '      securityContext:',
              '        runAsUser: 0',
              '        allowPrivilegeEscalation: true',
              '      ports:',
              '        - containerPort: 8080'
            ],
            vulnerableLineIndex: 5,
            vulnerabilityHint:
              'В строках 6–7 контейнер запускается с `runAsUser: 0` (root) и `allowPrivilegeEscalation: true`, без сброса capabilities и без `readOnlyRootFilesystem`.',
            patches: [
              {
                patchId: 'b18_4_c1_p1',
                label: 'Применить профиль Restricted: runAsNonRoot, readOnlyRootFilesystem, drop ALL и запрет эскалации',
                codeDiff:
                  '      securityContext:\n        runAsNonRoot: true\n        runAsUser: 10001\n        readOnlyRootFilesystem: true\n        allowPrivilegeEscalation: false\n        capabilities:\n          drop: ["ALL"]',
                isSecure: true,
                responsePreview:
                  '[PSA CHECK] Pod passes Kubernetes Pod Security Standard: Restricted.',
                explanation:
                  'Такой `securityContext` полностью соответствует профилю `Restricted` и минимизирует риск при компрометации кода пода.'
              },
              {
                patchId: 'b18_4_c1_p2',
                label: 'Оставить runAsUser: 0 и добавить privileged: true',
                codeDiff: '        runAsUser: 0\n        privileged: true',
                isSecure: false,
                responsePreview:
                  '[ALERT] Pod violates even Baseline standard and exposes host node.',
                explanation:
                  'Добавление `privileged: true` делает конфигурацию критически опасной.'
              },
              {
                patchId: 'b18_4_c1_p3',
                label: 'Поменять containerPort с 8080 на 8443',
                codeDiff: '        - containerPort: 8443',
                isSecure: false,
                responsePreview:
                  '[ALERT] Changing port number does not fix root execution or privilege escalation.',
                explanation:
                  'Номер порта не влияет на привилегии процесса внутри контейнера.'
              }
            ]
          },
          {
            caseId: 'b18_4_c2',
            title: 'Избыточная облачная IAM-политика для сервиса чтения отчётов',
            briefing:
              'Сервис генерации превью должен только читать файлы из одного бакета `corp-reports`, но его IAM-политика выдаёт полные права на всё хранилище. Найдите проблемную строку и сузьте права.',
            affinityTag: 'blue',
            mode: 'code_snippet',
            artifactName: 'iam/report-reader-policy.json',
            standardRef: 'CIS Cloud Foundations · Least Privilege IAM',
            lines: [
              '{',
              '  "Version": "2012-10-17",',
              '  "Statement": [',
              '    {',
              '      "Effect": "Allow",',
              '      "Action": "s3:*",',
              '      "Resource": "*"',
              '    }',
              '  ]',
              '}'
            ],
            vulnerableLineIndex: 5,
            vulnerabilityHint:
              'В строках 6–7 `"Action": "s3:*"` и `"Resource": "*"` разрешают сервису читать, перезаписывать и удалять абсолютно все бакеты в облачном аккаунте, включая бэкапы.',
            patches: [
              {
                patchId: 'b18_4_c2_p1',
                label: 'Ограничить Action только чтением s3:GetObject и конкретным ARN бакета corp-reports',
                codeDiff:
                  '      "Effect": "Allow",\n      "Action": ["s3:GetObject"],\n      "Resource": "arn:aws:s3:::corp-reports/*"',
                isSecure: true,
                responsePreview:
                  '[IAM ANALYZER] Least privilege verified: read-only access scoped strictly to corp-reports/*.',
                explanation:
                  'Ограничение как списка действий (`s3:GetObject`), так и конкретного ресурса не даст скомпрометированному сервису удалить данные или прочитать чужие бакеты.'
              },
              {
                patchId: 'b18_4_c2_p2',
                label: 'Оставить Action: "s3:*" и лишь переименовать файл политики',
                codeDiff: '// Renamed to readonly-policy.json, content unchanged',
                isSecure: false,
                responsePreview:
                  '[ALERT] Policy name is cosmetic; s3:* on * still allows deleting all buckets.',
                explanation:
                  'Имя файла политики не ограничивает фактические разрешения в JSON.'
              },
              {
                patchId: 'b18_4_c2_p3',
                label: 'Заменить "s3:*" на "*" (полные права на все облачные сервисы)',
                codeDiff: '      "Action": "*",\n      "Resource": "*"',
                isSecure: false,
                responsePreview:
                  '[ALERT] Escalated from full S3 access to full Cloud Administrator.',
                explanation:
                  'Расширение до `"Action": "*"` выдаёт права администратора на весь облачный аккаунт.'
              }
            ]
          }
        ]
      }
    }
  ],
  quiz: [
    {
      id: 'q23_1',
      question: 'Для чего применяются стандарты CIS Benchmarks?',
      options: [
        'Для безопасной базовой конфигурации ОС, контейнеров, СУБД и облаков с целью сокращения поверхности атаки',
        'Для измерения пропускной способности Wi-Fi роутеров',
        'Для разработки рекламных баннеров',
        'Для замены резервного копирования'
      ],
      correctIndex: 0,
      explanation:
        'CIS Benchmarks предоставляют проверенные сообществом чек-листы харденинга (Level 1 и Level 2) для большинства платформ.',
      topicTags: ['cis-benchmarks', 'hardening']
    },
    {
      id: 'q23_2',
      question: 'Какая пара настроек в `/etc/ssh/sshd_config` является базовым стандартом CIS Level 1?',
      options: [
        'PermitRootLogin no и PasswordAuthentication no (вход по ключам)',
        'PermitRootLogin yes и PermitEmptyPasswords yes',
        'PasswordAuthentication yes и MaxAuthTries 50',
        'X11Forwarding yes и Protocol 1'
      ],
      correctIndex: 0,
      explanation:
        'Отключение прямого входа root и парольной аутентификации закрывает самый массовый вектор атак на SSH.',
      topicTags: ['ssh', 'cis-benchmarks', 'linux-hardening']
    },
    {
      id: 'q23_3',
      question: 'Какую команду рекомендуется выполнить перед перезапуском `sshd` после правки `/etc/ssh/sshd_config`?',
      options: ['sshd -t (проверка синтаксиса конфигурации)', 'rm -f /etc/ssh/sshd_config', 'chmod 777 /etc/ssh', 'killall sshd'],
      correctIndex: 0,
      explanation:
        '`sshd -t` проверяет корректность файла конфигурации без перезапуска демона, снижая риск потерять удалённый доступ.',
      topicTags: ['ssh', 'operations']
    },
    {
      id: 'q23_4',
      question: 'Почему запись `deploy ALL=(ALL) NOPASSWD: ALL` в `/etc/sudoers` опасна?',
      options: [
        'Любая компрометация процесса или ключа пользователя deploy мгновенно даёт полные права root на сервере',
        'Она запрещает пользователю deploy входить в систему',
        'Она отключает сетевой интерфейс eth0',
        'Она замедляет работу DNS'
      ],
      correctIndex: 0,
      explanation:
        'Права `sudo` нужно выдавать строго на конкретный абсолютный путь бинарника и нужные аргументы.',
      topicTags: ['sudo', 'least-privilege']
    },
    {
      id: 'q23_5',
      question: 'В чём главный принцип архитектуры Zero Trust (NIST SP 800-207)?',
      options: [
        'Never Trust, Always Verify — сетевое расположение не даёт автоматического доверия; каждый запрос проверяется по личности, устройству и минимальным правам',
        'Доверять всем устройствам, подключённым к корпоративному Wi-Fi',
        'Отключить шифрование внутри локальной сети для ускорения работы',
        'Выдавать всем сотрудникам права администратора домена'
      ],
      correctIndex: 0,
      explanation:
        'Zero Trust переносит границу защиты с сетевого периметра на каждый ресурс, пользователя и запрос.',
      topicTags: ['zero-trust', 'nist-800-207']
    },
    {
      id: 'q23_6',
      question: 'Как микросегментация (East-West контроль) снижает ущерб при взломе одного веб-сервера?',
      options: [
        'Политика Default Deny ограничивает боковое перемещение (Blast Radius), разрешая серверу доступ только к его целевому API/БД',
        'Она автоматически патчит код веб-приложения',
        'Она скрывает IP-адрес сервера из DNS',
        'Она отключает логирование'
      ],
      correctIndex: 0,
      explanation:
        'Даже после получения доступа к одному узлу атакующий не может свободно сканировать и атаковать другие сегменты сети.',
      topicTags: ['microsegmentation', 'zero-trust']
    },
    {
      id: 'q23_7',
      question: 'Почему нельзя передавать секреты (пароли БД, API-ключи) через директивы `ENV` или `ARG` в `Dockerfile`?',
      options: [
        'Они сохраняются в слоях и истории образа (`docker history`) и легко извлекаются любым, у кого есть доступ к образу',
        'Docker не поддерживает латинские буквы в ENV',
        'Это отключает сетевой стек контейнера',
        'Образ перестаёт запускаться в Linux'
      ],
      correctIndex: 0,
      explanation:
        'Секреты должны передаваться исключительно во время запуска контейнера через менеджеры секретов (Vault, K8s Secrets с KMS, Docker Secrets).',
      topicTags: ['docker', 'secrets']
    },
    {
      id: 'q23_8',
      question: 'Зачем в конце `Dockerfile` перед `CMD` указывают директиву `USER appuser`?',
      options: [
        'Чтобы процесс приложения внутри контейнера работал без прав root (UID 0)',
        'Чтобы автоматически создать учётную запись в Active Directory',
        'Чтобы ускорить скачивание базового образа',
        'Чтобы включить режим privileged'
      ],
      correctIndex: 0,
      explanation:
        'Запуск контейнера от непривилегированного пользователя (CIS Docker 4.1) резко снижает риск при побеге из контейнера или уязвимости приложения.',
      topicTags: ['docker', 'hardening']
    },
    {
      id: 'q23_9',
      question: 'Почему монтирование `/var/run/docker.sock` внутрь обычного прикладного контейнера критически опасно?',
      options: [
        'Доступ к сокету демона Docker позволяет контейнеру управлять хостом и запустить привилегированный контейнер с правами root на хостовой ОС',
        'Оно отключает HTTPS на балансировщике',
        'Оно удаляет базу данных PostgreSQL',
        'Оно блокирует работу DNS внутри контейнера'
      ],
      correctIndex: 0,
      explanation:
        'Права на запись в `docker.sock` фактически эквивалентны полным правам `root` на хостовой машине.',
      topicTags: ['docker', 'container-escape']
    },
    {
      id: 'q23_10',
      question: 'Что делает флаг `security_opt: ["no-new-privileges:true"]` при запуске контейнера Docker?',
      options: [
        'Запрещает процессам внутри контейнера получать дополнительные привилегии через SUID/SGID-бинарники и file capabilities',
        'Отключает создание новых сетевых соединений',
        'Запрещает чтение переменных окружения',
        'Удаляет все файлы из /tmp'
      ],
      correctIndex: 0,
      explanation:
        '`no-new-privileges` блокирует эскалацию привилегий внутри контейнера на уровне ядра Linux.',
      topicTags: ['docker', 'runtime-security']
    },
    {
      id: 'q23_11',
      question: 'Какой профиль Kubernetes Pod Security Standards рекомендуется для прикладных микросервисов?',
      options: ['Privileged', 'Restricted', 'Unrestricted', 'RootOnly'],
      correctIndex: 1,
      explanation:
        'Профиль `Restricted` требует `runAsNonRoot: true`, `allowPrivilegeEscalation: false` и `capabilities.drop: ["ALL"]`.',
      topicTags: ['kubernetes', 'pod-security']
    },
    {
      id: 'q23_12',
      question: 'Зачем в манифесте пода Kubernetes указывать `automountServiceAccountToken: false`, если приложению не нужен доступ к API кластера?',
      options: [
        'Чтобы при компрометации приложения злоумышленник не смог украсть токен ServiceAccount для разведки и атак на кластер',
        'Чтобы отключить логирование пода',
        'Чтобы разрешить запуск от root',
        'Чтобы уменьшить размер Docker-образа'
      ],
      correctIndex: 0,
      explanation:
        'По умолчанию Kubernetes монтирует токен ServiceAccount в каждый под; отключение убирает лишнюю поверхность атаки.',
      topicTags: ['kubernetes', 'hardening']
    },
    {
      id: 'q23_13',
      question: 'Какая запись в облачной IAM-политике нарушает принцип наименьших привилегий?',
      options: [
        '"Action": "s3:*", "Resource": "*"',
        '"Action": ["s3:GetObject"], "Resource": "arn:aws:s3:::corp-reports/*"',
        'Использование временных ролей OIDC вместо статических ключей',
        'Включение MFA для администраторов облака'
      ],
      correctIndex: 0,
      explanation:
        'Wildcard `*` в `Action` и `Resource` открывает полный доступ ко всем бакетам аккаунта вместо одного целевого хранилища.',
      topicTags: ['cloud-iam', 'least-privilege']
    },
    {
      id: 'q23_14',
      question: 'Почему для CI/CD-пайплайнов предпочтительнее временные токены (OIDC / Workload Identity), а не долгоживущие статические Access Keys?',
      options: [
        'Временные токены автоматически истекают через минуты и привязаны к конкретному репозиторию/ветке, что резко снижает ущерб при утечке',
        'Статические ключи не поддерживают HTTPS',
        'Временные токены не требуют проверки прав IAM',
        'OIDC отключает необходимость аудита CloudTrail'
      ],
      correctIndex: 0,
      explanation:
        'Короткоживущие учётные данные исключают риск бессрочной компрометации забытого ключа.',
      topicTags: ['cloud-iam', 'oidc', 'devsecops']
    },
    {
      id: 'q23_15',
      question: 'Что даёт взаимная аутентификация mTLS между микросервисами в Zero Trust среде?',
      options: [
        'Оба участника (клиент и сервер) проверяют криптографические сертификаты друг друга, защищая внутренний трафик от перехвата и подмены',
        'Отменяет необходимость сетевой сегментации',
        'Разрешает передавать пароли в открытом виде',
        'Уменьшает число портов на коммутаторе'
      ],
      correctIndex: 0,
      explanation:
        'mTLS обеспечивает и шифрование трафика, и строгую криптографическую идентификацию сервисов внутри сети.',
      topicTags: ['mtls', 'zero-trust']
    }
  ]
};
