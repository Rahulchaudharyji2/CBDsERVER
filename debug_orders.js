require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Order = require('./models/Order');

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log('MongoDB Connected');
    } catch (err) {
        console.error('Connection Error:', err);
        process.exit(1);
    }
};

const debug = async () => {
    await connectDB();

    const userCount = await User.countDocuments();
    console.log(`\nTotal Users: ${userCount}`);

    const orderCount = await Order.countDocuments();
    console.log(`Total Orders: ${orderCount}`);

    const lastOrders = await Order.find().sort({ createdAt: -1 }).limit(5).populate('user');
    if (lastOrders.length === 0) {
        console.log("No orders found in DB.");
    } else {
        console.log("\nLast 5 Orders:");
        lastOrders.forEach(o => {
            console.log(`- ID: ${o._id}`);
            console.log(`  User: ${o.user ? o.user.phone : 'Unlinked User'} (ID: ${o.user ? o.user._id : o.user})`);
            console.log(`  Amount: ${o.totalAmount}`);
            console.log(`  Status: ${o.status}`);
            console.log(`  Created: ${o.createdAt}`);
            console.log("---");
        });
    }

    mongoose.connection.close();
};

debug();
