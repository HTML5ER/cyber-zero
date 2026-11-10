import type { CurriculumModule } from '../types';

export const MODULE_08_DATA: CurriculumModule = {
  moduleId: 'mod_08_core_network_protocols_and_dns',
  moduleNumber: 8,
  sectorId: 1,
  title: 'Ключевые сетевые протоколы, DNS и типовые сервисы',
  subtitle: 'Иерархия DNS, трансфер зон AXFR, уязвимости FTP, SSH id_rsa, SMB Null Sessions, SNMP strings, почтовые SPF/DKIM/DMARC и NTLM Relay',
  estimatedMinutes: 60,
  examXp: 400,
  completionMessage: 'АТТЕСТАЦИЯ ПО МОДУЛЮ 8 УСПЕШНО ПРОЙДЕНА! Ты овладел экспертизой по сетевым протоколам: от глубокого разбора DNS и AXFR до аудита уязвимостей SMB, защиты от спуфинга почты через SPF/DMARC и противодействия атакам NTLM Relay!',
  lessons: [
    {
      lessonId: 'les_8_1',
      title: '8.1. Архитектура DNS, типы записей и атака Zone Transfer (AXFR)',
      screens: [
        {
          screenId: '8_1_s1',
          title: 'Иерархическая структура DNS и механизм резолвинга',
          content: 'DNS (Domain Name System, RFC 1035) — распределенная база данных, преобразующая человекочитаемые имена (например, `target.corp`) в цифровые IP-адреса. Система построена по строгой древовидной иерархии.',
          bullets: [
            '**Иерархия доменных имен:**\n1. **Корневая зона (Root Zone `.`):** 13 корневых кластеров (A–M), управляемых IANA/ICANN.\n2. **Домены верхнего уровня (TLD):** Национальные (.ru, .de) и общие (.com, .org, .corp).\n3. **Авторитетные серверы имен (Authoritative Name Servers):** Серверы, содержащие эталонные записи для конкретной зоны.\n4. **Рекурсивные резолверы:** Промежуточные серверы интернет-провайдеров или публичные (1.1.1.1, 8.8.8.8), опрашивающие цепочку серверов от корня до авторитетного.',
            '**Порты и транспорт DNS:** Стандартные запросы резолвинга используют **порт 53 UDP** (быстрый обмен пакетами до 512 байт). **Порт 53 TCP** активируется при ответах, превышающих 512 байт (EDNS0), при использовании DNSSEC и для синхронизации зон между серверами (Zone Transfer).'
          ]
        },
        {
          screenId: '8_1_s2',
          title: 'Типы ресурсных записей и уязвимость трансфера зоны (AXFR)',
          content: 'В каждой зоне DNS определены наборы записей, хранящие метаданные сетевых ресурсов и сервисов организации.',
          bullets: [
            '**Ключевые типы ресурсных записей:**\n* `A` (IPv4) и `AAAA` (IPv6) — сопоставление имени хоста с IP-адресом.\n* `CNAME` (Canonical Name) — канонический псевдоним (алиас) другого доменного имени.\n* `MX` (Mail Exchange) — почтовые шлюзы организации с указанием приоритета.\n* `TXT` — текстовые записи; используются для верификации владения доменом и политик антиспуфинга (SPF, DKIM, DMARC).\n* `NS` (Name Server) — делегирование зоны указанному авторитетному серверу.\n* `SOA` (Start of Authority) — параметры зоны (серийный номер, тайминги обновления, контакты админа).',
            '**Уязвимость DNS Zone Transfer (AXFR):** Механизм AXFR предназначен для репликации базы зоны с Primary DNS на Secondary DNS. Если администратор забыл ограничить доступ по IP-адресу, любой внешний аудитор может запросить полную копию зоны: `dig axfr @ns.target.corp target.corp`. Это моментально раскрывает скрытые поддомены, VPN-шлюзы, базы данных и внутренние хосты без сканирования.'
          ]
        }
      ],
      interactive: {
        type: 'cli_builder',
        title: 'Лаба 8.1: Разведка DNS и трансфер зон',
        rounds: [
          {
            roundId: 'm8_cli_1',
            title: 'Раунд 1: Попытка полного трансфера зоны (AXFR) через dig',
            scenario: 'Собери команду dig для запроса переноса зоны target.corp с авторитетного сервера имен ns1.target.corp.',
            affinityTag: 'red',
            terminalContext: 'Этап пассивной разведки: проверка сервера DNS на уязвимость несанкционированного трансфера зоны.',
            targetCommand: 'dig axfr @ns1.target.corp target.corp',
            acceptedVariants: ['dig axfr @ns1.target.corp target.corp', 'dig @ns1.target.corp target.corp axfr'],
            tokensPool: ['dig', 'axfr', '@ns1.target.corp', 'target.corp', 'any', 'host', '-t', 'zone'],
            successOutput: '; <<>> DiG 9.18.1-1ubuntu1.3 <<>> axfr @ns1.target.corp target.corp\ntarget.corp. IN SOA ns1.target.corp. hostmaster.target.corp.\nvpn.target.corp. IN A 198.51.100.15\ndb-internal.target.corp. IN A 10.0.0.88\n[+] ЗОНА УСПЕШНО РАСКРЫТА: 42 поддомена получено.',
            explanation: 'Синтаксис dig axfr @DNS_SERVER DOMAIN запрашивает полную репликацию зоны по TCP-порту 53.'
          },
          {
            roundId: 'm8_cli_2',
            title: 'Раунд 2: Запрос почтовых серверов через nslookup с указанием резолвера',
            scenario: 'Запроси MX-записи домена target.corp через публичный резолвер 8.8.8.8 с помощью утилиты nslookup.',
            affinityTag: 'blue',
            terminalContext: 'Аудит почтовой инфраструктуры: требуется выявить внешние почтовые шлюзы компании.',
            targetCommand: 'nslookup -type=mx target.corp 8.8.8.8',
            acceptedVariants: ['nslookup -type=mx target.corp 8.8.8.8', 'nslookup -query=mx target.corp 8.8.8.8'],
            tokensPool: ['nslookup', '-type=mx', 'target.corp', '8.8.8.8', '-type=txt', 'dig', 'mx'],
            successOutput: 'Server: 8.8.8.8\nAddress: 8.8.8.8#53\nNon-authoritative answer:\ntarget.corp mail exchanger = 10 mailgw01.target.corp.\ntarget.corp mail exchanger = 20 mailbackup.target.corp.',
            explanation: 'Параметр -type=mx предписывает утилите nslookup запрашивать ресурсные записи почтовых серверов.'
          },
          {
            roundId: 'm8_cli_3',
            title: 'Раунд 3: Извлечение TXT-записей для аудита SPF и верификации домена',
            scenario: 'Используй утилиту host для получения всех TXT-записей домена target.corp.',
            affinityTag: 'blue',
            terminalContext: 'Проверка параметров безопасности почты: необходимо выгрузить строку политики SPF.',
            targetCommand: 'host -t txt target.corp',
            acceptedVariants: ['host -t txt target.corp', 'host -t TXT target.corp'],
            tokensPool: ['host', '-t', 'txt', 'target.corp', '-a', 'dig', 'grep', 'spf'],
            successOutput: 'target.corp descriptive text "v=spf1 ip4:198.51.100.0/24 include:_spf.google.com ~all"\ntarget.corp descriptive text "google-site-verification=AbCdEf12345"',
            explanation: 'Команда host -t txt выводит все текстовые записи DNS, включая политики SPF и токены верификации.'
          },
          {
            roundId: 'm8_cli_4',
            title: 'Раунд 4: Автоматизированный поиск поддоменов через subfinder',
            scenario: 'Собери команду утилиты subfinder для пассивного поиска поддоменов домена target.corp в тихом режиме.',
            affinityTag: 'red',
            terminalContext: 'OSINT-разведка: сбор информации по публичным источникам (Certificate Transparency, AlienVault, Shodan).',
            targetCommand: 'subfinder -d target.corp -silent',
            acceptedVariants: ['subfinder -d target.corp -silent', 'subfinder -silent -d target.corp'],
            tokensPool: ['subfinder', '-d', 'target.corp', '-silent', '-all', 'amass', 'enum', '-o'],
            successOutput: 'api.target.corp\ndev.target.corp\ngitlab.target.corp\nstaging.target.corp\n[+] Найдено 18 уникальных поддоменов в пассивном режиме.',
            explanation: 'Флаг -d задает целевой домен, а -silent отключает баннеры и служебный вывод, оставляя только чистые FQDN.'
          }
        ]
      }
    },
    {
      lessonId: 'les_8_2',
      title: '8.2. Анатомия сервисов инфраструктуры: FTP, SSH, SMB, SNMP, RDP и WinRM',
      screens: [
        {
          screenId: '8_2_s1',
          title: 'Сетевые сервисы хранения и удаленного доступа: FTP, SSH и SMB',
          content: 'В любой корпоративной сети функционируют типовые инфраструктурные протоколы. Ошибки их конфигурации или использование устаревших версий открывают прямой путь к первоначальному доступу (Initial Access).',
          bullets: [
            '**FTP (File Transfer Protocol, порт 21 TCP):** Устаревший протокол передачи файлов. Передает логины и пароли открытым текстом. Распространенная уязвимость конфигурации — включенный анонимный вход (`anonymous:anonymous` или `ftp:ftp`), часто открывающий доступ к резервным копиям и исходному коду.',
            '**SSH (Secure Shell, порт 22 TCP):** Криптографический протокол удаленного управления. Аутентификация по ключам (RSA, Ed25519) надежнее паролей, однако пентестеры регулярно находят открытые приватные ключи (`id_rsa`) без парольной фразы (passphrase) в открытых репозиториях или на общедоступных сетевых дисках.',
            '**SMB (Server Message Block, порт 445 TCP):** Протокол общего доступа к файлам и принтерам в среде Windows/Linux (Samba). Критические уязвимости:\n* **Null Sessions / Anonymous Access:** Доступ к шарам (IPC$, C$, SYSVOL) без авторизации (гостевой вход), позволяющий сдампить список пользователей и парольных политик через `crackmapexec smb 10.0.0.5 -u \'\' -p \'\' --shares`.\n* **Эксплойты удаленного выполнения кода (RCE):** Легендарный EternalBlue (MS17-010), эксплуатирующий переполнение буфера в SMBv1.'
          ]
        },
        {
          screenId: '8_2_s2',
          title: 'Протоколы управления и мониторинга: SNMP, RDP и WinRM',
          content: 'Службы мониторинга и удаленного администрирования часто содержат учетные данные по умолчанию или становятся объектами брутфорса.',
          bullets: [
            '**SNMP (Simple Network Management Protocol, порт 161 UDP):** Протокол мониторинга сетевых устройств. Версии SNMPv1 и SNMPv2c передают аутентификационную строку (Community String) открытым текстом. Дефолтная строка `public` (только чтение) позволяет выгрузить список всех сетевых интерфейсов, таблицы маршрутизации и запущенные процессы хоста через `snmpwalk`. Строка `private` часто позволяет перезаписать конфигурацию устройства.',
            '**RDP (Remote Desktop Protocol, порт 3389 TCP):** Графический доступ к рабочему столу Windows. Уязвим к брутфорсу (при отсутствии блокировки учетных записей), атакам перехвата сессий (RDP Session Hijacking) и критическим уязвимостям без авторизации (BlueKeep CVE-2019-0708). Защита: обязательная Network Level Authentication (NLA) и доступ только через VPN/RD Gateway.',
            '**WinRM (Windows Remote Management, порт 5985 HTTP / 5986 HTTPS):** Интерфейс PowerShell Remoting. При наличии валидных учетных записей или NTLM-хэша локального администратора утилита `evil-winrm` мгновенно предоставляет удаленную интерактивную оболочку PowerShell.'
          ]
        }
      ],
      interactive: {
        type: 'role_matcher',
        title: 'Лаба 8.2: Сопоставление сервисов, портов и векторов компрометации',
        optionsPool: [
          'FTP (Порт 21 TCP) // Anonymous Login',
          'SSH (Порт 22 TCP) // Утечка ключа id_rsa',
          'SMB (Порт 445 TCP) // Null Session / MS17-010',
          'SNMP (Порт 161 UDP) // Community String public',
          'RDP (Порт 3389 TCP) // BlueKeep / NLA Bypass',
          'WinRM (Порты 5985/5986 TCP) // evil-winrm Shell'
        ],
        cases: [
          {
            caseId: 'm8_c1',
            scenario: 'В ходе сканирования сетевого оборудования обнаружен открытый UDP-порт 161. С помощью строки "public" пентестер успешно сдампил список всех сетевых интерфейсов и процессов маршрутизатора.',
            correctAnswer: 'SNMP (Порт 161 UDP) // Community String public',
            explanation: 'SNMPv2c по умолчанию использует комьюнити-строку "public", что позволяет выгрузить MIB-дерево и раскрыть внутреннее устройство системы.'
          },
          {
            caseId: 'm8_c2',
            scenario: 'На корпоративном файл-сервере открыт порт 21. Подключение с учетными данными "anonymous:anonymous" позволило скачать архив с резервной копией базы данных клиентов.',
            correctAnswer: 'FTP (Порт 21 TCP) // Anonymous Login',
            explanation: 'Анонимный доступ к FTP-серверу — классическая ошибка конфигурирования, приводящая к утечке конфиденциальной информации.'
          },
          {
            caseId: 'm8_c3',
            scenario: 'В публичном Git-репозитории разработчика обнаружен файл id_rsa без кодовой фразы, подошедший для авторизации суперпользователя root на сервере продакшена.',
            correctAnswer: 'SSH (Порт 22 TCP) // Утечка ключа id_rsa',
            explanation: 'Приватный ключ SSH без парольной фразы позволяет любому обладателю файла моментально подключиться к хосту по порту 22.'
          },
          {
            caseId: 'm8_c4',
            scenario: 'Пентестер выполнил анонимный вход на порт 445 хоста Windows без указания логина и пароля (Null Session) и выгрузил полный список учетных записей домена.',
            correctAnswer: 'SMB (Порт 445 TCP) // Null Session / MS17-010',
            explanation: 'Небезопасная настройка SMB Null Session позволяет анонимному пользователю опрашивать IPC$ и перечислять объекты Active Directory.'
          },
          {
            caseId: 'm8_c5',
            scenario: 'Имея NTLM-хэш локального администратора, аудитор подключился к порту 5985 сервера Windows и получил интерактивный терминал PowerShell.',
            correctAnswer: 'WinRM (Порты 5985/5986 TCP) // evil-winrm Shell',
            explanation: 'Протокол WinRM (порт 5985 HTTP) поддерживает аутентификацию Pass-the-Hash через инструмент evil-winrm.'
          },
          {
            caseId: 'm8_c6',
            scenario: 'Устаревший сервер Windows Server 2008 R2 с открытым портом 3389 был скомпрометирован до уровня SYSTEM без учетных данных через уязвимость переполнения кучи RDP.',
            correctAnswer: 'RDP (Порт 3389 TCP) // BlueKeep / NLA Bypass',
            explanation: 'Уязвимость BlueKeep (CVE-2019-0708) в службе удаленных рабочих столов RDP позволяет выполнить произвольный код на уровне ядра до прохождения аутентификации.'
          }
        ]
      }
    },
    {
      lessonId: 'les_8_3',
      title: '8.3. Почтовые протоколы и защита от спуфинга: SPF, DKIM и DMARC',
      screens: [
        {
          screenId: '8_3_s1',
          title: 'Почтовый стек: SMTP, POP3, IMAP и архитектура спама',
          content: 'Электронная почта базируется на протоколе SMTP (Simple Mail Transfer Protocol, RFC 5321) для передачи сообщений и протоколах POP3/IMAP для чтения почты клиентами.',
          bullets: [
            '**Порты протоколов:**\n* `SMTP` — порт 25 TCP (межсерверная передача), порт 587 (клиентская отправка со StartTLS), порт 465 (SMTP over TLS).\n* `IMAP` — порт 143 (открытый) и порт 993 (IMAPS, защищенный).\n* `POP3` — порт 110 (открытый) и порт 995 (POP3S, защищенный).',
            '**Уязвимости открытого релея (Open Relay):** Почтовый сервер, настроенный без авторизации и пересылающий любые письма от любых отправителей на любые адреса, моментально берется на вооружение спамерами и попадает во все международные черные списки (RBL/DNSBL).',
            '**Перечисление пользователей:** Команды SMTP `VRFY username` (проверить наличие пользователя) и `EXPN mailing_list` (раскрыть состав почтовой рассылки) в устаревших почтовых серверах позволяют составить точный список логинов сотрудников для целевого фишинга.'
          ]
        },
        {
          screenId: '8_3_s2',
          title: 'Триада антиспуфинга: SPF, DKIM и строгие политики DMARC',
          content: 'Исторически в SMTP не было проверки заголовка `From:`. Любой хост мог отправить письмо от имени `ceo@bank.corp`. Для решения этой проблемы была разработана эшелонированная система криптографической аутентификации отправителя.',
          bullets: [
            '**SPF (Sender Policy Framework, RFC 7208):** TXT-запись DNS, указывающая, каким серверам (IP-адресам) разрешено отправлять почту от имени домена. Пример: `v=spf1 ip4:198.51.100.10 include:_spf.google.com -all` (квалификатор `-all` означает жесткий отказ Fail, `~all` — мягкий SoftFail).',
            '**DKIM (DomainKeys Identified Mail, RFC 6376):** Почтовый сервер подписывает заголовки и тело каждого исходящего письма закрытым ключом и вставляет заголовок `DKIM-Signature`. Принимающий сервер берет открытый ключ из специальной TXT-записи DNS селектора (`selector._domainkey.target.corp`) и математически проверяет подлинность письма.',
            '**DMARC (RFC 7489):** Оркестратор SPF и DKIM. Задает принимающей стороне четкое правило действий при непрохождении проверок:\n* `p=none` — только сбор телеметрии, письма пропускаются.\n* `p=quarantine` — подозрительные письма помещаются в папку «Спам».\n* `p=reject` — максимальная защита: сервер получателя немедленно отклоняет поддельное письмо.'
          ]
        }
      ],
      mediaSpec: {
        durationSec: 45,
        visualDescription: 'Анимация обработки почтового сообщения. Атакующий генерирует фишинг от имени ceo@bank.corp. Почтовый шлюз получателя делает запрос к DNS банка: проверяет SPF (IP атакующего не совпадает) и проверяет подпись DKIM (подпись отсутствует). Политика DMARC p=reject дает команду немедленно сбросить сессию и отправить отчет об инциденте на почту dmarc-reports@bank.corp.',
        voiceoverText: 'Электронная почта без DMARC беззащитна перед спуфингом. Достаточно прописать в TXT-записи жесткую политику p=reject, чтобы почтовые шлюзы по всему миру уничтожали поддельные письма злоумышленников еще до попадания во входящие пользователей.'
      },
      interactive: {
        type: 'log_inspector',
        title: 'Лаба 8.3: Анализ почтовых заголовков и конфигураций антиспуфинга',
        cases: [
          {
            caseId: 'm8_log_1',
            title: 'Кейс 1: Слабая политика SPF с мягким квалификатором SoftFail (~all)',
            briefing: 'Изучи TXT-запись SPF домена компании. Выдели строку с квалификатором, позволяющим спамерам доставлять поддельные письма в папку входящих.',
            affinityTag: 'blue',
            artifactName: 'dns_spf_record.txt',
            lines: [
              '; Authoritative DNS Zone Records for megacorp.local',
              'megacorp.local. IN SOA ns1.megacorp.local. hostmaster.megacorp.local. 2026021401',
              'megacorp.local. IN MX 10 mail.megacorp.local.',
              'megacorp.local. IN TXT "v=spf1 mx ip4:198.51.100.25 include:mailgun.org ?all"',
              'megacorp.local. IN TXT "MS=ms12345678"',
              'default._domainkey.megacorp.local. IN TXT "v=DKIM1; k=rsa; p=MIGfMA0GCSqGSIb3D..."'
            ],
            targetLineIndex: 3,
            explanation: 'Строка 04 содержит квалификатор `?all` (Neutral), который указывает почтовым серверам принимать письма с любых IP-адресов без каких-либо санкций. Безопасная конфигурация требует жесткого `-all`.'
          },
          {
            caseId: 'm8_log_2',
            title: 'Кейс 2: Недействительная политика DMARC без защиты (p=none)',
            briefing: 'Найди строку DMARC-записи, которая лишь собирает отчеты, но никак не блокирует фишинговые атаки от имени домена.',
            affinityTag: 'blue',
            artifactName: 'dmarc_policy_analysis.txt',
            lines: [
              '; DMARC Policy verification for financial-holding.corp',
              '_dmarc.financial-holding.corp. IN TXT (',
              '  "v=DMARC1; p=none; sp=none; rua=mailto:dmarc-rua@financial-holding.corp; "',
              '  "pct=100; aspf=r; adkim=r;"',
              ')',
              '; Security Recommendation: Upgrade p=none to p=reject immediately'
            ],
            targetLineIndex: 2,
            explanation: 'Строка 03: Политика `p=none` является ознакомительным режимом. При ее обнаружении пентестер может беспрепятственно отправлять письма от имени топ-менеджмента компании.'
          },
          {
            caseId: 'm8_log_3',
            title: 'Кейс 3: Провал проверки DKIM-подписи в заголовках входящего письма',
            briefing: 'Анализ заголовков подозрительного фишингового письма. Выдели строку с вердиктом проверки подлинности DKIM.',
            affinityTag: 'blue',
            artifactName: 'email_headers_raw.eml',
            lines: [
              'Received: from mail-relay.attacker.xyz (mail-relay.attacker.xyz [203.0.113.88])',
              'From: "CEO Security Alert" <ceo@company.corp>',
              'To: staff@company.corp',
              'Authentication-Results: mx.company.corp; spf=softfail (sender IP is 203.0.113.88);',
              '  dkim=fail reason="signature verification failed" (2048-bit key);',
              '  dmarc=fail (p=none action=none) header.from=company.corp',
              'Subject: Срочно подтвердите пароли учетных записей!'
            ],
            targetLineIndex: 4,
            explanation: 'Строка 05 прямо указывает: `dkim=fail reason="signature verification failed"` — тело письма или заголовки были изменены, либо открытый ключ селектора не соответствует подписи.'
          },
          {
            caseId: 'm8_log_4',
            title: 'Кейс 4: Перечисление пользователей SMTP через команду VRFY',
            briefing: 'Сессия взаимодействия с почтовым сервером через telnet. Найди строку, подтверждающую существование учетной записи администратора в системе.',
            affinityTag: 'red',
            artifactName: 'smtp_enumeration_session.log',
            lines: [
              '<<< 220 mail.corp.local ESMTP Postfix (Ubuntu)',
              '>>> EHLO attacker.local',
              '<<< 250-mail.corp.local',
              '<<< 250-PIPELINING',
              '>>> VRFY root',
              '<<< 250 2.1.5 root <root@corp.local>',
              '>>> VRFY non_existent_user_99182',
              '<<< 550 5.1.1 User unknown'
            ],
            targetLineIndex: 5,
            explanation: 'Строка 06: Код ответа `250 2.1.5 root <root@corp.local>` подтверждает серверную валидацию существования пользователя root в системе.'
          }
        ]
      }
    },
    {
      lessonId: 'les_8_4',
      title: '8.4. Сетевая аутентификация: Kerberos против NTLM и векторы атак в AD',
      screens: [
        {
          screenId: '8_4_s1',
          title: 'Аутентификация NTLM и перехват хэшей: LLMNR, NetNTLMv2 и Relay',
          content: 'В средах Microsoft Windows исторически поддерживаются два протокола сетевой аутентификации: устаревший NTLM и современный Kerberos. NTLM основан на механизме вызов-ответ (Challenge-Response).',
          bullets: [
            '**Уязвимость широковещательных протоколов LLMNR и NetBIOS-NS:** Когда пользователь ошибается в имени сетевого ресурса (`\\\\fileserverr`), Windows отправляет широковещательный запрос в локальный сегмент. Утилита `Responder` перехватывает этот запрос, заявляет права на имя и запрашивает аутентификацию, получая хэш **NetNTLMv2**.',
            '**Атака NTLM Relay:** Атакующий не взламывает хэш перебором, а в режиме реального времени ретранслирует полученный запрос аутентификации на другой сервер домена (например, SMB, LDAP или MSSQL), получая доступ от имени скомпрометированного пользователя (если на целевом сервере отключена подпись SMB Signing).',
            '**Pass-the-Hash (PtH):** Эксплуатация дампа локальной базы SAM или памяти LSASS: атакующий использует готовый NTLM-хэш напрямую для доступа к ресурсам без знания исходного текстового пароля.'
          ]
        },
        {
          screenId: '8_4_s2',
          title: 'Тикетная модель Kerberos: KDC, TGT, TGS и типовые атаки',
          content: 'Kerberos (RFC 4120, порт 88 TCP/UDP) — стандартный доверенный протокол аутентификации в Active Directory, исключающий прямую передачу паролей по сети с помощью тикетной системы.',
          bullets: [
            '**Архитектура взаимодействия Kerberos:**\n1. **AS-REQ / AS-REP:** Клиент отправляет запрос к центру распределения ключей (KDC), зашифрованный хэшем своего пароля (Pre-Authentication). KDC возвращает **TGT (Ticket Granting Ticket)**, зашифрованный секретным ключом учетной записи `krbtgt`.\n2. **TGS-REQ / TGS-REP:** Имея TGT, клиент запрашивает сервисный билет **TGS** для доступа к конкретной службе (например, `MSSQLSvc/db01.corp`). KDC шифрует билет TGS ключом сервисной учетной записи.\n3. **AP-REQ:** Клиент предъявляет билет TGS целевому серверу и получает доступ.',
            '**Атаки на Kerberos:**\n* **AS-REP Roasting:** Если у пользователя отключена опция `Do not require Kerberos preauthentication`, любой участник домена может запросить AS-REP и взломать пароль пользователя оффлайн через hashcat.\n* **Kerberoasting:** Запрос TGS-билетов для учетных записей с привязанным Service Principal Name (SPN) с последующим оффлайн-перебором хэша пароля сервисной учетной записи.'
          ]
        }
      ],
      interactive: {
        type: 'incident_triage',
        title: 'Лаба 8.4: Триаж инцидентов сетевой аутентификации',
        incidents: [
          {
            incidentId: 'm8_inc_1',
            title: 'Сценарий А: Перехват NetNTLMv2 хэшей утилитой Responder в офисном сегменте',
            description: 'Пользователь ошибся при вводе имени корпоративного файлового сервера. Утилита атакующего в том же сегменте ответила на LLMNR-запрос и принудила рабочую станцию отправить хэш NetNTLMv2 учетной записи бухгалтера.',
            violatedPillar: 'Confidentiality',
            missingControl: 'Отключение широковещательных протоколов LLMNR и NetBIOS-NS через доменные групповые политики (GPO), включение механизма SMB Signing на всех рабочих станциях.'
          },
          {
            incidentId: 'm8_inc_2',
            title: 'Сценарий Б: Оффлайн-атака Kerberoasting на сервисную учетную запись SQL',
            description: 'Пентестер с правами обычного непривилегированного пользователя домена запросил сервисный билет TGS для службы MSSQLSvc/sql01.corp.local и за 2 часа восстановил пароль администратора базы данных перебором в Hashcat.',
            violatedPillar: 'Integrity',
            missingControl: 'Использование управляемых сервисных учетных записей gMSA (Group Managed Service Accounts) с 128-битными динамически сменяемыми паролями, исключающими оффлайн-перебор.'
          },
          {
            incidentId: 'm8_inc_3',
            title: 'Сценарий В: Ретрансляция NTLM-сессии на контроллер домена без подписи LDAP',
            description: 'Злоумышленник перенаправил сессию NTLM-аутентификации с веб-портала на порт 389 контроллера домена, создав новую учетную запись с правами Domain Admin через неподписанный протокол LDAP.',
            violatedPillar: 'Integrity',
            missingControl: 'Принудительное включение подписи и связывания каналов LDAP (LDAP Signing and Channel Binding) и запрет NTLM в пользу Kerberos.'
          },
          {
            incidentId: 'm8_inc_4',
            title: 'Сценарий Г: Отказ в обслуживании контроллера домена флудом Kerberos AS-REQ',
            description: 'Ботнет засыпал KDC миллионами запросов AS-REQ с некорректными метками времени, вызвав 100% загрузку процессора службы LSASS и парализовав аутентификацию сотрудников по всему предприятию.',
            violatedPillar: 'Availability',
            missingControl: 'Ограничение интенсивности запросов (Rate Limiting) на сетевом периметре KDC и кластеризация роли KDC на нескольких контроллерах домена.'
          }
        ]
      }
    }
  ],
  quiz: [
    {
      id: 'q8_1',
      question: 'Какой сетевой порт и транспортный протокол по умолчанию используются для выполнения операции DNS Zone Transfer (AXFR)?',
      options: ['Порт 53 UDP', 'Порт 53 TCP', 'Порт 80 TCP', 'Порт 88 UDP'],
      correctIndex: 1,
      explanation: 'Трансфер зон DNS (AXFR) передает большие объемы данных и требует гарантированной доставки, поэтому всегда использует протокол TCP на 53 порту.',
      topicTags: ['dns', 'axfr', 'network-ports']
    },
    {
      id: 'q8_2',
      question: 'Какая ресурсная запись DNS указывает список почтовых серверов, ответственных за прием корреспонденции для домена?',
      options: ['A', 'CNAME', 'MX', 'PTR'],
      correctIndex: 2,
      explanation: 'Запись MX (Mail Exchange) указывает имя почтового сервера и его приоритет (метрику) для маршрутизации входящих писем.',
      topicTags: ['dns', 'mx', 'email']
    },
    {
      id: 'q8_3',
      question: 'В чем заключается угроза некорректно настроенной зоны DNS с открытым трансфером зон (Open Zone Transfer)?',
      options: [
        'Злоумышленник может удалить домен из реестра корневых серверов ICANN',
        'Атакующий получает полную карту внутренних и внешних поддоменов, IP-адресов и инфраструктурных серверов без активного сканирования',
        'Все DNS-серверы автоматически форматируют системные диски',
        'Трансфер зон блокирует доступ в Интернет для всех пользователей локальной сети'
      ],
      correctIndex: 1,
      explanation: 'Уязвимость AXFR отдает злоумышленнику полную базу зоны со всеми скрытыми поддоменами, тестовыми средами и внутренними хостами.',
      topicTags: ['dns-vulnerabilities', 'reconnaissance', 'axfr']
    },
    {
      id: 'q8_4',
      question: 'Какой тип учетных данных по умолчанию часто позволяет получить несанкционированный доступ к файлам на сервере FTP?',
      options: ['root:toor', 'anonymous:anonymous (или anonymous без пароля)', 'admin:password123', 'guest:guest123'],
      correctIndex: 1,
      explanation: 'Многие FTP-серверы по умолчанию сконфигурированы с разрешением анонимного входа (anonymous), что открывает доступ к директориям без учетной записи.',
      topicTags: ['ftp', 'default-credentials', 'misconfiguration']
    },
    {
      id: 'q8_5',
      question: 'Какая стандартная строка комьюнити (Community String) в протоколе SNMPv1/v2c чаще всего позволяет извлечь метаданные сетевого оборудования?',
      options: ['private', 'public', 'cisco', 'manager'],
      correctIndex: 1,
      explanation: 'Строка "public" является дефолтным паролем на чтение (read-only) в протоколах SNMPv1/v2c и позволяет опросить системное дерево MIB.',
      topicTags: ['snmp', 'community-strings', 'reconnaissance']
    },
    {
      id: 'q8_6',
      question: 'Какой порт по умолчанию слушает служба удаленного управления Windows Remote Management (WinRM) по протоколу HTTP?',
      options: ['445', '3389', '5985', '5986'],
      correctIndex: 2,
      explanation: 'Служба WinRM использует порт 5985 для незашифрованного HTTP и порт 5986 для HTTPS.',
      topicTags: ['winrm', 'windows-admin', 'ports']
    },
    {
      id: 'q8_7',
      question: 'Что определяет запись SPF (Sender Policy Framework) в текстовом поле DNS домена?',
      options: [
        'Пароли администраторов почтового сервера',
        'Список авторизованных IP-адресов серверов, имеющих право отправлять почту от имени этого домена',
        'Алгоритм шифрования жестких дисков почтового шлюза',
        'Количество входящих писем в секунду'
      ],
      correctIndex: 1,
      explanation: 'Запись SPF содержит белый список IP-адресов и подсетей почтовых серверов, уполномоченных отправлять сообщения от имени указанного домена.',
      topicTags: ['spf', 'anti-spoofing', 'email-security']
    },
    {
      id: 'q8_8',
      question: 'Какое действие предписывает почтовым шлюзам политика DMARC со значением `p=reject` при провале проверок SPF и DKIM?',
      options: [
        'Пропустить письмо в папку «Входящие» с пометкой [SPAM]',
        'Поместить письмо в карантин или спам-папку',
        'Полностью отклонить и отбросить поддельное сообщение еще на этапе SMTP-сессии',
        'Перенаправить письмо на личную почту администратора'
      ],
      correctIndex: 2,
      explanation: 'Политика `p=reject` — это строжайший режим DMARC, требующий от принимающего шлюза немедленно отклонять и отбрасывать любые поддельные сообщения.',
      topicTags: ['dmarc', 'email-defense', 'spf']
    },
    {
      id: 'q8_9',
      question: 'Каким образом протокол DKIM (DomainKeys Identified Mail) подтверждает целостность и подлинность источника сообщения?',
      options: [
        'С помощью симметричного ключа DES, передаваемого в теле письма',
        'С помощью цифровой подписи заголовков и тела письма открытым ключом, опубликованным в DNS-записи селектора',
        'С помощью SMS-кода, отправляемого почтовому серверу',
        'Путем автоматического звонка на коммутатор отправителя'
      ],
      correctIndex: 1,
      explanation: 'Сервер отправителя подписывает сообщение закрытым ключом (DKIM-Signature), а сервер получателя верифицирует ее открытым ключом из DNS-записи селектора домена.',
      topicTags: ['dkim', 'cryptography', 'email-security']
    },
    {
      id: 'q8_10',
      question: 'Какая широко известная уязвимость протокола SMBv1 была использована червем WannaCry для мгновенного распространения по корпоративным сетям?',
      options: ['Heartbleed', 'EternalBlue (MS17-010)', 'Shellshock', 'Dirty COW'],
      correctIndex: 1,
      explanation: 'Эксплойт EternalBlue (MS17-010) эксплуатирует уязвимость повреждения памяти в драйвере srv.sys протокола SMBv1, обеспечивая удаленное исполнение кода RCE с правами SYSTEM.',
      topicTags: ['smb', 'eternalblue', 'rce']
    },
    {
      id: 'q8_11',
      question: 'Какой инструмент часто используется для отравления широковещательных запросов LLMNR/NBT-NS и перехвата хэшей NetNTLMv2 в сетях Windows?',
      options: ['Wireshark', 'Responder', 'Nikto', 'John the Ripper'],
      correctIndex: 1,
      explanation: 'Утилита Responder слушает мультикаст-трафик LLMNR и NBT-NS в локальной сети, отвечает на запросы несуществующих имен и перехватывает NetNTLMv2 хэши.',
      topicTags: ['responder', 'llmnr', 'ntlm-attacks']
    },
    {
      id: 'q8_12',
      question: 'Какой тикет выдает служба Authentication Server (AS) в протоколе Kerberos для последующего обращения к TGS?',
      options: ['Service Ticket (ST)', 'Ticket Granting Ticket (TGT)', 'Pass-the-Ticket (PtT)', 'NTLM Challenge'],
      correctIndex: 1,
      explanation: 'На первом этапе аутентификации Kerberos клиент получает TGT (Ticket Granting Ticket), зашифрованный ключом учетной записи krbtgt, подтверждающий успешный вход.',
      topicTags: ['kerberos', 'tgt', 'active-directory']
    },
    {
      id: 'q8_13',
      question: 'В чем заключается суть атаки Kerberoasting в среде Active Directory?',
      options: [
        'В физическом нагреве контроллера домена',
        'В запросе билетов TGS для сервисных учетных записей с SPN и последующем оффлайн-переборе пароля сервиса',
        'В удалении доменных политик безопасности через реестр',
        'В подмене корневого сертификата доверенного центра сертификации'
      ],
      correctIndex: 1,
      explanation: 'Любой авторизованный пользователь домена может запросить билет TGS для сервисной учетной записи (SPN). Билет зашифрован хэшем пароля этой учетной записи и может быть взломан оффлайн.',
      topicTags: ['kerberoasting', 'active-directory', 'passwords']
    },
    {
      id: 'q8_14',
      question: 'Какая команда SMTP исторически использовалась для проверки существования конкретного почтового ящика на сервере?',
      options: ['HELO', 'VRFY', 'DATA', 'QUIT'],
      correctIndex: 1,
      explanation: 'Команда VRFY (Verify) проверяет наличие пользователя на почтовом сервере и часто отключается администраторами для защиты от сбора списков учетных записей.',
      topicTags: ['smtp', 'enumeration', 'reconnaissance']
    },
    {
      id: 'q8_15',
      question: 'Какая технология защищает протокол RDP от атак типа Man-in-the-Middle и эксплойтов без авторизации, требуя аутентификации пользователя ДО инициализации сессии?',
      options: ['SSL 2.0', 'Network Level Authentication (NLA)', 'Telnet Auth', 'WPA2 Personal'],
      correctIndex: 1,
      explanation: 'Network Level Authentication (NLA) задействует CredSSP для аутентификации пользователя до того, как сервер поднимет графическую подсистему RDP, защищая от эксплойтов вроде BlueKeep.',
      topicTags: ['rdp', 'nla', 'hardening']
    }
  ]
};
