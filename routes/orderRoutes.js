const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const auth = require('../middleware/auth');
const { sendOrderNotification } = require('../utils/telegramService');

// @route   POST /api/orders
// @desc    Create a new order
// @access  Private (Customer)
router.post('/', auth, async (req, res) => {
    try {
        const { products, totalAmount, shippingAddress } = req.body;
        // User from token
        const user = req.user.id;

        const newOrder = new Order({
            user,
            products,
            totalAmount,
            shippingAddress
        });

        const savedOrder = await newOrder.save();

        // Send WhatsApp notification
        // We pass req.body.products specifically because they might contain names/details 
        // that aren't fully populated in the saved mongo document yet (if we were using refs).
        // However, looking at the schema, it seems we might be embedding or just referencing.
        // To be safe, we pass the merged object.
        // Populate product details for notification
        const populatedOrder = await Order.findById(savedOrder._id).populate('products.product');

        // Map to structure expected by telegramService (p.name)
        const productsForTelegram = populatedOrder.products.map(item => ({
            name: item.product ? item.product.name : 'Unknown Product',
            quantity: item.quantity,
            price: item.price
        }));

        await sendOrderNotification({
            ...savedOrder.toObject(),
            products: productsForTelegram
        });

        res.status(201).json(savedOrder);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   GET /api/orders/user/:userId
// @desc    Get orders for a specific user
// @access  Private (Customer)
router.get('/user/:userId', auth, async (req, res) => {
    try {
        const orders = await Order.find({ user: req.params.userId })
            .populate('products.product')
            .sort({ createdAt: -1 });
        res.json(orders);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   GET /api/orders
// @desc    Get all orders
// @access  Private (Admin)
router.get('/', auth, async (req, res) => {
    try {
        console.log('Admin fetching all orders...');
        const orders = await Order.find()
            .populate('user', 'phone') // Populate user details if needed
            .populate('products.product')
            .sort({ createdAt: -1 });
        console.log(`Found ${orders.length} orders.`);
        res.json(orders);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   PUT /api/orders/:id/status
// @desc    Update order status
// @access  Private (Admin)
router.put('/:id/status', auth, async (req, res) => {
    try {
        const { status } = req.body;
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        order.status = status;
        await order.save();

        res.json(order);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   DELETE /api/orders/:id
// @desc    Delete an order
// @access  Private (Admin)
router.delete('/:id', auth, async (req, res) => {
    try {
        // Double check admin role if not partially handled by auth middleware
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin only.' });
        }

        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        await Order.findByIdAndDelete(req.params.id);

        res.json({ message: 'Order removed' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
