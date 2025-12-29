require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');

console.log("Testing Telegram Integration...");
console.log("TOKEN Present:", !!process.env.TELEGRAM_BOT_TOKEN);
console.log("CHAT_ID Present:", !!process.env.TELEGRAM_CHAT_ID);

if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
    const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: false });
    bot.sendMessage(process.env.TELEGRAM_CHAT_ID, "Test message from debugging script.")
        .then(() => console.log("Message sent successfully!"))
        .catch((err) => console.error("Failed to send message:", err.message));
} else {
    console.error("Missing credentials.");
}
