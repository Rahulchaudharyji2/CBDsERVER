const mongoose = require('mongoose');

const CategorySchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    imageUrl: {
        type: String,
        required: true
    },
    isPrivate: {
        type: Boolean,
        default: true
    }
});

module.exports = mongoose.model('Category', CategorySchema);
