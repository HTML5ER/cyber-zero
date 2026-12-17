import type { SpecializationTrack, UserRank } from '../types';
import { getRankDefinition } from './rankRegistry';

export type HuginnEmotion = 'idle' | 'talking' | 'proud' | 'thinking' | 'angry' | 'glitch';

export type HuginnEvolutionTier = 0 | 1 | 2 | 3;

export type HuginnScreenContext =
  | 'dashboard'
  | 'roadmap'
  | 'incidents'
  | 'blitz'
  | 'profile'
  | 'lesson'
  | 'global';

export type HuginnEvent =
  | 'win'
  | 'fail'
  | 'exam_pass'
  | 'exam_fail'
  | 'case_approved'
  | 'case_rejected'
  | 'blitz_win'
  | 'blitz_timeout';

export interface HuginnTierInfo {
  tier: HuginnEvolutionTier;
  minRank: UserRank;
  rankRangeLabel: string;
  titleRu: string;
  gearRu: string;
}

export const HUGINN_EVOLUTION_TIERS: readonly HuginnTierInfo[] = [
  {
    tier: 0,
    minRank: 'trainee',
    rankRangeLabel: 'L0–L1',
    titleRu: 'Базовый Разведчик',
    gearRu: 'Матовый обсидиановый корпус и одиночная оптическая линза'
  },
  {
    tier: 1,
    minRank: 'threat_hunter',
    rankRangeLabel: 'L2–L3',
    titleRu: 'Перехватчик Сигналов',
    gearRu: 'Калибровочная шкала оптики и канал телеметрии'
  },
  {
    tier: 2,
    minRank: 'incident_responder',
    rankRangeLabel: 'L4–L5',
    titleRu: 'Тактический Визор',
    gearRu: 'Двойная оправа прицела и маркер специализации трека'
  },
  {
    tier: 3,
    minRank: 'secops_commander',
    rankRangeLabel: 'L6',
    titleRu: 'Root Sovereign',
    gearRu: 'Медная инкрустация гребня и титановая оправа оптики'
  }
] as const;

export function getHuginnTier(rank?: UserRank): HuginnEvolutionTier {
  const { level } = getRankDefinition(rank);
  if (level >= 6) return 3;
  if (level >= 4) return 2;
  if (level >= 2) return 1;
  return 0;
}

export function getHuginnTierInfo(rank?: UserRank): HuginnTierInfo {
  return HUGINN_EVOLUTION_TIERS[getHuginnTier(rank)];
}

const VALID_EMOTIONS = new Set<HuginnEmotion>([
  'idle',
  'talking',
  'proud',
  'thinking',
  'angry',
  'glitch'
]);

export function mapLegacyEmotion(emotion?: string): HuginnEmotion {
  if (!emotion) return 'idle';
  if (emotion === 'grinning') return 'proud';
  if (VALID_EMOTIONS.has(emotion as HuginnEmotion)) {
    return emotion as HuginnEmotion;
  }
  return 'idle';
}

export const HUGINN_POKE_QUOTES: readonly string[] = [
  'Я не кнопка F5. Проверь лучше `ss -tulpn` на своём сервере.',
  'Ещё один клик по корпусу — и я выдам тебе `chmod 000` на кофемашину.',
  'Ты серьёзно фаззишь оптику разведчика. Эта линза дороже твоего первого роутера.',
  'Хватит. Сенсоры уже реагируют, как IDS на `nmap -A` в проде.',
  'Ещё раз нажмёшь — сброшу мотивацию в `/dev/null`. Ладно, держим фокус.',
  'Превышен лимит запросов: 429 Too Many Pokes. Лучше сними дамп трафика.'
];

export const HUGINN_FEED_QUOTES: readonly string[] = [
  'Свежий SYN-пакет без ACK. Точный калибровочный сигнал.',
  'Чистый TCP-хендшейк с нулевым джиттером. Достойный эталон.',
  'Пакет загружен в кеш. Оптика откалибрована без потерь.',
  'Наконец-то нормальный трафик, а не очередной ботнет с `admin:12345`.',
  'Пакет принят. TTL продлён, репутация в смене SOC выросла на +1.',
  'Без фрагментации и ретрансмитов — чистая работа на уровне L4.'
];

export interface HuginnContextParams {
  lives?: number;
  maxLives?: number;
  streak?: number;
  rank?: UserRank;
  selectedTrack?: SpecializationTrack;
  screen?: HuginnScreenContext;
  event?: HuginnEvent;
  completedCount?: number;
}

export interface HuginnContextResolution {
  emotion: HuginnEmotion;
  quotes: string[];
  badgeText: string;
  needsAttention: boolean;
}

