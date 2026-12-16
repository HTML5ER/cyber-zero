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
    gearRu: 'Одиночный оптический монокль'
  },
  {
    tier: 1,
    minRank: 'threat_hunter',
    rankRangeLabel: 'L2–L3',
    titleRu: 'Перехватчик Сигналов',
    gearRu: 'Микро-антенна + тактическая шкала линзы'
  },
  {
    tier: 2,
    minRank: 'incident_responder',
    rankRangeLabel: 'L4–L5',
    titleRu: 'Тактический Визор',
    gearRu: 'Угловой кибер-визор + двойной прицел + прошивка гребня'
  },
  {
    tier: 3,
    minRank: 'secops_commander',
    rankRangeLabel: 'L6',
    titleRu: 'Root Sovereign',
    gearRu: 'Голографический HUD-венец + пиковое свечение оптики'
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
  'Эй, я не кнопка F5. Потыкай лучше в `ss -tulpn` на своём сервере.',
  'Ещё один клик по моему оперению — и я выдам тебе `chmod 000` на кофемашину.',
  'Ты сейчас серьёзно фаззишь ворона? Монокль стоит дороже твоего первого роутера.',
  'Прекрати! Сенсоры уже пищат, как IDS при скане `nmap -A` с продакшена.',
  'Ещё раз ткнёшь — пропишу тебе `rm -rf` на всю мотивацию. Хотя ладно, держи фокус.',
  'RATE LIMIT EXCEEDED // 429 Too Many Pokes. Иди сними дамп трафика, а не меня.'
];

export const HUGINN_FEED_QUOTES: readonly string[] = [
  'О, свежий SYN-пакет без ACK! Хрустит лучше утреннего эспрессо.',
  'Mmm, чистый TCP-хендшейк с нулевым джиттером. Вот это я понимаю — паёк.',
  'Загрузил твой пакет в кеш. Оптика благодарно мигнула на 60 FPS.',
  'Наконец-то нормальный трафик, а не очередной ботнет с `admin:12345`.',
  'Пакет проглочен. Мой TTL продлён, а твой карма-скор в SOC вырос на +1.',
  'Вкуснятина. Без фрагментации, без ретрансмитов — чистое искусство уровня L4.'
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
    badgeText: 'ACK // ЧИСТО',
    needsAttention: false,
    quotes: [
      'Чисто отработано. Даже я не нашёл, к чему придраться в твоём выхлопе.',
      'Вот так выглядит нормальный триаж, а не гадание на кофейной гуще.',
      'Красиво. Закрываем тикет, пока никто не накатил `chmod 777` в пятницу вечером.'
    ]
  },
  fail: {
    emotion: 'angry',
    badgeText: 'ERR // ПРОМАХ',
    needsAttention: true,
    quotes: [
      'Мимо. На проде после такого уже бы звонил CISO, а не я.',
      'Серьёзно? Проверь гипотезу ещё раз — тут торчит очевидный артефакт.',
      'Спокойно, без паники, но так в периметр дыры не закрывают. Перечитай лог.'
    ]
  },
  exam_pass: {
    emotion: 'proud',
    badgeText: 'EXAM // PASSED',
    needsAttention: false,
    quotes: [
      'Экзамен сдан. Моё уважение — база держится железобетонно.',
      'Модуль закрыт без костылей. Можешь гордо смотреть в глаза любому аудитору.',
      'Отличный результат. Ещё пара таких заходов — и я сам начну спрашивать у тебя советы.'
    ]
  },
  exam_fail: {
    emotion: 'glitch',
    badgeText: 'EXAM // REJECTED',
    needsAttention: true,
    quotes: [
      'Экзамен не засчитан. На этом этапе `chmod 777` не спасёт — возвращайся к теории.',
      'Порог не пройден. Разбери ошибки, а не тыкай наугад, как скрипт-кидди.',
      'Модуль отклонил твою сессию. Подтяни слабые темы и заходи на реванш.'
    ]
  },
  case_approved: {
    emotion: 'proud',
    badgeText: 'DFIR // VERIFIED',
    needsAttention: false,
    quotes: [
      'Расследование принято. IoC собраны чётко, цепочка атаки сходится до секунды.',
      'Сильный отчёт. Ни одной лишней строчки, только факты и артефакты.',
      'Чистая форензика. Даже злоумышленник бы прослезился от такого разбора.'
    ]
  },
  case_rejected: {
    emotion: 'angry',
    badgeText: 'DFIR // REJECTED',
    needsAttention: true,
    quotes: [
      'Отчёт завернули. Проверь IP-адреса, домены и пути файлов — где-то промах.',
      'Мало доказательств. В DFIR догадки не принимаются, ищи точный индикатор в логах.',
      'Не сходится таймлайн. Вернись к артефактам и перепроверь каждый IoC.'
    ]
  },
  blitz_win: {
    emotion: 'proud',
    badgeText: 'BLITZ // 200 OK',
    needsAttention: false,
    quotes: [
      'Молниеносно! Реакция быстрее, чем срабатывает фаервол на SYN-флуд.',
      'Блиц взят на лету. Хороший рефлекс для дежурной смены SOC.',
      'Точно в цель до истечения таймера. Уважаю такой темп.'
    ]
  },
  blitz_timeout: {
    emotion: 'glitch',
    badgeText: 'TTL // EXPIRED',
    needsAttention: true,
    quotes: [
      'TTL истёк! Пока ты думал, атакующий уже вынес дамп и потёр историю.',
      'Время вышло. В блице решает насмотренность — тренируй быстрый взгляд на логи.',
      'Таймаут. Не залипай на одном вопросе, режь лишние варианты сразу.'
    ]
  }
};

