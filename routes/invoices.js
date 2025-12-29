const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const Invoice = require('../models/Invoice');
const { generateInvoicePDF } = require('../utils/pdfGenerator');
const { appendInvoiceToExcel, rebuildExcel } = require('../utils/excelExporter');

// Define storage paths
const PDF_DIR = path.join(__dirname, '../invoices');
const DATA_DIR = path.join(__dirname, '../data');

// Ensure directories exist
if (!fs.existsSync(PDF_DIR)) fs.mkdirSync(PDF_DIR, { recursive: true });
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const EXCEL_PATH = path.join(DATA_DIR, 'invoices.xlsx');

// GET all invoices
router.get('/', async (req, res) => {
    try {
        const invoices = await Invoice.find().sort({ date_created: -1 });
        res.json(invoices);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// CREATE Invoice from Order
router.post('/', async (req, res) => {
    try {
        const { orderId } = req.body;

        if (!orderId) {
            return res.status(400).json({ success: false, error: "Order ID is required" });
        }

        // 1. Fetch Order
        const Order = require('../models/Order');
        const order = await Order.findById(orderId).populate('products.product');

        if (!order) {
            return res.status(404).json({ success: false, error: "Order not found" });
        }

        // Check if invoice already exists for this order
        const existingInvoice = await Invoice.findOne({ order_id: orderId });
        if (existingInvoice) {
            return res.status(400).json({ success: false, error: "Invoice already exists for this order" });
        }

        // 2. Generate Invoice Number
        const lastInvoice = await Invoice.findOne().sort({ _id: -1 });
        let nextId = 1;
        if (lastInvoice && lastInvoice.invoice_number) {
            const parts = lastInvoice.invoice_number.split('-');
            if (parts.length > 1) {
                const num = parseInt(parts[1]);
                if (!isNaN(num)) nextId = num + 1;
            }
        }
        const invoiceNumber = `INV-${String(nextId).padStart(3, '0')}`;

        // 3. Map Order to Invoice Items
        const invoiceItems = order.products.map(item => ({
            product_id: item.product._id,
            product_name: item.product.name,
            quantity: item.quantity,
            price: item.price,
            total: item.quantity * item.price
        }));

        // Calculate subtotal (Order totalAmount might include other things, but usually it's sum of items)
        // Let's rely on invoiceItems sum for subtotal
        const subtotal = invoiceItems.reduce((sum, item) => sum + item.total, 0);

        // For simplicity, let's assume Order.totalAmount is the Grand Total.
        // If there are differences (shipping, tax), we can calculate or infer.
        // Kawaii logic: GST is 18% of subtotal.
        // Let's apply Kawaii logic:
        const gstAmount = subtotal * 0.18;
        const grandTotal = subtotal + gstAmount;

        // NOTE: If the Order.totalAmount differs significantly, we might want to respect the Order's logic.
        // But the user said "billing logic... derived directly from the order data".
        // However, the original Order implementation (from view_file orderRoutes) didn't seem to explicitly have 'tax' fields.
        // It just had 'totalAmount'.
        // If I strictly follow "Kawaii" logic, I add 18% GST.
        // If I strict follow "Order" logic, I might just take totalAmount.
        // The user said: "billing logic (pricing, taxes, discounts, totals, invoice metadata) will be derived directly from the order data".
        // Since Order schema doesn't seem to store tax split, I will calculate it here to generate the "Official Invoice" which usually implies adding tax.
        // OR I can treat order.totalAmount as inclusive of everything.
        // Let's assume the Order price is base price and we add tax for the invoice, OR reverse calculate.
        // Given "Kawaii" brand, let's stick to the previous invoice logic: Subtotal + GST = Grand Total.

        const newInvoice = new Invoice({
            invoice_number: invoiceNumber,
            order_id: order._id,
            customer_name: order.shippingAddress.name,
            customer_phone: order.shippingAddress.mobile,
            subtotal: subtotal,
            gst_amount: gstAmount,
            other_costs: 0, // Could be shipping if we had it separately
            grand_total: grandTotal,
            items: invoiceItems,
            date_created: new Date()
        });

        const savedInvoice = await newInvoice.save();
        const invoiceObj = savedInvoice.toObject();

        // 4. Generate PDF
        const pdfPath = await generateInvoicePDF(invoiceObj, PDF_DIR);

        // 5. Update Excel Record
        await appendInvoiceToExcel(invoiceObj, EXCEL_PATH);

        res.json({
            success: true,
            invoice: invoiceObj,
            pdfPath: path.basename(pdfPath)
        });

    } catch (err) {
        console.error("Error creating invoice:", err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// DELETE Invoice
router.delete('/:id', async (req, res) => {
    try {
        const invoiceId = req.params.id;
        const invoice = await Invoice.findById(invoiceId);

        if (!invoice) {
            return res.status(404).json({ error: "Invoice not found" });
        }

        // Delete from DB
        await Invoice.deleteOne({ _id: invoiceId });

        // Regenerate Excel to reflect deletion
        // Needs all current invoices
        const allInvoices = await Invoice.find().sort({ date_created: -1 });
        await rebuildExcel(allInvoices, EXCEL_PATH);

        // Ideally we should also delete the PDF, but keeping it as backup or "archivability" is sometimes desired.
        // For strict sync, let's try to delete it.
        const pdfPath = path.join(PDF_DIR, `${invoice.invoice_number}.pdf`);
        if (fs.existsSync(pdfPath)) {
            try {
                fs.unlinkSync(pdfPath);
            } catch (e) {
                console.warn("Failed to delete PDF:", e.message);
            }
        }

        res.json({ success: true });
    } catch (err) {
        console.error("Error deleting invoice:", err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// DOWNLOAD File
router.get('/download/:filename', (req, res) => {
    try {
        const filename = req.params.filename;
        let baseDir;

        if (filename.endsWith('.pdf')) {
            baseDir = PDF_DIR;
        } else if (filename.endsWith('.xlsx')) {
            baseDir = DATA_DIR;
        } else {
            return res.status(400).send("Invalid file type");
        }

        // Securely resolve path
        const filePath = path.resolve(baseDir, filename);

        // Security Check
        const relative = path.relative(baseDir, filePath);
        const isSafe = !relative.startsWith('..') && !path.isAbsolute(relative);
        
        if (!isSafe) {
            console.warn(`Blocked traversal attempt: ${filename}`);
            return res.status(403).send("Access denied");
        }

        console.log(`[DEBUG] Streaming file: ${filePath}`);

        if (fs.existsSync(filePath)) {
            // Set headers manually
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.setHeader('Content-Type', filename.endsWith('.pdf') ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

            const fileStream = fs.createReadStream(filePath);
            fileStream.on('error', (err) => {
                console.error("Stream error:", err);
                if (!res.headersSent) res.status(500).end();
            });
            fileStream.pipe(res);
        } else {
            console.error(`File not found: ${filePath}`);
            res.status(404).send("File not found");
        }
    } catch (error) {
         console.error("Critical error in download route:", error);
         if (!res.headersSent) res.status(500).send("Server Error");
    }
});

module.exports = router;
