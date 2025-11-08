const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
    name: { type: String, required: true },
    price: { type: Number, required: true },
    description: { type: String },
    image: { type: String }, // store filename
    category: { type: String },
    quantity: { type: Number, default: 0 },
        imagePublicId: { type: String },
    colors: [{ type: String }],
    sizes: [{ type: String }]
}, { timestamps: true });

module.exports = mongoose.model('Product', ProductSchema);