function getTrackTip(track?: SpecializationTrack): string {
  switch (track) {
    case 'blue':
      return 'Трек Blue Team: держи глаз на аномалиях в логах, правилах детекта и периметре.';
    case 'red':
      return 'Трек Red Team: ищи путь наименьшего сопротивления, проверяй права и векторы эскалации.';
    case 'purple':
      return 'Трек Purple Team: связывай технику атаки с конкретным правилом обнаружения.';
    default:
      return 'Базовый контур: сначала фундамент сетей и Linux, потом уже магия.';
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
      badgeText: isCritical ? 'CRITICAL // 1 HP' : 'ALERT // LOW HP',
      needsAttention: true,
      quotes: isCritical
        ? [
            'Остался последний HP! Ещё одна ошибка — и словим kernel panic на сессии.',
            'Критический уровень щита: 1 HP. Подумай дважды, прежде чем жать проверку.',
            'Мы буквально висим на одном байте. Не торопись и читай условие внимательно.'
          ]
        : [
            `Запас прочности просел (${lives} HP). Хватит тестировать ответы методом брутфорса.`,
            'Броня трещит. Сбавь скорость и сверяйся с фактами, а не с интуицией.',
            'Два HP — это не повод для `chmod 777` на осторожность. Соберись.'
          ]
    };
  }

  // 3. Zero streak nudge
  if (streak === 0) {
    return {
      emotion: 'thinking',
      badgeText: 'STREAK // 0D',
      needsAttention: true,
      quotes: [
        'Пропустишь день — твои логи сожрёт logrotate, а серию обнулит крон.',
        'Стрик на нуле. Закрой хотя бы один урок или блиц, чтобы прогреть сенсоры.',
        'Тишина в эфире — худший статус для аналитика. Время вернуть серию в строй.'
      ]
    };
  }

  const hasHighStreak = streak !== undefined && streak >= 3;
  const trackTip = getTrackTip(selectedTrack);
  const streakQuote = hasHighStreak
    ? `Серия ${streak} дн. подряд — железная дисциплина, даже крон-демоны завидуют.`
    : null;

  const screenMap: Record<
    HuginnScreenContext,
    { emotion: HuginnEmotion; badgeText: string; quotes: string[] }
  > = {
    dashboard: {
      emotion: hasHighStreak ? 'proud' : 'idle',
      badgeText: hasHighStreak ? `STREAK // ${streak}D` : 'RECON // STANDBY',
      quotes: [
        ...(streakQuote ? [streakQuote] : []),
        completedCount > 0
          ? `Узлов закрыто: ${completedCount}. Продолжаем расширять карту компетенций.`
          : 'Стартовый терминал чист. Выбирай модуль и забирай первые очки опыта.',
        trackTip
      ]
    },
    roadmap: {
      emotion: 'thinking',
      badgeText: 'MAP // ROUTING',
      quotes: [
        ...(streakQuote ? [streakQuote] : []),
        'Карта модулей перед тобой. Не перепрыгивай базу, если не хочешь споткнуться на боссе.',
        trackTip
      ]
    },
    incidents: {
      emotion: 'talking',
      badgeText: 'DFIR // TRIAGE',
      quotes: [
        ...(streakQuote ? [streakQuote] : []),
        'В кейсах не верь словам — верь только таймштампам, хешам и сырым логам.',
        'Ищи аномальный порт, подозрительный процесс и источник внешней связи.',
        trackTip
      ]
    },
    blitz: {
      emotion: hasHighStreak ? 'proud' : 'talking',
      badgeText: 'BLITZ // READY',
      quotes: [
        ...(streakQuote ? [streakQuote] : []),
        'Таймер не ждёт. Отсекай заведомо ложные варианты за первые три секунды.',
        'Блиц проверяет мышечную память аналитика: увидел индикатор — сразу дал вердикт.',
        trackTip
      ]
    },
    profile: {
      emotion: hasHighStreak ? 'proud' : 'idle',
      badgeText: 'DOSSIER // SYNC',
      quotes: [
        ...(streakQuote ? [streakQuote] : []),
        'Здесь твой реальный квалификационный профиль, а не пустые фантики.',
        trackTip
      ]
    },
    lesson: {
      emotion: 'thinking',
      badgeText: 'LAB // ACTIVE',
      quotes: [
        ...(streakQuote ? [streakQuote] : []),
        'Не пролистывай команды глазами — прогоняй их в голове или в мини-терминале.',
        'Если сомневаешься в ответе, ищи подсказку в синтаксисе самой команды.',
        trackTip
      ]
    },
    global: {
      emotion: hasHighStreak ? 'proud' : 'idle',
      badgeText: hasHighStreak ? `ONLINE // ${streak}D` : 'HUGINN // ONLINE',
      quotes: [
        ...(streakQuote ? [streakQuote] : []),
        'Сенсоры в норме, канал шифруется. Куда наводим оптику дальше?',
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
