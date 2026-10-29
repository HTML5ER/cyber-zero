import type { BlitzCommandTask, BlitzTriviaQuestion } from '../types';

export const BLITZ_COMMANDS: BlitzCommandTask[] = [
  {
    id: 'cmd_1',
    minSector: 0,
    scenario: 'Установить права rwxr-xr-x (владелец: все, группа: чтение/запуск, остальные: чтение/запуск) на файл scanner.sh',
    targetCommand: 'chmod 755 scanner.sh',
    tokens: ['chmod', '755', 'scanner.sh', '644', '-R', 'chown', 'root'],
    topicTags: ['linux-perms', 'chmod']
  },
  {
    id: 'cmd_2',
    minSector: 0,
    scenario: 'Найти рекурсивно в /usr/bin все бинарники с установленным битом SUID владельца root с глушением ошибок',
    targetCommand: 'find /usr/bin -perm -4000 2>/dev/null',
    tokens: ['find', '/usr/bin', '-perm', '-4000', '2>/dev/null', '-name', 'grep', 'sudo', '777'],
    topicTags: ['linux-perms', 'suid', 'find']
  },
  {
    id: 'cmd_3',
    minSector: 0,
    scenario: 'Показать статус и активное состояние системной службы sshd в systemd',
    targetCommand: 'systemctl status sshd',
    tokens: ['systemctl', 'status', 'sshd', 'service', 'start', 'restart', 'stop', 'nginx'],
    topicTags: ['systemd', 'services']
  },
  {
    id: 'cmd_4',
    minSector: 0,
    scenario: 'Вывести список всех запущенных процессов в системе со столбцами пользователя и командной строки',
    targetCommand: 'ps aux',
    tokens: ['ps', 'aux', '-ef', 'top', '| grep root', 'kill -9', 'systemd'],
    topicTags: ['linux-fhs', 'processes', 'ps']
  },
  {
    id: 'cmd_5',
    minSector: 0,
    scenario: 'Показать список запланированных заданий планировщика crontab для текущего пользователя',
    targetCommand: 'crontab -l',
    tokens: ['crontab', '-l', '-e', '-r', '/etc/crontab', 'cat', 'nano'],
    topicTags: ['cron', 'persistence']
  },
  {
    id: 'cmd_6',
    minSector: 1,
    scenario: 'Запустить скрытое SYN-сканирование портов 80 и 443 на IP 192.168.1.1 без предварительного пинга',
    targetCommand: 'nmap -sS -p 80,443 -Pn 192.168.1.1',
    tokens: ['nmap', '-sS', '-p 80,443', '-Pn', '192.168.1.1', '-sT', '-A', 'ping'],
    topicTags: ['network-ports', 'nmap', 'syn-scan']
  }
];

export const BLITZ_TRIVIA: BlitzTriviaQuestion[] = [
  {
    id: 'triv_1',
    minSector: 0,
    question: 'Какой порт по умолчанию использует протокол SSH для безопасного удаленного управления?',
    options: ['22', '80', '443', '21'],
    correctIndex: 0,
    topicTags: ['network-ports', 'ssh']
  },
  {
    id: 'triv_2',
    minSector: 0,
    question: 'Какое кольцо защиты (CPU Ring) обладает максимальными привилегиями ядра ОС?',
    options: ['Ring 0', 'Ring 1', 'Ring 2', 'Ring 3'],
    correctIndex: 0,
    topicTags: ['hardware-arch', 'rings']
  },
  {
    id: 'triv_3',
    minSector: 0,
    question: 'В каком файле Linux хранятся защищенные хэши паролей локальных пользователей?',
    options: ['/etc/shadow', '/etc/passwd', '/etc/group', '/var/log/auth'],
    correctIndex: 0,
    topicTags: ['linux-fhs', 'shadow', 'passwords']
  },
  {
    id: 'triv_4',
    minSector: 0,
    question: 'Какой восьмеричный префикс соответствует специальному атрибуту прав SUID?',
    options: ['4000', '2000', '1000', '0777'],
    correctIndex: 0,
    topicTags: ['linux-perms', 'suid']
  },
  {
    id: 'triv_5',
    minSector: 0,
    question: 'Какой процесс в Windows отвечает за аутентификацию и хранение тикетов в оперативной памяти?',
    options: ['lsass.exe', 'explorer.exe', 'csrss.exe', 'svchost.exe'],
    correctIndex: 0,
    topicTags: ['windows-ad', 'lsass']
  },
  {
    id: 'triv_6',
    minSector: 0,
    question: 'К какому типу гипервизоров относится VMware ESXi и Proxmox VE?',
    options: ['Type 1 (Bare-Metal)', 'Type 2 (Hosted)', 'Type 3', 'Контейнер Docker'],
    correctIndex: 0,
    topicTags: ['virtualization', 'hypervisors']
  },
  {
    id: 'triv_7',
    minSector: 1,
    question: 'На каком уровне модели OSI работает протокол IP и маршрутизаторы (Routers)?',
    options: ['Сетевой (Уровень 3)', 'Канальный (Уровень 2)', 'Транспортный (Уровень 4)', 'Прикладной (Уровень 7)'],
    correctIndex: 0,
    topicTags: ['network-protocols', 'osi', 'ip']
  },
  {
    id: 'triv_8',
    minSector: 1,
    question: 'Какой протокол преобразует IP-адреса в физические MAC-адреса в локальной сети Ethernet?',
    options: ['ARP', 'DNS', 'DHCP', 'ICMP'],
    correctIndex: 0,
    topicTags: ['network-protocols', 'arp']
  }
];
