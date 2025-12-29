const TelegramBot = require('node-telegram-bot-api');

// Initialize bot if token is present
let bot;
if (process.env.TELEGRAM_BOT_TOKEN) {
    bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: false });
    console.log('Telegram Bot Initialized');
} else {
    console.warn('TELEGRAM_BOT_TOKEN not found in .env');
}

const sendOrderNotification = async (order) => {
    if (!bot || !process.env.TELEGRAM_CHAT_ID) {
        console.warn('Telegram bot or Chat ID not configured. Notification skipped.');
        return;
    }

    try {
        const productNames = order.products.map(p => `• ${p.quantity}x ${p.name || 'Product'}`).join('\n');

        // Ensure strictly formatted total amount
        const total = typeof order.totalAmount === 'number'
            ? order.totalAmount.toFixed(2)
            : order.totalAmount;

        const message = `📦 *New Order Received!*\n\n` +
            `*Order ID:* \`${order._id.toString().slice(-6)}\`\n` +
            `*Amount:* ₹${total}\n\n` +
            `*Items:*\n${productNames}\n\n` +
            `*Shipping To:*\n` +
            `${order.shippingAddress.name}\n` +
            `${order.shippingAddress.address}, ${order.shippingAddress.city}\n` +
            `${order.shippingAddress.state} - ${order.shippingAddress.zip}\n` +
            `Phone: ${order.shippingAddress.mobile || order.shippingAddress.phone || 'N/A'}`;

        await bot.sendMessage(process.env.TELEGRAM_CHAT_ID, message, { parse_mode: 'Markdown' });
        console.log(`Telegram notification sent for Order ${order._id}`);
    } catch (error) {
        console.error('Failed to send Telegram notification:', error.message);
    }
};

module.exports = { sendOrderNotification };
