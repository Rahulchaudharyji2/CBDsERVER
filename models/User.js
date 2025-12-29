const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  phone: {
    type: String,
    required: false, // Changed from true to false for Google Login users
    unique: true,
    sparse: true, // Allow multiple nulls if user doesn't have phone
    trim: true
  },
  pin: {
    type: String,
    // required: true // Open for migration
  },
  email: {
    type: String,
    required: false,
    unique: true,
    sparse: true, // Allow multiple nulls/unique check only if exists
    trim: true,
    lowercase: true
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true
  },
  role: {
    type: String,
    enum: ['admin', 'customer'],
    default: 'customer'
  },
  isApproved: {
    type: Boolean,
    default: false
  },
  otp: {
    type: String,
  },
  otpExpires: {
    type: Date
  },
  verificationId: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('User', userSchema);
