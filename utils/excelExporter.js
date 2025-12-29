const ExcelJS = require('exceljs');
const fs = require('fs');

async function appendInvoiceToExcel(invoice, filePath) {
    const workbook = new ExcelJS.Workbook();
    let worksheet;

    const columns = [
        { header: 'Invoice No', key: 'invoice_no', width: 15 },
        { header: 'Date', key: 'date', width: 20 },
        { header: 'Customer Name', key: 'customer_name', width: 25 },
        { header: 'Phone', key: 'phone', width: 15 },
        { header: 'Product ID', key: 'product_id', width: 15 },
        { header: 'Product Name', key: 'product_name', width: 30 },
        { header: 'Quantity', key: 'quantity', width: 10 },
        { header: 'Price', key: 'price', width: 10 },
        { header: 'Total', key: 'total', width: 10 },
        { header: 'Invoice Subtotal', key: 'subtotal', width: 15 },
        { header: 'Invoice GST', key: 'gst', width: 15 },
        { header: 'Other Costs', key: 'other_costs', width: 15 },
        { header: 'Invoice Grand Total', key: 'grand_total', width: 20 },
    ];

    if (fs.existsSync(filePath)) {
        await workbook.xlsx.readFile(filePath);
        // Get the first worksheet
        worksheet = workbook.worksheets[0];
        // Ensure columns are set so addRow knows where to map keys
        worksheet.columns = columns;
    } else {
        worksheet = workbook.addWorksheet('Invoices');
        worksheet.columns = columns;
    }

    // Add Rows
    for (const item of invoice.items) {
        // Format date to YYYY-MM-DD
        const rawDate = invoice.date_created && invoice.date_created.toISOString ? invoice.date_created.toISOString() : (invoice.date_created || '');
        const dateStr = rawDate.replace('T', ' ').split(' ')[0];

        worksheet.addRow({
            invoice_no: invoice.invoice_number,
            date: dateStr,
            customer_name: invoice.customer_name,
            phone: invoice.customer_phone,
            product_id: item.product_id,
            product_name: item.product_name,
            quantity: item.quantity,
            price: item.price,
            total: item.total,
            subtotal: invoice.subtotal,
            gst: invoice.gst_amount,
            other_costs: invoice.other_costs || 0,
            grand_total: invoice.grand_total
        });
    }

    await workbook.xlsx.writeFile(filePath);
}

async function rebuildExcel(invoices, filePath) {
    if (fs.existsSync(filePath)) {
        try {
            fs.unlinkSync(filePath);
        } catch (e) {
            // ignore if locked
        }
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Invoices');

    const columns = [
        { header: 'Invoice No', key: 'invoice_no', width: 15 },
        { header: 'Date', key: 'date', width: 20 },
        { header: 'Customer Name', key: 'customer_name', width: 25 },
        { header: 'Phone', key: 'phone', width: 15 },
        { header: 'Product ID', key: 'product_id', width: 15 },
        { header: 'Product Name', key: 'product_name', width: 30 },
        { header: 'Quantity', key: 'quantity', width: 10 },
        { header: 'Price', key: 'price', width: 10 },
        { header: 'Total', key: 'total', width: 10 },
        { header: 'Invoice Subtotal', key: 'subtotal', width: 15 },
        { header: 'Invoice GST', key: 'gst', width: 15 },
        { header: 'Other Costs', key: 'other_costs', width: 15 },
        { header: 'Invoice Grand Total', key: 'grand_total', width: 20 },
    ];
    worksheet.columns = columns;

    for (const invoice of invoices) {
        const rawDate = invoice.date_created && invoice.date_created.toISOString ? invoice.date_created.toISOString() : (invoice.date_created || '');
        const dateStr = rawDate.split('T')[0];

        if (!invoice.items) continue;

        for (const item of invoice.items) {
            worksheet.addRow({
                invoice_no: invoice.invoice_number,
                date: dateStr,
                customer_name: invoice.customer_name,
                phone: invoice.customer_phone,
                product_id: item.product_id,
                product_name: item.product_name,
                quantity: item.quantity,
                price: item.price,
                total: item.total,
                subtotal: invoice.subtotal,
                gst: invoice.gst_amount,
                other_costs: invoice.other_costs || 0,
                grand_total: invoice.grand_total
            });
        }
    }

    await workbook.xlsx.writeFile(filePath);
}

module.exports = { appendInvoiceToExcel, rebuildExcel };
