const axios = require('axios');

const API_KEY = 'SGeE6TDwzjHPCLkgty7rIlKs0qxoQ5bJBpUXfcZdFMA1Omv2hRKnbXAewdpQUyNxSul0mGok54fZ6g1W';
const TEST_PHONE = '8384082950'; // User's number from screenshot

async function testSMS() {
    console.log('Testing Fast2SMS with key:', API_KEY.substring(0, 5) + '...');
    try {
        const response = await axios.get('https://www.fast2sms.com/dev/bulkV2', {
            headers: {
                'authorization': API_KEY
            },
            params: {
                variables_values: '123456',
                route: 'otp',
                numbers: TEST_PHONE
            }
        });
        console.log('Success:', response.data);
    } catch (error) {
        if (error.response) {
            console.error('Error Response:', error.response.data);
            console.error('Status:', error.response.status);
        } else {
            console.error('Error:', error.message);
        }
    }
}

testSMS();
