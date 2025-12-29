const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Category = require('../models/Category');
const upload = require('../middleware/upload');
const auth = require('../middleware/auth');

// @route   GET /api/products
// @desc    Get all products (Filter by category if query param present)
// @desc    Get all products (Filter by category or search term)
// @access  Public
router.get('/', async (req, res) => {
    try {
        const { category, search, sort, minPrice, maxPrice } = req.query;
        let query = {};

        if (category) {
            query.category = Array.isArray(category) ? { $in: category } : category;
        }

        if (search) {
            // Split search strings into terms
            const terms = search.trim().split(/\s+/);
            const regexTerms = terms.map(term => new RegExp(term, 'i'));

            // 1. Find categories matching any search term
            const matchingCategories = await Category.find({
                $or: regexTerms.map(term => ({ title: { $regex: term } }))
            }).select('_id');
            const matchedCatIds = matchingCategories.map(c => c._id);

            // 2. Build Query: Products in matched categories OR text match on Name/Desc
            query.$or = [
                { category: { $in: matchedCatIds } },
                ...regexTerms.map(term => ({ name: { $regex: term } })),
                ...regexTerms.map(term => ({ description: { $regex: term } }))
            ];
        }

        if (minPrice || maxPrice) {
            query.price = {};
            if (minPrice) query.price.$gte = Number(minPrice);
            if (maxPrice) query.price.$lte = Number(maxPrice);
        }

        let sortQuery = {};
        if (sort === 'price_low') sortQuery = { price: 1 };
        else if (sort === 'price_high') sortQuery = { price: -1 };
        else if (sort === 'newest') sortQuery = { createdAt: -1 };
        else if (sort === 'name_asc') sortQuery = { name: 1 };
        // Relevance sorting (if search is present, maybe? But for now default to newest)
        else sortQuery = { createdAt: -1 };

        const products = await Product.find(query).populate('category').sort(sortQuery);
        res.json(products);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   POST /api/products
// @desc    Create a product
// @access  Private (Admin)
router.post('/', auth, upload.single('image'), async (req, res) => {
    try {
        const { name, description, price, category, discountType, discountValue } = req.body;

        let image = req.body.image; // Keep if URL provided
        if (req.file) {
            image = req.file.path;
        }

        const newProduct = new Product({
            name,
            description,
            price,
            category,
            discountType: discountType || 'none',
            discountValue: discountValue || 0,
            image
        });

        const product = await newProduct.save();
        res.json(product);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   GET /api/products/suggestions
// @desc    Get search suggestions (Keep before /:id to avoid collision)
router.get('/suggestions', async (req, res) => {
    try {
        const { q } = req.query;
        if (!q) return res.json([]);

        const regex = new RegExp(q, 'i');

        // Find matching products (limit 5)
        const products = await Product.find({
            $or: [{ name: regex }, { description: regex }]
        }).select('name _id category').populate('category').limit(5);

        // Find matching categories (limit 3)
        const categories = await Category.find({ title: regex }).limit(3);

        const suggestions = [
            ...categories.map(c => ({ label: c.title, type: 'category', id: c._id })),
            ...products.map(p => ({ label: p.name, type: 'product', id: p._id }))
        ];

        res.json(suggestions);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   GET /api/products/:id
// @desc    Get single product
router.get('/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id).populate('category');
        if (!product) return res.status(404).json({ message: 'Product not found' });
        res.json(product);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   PUT /api/products/:id
// @desc    Update a product
// @access  Private (Admin)
router.put('/:id', auth, upload.single('image'), async (req, res) => {
    try {
        const { name, description, price, category, inStock, discountType, discountValue, isActive } = req.body;

        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: 'Product not found' });

        // Update fields
        if (name) product.name = name;
        if (description) product.description = description;
        if (price !== undefined) product.price = price;
        if (category) product.category = category;
        if (inStock !== undefined) product.inStock = inStock;
        if (isActive !== undefined) product.isActive = isActive;
        if (discountType) product.discountType = discountType;
        if (discountValue !== undefined) product.discountValue = discountValue;

        if (req.file) {
            product.image = req.file.path;
        } else if (req.body.image) {
            product.image = req.body.image;
        }

        // Save triggers the pre-save hook for finalPrice calculation and history
        await product.save();



        if (!product) return res.status(404).json({ message: 'Product not found' });
        res.json(product);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   DELETE /api/products/:id
// @desc    Delete a product
// @access  Private (Admin)
router.delete('/:id', auth, async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: 'Product not found' });

        await Product.findByIdAndDelete(req.params.id);
        res.json({ message: 'Product removed' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