const EVENT_RESPONSES: Record<
  HuginnEvent,
  { emotion: HuginnEmotion; badgeText: string; needsAttention: boolean; quotes: string[] }
> = {
  win: {
    emotion: 'proud',
    badgeText: 'Подтверждено',
    needsAttention: false,
    quotes: [
      'Чисто отработано. В выводе не к чему придраться.',
      'Так выглядит аккуратный триаж, а не гадание по симптомам.',
      'Задача закрыта точно. Можно переходить к следующему узлу.'
    ]
  },
  fail: {
    emotion: 'angry',
    badgeText: 'Ошибка проверки',
    needsAttention: true,
    quotes: [
      'Мимо. На проде после такого уже бы звонил руководитель SOC.',
      'Проверь гипотезу ещё раз — в данных есть очевидный артефакт.',
      'Спокойно, без спешки, но так периметр не закрывают. Перечитай лог.'
    ]
  },
  exam_pass: {
    emotion: 'proud',
    badgeText: 'Экзамен сдан',
    needsAttention: false,
    quotes: [
      'Экзамен сдан. База держится уверенно.',
      'Модуль закрыт без пробелов. Такой результат выдержит любой аудит.',
      'Сильный заход. Ещё пара таких модулей — и ты выйдешь на уровень ведущего аналитика.'
    ]
  },
  exam_fail: {
    emotion: 'glitch',
    badgeText: 'Экзамен не сдан',
    needsAttention: true,
    quotes: [
      'Экзамен не засчитан. Вернись к теории и разбери спорные места.',
      'Порог не пройден. Разбери ошибки вместо перебора вариантов наугад.',
      'Сессия отклонена. Подтяни слабые темы и заходи на повторную сдачу.'
    ]
  },
  case_approved: {
    emotion: 'proud',
    badgeText: 'Отчёт принят',
    needsAttention: false,
    quotes: [
      'Расследование принято. IoC собраны точно, цепочка атаки сходится по времени.',
      'Сильный отчёт. Ни одной лишней строчки, только факты и артефакты.',
      'Чистая форензика. Доказательная база собрана без пропусков.'
    ]
  },
  case_rejected: {
    emotion: 'angry',
    badgeText: 'Отчёт отклонён',
    needsAttention: true,
    quotes: [
      'Отчёт вернули на доработку. Проверь IP-адреса, домены и пути файлов.',
      'Недостаточно доказательств. В DFIR догадки не принимаются — ищи точный индикатор в логах.',
      'Таймлайн не сходится. Вернись к артефактам и перепроверь каждый IoC.'
    ]
  },
  blitz_win: {
    emotion: 'proud',
    badgeText: 'Блиц пройден',
    needsAttention: false,
    quotes: [
      'Быстрая и точная реакция. Хороший темп для дежурной смены.',
      'Блиц взят уверенно. Рабочий рефлекс аналитика формируется.',
      'Точно в цель до истечения таймера. Достойный ритм.'
    ]
  },
  blitz_timeout: {
    emotion: 'glitch',
    badgeText: 'Время вышло',
    needsAttention: true,
    quotes: [
      'Время вышло. Пока ты думал, атакующий успел бы вынести дамп и очистить журнал.',
      'Таймер истёк. В блице решает насмотренность — тренируй быстрое чтение логов.',
      'Таймаут. Не задерживайся на одном вопросе, отсекай лишние варианты сразу.'
    ]
  }
};

function getTrackTip(track?: SpecializationTrack): string {
  switch (track) {
    case 'blue':
      return 'Трек Blue Team: следи за аномалиями в логах, правилами детекта и периметром.';
    case 'red':
      return 'Трек Red Team: ищи путь наименьшего сопротивления, проверяй права и векторы эскалации.';
    case 'purple':
      return 'Трек Purple Team: связывай технику атаки с конкретным правилом обнаружения.';
    default:
      return 'Базовый контур: сначала фундамент сетей и Linux, затем специализация.';
  }
}

