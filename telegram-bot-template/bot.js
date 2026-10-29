// Простой скрипт Telegram-бота для запуска CyberZero Mini App
// Для запуска: npm install grammy (или node-telegram-bot-api)
// Запуск: node bot.js

import { Bot, InlineKeyboard } from 'grammy';

// Вставьте токен вашего бота от @BotFather
const BOT_TOKEN = process.env.BOT_TOKEN || '8677472711:AAHe_FqangfYq3qEBI2LF6AB5tPuyE-wukc';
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
