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

// Вставьте URL развернутого приложения (должен начинаться с https://)
const WEB_APP_URL = (process.env.WEB_APP_URL || 'https://cyber-zero.vercel.app').trim();
if (!WEB_APP_URL.startsWith('https://')) {
  console.error(`[!] КРИТИЧЕСКАЯ ОШИБКА: WEB_APP_URL должен начинаться с https:// (получено: "${WEB_APP_URL}")`);
  process.exit(1);
}

const bot = new Bot(BOT_TOKEN);

bot.catch((err) => {
  console.error('[!] Ошибка Telegram-бота:', err.error ?? err);
});

bot.command('start', async (ctx) => {
  const keyboard = new InlineKeyboard().webApp('⚡ ЗАПУСТИТЬ КИБЕРДЕКУ // CYBER_ZERO ⚡', WEB_APP_URL);

  await ctx.reply(
    `[CYBER//ZERO NETSEC TERMINAL]\n\n` +
    `Проснись, самурай. Твоя кибердека подключена к закрытой сети.\n\n` +
    `Нажми кнопку ниже, чтобы войти в терминал обучения, расследовать инциденты и тренироваться с Конструктом ZERO.`,
    { reply_markup: keyboard }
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
