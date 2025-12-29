const fs = require('fs');
const path = require('path');

try {
    const envPath = path.join(__dirname, '.env');
    const content = fs.readFileSync(envPath, 'utf8');
    console.log("--- .env START ---");
    console.log(content);
    console.log("--- .env END ---");
} catch (err) {
    console.error("Failed to read .env:", err.message);
}
