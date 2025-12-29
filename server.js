const dotenv = require('dotenv');
// Load env vars
dotenv.config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

// Database Connection


const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// MongoDB Connection
// Using a local instance for simplicity as per plan, or mocked if preferred. 
// For this clone, we'll try to connect to a local 'cbd_clone' db.
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/cbd_clone')
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.log(err));

// Routes
const productsRoutes = require('./routes/products');
const categoriesRoutes = require('./routes/categories');
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');

app.use('/api/products', productsRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/invoices', require('./routes/invoices'));

// Temporary Test Route for Telegram
const { sendOrderNotification } = require('./utils/telegramService');
app.get('/api/test-notification', async (req, res) => {
    console.log('Testing Telegram notification...');
    try {
        const dummyOrder = {
            _id: 'TEST-ORDER-123',
            totalAmount: 999,
            shippingAddress: 'Test Address, 123 Main St',
            products: [{ name: 'Test Product', quantity: 1 }]
        };
        await sendOrderNotification(dummyOrder);
        res.send('Telegram test message triggered! Check your Telegram chat.');
    } catch (error) {
        res.status(500).send('Error triggering test: ' + error.message);
    }
});

app.get('/', (req, res) => {
    res.send('CBD Enterprises Clone API Running');
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
