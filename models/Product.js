const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    description: {
        type: String
    },
    price: {
        type: Number,
        required: true
    },
    discountType: {
        type: String,
        enum: ['none', 'percentage', 'fixed'],
        default: 'none'
    },
    discountValue: {
        type: Number,
        default: 0
    },
    finalPrice: {
        type: Number
    },
    isActive: {
        type: Boolean,
        default: true
    },
    priceHistory: [{
        price: Number,
        date: { type: Date, default: Date.now },
        // user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } // Optional: track who changed it
    }],
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        required: true
    },
    image: {
        type: String // URL or Base64
    },
    inStock: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

// Pre-save hook to calculate finalPrice
ProductSchema.pre('save', async function () {
    if (this.discountType === 'percentage') {
        this.finalPrice = this.price - (this.price * (this.discountValue / 100));
    } else if (this.discountType === 'fixed') {
        this.finalPrice = this.price - this.discountValue;
    } else {
        this.finalPrice = this.price;
    }

    // Ensure finalPrice doesn't go below 0
    if (this.finalPrice < 0) this.finalPrice = 0;

    // Push to history if price changed
    if (this.isModified('price') || this.isModified('discountType') || this.isModified('discountValue')) {
        this.priceHistory.push({ price: this.finalPrice });
    }
});

module.exports = mongoose.model('Product', ProductSchema);