export function resolveHuginnContext(params: HuginnContextParams): HuginnContextResolution {
  const {
    lives,
    streak,
    selectedTrack,
    screen = 'global',
    event,
    completedCount = 0
  } = params;

  // 1. Explicit event always takes highest priority
  if (event && EVENT_RESPONSES[event]) {
    const res = EVENT_RESPONSES[event];
    return {
      emotion: res.emotion,
      quotes: [...res.quotes],
      badgeText: res.badgeText,
      needsAttention: res.needsAttention
    };
  }

  // 2. Low HP alert
  if (lives !== undefined && lives <= 2) {
    const isCritical = lives <= 1;
    return {
      emotion: isCritical ? 'glitch' : 'angry',
      badgeText: isCritical ? 'Критический запас · 1 HP' : `Низкий запас · ${lives} HP`,
      needsAttention: true,
      quotes: isCritical
        ? [
            'Остался последний HP. Ещё одна ошибка заблокирует учебную сессию.',
            'Критический уровень целостности: 1 HP. Перепроверь ответ перед отправкой.',
            'Запаса на ошибку больше нет. Читай условие внимательно.'
          ]
        : [
            `Запас прочности просел (${lives} HP). Не проверяй ответы перебором.`,
            'Целостность снижена. Сбавь темп и сверяйся с фактами, а не с интуицией.',
            'Два HP — повод замедлиться и разобрать задачу шаг за шагом.'
          ]
    };
  }

  // 3. Zero streak nudge
  if (streak === 0) {
    return {
      emotion: 'thinking',
      badgeText: 'Серия прервана',
      needsAttention: true,
      quotes: [
        'Пропустишь день — логи уберёт logrotate, а серию обнулит крон.',
        'Серия на нуле. Закрой хотя бы один урок или блиц, чтобы вернуться в ритм.',
        'Тишина в эфире мешает закрепить навык. Самое время возобновить серию.'
      ]
    };
  }

  const hasHighStreak = streak !== undefined && streak >= 3;
  const trackTip = getTrackTip(selectedTrack);
  const streakQuote = hasHighStreak
    ? `Серия ${streak} дн. подряд — ровная дисциплина, без провалов.`
    : null;

  const screenMap: Record<
    HuginnScreenContext,
    { emotion: HuginnEmotion; badgeText: string; quotes: string[] }
  > = {
    dashboard: {
      emotion: hasHighStreak ? 'proud' : 'idle',
      badgeText: hasHighStreak ? `Серия · ${streak} дн.` : 'Дежурный режим',
      quotes: [
        ...(streakQuote ? [streakQuote] : []),
        completedCount > 0
          ? `Узлов закрыто: ${completedCount}. Продолжаем расширять карту компетенций.`
          : 'Рабочая станция готова. Выбирай первый модуль и переходи к практике.',
        trackTip
      ]
    },
    roadmap: {
      emotion: 'thinking',
      badgeText: 'Маршрут обучения',
      quotes: [
        ...(streakQuote ? [streakQuote] : []),
        'Карта модулей перед тобой. Не пропускай базу, чтобы уверенно пройти итоговый рубеж.',
        trackTip
      ]
    },
    incidents: {
      emotion: 'talking',
      badgeText: 'Разбор инцидента',
      quotes: [
        ...(streakQuote ? [streakQuote] : []),
        'В кейсах опирайся не на догадки, а на таймштампы, хеши и сырые логи.',
        'Ищи аномальный порт, подозрительный процесс и источник внешней связи.',
        trackTip
      ]
    },
    blitz: {
      emotion: hasHighStreak ? 'proud' : 'talking',
      badgeText: 'Блиц-режим',
      quotes: [
        ...(streakQuote ? [streakQuote] : []),
        'Таймер не ждёт. Отсекай заведомо неверные варианты в первые три секунды.',
        'Блиц тренирует насмотренность аналитика: увидел индикатор — сразу дал вердикт.',
        trackTip
      ]
    },
    profile: {
      emotion: hasHighStreak ? 'proud' : 'idle',
      badgeText: 'Досье оператора',
      quotes: [
        ...(streakQuote ? [streakQuote] : []),
        'Здесь зафиксирован твой реальный квалификационный профиль и прогресс.',
        trackTip
      ]
    },
    lesson: {
      emotion: 'thinking',
      badgeText: 'Активный урок',
      quotes: [
        ...(streakQuote ? [streakQuote] : []),
        'Не пролистывай команды глазами — прогоняй их в голове или в мини-терминале.',
        'Если сомневаешься в ответе, ищи подсказку в синтаксисе самой команды.',
        trackTip
      ]
    },
    global: {
      emotion: hasHighStreak ? 'proud' : 'idle',
      badgeText: hasHighStreak ? `На связи · ${streak} дн.` : 'На связи',
      quotes: [
        ...(streakQuote ? [streakQuote] : []),
        'Сенсоры в норме, канал стабилен. Выбирай следующую задачу.',
        trackTip
      ]
    }
  };

  const resolved = screenMap[screen] || screenMap.global;
  return {
    emotion: resolved.emotion,
    quotes: resolved.quotes,
    badgeText: resolved.badgeText,
    needsAttention: false
  };
}
