const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Product = require('../models/Product');
const path = require('path');

// Load env vars
dotenv.config({ path: path.join(__dirname, '../.env') });

const clearData = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB Connected');

        await Product.deleteMany({});
        console.log('All products have been deleted.');

        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

clearData();
