import type { CurriculumModule } from '../types';

export const MODULE_12_DATA: CurriculumModule = {
  moduleId: 'mod_12_windows_internals_powershell_and_ad',
  moduleNumber: 12,
  track: 'shared',
  sectorId: 2,
  title: 'Внутренности Windows, боевой PowerShell и атаки на Active Directory',
  subtitle: 'NTFS vs Share permissions, системные процессы, SeImpersonatePrivilege + Potato, Unquoted Paths, Kerberoasting, AS-REP Roasting и BloodHound',
  estimatedMinutes: 70,
  examXp: 450,
  completionMessage: 'МОДУЛЬ 12 ЗАВЕРШЕН! Ты постиг сложнейшую доменную экосистему Windows: от внутренней механики процессов и прав NTFS до перехвата SYSTEM через Potato-эксплойты и атак Kerberoasting/AS-REP Roasting на Active Directory!',
  lessons: [
    {
      lessonId: 'les_12_1',
      title: '12.1. Внутренняя архитектура Windows: ядро, процессы и модель прав',
      screens: [
        {
          screenId: '12_1_s1',
          title: 'Модель безопасности Windows: Security Descriptors, DACL и NTFS vs Share Permissions',
          content: 'Безопасность Windows построена на дескрипторах безопасности (Security Descriptors), ассоциированных с каждым объектом ОС (файлы, ключи реестра, процессы, сервисы). Дескриптор содержит список избирательного контроля доступа (DACL), состоящий из записей ACE (Access Control Entry), и системный список аудита (SACL).',
          bullets: [
            '**Приоритет запрета (Deny Overrides Allow):** В рамках одного уровня наследования явное запрещающее правило (Explicit Deny) всегда превалирует над любым разрешающим (Allow).',
            '**NTFS vs SMB Share Permissions:** При доступе по сети права рассчитываются как наиболее строгая комбинация (логическое пересечение / Most Restrictive). Если шара SMB дает Full Control, а права NTFS разрешают только Read — пользователь получит только Read.',
            '**Утилита icacls:** Штатный инструмент управления списками доступа NTFS. Позволяет проверять права (`icacls file.txt`), сбрасывать наследование и выявлять опасные разрешения `(F)` — Full Access, `(M)` — Modify, `(W)` — Write.',
            '**Токены доступа (Access Tokens):** Объект ядра, создаваемый процессом lsass.exe при аутентификации. Содержит SID пользователя, SID групп, список назначенных привилегий (Privileges) и уровень целостности (Integrity Level).'
          ]
        },
        {
          screenId: '12_1_s2',
          title: 'Критические системные процессы Windows и правила выявления самозванцев',
          content: 'Для защиты хоста и выявления малвари форензик-аналитик обязан досконально знать нормальное дерево процессов Windows. Отклонение родительского процесса (Parent PID), нетипичный путь или имя пользователя выдают внедрение атакующего.',
          bullets: [
            '**System (PID 4):** Поток режима ядра (Kernel Mode). Не имеет родителя, исполняется от NT AUTHORITY\\SYSTEM.',
            '**smss.exe (Session Manager Subsystem):** Первый процесс пользовательского режима, инициализирует сессии 0 (службы) и 1+ (пользователи).',
            '**csrss.exe и wininit.exe:** Client/Server Runtime Subsystem и инициализатор подсистем. wininit порождает services.exe, lsass.exe и lsasm.exe.',
            '**services.exe (SCM):** Service Control Manager, управляет всеми фоновыми службами Windows и драйверами.',
            '**lsass.exe (Local Security Authority):** Отвечает за аутентификацию, проверку политик и хранение секретов в памяти (NTLM-хэши, билеты Kerberos). Всегда располагается строго в C:\\Windows\\System32\\lsass.exe и запускается от SYSTEM.',
            '**svchost.exe (Service Host):** Универсальный контейнер для запуска служб из DLL. В системе их всегда несколько десятков, но родителем всегда обязан быть services.exe.'
          ]
        }
      ],
      interactive: {
        type: 'role_matcher',
        title: 'Лаба 12.1: Диагностика процессов, прав доступа NTFS и сетевых шар Windows',
        optionsPool: [
          'lsass.exe',
          'svchost.exe',
          'smss.exe',
          'services.exe',
          'NTFS Deny Override',
          'SMB vs NTFS Intersection'
        ],
        cases: [
          {
            caseId: 'm12_rm_1',
            scenario: 'Процесс отвечает за хранение NTLM-хэшей и проверку тикетов Kerberos в памяти. Расположен в C:\\Windows\\System32\\ и запущен от SYSTEM.',
            correctAnswer: 'lsass.exe',
            explanation: 'lsass.exe (Local Security Authority Subsystem Service) обеспечивает хранение учетных данных в памяти и является главной целью утилит Mimikatz / ProcDump.'
          },
          {
            caseId: 'm12_rm_2',
            scenario: 'Многопоточный хост-контейнер для динамических библиотек .dll, выполняющих функции системных служб. Всегда порождается процессом services.exe.',
            correctAnswer: 'svchost.exe',
            explanation: 'svchost.exe группирует службы Windows по разделяемым процессам на основе ключей реестра SvchostGroup.'
          },
          {
            caseId: 'm12_rm_3',
            scenario: 'Диспетчер управления службами (SCM), запускающий фоновые сервисы и драйверы при старте операционной системы.',
            correctAnswer: 'services.exe',
            explanation: 'services.exe выступает Service Control Manager и управляет жизненным циклом сервисов Windows.'
          },
          {
            caseId: 'm12_rm_4',
            scenario: 'Первый процесс режима пользователя (Session Manager), инициализирующий изолированные сессии для системных демонов и пользовательских рабочих столов.',
            correctAnswer: 'smss.exe',
            explanation: 'smss.exe создает сессию 0 для сервисов и отдельные сессии для входа каждого интерактивного пользователя.'
          },
          {
            caseId: 'm12_rm_5',
            scenario: 'Пользователь входит в группу Developers с правом Allow Write на папку, но также входит в группу Interns с правилом Deny Write. Доступ на запись блокируется.',
            correctAnswer: 'NTFS Deny Override',
            explanation: 'В модели безопасности NTFS явный запрет (Explicit Deny) безоговорочно аннулирует любые разрешения Allow.'
          },
          {
            caseId: 'm12_rm_6',
            scenario: 'Сетевая шара SMB имеет права Everyone: Full Control, но локальный диск NTFS настроен как Everyone: Read-Only. Пользователь по сети может только читать.',
            correctAnswer: 'SMB vs NTFS Intersection',
            explanation: 'При сетевом доступе итоговые привилегии определяются пересечением прав Share и NTFS по принципу наиболее строгого ограничения.'
          }
        ]
      }
    },
    {
      lessonId: 'les_12_2',
      title: '12.2. Боевой PowerShell для аудита и обход базовых защит',
      screens: [
        {
          screenId: '12_2_s1',
          title: 'Объектный конвейер PowerShell и командлеты глубокого аудита',
          content: 'В отличие от командных интерпретаторов Unix и cmd.exe, работающих с неструктурированными потоками текста, PowerShell оперирует полноценными объектами .NET. Это позволяет фильтровать данные по именам свойств без использования сложных регулярных выражений.',
          bullets: [
            '**Конвейер объектов:** Команда `Get-Process | Where-Object { $_.CPU -gt 50 } | Select-Object Name, Id, CPU` оперирует типизированными свойствами процессов.',
            '**Аудит файловой системы:** `Get-ChildItem -Path C:\\ -Recurse -Filter *.kdbx -ErrorAction SilentlyContinue` осуществляет поиск баз данных KeePass по всем накопителям.',
            '**Навигация по реестру:** PowerShell монтирует реестр Windows как логические диски: `Get-ItemProperty HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run` выводит программы автозапуска.',
            '**Аудит сетевых служб:** Командлет `Get-NetTCPConnection -State Listen` заменяет утилиту netstat и возвращает объекты с PID владельца сокета.'
          ]
        },
        {
          screenId: '12_2_s2',
          title: 'ExecutionPolicy, AMSI и техники безагентного выполнения скриптов',
          content: 'Политика выполнения ExecutionPolicy (Restricted, AllSigned, RemoteSigned, Unrestricted, Bypass) не является рубежом безопасности (Security Boundary). Это защита от непреднамеренного исполнения непроверенных скриптов пользователем.',
          bullets: [
            '**Обход ExecutionPolicy:** Флаг `-ExecutionPolicy Bypass` в аргументах запуска powershell.exe отключает любые блокировки скриптов .ps1.',
            '**Чтение скрипта через конвейер:** `Get-Content exploit.ps1 | powershell.exe -` исполняет код прямо из памяти без проверки политик файла.',
            '**Закодированные команды (-EncodedCommand):** Запуск кода в base64 (UTF-16LE). Позволяет передавать сложные команды без экранирования спецсимволов.',
            '**Риски старых версий (PowerShell v2):** Вызов `powershell.exe -Version 2` откатывает интерпретатор к версии без поддержки AMSI (Antimalware Scan Interface) и ScriptBlock Logging, что часто используется атакующими для обхода антивирусов.'
          ]
        }
      ],
      interactive: {
        type: 'cli_builder',
        title: 'Лаба 12.2: Сборка боевых команд аудита и обхода политик PowerShell',
        rounds: [
          {
            roundId: 'r12_2_1',
            title: 'Раунд 1: Поиск файлов с ключевым словом "password" рекурсивно',
            scenario: 'Найдите все текстовые файлы в каталоге C:\\Users с подавлением ошибок доступа и отфильтруйте строки с паролями',
            affinityTag: 'red',
            terminalContext: 'Поиск незашифрованных учетных данных в домашних каталогах пользователей.',
            targetCommand: 'Get-ChildItem -Path C:\\Users -Recurse -Filter *.txt -ErrorAction SilentlyContinue | Select-String "password"',
            tokensPool: ['Get-ChildItem', '-Path', 'C:\\Users', '-Recurse', '-Filter', '*.txt', '-ErrorAction', 'SilentlyContinue', '|', 'Select-String', '"password"', 'Get-Content', 'grep', 'dir'],
            successOutput: 'C:\\Users\\dev\\notes.txt:14: admin_password = Summer2026!Secret\n[+] Обнаружены сохраненные учетные данные в текстовом файле.',
            explanation: 'Get-ChildItem рекурсивно ищет текстовые файлы, подавляя Permission Denied через SilentlyContinue, а Select-String парсит содержимое на наличие слова password.'
          },
          {
            roundId: 'r12_2_2',
            title: 'Раунд 2: Выгрузка служб с автоматическим запуском, находящихся в статусе Stopped',
            scenario: 'Сформируйте запрос через Get-Service для выявления незапущенных служб автозапуска (потенциальные векторы DLL Hijacking / битых путей)',
            affinityTag: 'blue',
            terminalContext: 'Инвентаризация аномалий конфигурации системных служб Windows.',
            targetCommand: 'Get-Service | Where-Object { $_.StartType -eq "Automatic" -and $_.Status -eq "Stopped" }',
            tokensPool: ['Get-Service', '|', 'Where-Object', '{', '$_.StartType', '-eq', '"Automatic"', '-and', '$_.Status', '-eq', '"Stopped"', '}', 'Select-Object', 'sc', 'query'],
            successOutput: 'Status   Name               DisplayName\n------   ----               -----------\nStopped  VulnUpdateSvc      Vulnerable Updater Service\n[+] Найдена незапущенная служба с типом запуска Automatic.',
            explanation: 'Where-Object фильтрует службы по двум логическим условиям: режим Automatic и текущее состояние Stopped.'
          },
          {
            roundId: 'r12_2_3',
            title: 'Раунд 3: Скрытый запуск PowerShell в режиме полного обхода ExecutionPolicy',
            scenario: 'Запустите команду whoami /all через powershell.exe без загрузки профиля, в скрытом окне и с флагом Bypass',
            affinityTag: 'red',
            terminalContext: 'Запуск полезной нагрузки или аудита без создания всплывающего окна консоли.',
            targetCommand: 'powershell.exe -ExecutionPolicy Bypass -NoProfile -WindowStyle Hidden -Command "whoami /all"',
            tokensPool: ['powershell.exe', '-ExecutionPolicy', 'Bypass', '-NoProfile', '-WindowStyle', 'Hidden', '-Command', '"whoami /all"', 'cmd.exe', '-v', '2', 'runas'],
            successOutput: '[+] Команда whoami /all успешно выполнена в фоновом режиме без блокировки ExecutionPolicy.',
            explanation: 'Комбинация -ExecutionPolicy Bypass -NoProfile -WindowStyle Hidden обеспечивает скрытое выполнение команд без срабатывания базовых системных ограничений.'
          },
          {
            roundId: 'r12_2_4',
            title: 'Раунд 4: Опрос сетевых интерфейсов через WMI/CIM командлет',
            scenario: 'Получите список активных IP-конфигураций сетевых адаптеров через Get-CimInstance',
            affinityTag: 'blue',
            terminalContext: 'Сбор сетевых настроек хоста через подсистему Common Information Model.',
            targetCommand: 'Get-CimInstance -ClassName Win32_NetworkAdapterConfiguration -Filter "IPEnabled = \'True\'"',
            tokensPool: ['Get-CimInstance', '-ClassName', 'Win32_NetworkAdapterConfiguration', '-Filter', '"IPEnabled = \'True\'"', 'Get-WmiObject', 'ipconfig', 'Select-Object'],
            successOutput: 'IPAddress: {10.10.10.55, fe80::...}\nDefaultIPGateway: {10.10.10.1}\n[+] Сетевая конфигурация активного адаптера извлечена через CIM.',
            explanation: 'Get-CimInstance заменяет устаревший Get-WmiObject, опрашивая класс Win32_NetworkAdapterConfiguration с фильтром IPEnabled.'
          }
        ]
      }
    },
    {
      lessonId: 'les_12_3',
      title: '12.3. Эскалация привилегий в Windows (Local Privilege Escalation)',
      screens: [
        {
          screenId: '12_3_s1',
          title: 'Токены олицетворения: привилегия SeImpersonatePrivilege и семейство Potato',
          content: 'Привилегия SeImpersonatePrivilege (вместе с SeAssignPrimaryTokenPrivilege) позволяет процессу олицетворять токен безопасности любого другого клиента. Она по умолчанию назначена сервисным учетным записям (NETWORK SERVICE, LOCAL SERVICE, IIS AppPool, MSSQL).',
          bullets: [
            '**Механика атак Potato (PrintSpoofer, GodPotato, JuicyPotato):** Эксплойт запускает локальный RPC/DCOM-сервер или слушатель именованных каналов (Named Pipes) и заставляет системную службу с правами SYSTEM аутентифицироваться на нем.',
            '**Захват токена:** В момент аутентификации эксплойт перехватывает токен олицетворения SYSTEM и использует его в системном вызове `CreateProcessWithTokenW()` или `CreateProcessAsUserW()`.',
            '**Мгновенный SYSTEM:** В результате атакующий получает командную оболочку с наивысшими правами на локальном хосте.',
            '**Защита:** Лишение сервисных учетных записей привилегии SeImpersonatePrivilege и своевременное обновление операционной системы.'
          ]
        },
        {
          screenId: '12_3_s2',
          title: 'Ошибки служб: Unquoted Service Paths, слабые права реестра и AlwaysInstallElevated',
          content: 'Помимо эксплойтов ядра, эскалация привилегий часто строится на системных ошибках конфигурации, допущенных сторонним программным обеспечением.',
          bullets: [
            '**Unquoted Service Paths:** Если путь к исполняемому файлу службы содержит пробелы и не заключен в кавычки (например, `C:\\Program Files\\My App\\service.exe`), Windows ищет исполняемый файл последовательно: `C:\\Program.exe`, затем `C:\\Program Files\\My.exe`. Запись вредоносного бинарника по промежуточному пути дает запуск от SYSTEM при старте службы.',
            '**Слабые права на службы и бинарники:** Если непривилегированный пользователь имеет права записи `(W)` или смены конфигурации службы `SERVICE_CHANGE_CONFIG`, можно подменить путь бинарника командой `sc config ServiceName binPath= "cmd.exe /c ..."`',
            '**AlwaysInstallElevated:** Политика реестра, разрешающая обычным пользователям устанавливать MSI-пакеты с правами SYSTEM (`HKLM` и `HKCU` имеют значение 1). Атакующий генерирует пейлоад `msfvenom -p windows/x64/shell_reverse_tcp ... -f msi` и устанавливает его через `msiexec /quiet /qn /i exploit.msi`.',
            '**winPEAS.exe:** Утилита всесторонней автоматизации поиска векторов эскалации прав в Windows.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription: 'Запрос whoami /priv выводит активную привилегию SeImpersonatePrivilege. Запуск бинарника GodPotato.exe принуждает подсистему DCOM локально подключиться к именованному каналу pipe. Эксплойт перехватывает токен олицетворения учетной записи NT AUTHORITY\\SYSTEM и спавнит дочерний процесс cmd.exe с максимальными правами хоста.',
        voiceoverText: 'Привилегия SeImpersonatePrivilege у сервисной учетной записи — это гарантированный root в Windows. Олицетворение токена через именованный канал или RPC позволяет получить шелл SYSTEM за доли секунды.'
      },
      interactive: {
        type: 'log_inspector',
        title: 'Лаба 12.3: Анализ артефактов эскалации привилегий Windows',
        cases: [
          {
            caseId: 'm12_log_1',
            title: 'Кейс 1: Анализ назначенных привилегий сервисной учетной записи',
            briefing: 'Изучите вывод команды whoami /priv. Найдите строку с опасной привилегией олицетворения токенов клиентов.',
            affinityTag: 'red',
            artifactName: 'whoami_priv_output.log',
            lines: [
              'PRIVILEGES INFORMATION',
              '----------------------',
              'Privilege Name                Description                               State',
              'SeAssignPrimaryTokenPrivilege Replace a process level token             Disabled',
              'SeIncreaseQuotaPrivilege      Adjust memory quotas for a process        Disabled',
              'SeImpersonatePrivilege        Impersonate a client after authentication Enabled',
              'SeCreateGlobalPrivilege       Create global objects                     Enabled',
              'SeChangeNotifyPrivilege       Bypass traverse checking                  Enabled'
            ],
            targetLineIndex: 5,
            explanation: 'Строка 06 содержит включенную привилегию SeImpersonatePrivilege. Это позволяет задействовать утилиты GodPotato или PrintSpoofer для немедленного повышения прав до NT AUTHORITY\\SYSTEM.'
          },
          {
            caseId: 'm12_log_2',
            title: 'Кейс 2: Обнаружение незакавыченного пути службы (Unquoted Service Path)',
            briefing: 'Проанализируйте конфигурацию службы из sc qc. Выделите строку с путем запуска, содержащим пробелы без кавычек.',
            affinityTag: 'red',
            artifactName: 'sc_qc_vulnerable_service.txt',
            lines: [
              '[SC] QueryServiceConfig SUCCESS',
              'SERVICE_NAME: VulnerableUpdater',
              '        TYPE               : 10  WIN32_OWN_PROCESS',
              '        START_TYPE         : 2   AUTO_START',
              '        ERROR_CONTROL      : 1   NORMAL',
              '        BINARY_PATH_NAME   : C:\\Program Files\\Enterprise Software\\updater.exe',
              '        LOAD_ORDER_GROUP   :',
              '        TAG                : 0',
              '        DISPLAY_NAME       : Enterprise Background Updater',
              '        DEPENDENCIES       : RPCSS',
              '        SERVICE_START_NAME : LocalSystem'
            ],
            targetLineIndex: 5,
            explanation: 'Строка 06 содержит незакавыченный BINARY_PATH_NAME с пробелами. Если пользователь имеет право записи в C:\\ или C:\\Program Files, размещение C:\\Program.exe приведет к его выполнению от LocalSystem при перезапуске.'
          },
          {
            caseId: 'm12_log_3',
            title: 'Кейс 3: Аудит реестра на предмет уязвимости AlwaysInstallElevated',
            briefing: 'Изучите вывод запроса ключей реестра Installer. Выделите строку, разрешающую непривилегированную установку MSI от имени SYSTEM.',
            affinityTag: 'red',
            artifactName: 'always_install_elevated.reg',
            lines: [
              'HKEY_LOCAL_MACHINE\\SOFTWARE\\Policies\\Microsoft\\Windows\\Installer',
              '    EnableAdminTSRemote    REG_DWORD    0x0',
              '    SafeForScripting       REG_DWORD    0x0',
              '    AlwaysInstallElevated  REG_DWORD    0x1',
              '    Logging                REG_SZ       voicewarmup'
            ],
            targetLineIndex: 3,
            explanation: 'Строка 04 устанавливает значение AlwaysInstallElevated в 0x1. В сочетании с аналогичной настройкой в HKCU это позволяет выполнить вредоносный MSI-пакет с правами суперпользователя Windows.'
          },
          {
            caseId: 'm12_log_4',
            title: 'Кейс 4: Проверка списков контроля доступа файла службы через icacls',
            briefing: 'Проанализируйте вывод icacls для исполняемого файла сторонней службы. Выделите запись, предоставляющую группе обычных пользователей полные права.',
            affinityTag: 'blue',
            artifactName: 'icacls_service_binary.log',
            lines: [
              'C:\\Services\\BackupAgent\\agent.exe NT AUTHORITY\\SYSTEM:(F)',
              '                                   BUILTIN\\Administrators:(F)',
              '                                   BUILTIN\\Users:(F)',
              '                                   NT AUTHORITY\\Authenticated Users:(RX)',
              'Successfully processed 1 files; Failed processing 0 files'
            ],
            targetLineIndex: 2,
            explanation: 'Строка 03 наделяет встроенную группу обычных пользователей BUILTIN\\Users правами Full Control (F). Любой локальный пользователь может перезаписать agent.exe своим бэкдором.'
          }
        ]
      }
    },
    {
      lessonId: 'les_12_4',
      title: '12.4. Архитектура Active Directory и векторы компрометации домена',
      screens: [
        {
          screenId: '12_4_s1',
          title: 'Компоненты Active Directory: контроллеры домена, NTDS.dit и протокол Kerberos',
          content: 'Active Directory Domain Services (AD DS) — централизованная база данных и система управления удостоверениями корпоративной инфраструктуры. Компрометация одного доменного аккаунта часто ведет к захвату всего леса доменов.',
          bullets: [
            '**Domain Controller (DC):** Сервер, обслуживающий аутентификацию и репликацию. Хранилищем всех учетных записей, групп и NTLM-хэшей паролей выступает файл базы данных `%SystemRoot%\\NTDS\\ntds.dit`.',
            '**Учетная запись krbtgt:** Специальная системная учетная запись KDC. Её хэш используется для шифрования билетов TGT. Владение хэшем krbtgt позволяет создать Golden Ticket (любой пользователь, любые группы, срок действия 10 лет).',
            '**Kerberos аутентификация:** Пользователь отправляет AS-REQ -> KDC отвечает AS-REP (содержит TGT) -> Пользователь запрашивает доступ к сервису через TGS-REQ -> KDC возвращает билет TGS, зашифрованный хэшем сервисного аккаунта.',
            '**Групповые политики (GPO):** Механизм централизованной настройки реестра, прав и скриптов входа для тысяч рабочих станций.'
          ]
        },
        {
          screenId: '12_4_s2',
          title: 'Ключевые векторы атак: Kerberoasting, AS-REP Roasting, BloodHound и DCSync',
          content: 'Атаки на Active Directory эксплуатируют легитимные архитектурные особенности протоколов Kerberos, LDAP и механизмов репликации каталога.',
          bullets: [
            '**Kerberoasting:** Любой доменный пользователь может запросить билет TGS для сервисной учетной записи с зарегистрированным Service Principal Name (SPN). Билет TGS зашифрован NTLM-хэшем сервиса. Атакующий выгружает билет и перебирает пароль оффлайн в Hashcat (режим 13100).',
            '**AS-REP Roasting:** Если у пользователя установлен атрибут `DONT_REQ_PREAUTH` (Kerberos pre-authentication disabled), KDC отправляет ответ AS-REP без требования предварительного подтверждения пароля. Зашифрованная часть ответа перебирается оффлайн (режим 18200).',
            '**BloodHound:** Инструмент визуализации графов связей в Active Directory (Neo4j). Строит кратчайшие скрытые цепочки эскалации прав (например: User -> GenericAll -> Group -> ForceChangePassword -> Domain Admin).',
            '**DCSync:** Эксплуатация легитимного протокола репликации DRSUAPI (`GetNCChanges`). Если учетка обладает правами `DS-Replication-Get-Changes-All`, утилита `secretsdump.py` или Mimikatz запрашивает хэш krbtgt и любого пользователя у контроллера домена без внедрения кода на сам DC.'
          ]
        }
      ],
      interactive: {
        type: 'vector_triage',
        title: 'Лаба 12.4: Тактическое реагирование и противодействие доменным атакам Active Directory',
        scenarios: [
          {
            scenarioId: 'm12_vt_1',
            title: 'Сценарий 1: Обнаружение активности Kerberoasting в корпоративном домене',
            roleBadge: 'BLUE TEAM // REMEDIATION',
            affinityTag: 'blue',
            context: 'SIEM зафиксировала всплеск запросов билетов TGS с типом шифрования RC4 (0x17) для сервисного аккаунта srv_sql с установленным SPN MSSQLSvc/dc01.corp.local.',
            options: [
              {
                optionId: 'opt_12_1_a',
                label: 'Сменить пароль сервисной учетной записи srv_sql на сложный 30-значный и перевести шифрование билетов Kerberos на AES-256 (AES-128/256 enctypes)',
                metricsBadge: 'Эффективность: 10/10 | Устойчивость: MAX | Защита от перебора',
                isOptimal: true,
                consequenceLog: '[+] Сервисный аккаунт переведен на криптостойкий пароль и AES-шифрование. Оффлайн-перебор в Hashcat стал математически нереализуем.',
                explanation: 'Сложные пароли свыше 25 символов делают оффлайн-перебор TGS невозможным, а исключение RC4 блокирует быстрый взлом.'
              },
              {
                optionId: 'opt_12_1_b',
                label: 'Удалить Service Principal Name (SPN) с сервисной учетной записи без согласования с администраторами БД',
                metricsBadge: 'Эффективность: 2/10 | Сбой сервиса: КРИТИЧЕСКИЙ',
                isOptimal: false,
                consequenceLog: '[-] База данных MSSQL перестала принимать доменную аутентификацию пользователей. Бизнес-процессы остановились.',
                explanation: 'Удаление SPN разрушает работу приложений, требующих авторизации Kerberos.'
              }
            ]
          },
          {
            scenarioId: 'm12_vt_2',
            title: 'Сценарий 2: Защита учетных записей от атаки AS-REP Roasting',
            roleBadge: 'BLUE TEAM // REMEDIATION',
            affinityTag: 'blue',
            context: 'Сканирование домена показало наличие учетной записи contractor_backup с установленным флагом DONT_REQ_PREAUTH (Do not require Kerberos preauthentication).',
            options: [
              {
                optionId: 'opt_12_2_a',
                label: 'Снять флаг DONT_REQ_PREAUTH в свойствах учетной записи Active Directory и принудительно активировать пре-аутентификацию Kerberos',
                metricsBadge: 'Эффективность: 10/10 | Безопасность: MAX | Соответствие стандарту',
                isOptimal: true,
                consequenceLog: '[+] Пре-аутентификация Kerberos включена. Запросы AS-REP без знания хэша пароля более не отдаются контроллером домена.',
                explanation: 'Активация Kerberos Pre-Authentication полностью устраняет вектор AS-REP Roasting, так как KDC не вернет зашифрованный тикет без валидного штампа времени.'
              },
              {
                optionId: 'opt_12_2_b',
                label: 'Оставить флаг включенным, но сократить срок действия пароля пользователя до 3 дней',
                metricsBadge: 'Эффективность: 3/10 | Риск: ВЫСОКИЙ | Временное решение',
                isOptimal: false,
                consequenceLog: '[-] Атакующий успел запросить AS-REP и расшифровал текущий пароль в течение 30 минут с помощью rockyou.txt.',
                explanation: 'Частая смена пароля не защищает от перебора слабых паролей по словарю, пока отключена предварительная аутентификация.'
              }
            ]
          },
          {
            scenarioId: 'm12_vt_3',
            title: 'Сценарий 3: Ликвидация скрытых путей эскалации прав, выявленных BloodHound',
            roleBadge: 'BLUE TEAM // REMEDIATION',
            affinityTag: 'blue',
            context: 'Граф BloodHound выявил путь атаки: группа Helpdesk имеет право GenericAll на объект группы IT-Admins, члены которой входят в Domain Admins.',
            options: [
              {
                optionId: 'opt_12_3_a',
                label: 'Отозвать избыточное право GenericAll у группы Helpdesk и внедрить принцип минимальных привилегий с делегированием только сброса паролей на OU пользователей',
                metricsBadge: 'Эффективность: 10/10 | Архитектура: Tier Model | Риск устранен',
                isOptimal: true,
                consequenceLog: '[+] Избыточные права ACL удалены. Скрытый путь к правам Domain Admin в графе BloodHound разорван.',
                explanation: 'Право GenericAll позволяет напрямую изменять членство в группах администраторов. Точечное делегирование исключает захват домена через первую линию поддержки.'
              },
              {
                optionId: 'opt_12_3_b',
                label: 'Заблокировать запуск SharpHound на рабочих станциях антивирусной сигнатурой',
                metricsBadge: 'Эффективность: 2/10 | Evasion: ЛЕГКИЙ | Обход защиты',
                isOptimal: false,
                consequenceLog: '[-] Атакующий скомпилировал SharpHound с обфускацией и успешно выгрузил граф через стандартные LDAP-запросы.',
                explanation: 'Блокировка одного инструмента не устраняет архитектурную уязвимость в списках доступа Active Directory (ACL/DACL).'
              }
            ]
          },
          {
            scenarioId: 'm12_vt_4',
            title: 'Сценарий 4: Блокирование атаки DCSync и защита репликации каталога',
            roleBadge: 'BLUE TEAM // REMEDIATION',
            affinityTag: 'blue',
            context: 'Утилита mimikatz выполнила команду lsadump::dcsync под учетной записью скомпрометированного сервиса sync_svc. В SIEM зафиксировано обращение к API DRSUAPI.',
            options: [
              {
                optionId: 'opt_12_4_a',
                label: 'Изолировать учетную запись sync_svc, проверить и удалить расширенные права Replicating Directory Changes / Replicating Directory Changes All, инициировать двойную смену пароля krbtgt',
                metricsBadge: 'Эффективность: 10/10 | Ликвидация последствий: ПОЛНАЯ | Kill Golden Ticket',
                isOptimal: true,
                consequenceLog: '[+] Права репликации сняты. Двойная смена пароля krbtgt сделала недействительными все ранее выпущенные TGT и Golden Tickets.',
                explanation: 'Права DCSync должны иметь только сами контроллеры домена. Двойная смена пароля krbtgt (с интервалом в 10 часов для репликации) аннулирует любые созданные атакующим билеты Golden Ticket.'
              },
              {
                optionId: 'opt_12_4_b',
                label: 'Перезагрузить контроллер домена и заблокировать порт LDAP 389 на брандмауэре',
                metricsBadge: 'Эффективность: 1/10 | Сбой домена: ПОЛНЫЙ | Деструктивно',
                isOptimal: false,
                consequenceLog: '[-] Блокировка LDAP нарушила работу всей доменной инфраструктуры. Выпущенные Golden Tickets остались валидными.',
                explanation: 'Перезагрузка DC не отзывает билеты Kerberos, а блокировка LDAP парализует работу пользователей.'
              }
            ]
          }
        ]
      }
    }
  ],
  quiz: [
    {
      id: 'q12_1',
      question: 'Какой системный процесс Windows отвечает за аутентификацию пользователей, генерацию маркеров доступа и хранение хэшей NTLM в оперативной памяти?',
      options: ['lsass.exe', 'services.exe', 'csrss.exe', 'svchost.exe'],
      correctIndex: 0,
      explanation: 'lsass.exe (Local Security Authority Subsystem Service) обеспечивает хранение учетных данных в памяти и является главной мишенью утилит выгрузки паролей.',
      topicTags: ['windows-processes', 'lsass']
    },
    {
      id: 'q12_2',
      question: 'Какое правило имеет безусловный приоритет в модели избирательного контроля доступа NTFS на одном уровне наследования?',
      options: [
        'Явный запрет (Explicit Deny) превалирует над любым разрешением (Allow)',
        'Разрешение (Allow) превалирует над запретом (Deny)',
        'Права группы Administrators отменяют все правила Deny',
        'Права SMB Share имеют приоритет над локальными правилами NTFS'
      ],
      correctIndex: 0,
      explanation: 'В архитектуре безопасности Windows правило Explicit Deny всегда аннулирует любые разрешения Allow для пользователя или его групп.',
      topicTags: ['ntfs', 'dacl', 'access-control']
    },
    {
      id: 'q12_3',
      question: 'Как рассчитываются итоговые права пользователя при обращении к файлам через сетевую папку (SMB Share), если разрешения Share и NTFS различаются?',
      options: [
        'Применяется наиболее строгое пересечение (Most Restrictive)',
        'Разрешения сетевой папки Share всегда отменяют NTFS',
        'Разрешения NTFS всегда превалируют над Share',
        'Права суммируются по принципу объединения (Union)'
      ],
      correctIndex: 0,
      explanation: 'Итоговые права сетевого доступа представляют собой логическое пересечение Share и NTFS с выбором наиболее строгого ограничения.',
      topicTags: ['smb', 'ntfs', 'share-permissions']
    },
    {
      id: 'q12_4',
      question: 'Какая привилегия Windows User Rights позволяет сервисной учетной записи повышать права до SYSTEM через эксплойты семейства Potato (PrintSpoofer, GodPotato)?',
      options: ['SeImpersonatePrivilege', 'SeShutdownPrivilege', 'SeBackupPrivilege', 'SeRemoteShutdownPrivilege'],
      correctIndex: 0,
      explanation: 'SeImpersonatePrivilege позволяет процессу олицетворять маркер безопасности привилегированного клиента после аутентификации.',
      topicTags: ['privilege-escalation', 'potato', 'seimpersonate']
    },
    {
      id: 'q12_5',
      question: 'В чем заключается уязвимость незакавыченного пути службы (Unquoted Service Path)?',
      options: [
        'Если путь к бинарнику содержит пробелы и не обрамлен кавычками, Windows пытается исполнить файлы по промежуточным именам до пробела',
        'Служба запускается без предварительной аутентификации Kerberos',
        'Служба исполняет любые DLL из каталога C:\\Windows\\Temp',
        'Служба отключает журналирование в журнале Security Event Log'
      ],
      correctIndex: 0,
      explanation: 'При пути C:\\Program Files\\App\\srv.exe операционная система последовательно ищет C:\\Program.exe, C:\\Program Files\\App.exe и лишь затем целевой бинарник.',
      topicTags: ['unquoted-paths', 'services', 'privilege-escalation']
    },
    {
      id: 'q12_6',
      question: 'Какая настройка реестра Windows разрешает установку пакетов MSI обычным пользователям с наивысшими правами NT AUTHORITY\\SYSTEM?',
      options: ['AlwaysInstallElevated', 'EnableAdminTSRemote', 'AllowInsecureGuestAuth', 'DisableRestrictedAdmin'],
      correctIndex: 0,
      explanation: 'Значение AlwaysInstallElevated = 1 в ветках HKLM и HKCU позволяет непривилегированным пользователям запускать пакеты Windows Installer от имени SYSTEM.',
      topicTags: ['registry', 'always-install-elevated', 'privilege-escalation']
    },
    {
      id: 'q12_7',
      question: 'Какой командлет PowerShell предназначен для поиска строк и шаблонов в файлах (аналог grep в Linux)?',
      options: ['Select-String', 'Where-Object', 'Get-ChildItem', 'Find-Content'],
      correctIndex: 0,
      explanation: 'Select-String выполняет поиск шаблонов и регулярных выражений в потоках текста и содержимом файлов.',
      topicTags: ['powershell', 'cli']
    },
    {
      id: 'q12_8',
      question: 'Почему политика выполнения ExecutionPolicy в PowerShell не является границей безопасности (Security Boundary)?',
      options: [
        'Она создана лишь для защиты пользователей от случайного запуска скриптов и легко обходится ключом -ExecutionPolicy Bypass или чтением из конвейера',
        'Она отключается автоматически при перезагрузке операционной системы',
        'Она применяется только к сетевым файлам SMB',
        'Она действует исключительно в 32-битных версиях Windows'
      ],
      correctIndex: 0,
      explanation: 'Microsoft официально классифицирует ExecutionPolicy как механизм предотвращения случайных ошибок, а не рубеж изоляции безопасности.',
      topicTags: ['powershell', 'execution-policy', 'evasion']
    },
    {
      id: 'q12_9',
      question: 'Какой файл на контроллере домена содержит основную базу данных Active Directory, включая все учетные записи и хэши паролей?',
      options: ['NTDS.dit', 'SAM', 'SECURITY', 'SYSTEM.dat'],
      correctIndex: 0,
      explanation: 'Файл NTDS.dit (New Technology Directory Services) представляет собой базу данных ESE, хранящую все объекты домена Active Directory.',
      topicTags: ['active-directory', 'ntds-dit']
    },
    {
      id: 'q12_10',
      question: 'Какая атака на Active Directory заключается в запросе билетов TGS для сервисных учетных записей с зарегистрированными SPN с целью оффлайн-перебора паролей?',
      options: ['Kerberoasting', 'AS-REP Roasting', 'Pass-the-Hash', 'Golden Ticket'],
      correctIndex: 0,
      explanation: 'Kerberoasting эксплуатирует легитимный механизм запроса сервисных тикетов Kerberos, зашифрованных NTLM-хэшем сервисной учетной записи.',
      topicTags: ['kerberoasting', 'kerberos', 'active-directory']
    },
    {
      id: 'q12_11',
      question: 'Для каких учетных записей Active Directory применима атака AS-REP Roasting?',
      options: [
        'Для учетных записей с установленным флагом DONT_REQ_PREAUTH (отключена предварительная аутентификация)',
        'Для всех учетных записей группы Domain Admins',
        'Исключительно для учетных записей контроллеров домена',
        'Для учетных записей с просроченным паролем'
      ],
      correctIndex: 0,
      explanation: 'Если у пользователя отключена пре-аутентификация Kerberos, KDC возвращает ответ AS-REP без подтверждения пароля, позволяя взламывать хэш оффлайн.',
      topicTags: ['as-rep-roasting', 'kerberos', 'active-directory']
    },
    {
      id: 'q12_12',
      question: 'Какой инструмент использует графовую модель Neo4j для выявления скрытых цепочек прав и путей эскалации до Domain Admin в Active Directory?',
      options: ['BloodHound', 'Wireshark', 'Metasploit', 'Nmap'],
      correctIndex: 0,
      explanation: 'BloodHound визуализирует отношения доверия, списки ACL и членство в группах Active Directory в виде графов эскалации прав.',
      topicTags: ['bloodhound', 'active-directory', 'acl']
    },
    {
      id: 'q12_13',
      question: 'Какая атака позволяет удаленно извлечь хэши паролей из Active Directory через вызов API репликации DRSUAPI без выполнения кода на контроллере домена?',
      options: ['DCSync', 'Pass-the-Ticket', 'Skeleton Key', 'Overpass-the-Hash'],
      correctIndex: 0,
      explanation: 'DCSync имитирует поведение контроллера домена при репликации через протокол MS-DRSR, запрашивая учетные данные у легитимного DC.',
      topicTags: ['dcsync', 'replication', 'active-directory']
    },
    {
      id: 'q12_14',
      question: 'Какое действие необходимо выполнить для полной нейтрализации атаки Golden Ticket после компрометации хэша учетной записи krbtgt?',
      options: [
        'Выполнить двойную смену пароля учетной записи krbtgt с интервалом, достаточным для репликации домена',
        'Перезагрузить все рабочие станции пользователей',
        'Удалить всех членов группы Domain Admins',
        'Сбросить кэш DNS на контроллерах домена'
      ],
      correctIndex: 0,
      explanation: 'Поскольку KDC хранит текущий и предыдущий хэши krbtgt для поддержки активных тикетов, требуется двухкратная смена пароля с паузой на репликацию.',
      topicTags: ['krbtgt', 'golden-ticket', 'active-directory', 'remediation']
    },
    {
      id: 'q12_15',
      question: 'Какая опасность связана с выполнением скрипта через powershell.exe -Version 2 в современных версиях Windows?',
      options: [
        'PowerShell версии 2.0 не поддерживает AMSI (интерфейс сканирования антивирусом) и ScriptBlock Logging',
        'PowerShell версии 2.0 работает только от имени SYSTEM',
        'PowerShell версии 2.0 отключает сетевой брандмауэр Windows',
        'PowerShell версии 2.0 не умеет запускать исполняемые файлы .exe'
      ],
      correctIndex: 0,
      explanation: 'Откат к устаревшей версии PowerShell 2.0 лишает ОС механизмов инспекции кода AMSI и глубокого аудита ScriptBlock Logging, облегчая обход EDR.',
      topicTags: ['powershell', 'amsi', 'defense-evasion']
    }
  ]
};
