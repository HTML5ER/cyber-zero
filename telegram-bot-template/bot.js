// Простой скрипт Telegram-бота для запуска CyberZero Mini App
// Установка зависимостей: npm install
// Запуск: npm start (или node bot.js)

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Bot, InlineKeyboard } from 'grammy';

/**
 * Загружает переменные окружения из .env без внешних зависимостей.
 */
function loadDotEnv() {
  const __dirname = dirname(fileURLToPath(import.meta.url));
  const envPath = resolve(__dirname, '.env');
  if (!existsSync(envPath)) return;

  if (typeof process.loadEnvFile === 'function') {
    try {
      process.loadEnvFile(envPath);
      return;
    } catch {
      // Fallback to manual parser below
    }
  }

  try {
    const raw = readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch (err) {
    console.warn('[!] Не удалось прочитать .env файл:', err instanceof Error ? err.message : err);
  }
}

loadDotEnv();

// Вставьте токен вашего бота от @BotFather в переменную окружения BOT_TOKEN или в файл .env
const BOT_TOKEN = process.env.BOT_TOKEN?.trim();
if (!BOT_TOKEN) {
  console.error('[!] КРИТИЧЕСКАЯ ОШИБКА: BOT_TOKEN не задан в переменных окружения!');
  console.error('[!] Укажите токен через: export BOT_TOKEN="your_token" или создайте .env файл');
  process.exit(1);
}

// URL развернутого приложения (должен начинаться с https://)
const WEB_APP_URL = (process.env.WEB_APP_URL || 'https://html5er.github.io/cyber-zero/').trim();
if (!WEB_APP_URL.startsWith('https://')) {
  console.error(`[!] КРИТИЧЕСКАЯ ОШИБКА: WEB_APP_URL должен начинаться с https:// (получено: "${WEB_APP_URL}")`);
  process.exit(1);
}

const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID?.trim() || '';
const DEEP_LINK_RE = /^[a-zA-Z0-9_-]{3,128}$/;
const REF_TOKEN_RE = /^[a-zA-Z0-9_-]{1,64}$/;
const REF_STATS_PATH = resolve(dirname(fileURLToPath(import.meta.url)), 'ref-stats.json');

/**
 * Разбирает payload команды /start:
 * - "ref_reels_01" -> { casePayload: null, ref: "reels_01" }
 * - "case_linux_suid_cron__ref_reels_02" -> { casePayload: "case_linux_suid_cron", ref: "reels_02" }
 * - "case_linux_suid_cron" -> { casePayload: "case_linux_suid_cron", ref: null }
 */
function parseStartPayload(raw) {
  const payload = typeof raw === 'string' ? raw.trim() : '';
  if (!payload || !DEEP_LINK_RE.test(payload)) {
    return { casePayload: null, ref: null };
  }

  if (payload.startsWith('ref_')) {
    const candidate = payload.slice(4);
    return {
      casePayload: null,
      ref: REF_TOKEN_RE.test(candidate) ? candidate.toLowerCase() : null
    };
  }

  const refIdx = payload.indexOf('__ref_');
  if (refIdx > 0) {
    const casePart = payload.slice(0, refIdx);
    const refPart = payload.slice(refIdx + 6);
    return {
      casePayload: DEEP_LINK_RE.test(casePart) ? casePart : null,
      ref: REF_TOKEN_RE.test(refPart) ? refPart.toLowerCase() : null
    };
  }

  return { casePayload: payload, ref: null };
}

function loadRefStats() {
  try {
    if (!existsSync(REF_STATS_PATH)) return {};
    const parsed = JSON.parse(readFileSync(REF_STATS_PATH, 'utf8'));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Ignore corrupt stats file
  }
  return {};
}

const refStats = loadRefStats();

function recordRefHit(ref) {
  const bucket = ref || 'direct';
  refStats[bucket] = (Number(refStats[bucket]) || 0) + 1;
  try {
    writeFileSync(REF_STATS_PATH, JSON.stringify(refStats, null, 2), 'utf8');
  } catch (err) {
    console.warn('[!] Не удалось сохранить ref-stats.json:', err instanceof Error ? err.message : err);
  }
}

function buildWebAppUrl({ casePayload, ref }) {
  const url = new URL(WEB_APP_URL);
  if (casePayload && DEEP_LINK_RE.test(casePayload)) {
    url.searchParams.set('case', casePayload);
  }
  if (ref && REF_TOKEN_RE.test(ref)) {
    url.searchParams.set('ref', ref);
  }
  return url.toString();
}

function sanitizeFeedback(raw) {
  let out = '';
  for (const ch of raw) {
    const code = ch.charCodeAt(0);
    if (code === 10 || (code >= 32 && code !== 127)) {
      out += ch;
    }
  }
  return out.trim().slice(0, 1500);
}

const bot = new Bot(BOT_TOKEN);

bot.catch((err) => {
  console.error('[!] Ошибка Telegram-бота:', err.error ?? err);
});

bot.command('start', async (ctx) => {
  const { casePayload, ref } = parseStartPayload(ctx.match);
  recordRefHit(ref);

  const targetUrl = buildWebAppUrl({ casePayload, ref });
  const buttonLabel = casePayload
    ? `Открыть дело (${casePayload})`
    : 'Открыть рабочую станцию CyberZero';
  const keyboard = new InlineKeyboard().webApp(buttonLabel, targetUrl);

  const caseLine = casePayload
    ? `\nПередан диплинк на дело \`${casePayload}\`. Кнопка ниже откроет его сразу в рабочей станции.\n`
    : '';

  await ctx.reply(
    `CYBERZERO · Huginn\n\n` +
      `Рабочая станция готова. Внутри: 15 модулей по ИБ, разборы реальных атак («Чёрный архив»), SIEM-логи с VFS-терминалом и блиц-тренировки CLI.\n` +
      `${caseLine}\n` +
      `Откройте приложение кнопкой ниже. Команды и обратная связь — /help.`,
    { reply_markup: keyboard }
  );
});

bot.command('stats', async (ctx) => {
  const chatId = String(ctx.chat?.id ?? '');
  if (!ADMIN_CHAT_ID || chatId !== ADMIN_CHAT_ID) {
    return;
  }

  const entries = Object.entries(refStats).sort((a, b) => Number(b[1]) - Number(a[1]));
  if (entries.length === 0) {
    await ctx.reply('CYBERZERO · Статистика источников\n\nПереходов пока не зафиксировано.');
    return;
  }

  const total = entries.reduce((sum, [, count]) => sum + Number(count), 0);
  const lines = entries.slice(0, 25).map(([source, count]) => `• ${source}: ${count}`);
  await ctx.reply(
    `CYBERZERO · Статистика источников (/start)\n\n` +
      `Всего запусков: ${total}\n` +
      `${lines.join('\n')}`
  );
});

bot.command('help', async (ctx) => {
  await ctx.reply(
    `CYBERZERO · Справка\n\n` +
      `• /start — открыть рабочую станцию (поддерживает /start <case_id>, /start ref_<source> и /start <case_id>__ref_<source>).\n` +
      `• /feedback <текст> — отправить баг-репорт, идею или диагностический JSON из раздела «Досье».\n` +
      `• /help — эта памятка.`
  );
});

bot.command('feedback', async (ctx) => {
  const rawInput = typeof ctx.match === 'string' ? ctx.match.trim() : '';
  if (!rawInput) {
    await ctx.reply(
      `[HUGINN // FEEDBACK]\n\n` +
        `Пустой сигнал в эфир не отправляют. Напиши текст сразу после команды.\n` +
        `Пример: /feedback На iOS при открытии CLI клавиатура перекрывает строку ввода`
    );
    return;
  }

  const cleaned = sanitizeFeedback(rawInput);
  if (!cleaned) {
    await ctx.reply(
      `[HUGINN // FEEDBACK]\n\n` +
        `После очистки от управляющих символов ничего не осталось. Попробуй нормальным текстом.`
    );
    return;
  }

  if (ADMIN_CHAT_ID) {
    const userId = ctx.from?.id ?? 'unknown';
    const username = ctx.from?.username ? `@${ctx.from.username}` : 'no_username';
    const forwardText =
      `[CYBER//ZERO FEEDBACK]\n` +
      `От: ${username} (id: ${userId})\n` +
      `---\n` +
      `${cleaned}`;

    try {
      await bot.api.sendMessage(ADMIN_CHAT_ID, forwardText);
    } catch (err) {
      console.error(
        '[!] Не удалось переслать /feedback администратору:',
        err instanceof Error ? err.message : err
      );
    }
  } else {
    console.info('[i] Получен /feedback (ADMIN_CHAT_ID не задан, пересылка пропущена).');
  }

  await ctx.reply(
    `[HUGINN // FEEDBACK ПРИНЯТ]\n\n` +
      `Записал в чёрный ящик (${cleaned.length} симв.). Если это был реальный баг, а не твои кривые пальцы — разберёмся.`
  );
});

process.once('SIGINT', () => {
  console.log('\n[!] Получен SIGINT, остановка бота...');
  bot.stop();
});

process.once('SIGTERM', () => {
  console.log('\n[!] Получен SIGTERM, остановка бота...');
  bot.stop();
});

bot.start();
console.log('[+] Бот запущен. Ожидание подключений...');
