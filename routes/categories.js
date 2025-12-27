const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const auth = require('../middleware/auth');

// @route   GET /api/categories
// @desc    Get all categories
// @access  Public
router.get('/', async (req, res) => {
    try {
        const categories = await Category.find();
        res.json(categories);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   POST /api/categories
// @desc    Create a category
// @access  Private (Admin)
router.post('/', auth, async (req, res) => {
    try {
        const { title, imageUrl, isPrivate } = req.body;
        const newCategory = new Category({ title, imageUrl, isPrivate });
        const category = await newCategory.save();
        res.json(category);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
