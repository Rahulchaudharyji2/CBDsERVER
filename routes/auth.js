const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');

// ADMIN PHONE NUMBER (Hardcoded as per request)
const ADMIN_PHONE = '7703963535';

// @route   POST /api/auth/send-otp
// @desc    Send OTP (Simulated)
// @access  Public
router.post('/send-otp', async (req, res) => {
  const { phone } = req.body;

  if (!phone) {
    return res.status(400).json({ message: 'Phone number is required' });
  }

  try {
    let user = await User.findOne({ phone });

    // Determine role (Admin if matches hardcoded number)
    const role = phone === ADMIN_PHONE ? 'admin' : 'customer';

    // Auto-approve admin
    const isApproved = role === 'admin' ? true : (user ? user.isApproved : false);

    if (!user) {
      user = new User({ phone, role, isApproved });
    } else {
      // Update role just in case
      user.role = role;
      if (role === 'admin') user.isApproved = true;
    }

    // Generate Mock OTP
    const otp = '1234';
    user.otp = otp;
    user.otpExpires = Date.now() + 10 * 60 * 1000; // 10 mins
    await user.save();

    console.log(`OTP for ${phone}: ${otp}`); // For debugging

    res.json({ success: true, message: 'OTP sent successfully (Simulated: 1234)' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/auth/verify-otp
// @desc    Verify OTP and Login
// @access  Public
router.post('/verify-otp', async (req, res) => {
  const { phone, otp } = req.body;

  try {
    const user = await User.findOne({ phone });

    if (!user) {
      return res.status(400).json({ message: 'User not found' });
    }

    if (user.otp !== otp || user.otpExpires < Date.now()) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // Clear OTP
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    // In a real app, sign a JWT here. 
    // For this prototype, we'll return the user object and client can store it.

    res.json({
      success: true,
      user: {
        id: user._id,
        phone: user.phone,
        role: user.role,
        isApproved: user.isApproved
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/auth/firebase-login
// @desc    Login with Firebase (Trusted Client)
// @access  Public
router.post('/firebase-login', async (req, res) => {
  const { phone } = req.body;

  if (!phone) {
    return res.status(400).json({ message: 'Phone number is required' });
  }

  try {
    // Normalize phone (remove +91 prefix if stored without it, or keep consistency)
    // Here we assume client sends full number or we strip it. Let's strip special chars to be safe
    // For this app, let's stick to storing just digits or as sent. 
    // If client sends +91999..., and DB has 999..., we might need normalizing.
    // Let's assume we store what we get, but removing '+' might be safer if we want consistency.
    // user schema has unique phone.

    let user = await User.findOne({ phone });

    // Determine role (Admin if matches hardcoded number)
    // Clean phone first (remove non-numeric)
    const cleanPhone = phone.replace(/\D/g, ''); 
    
    // Strict check for admin phone
    // Check if it matches exactly, or with country code if ADMIN_PHONE doesn't have it (or vice versa)
    // Assuming ADMIN_PHONE = '7703963535'
    const isAdmin = cleanPhone === ADMIN_PHONE || cleanPhone === '91' + ADMIN_PHONE;
    
    const role = isAdmin ? 'admin' : 'customer';

    if (!user) {
      user = new User({
        phone,
        role,
        isApproved: isAdmin // Auto-approve admin
      });
      await user.save();
    } else {
      // If user exists, ensure role is correct if they became admin
      if (isAdmin && user.role !== 'admin') {
        user.role = 'admin';
        user.isApproved = true;
        await user.save();
      }
    }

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

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
