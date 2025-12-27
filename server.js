require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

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

app.get('/', (req, res) => {
    res.send('CBD Enterprises Clone API Running');
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
