// Простой скрипт Telegram-бота для запуска CyberZero Mini App
// Установка зависимостей: npm install
// Запуск: npm start (или node bot.js)

import { existsSync, readFileSync } from 'node:fs';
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

function buildWebAppUrl(casePayload) {
  const url = new URL(WEB_APP_URL);
  if (casePayload && DEEP_LINK_RE.test(casePayload)) {
    url.searchParams.set('case', casePayload);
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
  const payload = typeof ctx.match === 'string' ? ctx.match.trim() : '';
  const hasValidCase = DEEP_LINK_RE.test(payload);
  const targetUrl = buildWebAppUrl(hasValidCase ? payload : undefined);

  const buttonLabel = hasValidCase
    ? `⚡ ОТКРЫТЬ КЕЙС [${payload}] // HUGINN ⚡`
    : '⚡ ЗАПУСТИТЬ ТЕРМИНАЛ // CYBER_ZERO ⚡';
  const keyboard = new InlineKeyboard().webApp(buttonLabel, targetUrl);

  const caseLine = hasValidCase
    ? `\n🎯 Перехвачен deep-link кейса: \`${payload}\`. Кнопка ниже откроет его напрямую.\n`
    : '';

  await ctx.reply(
    `[HUGINN // RECON_AI :: CYBER//ZERO]\n\n` +
      `Кар. Снова ты. Ладно, перья отряхнул — погнали в сеть.\n` +
      `Я Хугин, твой бортовой разведчик в терминале CYBER//ZERO: модули, инциденты, VFS-песочница и блиц-проверки уже прогреты.\n` +
      `${caseLine}\n` +
      `Жми кнопку ниже, пока я не передумал тебе подсказывать.\n` +
      `Нужна справка или хочешь сдать баг-репорт — жми /help.`,
    { reply_markup: keyboard }
  );
});

bot.command('help', async (ctx) => {
  await ctx.reply(
    `[HUGINN // СПРАВКА ПО КОМАНДАМ]\n\n` +
      `• /start — запустить терминал CYBER//ZERO (поддерживает /start <case_id> для прямого открытия инцидента).\n` +
      `• /feedback <текст> — отправить баг-репорт, отзыв или диагностический JSON из профиля.\n` +
      `• /help — эта памятка.\n\n` +
      `Внутри Mini App тебя ждут учебные треки, расследование инцидентов, встроенная VFS CLI-песочница и я — Хугин, который следит, чтобы ты не натворил глупостей.`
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
