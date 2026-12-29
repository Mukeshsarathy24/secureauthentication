const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 50 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },   // never the real password
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  isVerified: { type: Boolean, default: false },
  otp: {
    hash: String,
    purpose: String,          // 'verify' or 'reset'
    expiresAt: Date,
    attempts: Number
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
