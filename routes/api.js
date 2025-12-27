const express = require('express');
const router = express.Router();
const Category = require('../models/Category');

// GET all categories
router.get('/categories', async (req, res) => {
    try {
        const categories = await Category.find();
        res.json(categories);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Mock GET products for a category
router.get('/products/:categoryId', (req, res) => {
    // Return mock products since we can't access real ones
    const mockProducts = [
        { id: 1, name: 'Sample Product 1', price: '₹500', image: 'https://via.placeholder.com/150' },
        { id: 2, name: 'Sample Product 2', price: '₹1200', image: 'https://via.placeholder.com/150' },
        { id: 3, name: 'Sample Product 3', price: '₹850', image: 'https://via.placeholder.com/150' },
        { id: 4, name: 'Sample Product 4', price: '₹250', image: 'https://via.placeholder.com/150' },
    ];
    res.json(mockProducts);
});

module.exports = router;
