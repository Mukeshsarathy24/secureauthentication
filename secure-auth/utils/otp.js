const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');

// Creates a 6-digit OTP, stores only its hash, and delivers it.
async function sendOtp(user, purpose) {
  const code = crypto.randomInt(100000, 1000000).toString();
  user.otp = {
    hash: await bcrypt.hash(code, 10),
    purpose,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),   // valid for 10 minutes
    attempts: 0
  };
  await user.save();

  // Without email settings, the OTP is printed in the terminal (demo mode)
  if (!process.env.SMTP_USER) {
    console.log(`\n>>> OTP for ${user.email} (${purpose}): ${code}\n`);
    return;
  }

  const mailer = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  // Not awaited, so response time does not reveal whether an account exists
  mailer.sendMail({
    from: process.env.SMTP_USER,
    to: user.email,
    subject: 'Your OTP code',
    text: `Your OTP is ${code}. It expires in 10 minutes.`
  }).catch((err) => console.error('Email error:', err.message));
}

module.exports = { sendOtp };
