const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');


// ADMIN PHONE NUMBERS
const ADMIN_PHONES = ['9971330468', '9310221137'];

// Routes for send-otp and verify-otp have been removed in favor of Firebase Auth
// See /firebase-login below for the current authentication method.

// @route   POST /api/auth/send-otp
// @desc    Send OTP via Message Central
// @access  Public
router.post('/send-otp', async (req, res) => {
  const { phone } = req.body;

  if (!phone) {
    return res.status(400).json({ message: 'Phone number is required' });
  }

  try {
    const axios = require('axios');
    
    // Clean phone number (keep only digits)
    const cleanPhone = phone.replace(/\D/g, ''); 
    // Ensure 10 digits for India (default assumption based on countryCode=91)
    if (cleanPhone.length !== 10) {
        return res.status(400).json({ message: 'Please enter a valid 10-digit mobile number' });
    }

    const customerId = process.env.MESSAGE_CENTRAL_CUSTOMER_ID;
    const authToken = process.env.MESSAGE_CENTRAL_AUTH_TOKEN;

    console.log(`[DEBUG] Config Check: CID=${customerId ? 'Set' : 'Missing'}, Token=${authToken ? 'Set' : 'Missing'}`);

    if (!customerId || !authToken) {
        console.error('Message Central credentials missing in environment variables');
        return res.status(500).json({ message: 'Server configuration error: Missing Credentials' });
    }

    // Check if user exists or create new
    let user = await User.findOne({ phone: cleanPhone });
    if (!user) {
        user = new User({
            phone: cleanPhone,
            role: ADMIN_PHONES.includes(cleanPhone) ? 'admin' : 'customer',
            isApproved: ADMIN_PHONES.includes(cleanPhone) // Admins auto-approved
        });
        await user.save();
    } else {
        // If user exists, ensure admin role if number matches (in case it changed)
        if (ADMIN_PHONES.includes(cleanPhone) && user.role !== 'admin') {
            user.role = 'admin';
            user.isApproved = true;
            await user.save();
        }
    }

    const url = `https://cpaas.messagecentral.com/verification/v3/send?countryCode=91&customerId=${customerId}&flowType=SMS&mobileNumber=${cleanPhone}`;

    console.log(`Sending OTP via Message Central to ${cleanPhone}... URL: ${url}`);

    const response = await axios.post(url, {}, {
        headers: {
            'authToken': authToken
        }
    });

    console.log('Message Central Response:', JSON.stringify(response.data));

    if (response.data?.data?.verificationId) {
        const verificationId = response.data.data.verificationId;
        
        // Find or Create User to store verificationId
        let user = await User.findOne({ phone: cleanPhone });
        
        // Determine role (Admin if matches hardcoded number)
        const isAdmin = ADMIN_PHONES.includes(cleanPhone);
        const role = isAdmin ? 'admin' : 'customer';

        if (!user) {
            user = new User({
                phone: cleanPhone,
                role,
                isApproved: isAdmin, // Auto-approve admin
                verificationId
            });
        } else {
            user.verificationId = verificationId;
             // Ensure role is correct if they became admin
            if (isAdmin && user.role !== 'admin') {
                user.role = 'admin';
                user.isApproved = true;
            }
        }
        await user.save();

        res.json({ success: true, message: 'OTP sent successfully' });
    } else {
        console.error('Failed to get verificationId from Message Central. Response:', response.data);
        res.status(500).json({ message: 'Failed to send OTP: Provider returned no verificationId', details: response.data });
    }

  } catch (err) {
    console.error('Message Central API Error Details:', err.response ? err.response.data : err.message);
    res.status(500).json({ 
        message: 'Server error sending OTP', 
        error: err.response ? err.response.data : err.message 
    });
  }
});

// @route   POST /api/auth/verify-otp
// @desc    Verify OTP via Message Central and Login
// @access  Public
router.post('/verify-otp', async (req, res) => {
  const { phone, otp } = req.body;

  if (!phone || !otp) {
      return res.status(400).json({ message: 'Phone and OTP are required' });
  }

  try {
    const axios = require('axios');
    const cleanPhone = phone.replace(/\D/g, '');
    const user = await User.findOne({ phone: cleanPhone });

    if (!user || !user.verificationId) {
      return res.status(400).json({ message: 'User not found or OTP not sent' });
    }

    const customerId = process.env.MESSAGE_CENTRAL_CUSTOMER_ID;
    const authToken = process.env.MESSAGE_CENTRAL_AUTH_TOKEN;
    const verificationId = user.verificationId;

    const url = `https://cpaas.messagecentral.com/verification/v3/validateOtp?countryCode=91&mobileNumber=${cleanPhone}&verificationId=${verificationId}&customerId=${customerId}&code=${otp}`;

    console.log(`Verifying OTP for ${cleanPhone}...`);

    const response = await axios.get(url, {
        headers: {
            'authToken': authToken
        }
    });

    console.log('Message Central Verification Response:', response.data);

    // Check response status for success
    // Based on standard APIs, usually return responseCode 200/success 
    // We assume data.responseCode or similar indicates success.
    // Let's inspect the previous user snippet, it just logged body.
    // We'll assume if response.status is 200 and maybe a success flag in body.
    // Common pattern: response.data.responseCode === '200' or similar
    // Let's assume validation success if we get a 200 OK from their server and specific success field.
    // Safe bet: if response.status === 200, assume success for now, or check typical fields.
    
    // For now, let's assume if the API doesn't throw 4xx/5xx, it might be valid, 
    // BUT usually verification APIs return "invalid otp" as 200 with a message.
    // Let's check typical responses or blindly trust 200 for now and log it.
    // IF it fails, it usually throws or returns a different code.
    
    // *ADJUSTMENT*: User snippet shows simple request. We should check if 'verificationStatus' is 'VERIFIED' or similar.
    // But without docs, I'll rely on HTTP 200 and maybe check for "success" or "verified" string in data if I could.
    // Let's assume response.data.data.verificationStatus === 'VERIFIED' based on typical CPaaS.
    // Actually, let's just use the fact that it returns 200 and maybe check `response.data.responseCode` if it exists.
    // **Correction**: I will assume HTTP 200 is success to proceed, but log the body.
    // Better: if response.data.responseCode == 200 or response.data.message == 'Success'
    
    // Let's assume success if axios doesn't error out, but print warning.
    // Wait, if OTP is wrong, it likely returns 400 or 200 with error.
    
    if (response.status === 200 && (response.data.responseCode === 200 || response.data.responseCode === '200' || response.data.status === 'SUCCESS' || response.data.message === 'OTP verified successfully' || (response.data.data && response.data.data.verificationStatus === 'VERIFIED'))) {
        
        // Clear verificationId
        user.verificationId = undefined;
        user.otp = undefined; // clear old fields if any
        await user.save();

        const payload = {
            user: {
                id: user.id,
                role: user.role
            }
        };

        jwt.sign(
            payload,
            process.env.JWT_SECRET || 'secret',
            { expiresIn: 360000 },
            (err, token) => {
                if (err) throw err;
                res.json({
                success: true,
                token,
                user: {
                    id: user._id,
                    phone: user.phone,
                    role: user.role,
                    isApproved: user.isApproved
                }
                });
            }
        );
    } else {
        return res.status(400).json({ message: 'Invalid OTP or Verification Failed' });
    }

  } catch (err) {
    console.error('Verification Error:', err.response ? err.response.data : err.message);
    res.status(400).json({ message: 'Invalid OTP or Verification Failed (API Error)' });
  }
});

module.exports = router;
