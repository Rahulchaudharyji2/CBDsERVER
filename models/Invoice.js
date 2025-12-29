const mongoose = require('mongoose');

const InvoiceSchema = new mongoose.Schema({
    invoice_number: { type: String, required: true, unique: true },
    order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    customer_name: { type: String, required: true },
    customer_phone: { type: String, required: true },
    date_created: { type: Date, default: Date.now },
    subtotal: { type: Number, required: true },
    gst_amount: { type: Number, required: true },
    other_costs: { type: Number, default: 0 },
    grand_total: { type: Number, required: true },
    items: [{
        product_id: { type: String },
        product_name: { type: String, required: true },
        quantity: { type: Number, required: true },
        price: { type: Number, required: true },
        total: { type: Number, required: true }
    }]
});

module.exports = mongoose.model('Invoice', InvoiceSchema);
