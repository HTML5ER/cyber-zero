import type { CurriculumModule } from '../types';

export const MODULE_14_DATA: CurriculumModule = {
  moduleId: 'mod_14_password_attacks_cracking_and_lateral_auth',
  moduleNumber: 14,
  track: 'red',
  sectorId: 2,
  title: 'Атаки на пароли, криптоанализ хешей и Pass-the-Hash',
  subtitle: 'Hydra, Password Spraying, дамп SAM/LSASS, режимы Hashcat, John the Ripper rules, Pass-the-Hash via netexec, LAPS и Credential Guard',
  estimatedMinutes: 70,
  examXp: 500,
  completionMessage: 'МОДУЛЬ 14 ЗАВЕРШЕН! Ты овладел всем арсеналом атак на пароли и хэши: от перебора Hydra и спреинга Active Directory до оффлайн-крэкинга в Hashcat/John, горизонтального перемещения Pass-the-Hash и внедрения Credential Guard/LAPS!',
  lessons: [
    {
      lessonId: 'les_14_1',
      title: '14.1. Онлайн-атаки: Brute-Force, Password Spraying и Credential Stuffing',
      screens: [
        {
          screenId: '14_1_s1',
          title: 'Тактики онлайн-перебора паролей и пороги блокировки учетных записей',
          content: 'Онлайн-атаки взаимодействуют непосредственно с аутентификационным сервисом жертвы (SSH, RDP, SMB, веб-формы). Главный фактор успеха — учет политик блокировки аккаунтов (Account Lockout Threshold).',
          bullets: [
            '**Классический Brute-Force:** Проверка тысяч паролей для одной конкретной учетной записи. В корпоративной среде быстро приводит к блокировке аккаунта (после 3–5 неудачных попыток).',
            '**Password Spraying (Распыление паролей):** Проверка одного или двух популярных паролей (например, `Company2026!`, `Summer2026!`, `Welcome1`) по списку из тысяч логинов с паузой, превышающей окно сброса счетчика блокировок. Позволяет обойти пороги блокировки.',
            '**Credential Stuffing:** Использование утекших баз пар «логин:пароль» от сторонних сервисов против корпоративных порталов на основе привычки пользователей использовать одинаковые пароли.',
            '**Аудит политик:** Команда `net accounts` в Windows выводит `Lockout threshold` (порог блокировки) и `Lockout duration` (длительность блокировки).'
          ]
        },
        {
          screenId: '14_1_s2',
          title: 'Утилита сетевого перебора Hydra: синтаксис, протоколы и оптимизация',
          content: 'THC-Hydra — скоростной параллельный сетевой аудитор учетных записей, поддерживающий свыше 50 протоколов (SSH, FTP, RDP, SMB, HTTP-FORM, MySQL, LDAP).',
          bullets: [
            '**Ключи списков:** `-l <login>` (одиночный логин) против `-L <file>` (список логинов); `-p <password>` (одиночный пароль) против `-P <file>` (словарь паролей).',
            '**Управление производительностью:** Флаг `-t <threads>` задает количество параллельных потоков. Для SSH рекомендуется 4–8 потоков, для веб-форм — 16–32.',
            '**Опция немедленного выхода:** Флаг `-f` (exit on first found) останавливает перебор сразу после нахождения первой валидной пары учетных данных.',
            '**Задержки (Throttling):** Ключ `-W <seconds>` задает задержку между попытками для обхода блокировок WAF и Fail2ban.'
          ]
        }
      ],
      interactive: {
        type: 'cli_builder',
        title: 'Лаба 14.1: Сборка команд онлайн-атак перебором и проверки политик',
        rounds: [
          {
            roundId: 'r14_1_1',
            title: 'Раунд 1: Проверка политики блокировок учетных записей Windows',
            scenario: 'Запросите действующие параметры блокировки паролей в домене или на локальном хосте через утилиту net',
            affinityTag: 'blue',
            terminalContext: 'Проверка параметров Account Lockout перед началом аудита.',
            targetCommand: 'net accounts',
            tokensPool: ['net', 'accounts', 'user', 'localgroup', 'query', '/domain', 'policy'],
            successOutput: 'Lockout threshold: 5\nLockout duration (minutes): 30\nLockout observation window (minutes): 30\n[+] Параметры блокировки получены.',
            explanation: 'net accounts выводит порог блокировки, время действия и окно сброса счетчика неверных попыток ввода пароля.'
          },
          {
            roundId: 'r14_1_2',
            title: 'Раунд 2: Проведение атаки Password Spraying по протоколу SMB',
            scenario: 'Запустите распыление одного пароля Summer2026! по списку пользователей users.txt на сервис SMB хоста 10.10.10.55 в один поток',
            affinityTag: 'red',
            terminalContext: 'Обход правил блокировки учетных записей за счет распыления одного пароля.',
            targetCommand: 'hydra -L users.txt -p "Summer2026!" smb://10.10.10.55 -t 1',
            tokensPool: ['hydra', '-L', 'users.txt', '-p', '"Summer2026!"', 'smb://10.10.10.55', '-t', '1', '-P', 'ssh', '-v'],
            successOutput: '[445][smb] host: 10.10.10.55   login: ivan   password: Summer2026!\n[+] Валидная пара найдена без срабатывания блокировок.',
            explanation: 'Ключи -L (файл логинов) и -p (одиночный пароль) реализуют чистый Password Spraying, а -t 1 исключает параллельные всплески.'
          },
          {
            roundId: 'r14_1_3',
            title: 'Раунд 3: Целевой перебор SSH по словарю rockyou.txt для логина admin',
            scenario: 'Соберите команду перебора SSH хоста 10.129.2.28 для пользователя admin по словарю rockyou.txt в 4 потока',
            affinityTag: 'red',
            terminalContext: 'Аудит криптостойкости пароля администратора удаленного сервера.',
            targetCommand: 'hydra -l admin -P /usr/share/wordlists/rockyou.txt ssh://10.129.2.28 -t 4',
            tokensPool: ['hydra', '-l', 'admin', '-P', '/usr/share/wordlists/rockyou.txt', 'ssh://10.129.2.28', '-t', '4', '-L', 'ftp', '8'],
            successOutput: '[22][ssh] host: 10.129.2.28   login: admin   password: shadow123\n[+] Пароль администратора успешно определен.',
            explanation: 'Параметры -l admin, -P с путем к словарю и протокол ssh:// обеспечивают точечный перебор в 4 потока.'
          },
          {
            roundId: 'r14_1_4',
            title: 'Раунд 4: Перебор FTP-сервера с немедленным выходом при первом успехе',
            scenario: 'Запустите перебор пароля root на FTP-сервере 192.168.1.10 по словарю passwords.txt с ключом немедленной остановки',
            affinityTag: 'red',
            terminalContext: 'Быстрая валидация слабых учетных записей сетевого хранилища.',
            targetCommand: 'hydra -l root -P passwords.txt ftp://192.168.1.10 -f',
            tokensPool: ['hydra', '-l', 'root', '-P', 'passwords.txt', 'ftp://192.168.1.10', '-f', '-e', 'ns', '-t', '16'],
            successOutput: '[21][ftp] host: 192.168.1.10   login: root   password: password123\n[+] Перебор остановлен после первого совпадения благодаря флагу -f.',
            explanation: 'Флаг -f прерывает выполнение Hydra при первом обнаружении верного пароля, экономя время и сетевой трафик.'
          }
        ]
      }
    },
    {
      lessonId: 'les_14_2',
      title: '14.2. Архитектура хэшей: извлечение из SAM, LSASS, shadow и режимы Hashcat',
      screens: [
        {
          screenId: '14_2_s1',
          title: 'Хранение учетных данных в ОС: SAM, LSASS и файл /etc/shadow',
          content: 'Операционные системы никогда не сохраняют пользовательские пароли в открытом виде (за исключением устаревших механизмов вроде WDigest в Windows). Вместо этого сохраняются криптографические свертки (хэши).',
          bullets: [
            '**Linux /etc/shadow:** Доступен только root. Содержит хэши паролей с солью. Префикс `$1$` — MD5, `$5$` — SHA-256, `$6$` — SHA-512 (sha512crypt, стандарт Linux), `$y$` — современный устойчивый yescrypt.',
            '**Windows SAM (Security Account Manager):** Реестр локальных хэшей NTLM. Зашифрован ключом Syskey/BootKey (хранится в ветке SYSTEM). Для оффлайн-дампа требуются оба файла: `reg save HKLM\\SAM sam.save` и `reg save HKLM\\SYSTEM system.save`.',
            '**Процесс LSASS:** Хранит хэши в ОЗУ для активных сессий Single Sign-On. Дампится утилитами `procdump.exe -ma lsass.exe`, Mimikatz или через Task Manager.',
            '**NetNTLMv1/v2:** Сетевые хэши challenge-response, перехватываемые в сети утилитой Responder при атаках LLMNR/NBT-NS Poisoning. Не могут быть использованы в атаке Pass-the-Hash напрямую, требуют оффлайн-взлома.'
          ]
        },
        {
          screenId: '14_2_s2',
          title: 'Классификатор хэшей и номера режимов утилиты Hashcat (-m)',
          content: 'Hashcat — высокопроизводительный инструмент восстановления паролей на GPU. Правильный выбор номера режима `-m` критичен для успешного перебора.',
          bullets: [
            '**-m 0:** Стандартный хэш MD5 (32 hex-символа).',
            '**-m 1000:** Windows NTLM-хэш (32 hex-символа, вычисляется как MD4 от пароля в кодировке UTF-16LE без соли).',
            '**-m 1800:** sha512crypt (стандартные хэши с солью из `/etc/shadow` Linux с префиксом `$6$`).',
            '**-m 3200:** bcrypt (хэши веб-приложений с префиксом `$2a$` или `$2b$`).',
            '**-m 5600:** NetNTLMv2 (сетевой хэш Responder вида `admin::DOMAIN:challenge:response`).',
            '**-m 13100:** Kerberos 5 TGS-REP etype 23 (атака Kerberoasting).',
            '**-m 18200:** Kerberos 5 AS-REP etype 23 (атака AS-REP Roasting).'
          ]
        }
      ],
      interactive: {
        type: 'role_matcher',
        title: 'Лаба 14.2: Определение типов хэшей и сопоставление с режимами Hashcat',
        optionsPool: [
          'Mode 1000 (NTLM)',
          'Mode 5600 (NetNTLMv2)',
          'Mode 1800 (sha512crypt)',
          'Mode 13100 (Kerberoast)',
          'Mode 3200 (bcrypt)',
          'Mode 0 (MD5)'
        ],
        cases: [
          {
            caseId: 'm14_rm_1',
            scenario: 'Хэш из локального SAM Windows: aad3b435b51404eeaad3b435b51404ee:31d6cfe0d16ae931b73c59d7e0c089c0 (длина NTLM-части ровно 32 символа, MD4 без соли).',
            correctAnswer: 'Mode 1000 (NTLM)',
            explanation: 'Локальные хэши Windows SAM и контроллера домена NTDS.dit представляют собой чистый NTLM (режим Hashcat 1000).'
          },
          {
            caseId: 'm14_rm_2',
            scenario: 'Сетевой хэш, перехваченный Responder: user::CORP:1122334455667788:AABBCCDDEEFF00112233445566778899:0101000000000000...',
            correctAnswer: 'Mode 5600 (NetNTLMv2)',
            explanation: 'Формат user::domain:challenge:hash характерен для протокола сетевой аутентификации NetNTLMv2 (режим Hashcat 5600).'
          },
          {
            caseId: 'm14_rm_3',
            scenario: 'Строка из /etc/shadow современного сервера Ubuntu: $6$rounds=5000$saltsalt$qF... (префикс $6$, SHA-512 с солью и раундами).',
            correctAnswer: 'Mode 1800 (sha512crypt)',
            explanation: 'Префикс $6$ обозначает алгоритм sha512crypt в Linux-системах, соответствующий режиму 1800 в Hashcat.'
          },
          {
            caseId: 'm14_rm_4',
            scenario: 'Хэш тикета сервисной учетной записи Active Directory с SPN: $krb5tgs$23$*user$realm$spn*$d3b07384...',
            correctAnswer: 'Mode 13100 (Kerberoast)',
            explanation: 'Тикеты TGS-REP etype 23, извлеченные в ходе атаки Kerberoasting, взламываются в режиме Hashcat 13100.'
          },
          {
            caseId: 'm14_rm_5',
            scenario: 'Хэш пароля из базы данных веб-приложения: $2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW (префикс $2a$, 60 символов).',
            correctAnswer: 'Mode 3200 (bcrypt)',
            explanation: 'Префиксы $2a$ и $2b$ обозначают ресурсоемкую функцию хэширования bcrypt, режим Hashcat 3200.'
          },
          {
            caseId: 'm14_rm_6',
            scenario: 'Устаревший нерегулярный хэш без соли длиной 32 hex-символа: 5f4dcc3b5aa765d61d8327deb882cf99 (хэш строки "password").',
            correctAnswer: 'Mode 0 (MD5)',
            explanation: 'Одиночные некэшированные 128-битные хэши без префиксов — классический MD5 (режим Hashcat 0).'
          }
        ]
      }
    },
    {
      lessonId: 'les_14_3',
      title: '14.3. Оффлайн-крэкинг: Hashcat, John the Ripper, словари и правила мутаций',
      screens: [
        {
          screenId: '14_3_s1',
          title: 'Словари паролей, правила мутаций (Rules) и атаки по маске (Mask Attacks)',
          content: 'Оффлайн-крэкинг — математический перебор хэшей на изолированной машине атакующего без риска сетевых блокировок. Скорость перебора NTLM на современной видеокарте достигает сотен миллиардов попыток в секунду.',
          bullets: [
            '**Базовый словарь RockYou:** `rockyou.txt` содержит 14.3 млн уникальных утекших паролей и служит отправной точкой аудита.',
            '**Правила мутаций (Rules):** Превращают базовые слова в реалистичные сложные пароли. Правило `best64.rule` применяет капитализацию первой буквы (`c`), добавление спецсимволов и текущего года (`$2 $0 $2 $6`), leetspeak (`s/o/0/`). Слово `summer` трансформируется в `Summer2026!`.',
            '**Атаки по маске (Mask Attack):** Генерация паролей по шаблону политики сложности. Маска `?u?l?l?l?l?d?d?s` генерирует пароли из заглавной буквы, 4 строчных, двух цифр и спецсимвола (`Spring26!`).',
            '**Комбинаторные атаки:** Слияние двух словарей слов (`admin` + `pass`).'
          ]
        },
        {
          screenId: '14_3_s2',
          title: 'Инструментарий John the Ripper и конвертеры форматов (*2john)',
          content: 'John the Ripper (JtR) — классический мультиплатформенный инструмент аудита паролей. Главная сила John — огромная коллекция конвертеров проприетарных форматов файлов в формат хэшей.',
          bullets: [
            '**ssh2john.py:** Извлечение хэша закрытого SSH-ключа: `ssh2john id_rsa > id_rsa.hash`.',
            '**zip2john и rar2john:** Извлечение хэшей запароленных архивов: `zip2john secret.zip > zip.hash`.',
            '**keepass2john:** Извлечение мастер-ключа базы паролей KeePass: `keepass2john db.kdbx > kdbx.hash`.',
            '**Запуск взлома:** `john --wordlist=rockyou.txt --format=<fmt> hash.txt`. Для просмотра разгаданных паролей используется ключ `--show`.'
          ]
        }
      ],
      interactive: {
        type: 'cli_builder',
        title: 'Лаба 14.3: Сборка команд оффлайн-крэкинга и извлечения хэшей',
        rounds: [
          {
            roundId: 'r14_3_1',
            title: 'Раунд 1: Извлечение хэша закрытого SSH-ключа для перебора в John',
            scenario: 'Конвертируйте запароленный приватный ключ id_rsa в хэш-файл id_rsa.hash с помощью утилиты ssh2john',
            affinityTag: 'red',
            terminalContext: 'Аудит защищенности экспортированного закрытого ключа SSH.',
            targetCommand: 'ssh2john id_rsa > id_rsa.hash',
            tokensPool: ['ssh2john', 'id_rsa', '>', 'id_rsa.hash', 'john', 'zip2john', 'cat', 'hashcat'],
            successOutput: '[+] Хэш закрытого ключа id_rsa успешно извлечен в файл id_rsa.hash.',
            explanation: 'ssh2john извлекает параметры шифрования закрытого ключа OpenSSH в строковый формат, поддерживаемый John the Ripper.'
          },
          {
            roundId: 'r14_3_2',
            title: 'Раунд 2: Взлом NTLM-хэша в Hashcat со словарем и правилами мутаций best64',
            scenario: 'Запустите атаку по словарю (-a 0) на NTLM-хэш (-m 1000) со словарем rockyou.txt и правилом best64.rule',
            affinityTag: 'red',
            terminalContext: 'Перебор хэша с учетом корпоративных паттернов усложнения паролей.',
            targetCommand: 'hashcat -m 1000 -a 0 ntlm.hash rockyou.txt -r /usr/share/hashcat/rules/best64.rule',
            tokensPool: ['hashcat', '-m', '1000', '-a', '0', 'ntlm.hash', 'rockyou.txt', '-r', '/usr/share/hashcat/rules/best64.rule', 'john', '5600', '-m0'],
            successOutput: '31d6cfe0d16ae931b73c59d7e0c089c0:Summer2026!\nSession..........: hashcat\nStatus...........: Cracked\n[+] Хэш успешно взломан с применением мутаций best64.',
            explanation: 'Ключ -r подключает файл правил мутаций, видоизменяющий слова из rockyou.txt в процессе перебора.'
          },
          {
            roundId: 'r14_3_3',
            title: 'Раунд 3: Запуск взлома архива ZIP через John the Ripper',
            scenario: 'Запустите перебор хэш-файла zip.hash по словарю rockyou.txt через утилиту john',
            affinityTag: 'red',
            terminalContext: 'Восстановление пароля от зашифрованного архива бухгалтерии.',
            targetCommand: 'john --wordlist=rockyou.txt zip.hash',
            tokensPool: ['john', '--wordlist=rockyou.txt', 'zip.hash', 'hashcat', '--show', 'unzip', '-f'],
            successOutput: 'Loaded 1 password hash (PKZIP [32/64])\ncompanypass123   (zip.hash)\n1g 0:00:00:01 DONE (2026-11-10 12:00) 0.8196g/s 1250Kp/s\n[+] Пароль архива успешно расшифрован.',
            explanation: 'John the Ripper автоматически определяет формат PKZIP и осуществляет словарный перебор.'
          },
          {
            roundId: 'r14_3_4',
            title: 'Раунд 4: Перебор Kerberoasting-хэша (TGS-REP) в Hashcat',
            scenario: 'Запустите атаку на билет Kerberos tgs.hash в режиме 13100 по словарю rockyou.txt методом прямого перебора',
            affinityTag: 'red',
            terminalContext: 'Оффлайн-крэкинг сервисного аккаунта MSSQL.',
            targetCommand: 'hashcat -m 13100 -a 0 tgs.hash rockyou.txt',
            tokensPool: ['hashcat', '-m', '13100', '-a', '0', 'tgs.hash', 'rockyou.txt', '1000', '-r', '18200'],
            successOutput: '$krb5tgs$23$...:Password2026!\nStatus...........: Cracked\n[+] Пароль сервисной учетной записи успешно подобран.',
            explanation: 'Режим -m 13100 предназначен для взлома билетов Kerberos 5 TGS-REP etype 23, полученных в ходе Kerberoasting.'
          }
        ]
      }
    },
    {
      lessonId: 'les_14_4',
      title: '14.4. Горизонтальное перемещение: Pass-the-Hash и механизмы защиты',
      screens: [
        {
          screenId: '14_4_s1',
          title: 'Механика атаки Pass-the-Hash (PtH) и инструментарий NetExec',
          content: 'Протокол сетевой аутентификации NTLM не требует от клиента знания исходного пароля в открытом виде. Клиент доказывает подлинность, шифруя случайную посылку (Challenge) от сервера своим NTLM-хэшем. Таким образом, сам хэш является эквивалентом пароля.',
          bullets: [
            '**Pass-the-Hash (PtH):** Атакующий перехватывает NTLM-хэш локального администратора с одного хоста и подставляет его в сетевые запросы SMB/RPC/RDP к другим машинам сети без выполнения оффлайн-крэкинга.',
            '**NetExec (nxc) / CrackMapExec:** Инструмент автоматизации тестирования: `nxc smb 10.10.10.0/24 -u Administrator -H <NTLM_HASH>`. Если хэш совпадает, утилита выводит маркер `Pwn3d` и позволяет исполнять команды.',
            '**evil-winrm:** Подключение к службе WinRM (порт 5985) напрямую по хэшу: `evil-winrm -i 10.10.10.55 -u Administrator -H <HASH>`.',
            '**Ограничение:** Pass-the-Hash работает только с протоколами, поддерживающими NTLM. Для Kerberos аналогичная техника называется Overpass-the-Hash (Pass-the-Key).'
          ]
        },
        {
          screenId: '14_4_s2',
          title: 'Эшелоны защиты Blue Team: LAPS, Credential Guard и Protected Users',
          content: 'Современные стандарты Microsoft предоставляют эффективные средства ликвидации горизонтального перемещения через кражу учетных данных.',
          bullets: [
            '**LAPS (Local Administrator Password Solution):** Служба автоматически генерирует уникальный случайный пароль для локальной учетной записи администратора на каждом хосте и сохраняет его в защищенном атрибуте Active Directory. Компрометация одного локального админа не дает доступа ни к одной другой машине сети.',
            '**Группа Protected Users:** Члены группы лишаются кэширования NTLM-хэшей в LSASS, не могут использовать протокол NTLM для аутентификации и ограничены 4 часами жизни тикетов TGT Kerberos.',
            '**Windows Defender Credential Guard:** Технология изоляции на основе виртуализации (VBS). Процесс LSA переносится в виртуальную изолированную среду VSM (Virtual Secure Mode). Даже вредоносный драйвер или администратор хоста не могут прочитать память учетных записей.',
            '**SMB Signing:** Принудительная цифровая подпись пакетов SMB полностью исключает атаки ретрансляции NTLM Relay.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription: 'Атакующий извлекает NTLM-хэш локального администратора с одного рабочего места и запускает Pass-the-Hash через NetExec по всей подсети /24. Все 50 хостов возвращают отказ Pwn3d из-за развернутого решения LAPS, генерирующего уникальный случайный пароль для каждого компьютера.',
        voiceoverText: 'Одинаковый пароль локального администратора на сотнях машин — это подарок атакующему. Внедрение LAPS мгновенно локализует компрометацию одной рабочей станции, не давая развить Pass-the-Hash в захват домена.'
      },
      interactive: {
        type: 'incident_triage',
        title: 'Лаба 14.4: Триаж инцидентов компрометации паролей и хэшей',
        incidents: [
          {
            incidentId: 'm14_inc_1',
            title: 'Инцидент 1: Веерная компрометация 40 рабочих станций через Pass-the-Hash',
            description: 'После заражения одной рабочей станции шифровальщик распространился на 40 соседних компьютеров бухгалтерии через SMB, используя один и тот же NTLM-хэш локального пользователя Administrator.',
            violatedPillar: 'Confidentiality',
            missingControl: 'Внедрение Microsoft LAPS (Local Administrator Password Solution) для уникализации локальных паролей на каждом хосте'
          },
          {
            incidentId: 'm14_inc_2',
            title: 'Инцидент 2: Взлом сервисного аккаунта базы данных через Kerberoasting',
            description: 'Атакующий запросил TGS-билет сервиса MSSQL с типом шифрования RC4 и за 2 часа подобрал пароль "Summer2023" по словарю rockyou.txt.',
            violatedPillar: 'Integrity',
            missingControl: 'Перевод сервисных аккаунтов на пароли длиной от 30 символов и включение поддержки шифрования Kerberos AES-128/256'
          },
          {
            incidentId: 'm14_inc_3',
            title: 'Инцидент 3: Выгрузка открытых паролей и хэшей администратора из памяти LSASS',
            description: 'Утилита Mimikatz выполнила дамп памяти процесса lsass.exe на терминальном сервере, извлекла NTLM-хэши доменных администраторов и перехватила контроль над DC.',
            violatedPillar: 'Confidentiality',
            missingControl: 'Активация Windows Defender Credential Guard (VBS) и перевод службы LSA в защищенный режим RunAsPPL'
          },
          {
            incidentId: 'm14_inc_4',
            title: 'Инцидент 4: Перехват учетных данных в сети через отравление протоколов LLMNR/NBT-NS',
            description: 'При опечатке пользователя в имени сетевого принтера утилита Responder ответила на широковещательный запрос и перехватила хэш NetNTLMv2.',
            violatedPillar: 'Confidentiality',
            missingControl: 'Отключение устаревших широковещательных протоколов LLMNR и NetBIOS-NS через групповые политики (GPO)'
          }
        ]
      }
    }
  ],
  quiz: [
    {
      id: 'q14_1',
      question: 'В чем ключевое отличие атаки Password Spraying от классического Brute-Force перебора?',
      options: [
        'Password Spraying проверяет 1–2 распространенных пароля по большому списку пользователей для предотвращения блокировки учетных записей',
        'Password Spraying атакует только контроллеры домена Linux',
        'Password Spraying требует физического доступа к серверу',
        'Password Spraying расшифровывает пароли без отправки сетевых пакетов'
      ],
      correctIndex: 0,
      explanation: 'Password Spraying распределяет попытки по множеству аккаунтов, оставаясь ниже лимита срабатывания Account Lockout.',
      topicTags: ['password-spraying', 'brute-force', 'auth']
    },
    {
      id: 'q14_2',
      question: 'Какая команда в командной строке Windows позволяет проверить действующий порог блокировки учетных записей (Lockout threshold)?',
      options: ['net accounts', 'whoami /priv', 'ipconfig /all', 'systeminfo'],
      correctIndex: 0,
      explanation: 'net accounts отображает политику паролей: минимальную длину, срок действия и число неудачных попыток до блокировки.',
      topicTags: ['windows-cli', 'policies', 'hardening']
    },
    {
      id: 'q14_3',
      question: 'Какой ключ в утилите Hydra немедленно прерывает процесс перебора после обнаружения первой валидной пары учетных данных?',
      options: ['-f', '-v', '-t', '-W'],
      correctIndex: 0,
      explanation: 'Ключ -f (exit on first found) останавливает работу Hydra при первой успешной аутентификации.',
      topicTags: ['hydra', 'cli', 'brute-force']
    },
    {
      id: 'q14_4',
      question: 'Какие два файла реестра Windows необходимы для автономного извлечения локальных NTLM-хэшей пользователей?',
      options: ['SAM и SYSTEM', 'NTDS.dit и boot.ini', 'SECURITY и SOFTWARE', 'ntuser.dat и pagefile.sys'],
      correctIndex: 0,
      explanation: 'Файл SAM хранит зашифрованные хэши, а ветка SYSTEM содержит ключ BootKey (Syskey), необходимый для их дешифрования.',
      topicTags: ['sam', 'system', 'ntlm', 'hash-dump']
    },
    {
      id: 'q14_5',
      question: 'Какой префикс в файле /etc/shadow операционных систем Linux указывает на использование стандартного алгоритма sha512crypt?',
      options: ['$6$', '$1$', '$5$', '$y$'],
      correctIndex: 0,
      explanation: 'Префикс $6$ обозначает sha512crypt, $1$ — устаревший MD5, $5$ — SHA-256, $y$ — yescrypt.',
      topicTags: ['linux-security', 'shadow', 'cryptography']
    },
    {
      id: 'q14_6',
      question: 'Какой номер режима (-m) используется в утилите Hashcat для взлома стандартных NTLM-хэшей Windows?',
      options: ['1000', '0', '1800', '5600'],
      correctIndex: 0,
      explanation: 'Режим 1000 в Hashcat предназначен для перебора NTLM-хэшей.',
      topicTags: ['hashcat', 'ntlm', 'hash-modes']
    },
    {
      id: 'q14_7',
      question: 'Какой номер режима (-m) используется в утилите Hashcat для перебора сетевых хэшей NetNTLMv2, перехваченных утилитой Responder?',
      options: ['5600', '1000', '13100', '1800'],
      correctIndex: 0,
      explanation: 'NetNTLMv2 хэши (NetNTLMv2 challenge/response) взламываются в Hashcat под режимом 5600.',
      topicTags: ['hashcat', 'netntlmv2', 'responder']
    },
    {
      id: 'q14_8',
      question: 'Какой скрипт из комплекта John the Ripper преобразует зашифрованный закрытый ключ SSH (id_rsa) в формат для подбора пароля?',
      options: ['ssh2john', 'zip2john', 'keepass2john', 'rar2john'],
      correctIndex: 0,
      explanation: 'ssh2john извлекает параметры ключа и соли для оффлайн-перебора парольной фразы.',
      topicTags: ['john-the-ripper', 'ssh2john', 'crypto']
    },
    {
      id: 'q14_9',
      question: 'Какое правило мутаций слов в утилите Hashcat применяется чаще всего для модификации базовых словарей (капитализация, добавление года)?',
      options: ['best64.rule', 'combinator.rule', 'toggle.rule', 'rockyou.rule'],
      correctIndex: 0,
      explanation: 'best64.rule содержит 64 наиболее статистически эффективных правила модификации слов при аудите паролей.',
      topicTags: ['hashcat', 'mutation-rules', 'cracking']
    },
    {
      id: 'q14_10',
      question: 'Почему атака Pass-the-Hash позволяет получить доступ к сетевым ресурсам Windows без предварительного восстановления исходного пароля?',
      options: [
        'Протокол NTLM использует сам хэш пароля для вычисления ответов на сетевой запрос аутентификации (Challenge-Response)',
        'NTLM автоматически расшифровывает пароли на стороне сервера',
        'Хэш пароля содержит ключ шифрования TLS',
        'Протокол SMB игнорирует пароли для пользователей с правами администратора'
      ],
      correctIndex: 0,
      explanation: 'В протоколе NTLM хэш является прямым секретом аутентификации, поэтому знание открытого пароля не требуется.',
      topicTags: ['pass-the-hash', 'ntlm', 'lateral-movement']
    },
    {
      id: 'q14_11',
      question: 'Какая современная утилита для тестирования на проникновение пришла на смену CrackMapExec для аудита сетей и проведения Pass-the-Hash?',
      options: ['NetExec (nxc)', 'Nmap', 'Wireshark', 'Burp Suite'],
      correctIndex: 0,
      explanation: 'NetExec (nxc) — активный форк и преемник CrackMapExec с поддержкой SMB, WinRM, LDAP, MSSQL и RDP.',
      topicTags: ['netexec', 'lateral-movement', 'pentest-tools']
    },
    {
      id: 'q14_12',
      question: 'Какое корпоративное решение Microsoft предотвращает горизонтальное распространение через Pass-the-Hash путем уникализации паролей локальных администраторов?',
      options: [
        'LAPS (Local Administrator Password Solution)',
        'BitLocker Drive Encryption',
        'Windows Defender Application Control',
        'DirectAccess'
      ],
      correctIndex: 0,
      explanation: 'LAPS автоматически генерирует уникальный случайный пароль локального администратора для каждого компьютера в домене.',
      topicTags: ['laps', 'hardening', 'pass-the-hash']
    },
    {
      id: 'q14_13',
      question: 'Какая технология безопасности Windows изолирует процесс подсистемы локальной безопасности (LSA) в виртуализированной среде на базе гипервизора (VBS)?',
      options: [
        'Windows Defender Credential Guard',
        'AppLocker',
        'BitLocker',
        'SmartScreen'
      ],
      correctIndex: 0,
      explanation: 'Credential Guard изолирует LSA в песочнице Virtual Secure Mode (VSM), блокируя доступ к секретам даже процессам с правами SYSTEM.',
      topicTags: ['credential-guard', 'vbs', 'lsass', 'hardening']
    },
    {
      id: 'q14_14',
      question: 'Какое ограничение накладывается на учетные записи пользователей, добавленные в доменную группу Protected Users в Active Directory?',
      options: [
        'Их хэши NTLM и открытые учетные данные не кэшируются в памяти LSASS, а аутентификация NTLM запрещается',
        'Они не могут входить в сеть в нерабочее время',
        'Они обязаны использовать только операционную систему Linux',
        'Их пароли сбрасываются каждые 60 минут'
      ],
      correctIndex: 0,
      explanation: 'Protected Users защищает чувствительные аккаунты, запрещая кэширование NTLM и слабых протоколов аутентификации.',
      topicTags: ['protected-users', 'active-directory', 'hardening']
    },
    {
      id: 'q14_15',
      question: 'Какая мера защиты на уровне протокола SMB полностью блокирует атаки ретрансляции хэшей NTLM Relay?',
      options: [
        'Принудительное включение цифровой подписи SMB (SMB Signing Required)',
        'Увеличение таймаута TCP-сокета до 120 секунд',
        'Отключение общего доступа к файлам и принтерам',
        'Смена стандартного порта TCP 445 на 4445'
      ],
      correctIndex: 0,
      explanation: 'SMB Signing криптографически подписывает каждый пакет сессии, делая атаку Man-in-the-Middle и ретрансляцию невозможной.',
      topicTags: ['smb-signing', 'ntlm-relay', 'network-security']
    }
  ]
};
