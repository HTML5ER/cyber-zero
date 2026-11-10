import type { CurriculumModule } from '../types';

export const MODULE_10_DATA: CurriculumModule = {
  moduleId: 'mod_10_traffic_analysis_pivoting_and_purple_ops',
  moduleNumber: 10,
  sectorId: 1,
  title: 'Перехват трафика, пивотинг и операции Purple Team',
  subtitle: 'Wireshark, tshark BPF, Follow TCP Stream, Lateral Movement & Pillaging, SSH Port Forwarding -L/-D, детект EDR/DLP и Post-Engagement Cleanup',
  estimatedMinutes: 60,
  examXp: 500,
  completionMessage: 'ПОЛНАЯ АТТЕСТАЦИЯ СЕКТОРА 1 ЗАВЕРШЕНА! Ты освоил анализ дампов PCAP, туннелирование трафика и пивотинг, системное мышление Purple Team и протоколы зачистки артефактов Post-Engagement. Ты готов к финальному Босс-Рейду Сектора 1!',
  lessons: [
    {
      lessonId: 'les_10_1',
      title: '10.1. Глубокий анализ дампов: Wireshark, tshark и синтаксис BPF',
      screens: [
        {
          screenId: '10_1_s1',
          title: 'Инструменты перехвата и разница фильтров: BPF против Display Filters',
          content: 'Анализ сетевых пакетов (Packet Analysis) — ключевой навык как форензик-аналитика Blue Team, так и пентестера. Для захвата и разбора дампов PCAP используются утилиты tcpdump, Wireshark и консольный tshark.',
          bullets: [
            '**Фильтры захвата BPF (Berkeley Packet Filter):** Применяются до сохранения пакетов в память. Выполняются на уровне ядра ОС (raw sockets), что исключает потери пакетов на высоконагруженных каналах. Синтаксис: `tcpdump -i eth0 "host 192.168.1.10 and port 80"`.',
            '**Фильтры отображения Wireshark (Display Filters):** Применяются в пользовательском пространстве к уже захваченным пакетам. Обладают глубоким знанием сотен прикладных протоколов. Синтаксис: `ip.addr == 192.168.1.10 && http.request.method == "POST" && tcp.flags.syn == 1`.',
            '**Консольный анализатор tshark:** Позволяет разбирать дампы на удаленных серверах без графического интерфейса: `tshark -r capture.pcap -Y "http.request" -T fields -e ip.src -e http.host -e http.request.uri`.'
          ]
        },
        {
          screenId: '10_1_s2',
          title: 'Реконструкция сессий: Follow TCP Stream и извлечение артефактов',
          content: 'При передаче данных по сети единый файл или веб-страница фрагментируются на десятки мелких TCP-сегментов. Анализировать разрозненные пакеты вручную крайне неэффективно.',
          bullets: [
            '**Механизм Follow TCP Stream:** Wireshark собирает все разрозненные сегменты TCP-соединения на основе Sequence и Acknowledgment чисел и склеивает их в единый двусторонний диалог прикладного уровня (красный цвет — запрос клиента, синий — ответ сервера). Позволяет моментально прочитать открытый HTTP, FTP, Telnet или SMTP диалог.',
            '**Экспорт переданных объектов (Export Objects):** Wireshark автоматически извлекает передававшиеся по сети бинарные файлы, изображения и документы: меню `File -> Export Objects -> HTTP / SMB / IMF`. Позволяет выгрузить малварь, скачанную жертвой, прямо из сетевого дампа.',
            '**Поиск DNS-туннелей (DNS Exfiltration):** Атакующие кодируют файлы в base64 и отправляют их в виде поддоменов DNS (например, `aW1wb3J0YW50ZGF0YQ.c2.attacker.com`). Аналитик выявляет аномалию по высокой длине доменных имен (>50 символов) и запросам типа TXT.'
          ]
        }
      ],
      interactive: {
        type: 'cli_builder',
        title: 'Лаба 10.1: Сборка поисковых фильтров в tshark и tcpdump',
        rounds: [
          {
            roundId: 'm10_cli_1',
            title: 'Раунд 1: Чтение дампа pcap с фильтрацией HTTP POST запросов через tshark',
            scenario: 'Собери команду tshark для разбора файла capture.pcap с отображением только пакетов HTTP POST.',
            affinityTag: 'blue',
            terminalContext: 'Расследование утечки учетных данных: необходимо найти сессии отправки форм авторизации.',
            targetCommand: 'tshark -r capture.pcap -Y http.request.method=="POST"',
            acceptedVariants: ['tshark -r capture.pcap -Y http.request.method=="POST"', 'tshark -r capture.pcap -Y "http.request.method == \\"POST\\""'],
            tokensPool: ['tshark', '-r', 'capture.pcap', '-Y', 'http.request.method=="POST"', 'tcpdump', '-nn', 'port 80'],
            successOutput: '  14   1.204912 192.168.1.50 -> 192.168.1.10 HTTP 242 POST /api/login HTTP/1.1\n  89   4.102840 192.168.1.66 -> 192.168.1.10 HTTP 210 POST /transfer HTTP/1.1\n[+] Обнаружено 2 подозрительные POST-транзакции.',
            explanation: 'Ключ -r задает входной файл дампа, а -Y применяет фильтр отображения Wireshark к содержимому пакетов.'
          },
          {
            roundId: 'm10_cli_2',
            title: 'Раунд 2: Захват только TCP-пакетов с флагом SYN через tcpdump (BPF)',
            scenario: 'Запусти tcpdump на интерфейсе eth0 для отслеживания только пакетов инициализации TCP-соединений (SYN без ACK).',
            affinityTag: 'blue',
            terminalContext: 'Мониторинг сетевого периметра: выявление попыток сканирования хоста.',
            targetCommand: 'tcpdump -i eth0 tcp[tcpflags] & tcp-syn != 0 and tcp[tcpflags] & tcp-ack == 0',
            acceptedVariants: [
              'tcpdump -i eth0 tcp[tcpflags] & tcp-syn != 0 and tcp[tcpflags] & tcp-ack == 0',
              'tcpdump -i eth0 "tcp[tcpflags] & tcp-syn != 0 and tcp[tcpflags] & tcp-ack == 0"'
            ],
            tokensPool: [
              'tcpdump',
              '-i',
              'eth0',
              'tcp[tcpflags] & tcp-syn != 0 and tcp[tcpflags] & tcp-ack == 0',
              'port 80',
              '-w',
              'dump.pcap',
              'tshark'
            ],
            successOutput: 'tcpdump: verbose output suppressed, listening on eth0\n10:14:02.102 IP 198.51.100.14.54221 > 10.0.0.5.22: Flags [S], seq 39120412',
            explanation: 'Фильтр BPF побитово проверяет флаги TCP-заголовка, отбирая чистые SYN-пакеты.'
          },
          {
            roundId: 'm10_cli_3',
            title: 'Раунд 3: Извлечение хостов и URI из дампа с помощью tshark',
            scenario: 'Выведи через tshark значения полей ip.src, http.host и http.request.uri для анализа посещенных сайтов.',
            affinityTag: 'blue',
            terminalContext: 'Аудит веб-активности скомпрометированного рабочего места.',
            targetCommand: 'tshark -r capture.pcap -T fields -e ip.src -e http.host -e http.request.uri',
            acceptedVariants: ['tshark -r capture.pcap -T fields -e ip.src -e http.host -e http.request.uri'],
            tokensPool: ['tshark', '-r', 'capture.pcap', '-T', 'fields', '-e', 'ip.src', '-e http.host', '-e http.request.uri', 'cat'],
            successOutput: '192.168.1.50   internal-wiki.corp   /index.php\n192.168.1.50   malicious-c2.xyz     /beacon.bin\n[+] Артефакт вредоносного домена malicious-c2.xyz подтвержден.',
            explanation: 'Параметры -T fields и -e извлекают конкретные метаданные протоколов в табличном виде.'
          },
          {
            roundId: 'm10_cli_4',
            title: 'Раунд 4: Поиск попыток обнаружения дубликатов адресов ARP',
            scenario: 'Примени в tshark фильтр arp.duplicate-address-detected для выявления атак отравления кэша.',
            affinityTag: 'blue',
            terminalContext: 'Автоматизированный триаж PCAP на наличие аномалий канального уровня.',
            targetCommand: 'tshark -r capture.pcap -Y arp.duplicate-address-detected',
            acceptedVariants: ['tshark -r capture.pcap -Y arp.duplicate-address-detected'],
            tokensPool: ['tshark', '-r', 'capture.pcap', '-Y', 'arp.duplicate-address-detected', 'arp.opcode == 2', 'tcpdump'],
            successOutput: '  402   12.190412 Micro-St_ab:cd:ef -> Broadcast ARP 60 Duplicate IP address detected for 192.168.1.1 (00:0c:29:ff:aa:bb)',
            explanation: 'Фильтр arp.duplicate-address-detected моментально фильтрует пакеты с конфликтом IP и MAC адресов.'
          }
        ]
      }
    },
    {
      lessonId: 'les_10_2',
      title: '10.2. Горизонтальное перемещение, сбор данных (Pillaging) и туннелирование',
      screens: [
        {
          screenId: '10_2_s1',
          title: 'Фаза Lateral Movement и сбор артефактов хоста (Pillaging)',
          content: 'После захвата первоначального узла (Initial Access) пентестер не останавливается: цель аудита — выявить максимальный масштаб потенциального ущерба (дойти до баз данных, исходного кода или контроллера домена).',
          bullets: [
            '**Сетевая разведка интерфейсов:** Проверка `ip -br a` или `ipconfig /all` для выявления Dual-Homed хостов, имеющих второй сетевой интерфейс во внутренней подсети (например, `10.10.10.0/24`).',
            '**Таблица маршрутизации и соседи:** Анализ `ip route show` для обнаружения шлюзов в другие изолированные сегменты и `ip neigh` для выявления активных сетевых соседей.',
            '**Сбор учетных данных (Pillaging):** Поиск паролей и приватных ключей в `~/.ssh/id_rsa`, истории команд `~/.bash_history`, переменных окружения `env` и конфигурациях веб-серверов (.env, wp-config.php).'
          ]
        },
        {
          screenId: '10_2_s2',
          title: 'Техники туннелирования (Pivoting): Локальный проброс портов и SOCKS5',
          content: 'Если целевой сервер находится в изолированной внутренней сети без прямого маршрута в Интернет, аудитор превращает скомпрометированный пограничный узел в транзитный маршрутизатор (Pivot Host).',
          bullets: [
            '**Локальный проброс портов (Local Port Forwarding, `-L`):**\nСинтаксис: `ssh -L 8080:10.10.10.50:80 user@jump.corp`.\nЛокальный порт 8080 на компьютере аудитора туннелируется через jump.corp на порт 80 изолированного сервера 10.10.10.50. Теперь аудитор открывает `http://127.0.0.1:8080` в браузере и видит внутренний портал.',
            '**Динамический SOCKS5-прокси (Dynamic Port Forwarding, `-D`):**\nСинтаксис: `ssh -D 1080 user@jump.corp`.\nНа компьютере аудитора поднимается полноценный SOCKS-прокси на порту 1080. Любая утилита, запущенная через `proxychains` (`proxychains nmap -sT 10.10.10.0/24`), может беспрепятственно сканировать и атаковать всю изолированную сеть через SSH-туннель.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription: 'Топология сети: ноутбук аудитора (Kali Linux), пограничный Jump Host с двумя интерфейсами (eth0 внешний, eth1 10.10.10.2) и закрытый сервер базы данных (10.10.10.50). Аудитор вводит ssh -D 1080 user@jump. Появляется зеленый зашифрованный туннель. Аудитор запускает proxychains psql -h 10.10.10.50, и запрос плавно проходит сквозь туннель к базе данных.',
        voiceoverText: 'Пивотинг — искусство перемещения сквозь периметры. С помощью динамического SOCKS-туннеля SSH оператор стирает границы между внешней сетью и изолированными внутренними подсетями предприятия.'
      },
      interactive: {
        type: 'practical_lab',
        title: 'Лаба 10.2: Разведка интерфейсов и настройка SSH-туннелей',
        steps: [
          {
            stepNumber: 1,
            title: 'Шаг 1: Разведка скрытых сетевых интерфейсов хоста',
            instruction: 'Выведи компактный список всех сетевых интерфейсов и назначенных IP-адресов с помощью ip -br a.',
            command: 'ip -br a',
            os: 'Linux'
          },
          {
            stepNumber: 2,
            title: 'Шаг 2: Проверка внутренних маршрутов к скрытым подсетям',
            instruction: 'Изучи таблицу маршрутов ядра Linux командой ip route show для выявления внутренних сегментов.',
            command: 'ip route show',
            os: 'Linux'
          },
          {
            stepNumber: 3,
            title: 'Шаг 3: Локальный проброс порта (-L) к внутренней базе данных',
            instruction: 'Пробрось порт 5432 сервера 10.10.10.50 на локальный порт 5432 через пограничный хост jump.corp.',
            command: 'ssh -L 5432:10.10.10.50:5432 user@jump.corp -N',
            os: 'Linux'
          },
          {
            stepNumber: 4,
            title: 'Шаг 4: Создание динамического SOCKS-прокси (-D) для обхода периметра',
            instruction: 'Подними динамический SOCKS5-прокси на локальном порту 1080 для работы через proxychains.',
            command: 'ssh -D 1080 user@jump.corp -N',
            os: 'Linux'
          }
        ]
      }
    },
    {
      lessonId: 'les_10_3',
      title: '10.3. Противоборство в SOC: Ловушка борьбы со скриптом и операции Purple Team',
      screens: [
        {
          screenId: '10_3_s1',
          title: 'Когнитивная ловушка SOC: «Борьба со скриптом» вместо устранения угрозы',
          content: 'В ходе реагирования на инциденты неопытные инженеры безопасности часто вступают в бесконечную игру в кошки-мышки с атакующим (Fighting the Script / Fighting the Artifact).',
          bullets: [
            '**Анатомия ошибки:** Аналитик видит вредоносный файл `/var/www/html/shell.php` и просто удаляет его, либо блокирует один конкретный IP-адрес на брандмауэре. При этом уязвимость загрузки файлов (Unrestricted File Upload) в коде сайта остается незакрытой! Атакующий через 5 минут меняет IP (VPN/Tor), загружает веб-шелл под именем `image.php` и восстанавливает доступ.',
            '**Принцип устранения первопричины (Root Cause Remediation):** Профессиональный ответ требует:\n1. Изолировать скомпрометированный сервер от сети.\n2. Найти точку первоначального входа (Initial Vector) по логам доступа.\n3. Устранить первопричину (закрыть уязвимость в коде, отключить небезопасную службу, исправить групповую политику домена).\n4. Сменить все скомпрометированные секреты и пароли.'
          ]
        },
        {
          screenId: '10_3_s2',
          title: 'Методология Purple Team: Синтез Red и Blue для калибровки EDR и DLP',
          content: 'Purple Team — это не отдельная должность, а совместный формат учений, где специалисты по нападению (Red Team) и защите (Blue Team) работают в тесной связке.',
          bullets: [
            '**Поведенческие детекты EDR (Endpoint Detection & Response):** Сигнатурный антивирус бесполезен против новых эксплойтов. EDR анализирует дерево процессов: если веб-сервер (`nginx` или IIS `w3wp.exe`) порождает дочерний процесс командного интерпретатора (`/bin/sh`, `powershell.exe` или `cmd.exe`) с запуском утилит разведки (`whoami`, `net user`, `id`) — это стопроцентный признак выполнения веб-шелла (Parent-Child Process Anomaly).',
            '**DLP и Canary Tokens:** Размещение фальшивых секретов-приманок (Honeytokens, синтетические номера кредитных карт, фальшивые учетные записи админов). Любое обращение к такому объекту вызывает тревогу высшего приоритета.'
          ]
        }
      ],
      interactive: {
        type: 'vector_triage',
        title: 'Лаба 10.3: Тактический выбор Purple Team: Системный фикс против костыля',
        scenarios: [
          {
            scenarioId: 'm10_vec_1',
            title: 'Сценарий 1: Реагирование на повторную загрузку веб-шелла',
            roleBadge: 'BLUE TEAM // REMEDIATION',
            affinityTag: 'blue',
            context: 'На веб-сервере интернет-магазина аналитик второй раз за день находит бэкдор в папке /uploads/. Атакующий меняет IP-адреса и имена файлов.',
            options: [
              {
                optionId: 'm10_v1_opt1',
                label: 'Запрет исполнения PHP-скриптов в директории /uploads/ на уровне Nginx и исправление валидации расширений файлов в бэкенде',
                metricsBadge: 'Системный фикс (Рекомендуется)',
                isOptimal: true,
                consequenceLog: 'Директива location ^~ /uploads/ { php_admin_flag engine off; } заблокировала исполнение. Загруженный шелл отдается как обычный текст.',
                explanation: 'Лишение каталога загрузки прав на интерпретацию кода и строгий белый список типов файлов навсегда закрывают класс уязвимости.'
              },
              {
                optionId: 'm10_v1_opt2',
                label: 'Написание bash-скрипта в cron, который каждые 60 секунд удаляет файлы с именем shell.php',
                metricsBadge: 'Костыль (Борьба со скриптом)',
                isOptimal: false,
                consequenceLog: 'Атакующий переименовал шелл в config_cache.php. Cron не среагировал. Сервер повторно скомпрометирован.',
                explanation: 'Борьба с конкретным именем файла — классический пример бесполезного костыля.'
              }
            ]
          },
          {
            scenarioId: 'm10_vec_2',
            title: 'Сценарий 2: Защита домена от атак Pass-the-Hash',
            roleBadge: 'BLUE TEAM // REMEDIATION',
            affinityTag: 'blue',
            context: 'В ходе учений Red Team сдампила память процесса lsass на рядовой рабочей станции и использовала хэш локального администратора для захвата всех серверов компании.',
            options: [
              {
                optionId: 'm10_v2_opt1',
                label: 'Внедрение Microsoft LAPS (Local Administrator Password Solution) для уникализации паролей локальных админов на каждом хосте',
                metricsBadge: 'Системный фикс (Рекомендуется)',
                isOptimal: true,
                consequenceLog: 'LAPS сгенерировал уникальные 16-значные пароли для каждого компьютера. Успешный дамп хэша на одном ПК не дает доступа к другим узлам.',
                explanation: 'LAPS ликвидирует единый локальный пароль админа, полностью блокируя горизонтальное продвижение Pass-the-Hash.'
              },
              {
                optionId: 'm10_v2_opt2',
                label: 'Смена пароля локального администратора на всех 500 компьютерах на новый единый сложный пароль',
                metricsBadge: 'Костыль (Иллюзия безопасности)',
                isOptimal: false,
                consequenceLog: 'Red Team повторно сдампила новый хэш и через 10 минут вновь захватила все 500 рабочих станций.',
                explanation: 'Сложность пароля не имеет значения для атак Pass-the-Hash, пока хэш идентичен на всех узлах.'
              }
            ]
          },
          {
            scenarioId: 'm10_vec_3',
            title: 'Сценарий 3: Выбор тактики маскировки C2-трафика в защищенной сети',
            roleBadge: 'RED TEAM // EXPLOIT PLAN',
            affinityTag: 'red',
            context: 'Периметр компании контролируется NGFW с глубокой инспекцией TLS. Требуется поддерживать стабильный канал связи без блокировок.',
            options: [
              {
                optionId: 'm10_v3_opt1',
                label: 'Использование протокола HTTPS с легитимным доверенным сертификатом Let\'s Encrypt и джиттером таймингов (Jitter 30%)',
                metricsBadge: 'Скрытность: 10 | Стабильность: 10 | Итого: 15',
                isOptimal: true,
                consequenceLog: 'Трафик сливается с обычным серфингом сотрудников. Джиттер таймингов исключает обнаружение по регулярности периодических маяков.',
                explanation: 'Случайные интервалы маякования (Jitter) и валидный TLS эффективно обходят поведенческие фильтры EDR.'
              },
              {
                optionId: 'm10_v3_opt2',
                label: 'Отправка сырых TCP-пакетов на порт 4444 со статическим интервалом ровно 1.00 секунда',
                metricsBadge: 'Детект: 100% | Провал скрытности | Итого: 2',
                isOptimal: false,
                consequenceLog: 'SIEM зафиксировала строго периодический трафик на подозрительный порт 4444 (Beaconing). Хост изолирован EDR за 45 секунд.',
                explanation: 'Статические интервалы и нестандартные порты мгновенно выявляются базовыми корреляционными правилами SIEM.'
              }
            ]
          },
          {
            scenarioId: 'm10_vec_4',
            title: 'Сценарий 4: Настройка правил EDR на аномалии дочерних процессов',
            roleBadge: 'BLUE TEAM // REMEDIATION',
            affinityTag: 'blue',
            context: 'SOC разрабатывает правило Sigma для обнаружения исполнения веб-шеллов на серверах IIS.',
            options: [
              {
                optionId: 'm10_v4_opt1',
                label: 'Алерт на событие создания дочернего процесса cmd.exe / powershell.exe родительским процессом w3wp.exe',
                metricsBadge: 'Высокая точность (Рекомендуется)',
                isOptimal: true,
                consequenceLog: 'Правило безошибочно детектирует 100% попыток выполнения команд через веб-шеллы с нулевым числом ложных срабатываний.',
                explanation: 'Веб-сервер в штатном режиме никогда не должен порождать интерактивную командную строку.'
              },
              {
                optionId: 'm10_v4_opt2',
                label: 'Алерт на любое появление слова "eval(" в HTTP-запросах к веб-серверу',
                metricsBadge: 'Шум: 10 000 алертов/день | Низкая польза',
                isOptimal: false,
                consequenceLog: 'Правило вызвало лавину ложных алертов из-за легитимного клиентского JavaScript. Аналитики отключили алерт.',
                explanation: 'Сигнатуры без контекста приводят к усталости от алертов (Alert Fatigue).'
              }
            ]
          }
        ]
      }
    },
    {
      lessonId: 'les_10_4',
      title: '10.4. Завершение операции (Post-Engagement): Зачистка артефактов и подготовка к Босс-Рейду',
      screens: [
        {
          screenId: '10_4_s1',
          title: 'Протокол обязательной зачистки инфраструктуры (Post-Engagement Cleanup)',
          content: 'Разница между квалифицированным специалистом по информационной безопасности и небрежным взломщиком проявляется в фазе завершения проекта (Post-Engagement Cleanup).',
          bullets: [
            '**Золотое правило пентестера:** Инфраструктура заказчика после окончания аудита должна остаться в абсолютно исходном состоянии, либо в более защищенном.',
            '**Обязательная зачистка артефактов:** Удаление всех загруженных скриптов, веб-шеллов, бинарников (/tmp/linpeas.sh, shell.php), удаление временных учетных записей и снятие временных правил фаерволов.',
            '**Риск забытого шелла:** Забытый пентестером веб-шелл без авторизации на публичном сервере становится легкой добычей автоматизированных ботнетов, превращая аудит в катастрофический инцидент.'
          ]
        },
        {
          screenId: '10_4_s2',
          title: 'Журнал хронологии действий (Action Log / Timeline) и подготовка к Босс-Рейду',
          content: 'Каждое действие оператора должно протоколироваться в строгом хронологическом порядке с метками времени UTC.',
          bullets: [
            '**Структура хронологического лога:** Время старта и финиша, исходный IP-адрес оператора, целевой IP и порт, выполненная команда/эксплойт, полученный результат (успех/ошибка).',
            '**Сверка с журналами SOC:** Этот лог передается команде защиты заказчика. Аналитики сверяют хронологию со своими SIEM/EDR, проверяя: какие атаки были обнаружены сразу, какие прошли незамеченными, и почему не сработали правила корреляции.',
            '**Финальный рубеж: Босс-Рейд Сектора 1:** Впереди практическая экспертиза дампа сетевой атаки. Тебе предстоит расследовать реальный перехваченный PCAP, выявить ARP-спуфинг, восстановить украденные пароли и подтвердить квалификацию оператора Сектора 1!'
          ]
        }
      ],
      interactive: {
        type: 'log_inspector',
        title: 'Лаба 10.4: Комплексный форензик-анализ перехваченного сетевого дампа',
        cases: [
          {
            caseId: 'm10_log_1',
            title: 'Кейс 1: Обнаружение забытого веб-шелла в каталоге веб-сервера',
            briefing: 'Аудит каталогов сервера после завершения тестов. Найди строку с файлом веб-шелла, оставленного предыдущей сменой аудиторов.',
            affinityTag: 'blue',
            artifactName: 'ls_webroot_audit.log',
            lines: [
              '-rw-r--r-- 1 www-data www-data  4210 Jan 12 10:00 index.html',
              '-rw-r--r-- 1 www-data www-data 18492 Jan 12 10:00 app.js',
              '-rw-r--r-- 1 www-data www-data   842 Jan 12 10:00 style.css',
              '-rwxrwxrwx 1 www-data www-data   214 Feb 14 03:42 b374k_mini_shell.php',
              '-rw-r--r-- 1 www-data www-data  1024 Jan 12 10:00 robots.txt',
              'drwxr-xr-x 2 www-data www-data  4096 Jan 12 10:00 images/'
            ],
            targetLineIndex: 3,
            explanation: 'Строка 04 содержит файл b374k_mini_shell.php с правами 777 (rwxrwxrwx), созданный в 03:42 ночи. Это критический незачищенный артефакт тестирования.'
          },
          {
            caseId: 'm10_log_2',
            title: 'Кейс 2: Обнаружение временно созданной локальной учетной записи',
            briefing: 'Изучи фрагмент файла /etc/passwd хоста Linux. Выдели строку с подозрительной учетной записью, входящей в группу sudo (UID 1002).',
            affinityTag: 'blue',
            artifactName: 'etc_passwd_audit.txt',
            lines: [
              'root:x:0:0:root:/root:/bin/bash',
              'daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin',
              'www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin',
              'developer:x:1000:1000:Developer:/home/developer:/bin/bash',
              'sysbackup:x:1001:1001::/home/sysbackup:/bin/bash',
              'pentest_temp_admin:x:1002:1002::/home/pentest_temp_admin:/bin/bash'
            ],
            targetLineIndex: 5,
            explanation: 'Строка 06: Учетная запись `pentest_temp_admin` с интерактивным шеллом `/bin/bash` должна быть немедленно удалена в ходе Post-Engagement Cleanup.'
          },
          {
            caseId: 'm10_log_3',
            title: 'Кейс 3: Выявление артефакта DNS-эксфильтрации в дампах tshark',
            briefing: 'Анализ DNS-запросов хоста. Выдели строку с аномально длинным поддоменом, содержащим зашифрованные данные.',
            affinityTag: 'blue',
            artifactName: 'dns_exfil_query.log',
            lines: [
              '10.0.0.15 -> 1.1.1.1 DNS Standard query 0x124a A google.com',
              '10.0.0.15 -> 1.1.1.1 DNS Standard query 0x124b A github.com',
              '10.0.0.15 -> 1.1.1.1 DNS Standard query 0x3a4f TXT dGhpcyBpcyBhIHNlY3JldCBleGZpbHRyYXRlZCBmaWxlIGRhdGE.tunnel.attacker.xyz',
              '10.0.0.15 -> 1.1.1.1 DNS Standard query 0x124c A updates.ubuntu.com',
              '10.0.0.15 -> 1.1.1.1 DNS Standard query 0x124d A ntp.org'
            ],
            targetLineIndex: 2,
            explanation: 'Строка 03 содержит TXT-запрос с base64-строкой в качестве поддомена: `dGhpcyBpcy...` декодируется как "this is a secret exfiltrated file data". Это явный индикатор скрытого DNS-туннеля.'
          },
          {
            caseId: 'm10_log_4',
            title: 'Кейс 4: Детект подозрительного дочернего процесса в журнале EDR',
            briefing: 'Лог событий Sysmon/EDR хоста Windows. Найди строку, фиксирующую запуск командного интерпретатора из-под процесса веб-сервера IIS.',
            affinityTag: 'blue',
            artifactName: 'sysmon_event_process_create.log',
            lines: [
              'EventID: 1 (Process Create), UtcTime: 2026-02-14 11:42:01.102',
              'Image: C:\\Windows\\System32\\inetsrv\\w3wp.exe, ProcessId: 4120',
              'ParentImage: C:\\Windows\\System32\\services.exe, User: NT AUTHORITY\\SYSTEM',
              'EventID: 1 (Process Create), UtcTime: 2026-02-14 11:43:15.801',
              'ParentImage: C:\\Windows\\System32\\inetsrv\\w3wp.exe, Image: C:\\Windows\\System32\\cmd.exe',
              'CommandLine: "cmd.exe" /c whoami /all, User: IIS APPPOOL\\DefaultAppPool'
            ],
            targetLineIndex: 4,
            explanation: 'Строка 05 фиксирует аномалию Parent-Child: процесс веб-сервера w3wp.exe породил командную строку cmd.exe для выполнения команды whoami. Это прямое свидетельство исполнения веб-шелла.'
          }
        ]
      }
    }
  ],
  quiz: [
    {
      id: 'q10_1',
      question: 'Чем фильтры захвата BPF (Berkeley Packet Filter) принципиально отличаются от фильтров отображения Wireshark (Display Filters)?',
      options: [
        'Фильтры BPF работают только с протоколом Wi-Fi',
        'Фильтры BPF применяются на уровне ядра ОС до копирования пакетов в память, снижая нагрузку и исключая потери пакетов',
        'Фильтры отображения Wireshark требуют аппаратного модуля TPM',
        'Фильтры BPF переводят весь входящий трафик на русский язык'
      ],
      correctIndex: 1,
      explanation: 'BPF фильтрует пакеты в ядре сетевой подсистемы до того, как они попадут в пользовательское пространство, что критически важно при высоких скоростях трафика.',
      topicTags: ['bpf', 'wireshark', 'packet-analysis']
    },
    {
      id: 'q10_2',
      question: 'Какая функция Wireshark позволяет собрать разрозненные TCP-пакеты в единый последовательный читаемый диалог между клиентом и сервером?',
      options: ['Follow TCP Stream', 'Convert to MP3', 'Export as DNS', 'Hex Inversion'],
      correctIndex: 0,
      explanation: 'Follow TCP Stream автоматически сортирует пакеты по Seq/Ack номерам и склеивает поток данных прикладного уровня в непрерывный диалог.',
      topicTags: ['wireshark', 'follow-tcp-stream', 'traffic-analysis']
    },
    {
      id: 'q10_3',
      question: 'Какая команда SSH создает локальный порт 8080, перенаправляющий подключения на защищенный порт 80 сервера 10.10.10.50 через узел jump.corp?',
      options: [
        'ssh -L 8080:10.10.10.50:80 user@jump.corp',
        'ssh -R 80:10.10.10.50:8080 user@jump.corp',
        'ssh -D 8080 user@jump.corp',
        'ssh -X 10.10.10.50 user@jump.corp'
      ],
      correctIndex: 0,
      explanation: 'Флаг `-L [локальный_порт]:[целевой_хост]:[целевой_порт]` реализует локальный проброс портов (Local Port Forwarding).',
      topicTags: ['ssh-port-forwarding', 'pivoting', 'tunnels']
    },
    {
      id: 'q10_4',
      question: 'Какой тип туннеля поднимает команда `ssh -D 1080 user@jump.corp` для маршрутизации трафика произвольных утилит через proxychains?',
      options: ['VPN IPsec', 'Динамический SOCKS5-прокси (Dynamic Port Forwarding)', 'GRE-туннель без шифрования', 'FTP-релей'],
      correctIndex: 1,
      explanation: 'Опция `-D` запускает локальный SOCKS4/5 прокси-сервер, позволяющий утилитам вроде proxychains обращаться к любым узлам внутренней сети.',
      topicTags: ['socks-proxy', 'ssh-dynamic', 'pivoting']
    },
    {
      id: 'q10_5',
      question: 'В чем заключается когнитивная ошибка аналитика SOC под названием «борьба со скриптом» (Fighting the Script)?',
      options: [
        'В удалении файла веб-шелла или блокировке IP без расследования и устранения корневой уязвимости приложения',
        'В отказе от использования языка Python',
        'В написании слишком длинных скриптов автоматизации',
        'В установке обновлений операционной системы в рабочее время'
      ],
      correctIndex: 0,
      explanation: 'Удаление артефакта без закрытия уязвимости позволяет атакующему за считанные минуты изменить имя файла или IP и повторно захватить систему.',
      topicTags: ['incident-response', 'soc', 'root-cause']
    },
    {
      id: 'q10_6',
      question: 'Какая аномалия дерева процессов в системе обнаружения EDR однозначно указывает на выполнение команд через веб-шелл?',
      options: [
        'Процесс explorer.exe порождает процесс notepad.exe',
        'Процесс веб-сервера (nginx / w3wp.exe) порождает дочерний командный интерпретатор (cmd.exe / sh)',
        'Процесс svchost.exe запускает службу печати',
        'Антивирусный сканер проверяет системный диск C:'
      ],
      correctIndex: 1,
      explanation: 'Веб-серверы в штатном режиме не должны порождать интерактивные командные оболочки; появление sh/cmd из-под веб-сервера — классический признак веб-шелла.',
      topicTags: ['edr', 'process-tree', 'webshell-detection']
    },
    {
      id: 'q10_7',
      question: 'Какое технологическое решение Microsoft (LAPS) защищает доменную сеть от горизонтального продвижения Pass-the-Hash?',
      options: [
        'Автоматическая генерация уникального динамического пароля локального администратора для каждого компьютера домена',
        'Полное отключение протокола TCP на всех сетевых картах',
        'Принудительное удаление учетной записи Domain Admin',
        'Шифрование рабочего стола пользователя алгоритмом BitLocker'
      ],
      correctIndex: 0,
      explanation: 'LAPS (Local Administrator Password Solution) предотвращает сценарий, когда компрометация одного локального хэша открывает доступ ко всем ПК организации.',
      topicTags: ['laps', 'pass-the-hash', 'active-directory-defense']
    },
    {
      id: 'q10_8',
      question: 'Почему оператор обязан полностью удалить все загруженные веб-шеллы и бэкдоры на этапе Post-Engagement Cleanup?',
      options: [
        'Чтобы освободить место на жестком диске сервера',
        'Оставленный веб-шелл без авторизации может быть обнаружен и использован реальными злоумышленниками для взлома заказчика',
        'Файлы веб-шеллов автоматически удаляют лицензию Windows',
        'Потому что файлы PHP имеют ограниченный срок годности в 3 дня'
      ],
      correctIndex: 1,
      explanation: 'Забытые артефакты тестирования представляют непосредственную угрозу безопасности и нарушают этический и профессиональный кодекс пентестера.',
      topicTags: ['post-engagement', 'cleanup', 'ethics']
    },
    {
      id: 'q10_9',
      question: 'С какой целью в формат взаимодействия команд Purple Team включается ведение подробного Action Log (Timeline) с метками времени UTC?',
      options: [
        'Для начисления почасовой оплаты парковки автомобилей аудиторов',
        'Для точной сверки действий атакующих с журналами SIEM/EDR защитников и калибровки правил обнаружения',
        'Для автоматической публикации результатов в социальных сетях',
        'Для проверки скорости печати текста на клавиатуре'
      ],
      correctIndex: 1,
      explanation: 'Сверка хронологии Red Team с алертами Blue Team позволяет точно выяснить, какие техники были детектированы, а какие прошли незамеченными.',
      topicTags: ['purple-team', 'timeline', 'siem-correlation']
    },
    {
      id: 'q10_10',
      question: 'По какому признаку сетевой аналитик может обнаружить попытку скрытой эксфильтрации данных через протокол DNS (DNS Tunnelling)?',
      options: [
        'По отправке запросов на IP-адрес 127.0.0.1',
        'По аномально высокой длине поддоменов (содержащих base64/hex) и аномальному объему запросов типа TXT',
        'По полному отключению сетевого кабеля',
        'По снижению яркости монитора администратора'
      ],
      correctIndex: 1,
      explanation: 'DNS-туннели кодируют данные в длинные метки поддоменов (до 63 символов на метку), генерируя аномальную энтропию и множество нестандартных TXT/NULL запросов.',
      topicTags: ['dns-tunneling', 'data-exfiltration', 'network-forensics']
    },
    {
      id: 'q10_11',
      question: 'Какой фильтр Wireshark выделит только кадры ARP с фиксацией дублирования IP-адресов в локальном сегменте?',
      options: ['arp.duplicate-address-detected', 'eth.type == 0x0800', 'ip.dst == 255.255.255.255', 'tcp.port == 80'],
      correctIndex: 0,
      explanation: 'Фильтр `arp.duplicate-address-detected` активируется диссектором Wireshark при фиксации двух разных MAC-адресов для одного IP-адреса.',
      topicTags: ['wireshark-filters', 'arp-spoofing', 'forensics']
    },
    {
      id: 'q10_12',
      question: 'Что означает сбор информации о хосте под термином Pillaging на этапе пост-эксплуатации?',
      options: [
        'Физическая кража системного блока из офиса заказчика',
        'Автоматизированный или ручной поиск паролей, ключей SSH, токенов, маршрутов и смежных сетей на скомпрометированном хосте',
        'Удаление резервных копий операционной системы',
        'Переустановка операционной системы на Linux'
      ],
      correctIndex: 1,
      explanation: 'Pillaging — это этап извлечения ценных учетных данных, конфигурационных файлов и сетевых интерфейсов с уже захваченной системы для развития атаки.',
      topicTags: ['pillaging', 'post-exploitation', 'reconnaissance']
    },
    {
      id: 'q10_13',
      question: 'Какой параметр утилиты tshark позволяет применить фильтр отображения Wireshark Display Filter к анализируемому дампу PCAP?',
      options: ['-r', '-Y', '-w', '-i'],
      correctIndex: 1,
      explanation: 'Параметр `-Y` задает фильтр отображения (Display Filter) при чтении файла дампа в tshark.',
      topicTags: ['tshark', 'cli-tools', 'packet-analysis']
    },
    {
      id: 'q10_14',
      question: 'Что такое Jitter (джиттер) в конфигурации вредоносного маяка C2 (Command & Control) и зачем он нужен?',
      options: [
        'Случайное варьирование интервала времени между сессиями связи для обхода детекторов периодического сетевого трафика',
        'Увеличение громкости звуковых уведомлений при подключении',
        'Принудительное сжатие передаваемых картинок',
        'Использование двух разных кабелей питания'
      ],
      correctIndex: 0,
      explanation: 'Джиттер добавляет случайную погрешность (например, +/- 30%) к интервалу маякования, разрушая математическую периодичность, по которой C2 вычисляется системами SIEM/NDR.',
      topicTags: ['c2-evasion', 'jitter', 'threat-hunting']
    },
    {
      id: 'q10_15',
      question: 'Какое главное действие должна предпринять команда Blue Team при обнаружении активного скомпрометированного сервера во внутреннем сегменте?',
      options: [
        'Немедленно опубликовать информацию в СМИ',
        'Сетевая изоляция скомпрометированного узла (Network Containment) для предотвращения горизонтального распространения угрозы',
        'Удаление всех антивирусных программ с хоста',
        'Выключение электричества во всем здании'
      ],
      correctIndex: 1,
      explanation: 'Первый шаг реагирования (Containment) — изоляция хоста от сети (через EDR или отключение порта свитча), чтобы блокировать действия злоумышленника и сохранить дампы оперативной памяти для расследования.',
      topicTags: ['containment', 'incident-response', 'blue-team']
    }
  ]
};
