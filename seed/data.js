const mongoose = require('mongoose');
const Category = require('../models/Category');
require('dotenv').config();

const categories = [
    { title: 'Bags & Trolley', imageUrl: '/img/Bags & Trolley.jpg' },
    { title: 'Bookmarks & Sticky Notes', imageUrl: '/img/Bookmarks & Sticky Notes.jpg' },
    { title: 'Bottles And Sippers', imageUrl: '/img/Bottles And Sippers.jpg' },
    { title: 'Discounted Items', imageUrl: '/img/Discounted Items.jpg' },
    { title: 'Display Box Pouches', imageUrl: '/img/Display Box Pouches.jpg' },
    { title: 'EVA 3D Pouches', imageUrl: '/img/EVA 3D Pouches.jpg' },
    { title: 'Erasers', imageUrl: '/img/Erasers.jpg' },
    { title: 'Exam Boards', imageUrl: '/img/Exam Boards.jpg' },
    { title: 'Fancy Diaries', imageUrl: '/img/Fancy Diaries.jpg' },
    { title: 'Fancy Mirrors', imageUrl: '/img/Fancy Mirrors.jpg' },
    { title: 'Folders', imageUrl: '/img/Folders.jpg' },
    { title: 'Fridge Magnets', imageUrl: '/img/Fridge Magnets.jpg' },
    { title: 'Gift Sets', imageUrl: '/img/Gift Sets.jpg' },
    { title: 'Glitter Sheets', imageUrl: '/img/Glitter Sheets.jpg' },
    { title: 'Hair Accessories and Combs', imageUrl: '/img/Hair Accessories and Combs.jpg' },
    { title: 'Highliters And Markers', imageUrl: '/img/Highliters And Markers.jpg' },
    { title: 'Keychains', imageUrl: '/img/Keychains.jpg' },
    { title: 'Kids Tablets and Learning Toys', imageUrl: '/img/Kids Tablets and Learning Toys.jpg' },
    { title: 'Lamps, Clocks and Fans', imageUrl: '/img/Lamps, Clocks and Fans.jpg' },
    { title: 'Lunch Box', imageUrl: '/img/Lunch Box.jpg' },
    { title: 'Mix items', imageUrl: '/img/Mix items.jpg' },
    { title: 'Office Diaries', imageUrl: '/img/Office Diaries.jpg' },
    { title: 'Pen Stands', imageUrl: '/img/Pen Stands.jpg' },
    { title: 'Pencil Boxes', imageUrl: '/img/Pencil Boxes.jpg' },
    { title: 'Pens', imageUrl: '/img/Pens.jpg' },
    { title: 'Piggy Banks', imageUrl: '/img/Piggy Banks.jpg' },
    { title: 'Pouches', imageUrl: '/img/Pouches.jpg' },
    { title: 'Sharpeners', imageUrl: '/img/Sharpeners.jpg' },
    { title: 'Sippers', imageUrl: '/img/Sippers.jpg' },
    { title: 'Slime and Clay', imageUrl: '/img/Slime and Clay.jpg' },
    { title: 'Stickers', imageUrl: '/img/Stickers.jpg' },
    { title: 'Swimming Essentials', imageUrl: '/img/Swimming Essentials.jpg' },
    { title: 'Toys', imageUrl: '/img/Toys.jpg' },
    { title: 'Umbrellas', imageUrl: '/img/Umbrellas.jpg' },
    { title: 'Washi Tapes', imageUrl: '/img/Washi Tapes.jpg' }
];

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cbd_clone')
    .then(async () => {
        console.log('MongoDB Connected for Seeding');
        await Category.deleteMany({});
        await Category.insertMany(categories);
        console.log('Data Seeded Successfully');
        process.exit();
    })
    .catch(err => {
        console.log(err);
        process.exit(1);
    });
