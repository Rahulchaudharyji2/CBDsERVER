const { generateInvoicePDF } = require('./utils/pdfGenerator');
const path = require('path');
const fs = require('fs');

const dummyInvoice = {
    invoice_number: 'TEST-INV-001',
    customer_name: 'Test Customer',
    customer_phone: '9876543210',
    date_created: new Date().toISOString(),
    subtotal: 1000,
    gst_amount: 180,
    grand_total: 1180,
    other_costs: 0,
    items: [
        {
            product_name: 'Test Product 1',
            quantity: 2,
            price: 400,
            total: 800
        },
        {
            product_name: 'Test Product 2',
            quantity: 1,
            price: 200,
            total: 200
        }
    ]
};

const outputDir = path.join(__dirname, 'invoices');
if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir);
}

console.log('Generating PDF...');
generateInvoicePDF(dummyInvoice, outputDir)
    .then(filePath => {
        console.log('PDF Generated Successfully:', filePath);
    })
    .catch(err => {
        console.error('Error generating PDF:', err);
    });
