const mongoose = require('mongoose');
require('dotenv').config({ path: './server/.env' });
const Product = require('./models/Product');
const Category = require('./models/Category');

const runTest = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to DB');

        // 1. Create a dummy category
        let cat = await Category.findOne({ title: 'Debug Category' });
        if (!cat) {
            cat = await Category.create({
                title: 'Debug Category',
                description: 'For debugging',
                imageUrl: 'http://example.com/debug.jpg' // Required field
            });
        }

        // 2. Create a Product
        const product = new Product({
            name: 'Debug Product',
            description: 'Original Desc',
            price: 100,
            category: cat._id,
            discountType: 'none',
            discountValue: 0
        });
        await product.save();
        console.log('Product created:', product._id);

        // 3. Simulate Update (same logic as route)
        // Data from request (Simulating FormData strings)
        const updateData = {
            name: 'Updated Product',
            price: "50", // String from FormData
            discountType: 'percentage',
            discountValue: "20", // String from FormData
        };

        const p = await Product.findById(product._id);

        // Applying updates logic
        if (updateData.name) p.name = updateData.name;
        if (updateData.price !== undefined) p.price = updateData.price;
        if (updateData.discountType) p.discountType = updateData.discountType;
        if (updateData.discountValue !== undefined) p.discountValue = updateData.discountValue;

        console.log('Attempting save...');
        await p.save();
        console.log('Save successful! Final Price:', p.finalPrice);
        console.log('History:', p.priceHistory);

        // Cleanup
        await Product.findByIdAndDelete(product._id);
        await Category.findByIdAndDelete(cat._id);

    } catch (err) {
        console.error('CRASHED:', err);
        const fs = require('fs');
        fs.writeFileSync('server/debug_error.txt', JSON.stringify(err, Object.getOwnPropertyNames(err), 2));
    } finally {
        mongoose.disconnect();
    }
};

runTest();
