const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Colors
const COLORS = {
    brand: '#FF69B4',   // Hot Pink
    fill: '#FFC0CB',    // Pastel Pink
    bg: '#FFF0F5',      // Lavender Blush
    text: '#6D4C41',    // Warm Brown
    white: '#FFFFFF',
    teal: '#006064',
    tealBg: '#E0F7FA'
};

function generateInvoicePDF(invoice, outputDir) {
    return new Promise((resolve, reject) => {
        const filePath = path.join(outputDir, `${invoice.invoice_number}.pdf`);
        const doc = new PDFDocument({ margin: 30, size: 'A4' });

        const stream = fs.createWriteStream(filePath);
        doc.pipe(stream);

        /* ================= HEADER ================= */

        // Header background
        doc.rect(20, 20, 550, 140).fill(COLORS.bg);

        // Company Name (CENTERED)
        doc.fillColor(COLORS.brand)
            .fontSize(30)
            .font('Helvetica-Bold')
            .text('Kawaii.wholesale', 20, 50, {
                align: 'center',
                width: 550
            });

        // Email & Phone (CENTERED)
        doc.fillColor(COLORS.text)
            .fontSize(10)
            .font('Helvetica')
            .text('Email: kawaiiwhole2025@gmail.com', 20, 95, {
                align: 'center',
                width: 550
            })
            .text('Phone: +91 93103 31164', 20, 110, {
                align: 'center',
                width: 550
            });

        doc.moveDown(4);

        // TAX INVOICE (Plain Text)
        doc.fillColor(COLORS.brand)
            .fontSize(20)
            .font('Helvetica-Bold')
            .text('TAX INVOICE', { align: 'center' });

        /* ================= DETAILS SECTION ================= */

        const detailsTop = 240;

        // Background box
        doc.rect(30, detailsTop, 535, 90).fill(COLORS.bg);

        doc.fillColor(COLORS.text).fontSize(10);

        // Customer Details
        doc.font('Helvetica-Bold')
            .text('Customer Details:', 40, detailsTop + 10);
        doc.font('Helvetica')
            .text(`Name: ${invoice.customer_name}`, 40, detailsTop + 30)
            .text(`Phone: ${invoice.customer_phone}`, 40, detailsTop + 45)
            .text('Address: N/A', 40, detailsTop + 60);

        // Invoice Details
        const rightX = 300;
        doc.font('Helvetica-Bold')
            .text('Invoice Details:', rightX, detailsTop + 10);
        doc.font('Helvetica')
            .text(`Invoice No: ${invoice.invoice_number}`, rightX, detailsTop + 30);

        const dateStr = new Date(invoice.date_created).toLocaleDateString();
        doc.text(`Date: ${dateStr}`, rightX, detailsTop + 45);
        doc.text('Place of Supply: Delhi', rightX, detailsTop + 60);

        /* ================= ITEMS TABLE ================= */

        let y = 360;

        // Table Header
        doc.rect(30, y, 535, 22).fill(COLORS.fill);
        doc.fillColor(COLORS.white)
            .font('Helvetica-Bold')
            .fontSize(10);

        const cols = [40, 80, 280, 350, 420, 490];

        doc.text('Sr.', cols[0], y + 6);
        doc.text('Product Name', cols[1], y + 6);
        doc.text('Qty', cols[2], y + 6);
        doc.text('Rate', cols[3], y + 6);
        doc.text('Total', cols[4], y + 6);

        y += 22;

        // Items
        doc.fillColor(COLORS.text)
            .font('Helvetica')
            .fontSize(10);

        invoice.items.forEach((item, i) => {
            doc.text(String(i + 1), cols[0], y + 5);
            doc.text(item.product_name, cols[1], y + 5, { width: 180 });
            doc.text(String(item.quantity), cols[2], y + 5);
            doc.text(item.price.toFixed(2), cols[3], y + 5);
            doc.text(item.total.toFixed(2), cols[4], y + 5);

            doc.moveTo(30, y + 22)
                .lineTo(565, y + 22)
                .strokeColor(COLORS.fill)
                .stroke();

            y += 26;
        });

        /* ================= TOTALS ================= */

        y += 15;
        const labelX = 350;
        const valueX = 490;

        doc.font('Helvetica-Bold')
            .fillColor(COLORS.text)
            .text('Total:', labelX, y);
        doc.text(invoice.subtotal.toFixed(2), valueX, y);

        y += 20;

        if (invoice.gst_amount > 0) {
            doc.rect(labelX - 5, y - 4, 200, 20).fill(COLORS.tealBg);
            doc.fillColor(COLORS.teal)
                .text('GST (18%):', labelX, y);
            doc.text(invoice.gst_amount.toFixed(2), valueX, y);
            y += 22;
        }

        if (invoice.other_costs && invoice.other_costs > 0) {
            doc.fillColor(COLORS.text)
                .text('Other Charges:', labelX, y);
            doc.text(invoice.other_costs.toFixed(2), valueX, y);
            y += 20;
        }

        doc.fillColor(COLORS.brand)
            .fontSize(12)
            .text('Grand Total:', labelX, y);
        doc.text(invoice.grand_total.toFixed(2), valueX, y);

        /* ================= FOOTER ================= */

        doc.fontSize(10)
            .fillColor(COLORS.text)
            .font('Helvetica-Bold')
            .text('Terms and Conditions:', 40, 600);

        doc.fontSize(8)
            .font('Helvetica')
            .text('1. Goods once sold will not be taken back.', 40, 615)
            .text('2. Interest @18% p.a. will be charged if payment is delayed.', 40, 630);

        doc.fillColor(COLORS.brand)
            .fontSize(10)
            .font('Helvetica-Bold')
            .text(
                'Thank you for shopping with Kawaii.wholesale!',
                20,
                750,
                { align: 'center', width: 550 }
            );

        doc.end();

        stream.on('finish', () => resolve(filePath));
        stream.on('error', reject);
    });
}

module.exports = { generateInvoicePDF };
