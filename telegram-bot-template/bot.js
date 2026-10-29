// Простой скрипт Telegram-бота для запуска CyberZero Mini App
// Для запуска: npm install grammy (или node-telegram-bot-api)
// Запуск: node bot.js

import { Bot, InlineKeyboard } from 'grammy';

// Вставьте токен вашего бота от @BotFather в переменную окружения BOT_TOKEN или в файл .env
const BOT_TOKEN = process.env.BOT_TOKEN;
if (!BOT_TOKEN) {
  console.error('[!] КРИТИЧЕСКАЯ ОШИБКА: BOT_TOKEN не задан в переменных окружения!');
  console.error('[!] Укажите токен через: export BOT_TOKEN="your_token" или создайте .env файл');
  process.exit(1);
}
// Вставьте URL развернутого приложения (например на Vercel/Netlify/ngrok)
const WEB_APP_URL = process.env.WEB_APP_URL || 'https://cyber-zero.vercel.app';

const bot = new Bot(BOT_TOKEN);

bot.command('start', async (ctx) => {
  const keyboard = new InlineKeyboard().webApp('⚡ ЗАПУСТИТЬ КИБЕРДЕКУ // CYBER_ZERO ⚡', WEB_APP_URL);
  
  await ctx.reply(
    `[CYBER//ZERO NETSEC TERMINAL]\n\n` +
    `Проснись, самурай. Твоя кибердека подключена к закрытой сети.\n\n` +
    `Нажми кнопку ниже, чтобы войти в терминал обучения, расследовать инциденты и тренироваться с Конструктом ZERO.`,
    { reply_markup: keyboard }
  );
});

bot.start();
console.log('[+] Бот запущен. Ожидание подключений...');
