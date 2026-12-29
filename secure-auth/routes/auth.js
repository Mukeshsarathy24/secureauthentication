const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const User = require('../models/User');
const Session = require('../models/Session');
const { sendOtp } = require('../utils/otp');
const { requireLogin } = require('../middleware/auth');

const SESSION_MS = 60 * 60 * 1000;   // 1 hour

// Slows down password and OTP guessing
router.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  message: { message: 'Too many attempts. Try again in 15 minutes.' }
}));

// Input validation. Accepting only strings also blocks NoSQL injection.
const isEmail = (v) => typeof v === 'string' && v.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isStrong = (v) => typeof v === 'string' && v.length >= 8 && Buffer.byteLength(v) <= 72 &&
  /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v);
const WEAK = 'Password needs 8 to 72 characters with uppercase, lowercase and a number';
const clean = (email) => email.trim().toLowerCase();

// Checks the OTP: right purpose, not expired, at most 5 attempts, used only once
async function checkOtp(email, code, purpose) {
  if (!isEmail(email) || typeof code !== 'string') return null;
  const user = await User.findOneAndUpdate(
    { email: clean(email), 'otp.purpose': purpose, 'otp.expiresAt': { $gt: new Date() }, 'otp.attempts': { $lt: 5 } },
    { $inc: { 'otp.attempts': 1 } },
    { returnDocument: 'after' }
  );
  if (!user || !(await bcrypt.compare(code.trim(), user.otp.hash))) return null;
  return user;
}

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (typeof name !== 'string' || !name.trim() || name.length > 50 || !isEmail(email)) {
    return res.status(400).json({ message: 'Enter a valid name and email' });
  }
  if (!isStrong(password)) return res.status(400).json({ message: WEAK });

  let user = await User.findOne({ email: clean(email) });
  const passwordHash = await bcrypt.hash(password, 12);
  if (!user || !user.isVerified) {
    user = user || new User({ email: clean(email) });
    user.name = name;
    user.passwordHash = passwordHash;
    await sendOtp(user, 'verify');
  }
  // Same reply either way, so nobody can find out which emails are registered
  res.json({ message: 'If this email is new, an OTP has been sent. Enter it below.' });
});

router.post('/verify-otp', async (req, res) => {
  const { email, otp } = req.body || {};
  const user = await checkOtp(email, otp, 'verify');
  if (!user) return res.status(400).json({ message: 'Invalid or expired OTP' });
  user.isVerified = true;
  user.otp = undefined;
  await user.save();
  res.json({ message: 'Account verified. You can log in now.' });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!isEmail(email) || typeof password !== 'string') {
    return res.status(400).json({ message: 'Enter email and password' });
  }
  const user = await User.findOne({ email: clean(email) });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Wrong email or password' });
  }
  if (!user.isVerified) {
    await sendOtp(user, 'verify');
    return res.status(403).json({ message: 'Verify your account first. A new OTP has been sent.', needsOtp: true });
  }

  const session = await Session.create({ userId: user._id, expiresAt: new Date(Date.now() + SESSION_MS) });
  const token = jwt.sign({ sid: session._id.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.cookie('token', token, {
    httpOnly: true,                                   // JavaScript cannot read it (XSS)
    sameSite: 'strict',                               // not sent from other sites (CSRF)
    secure: process.env.NODE_ENV === 'production',    // HTTPS only when deployed
    maxAge: SESSION_MS
  });
  res.json({ message: 'Logged in' });
});

router.post('/logout', requireLogin, async (req, res) => {
  await Session.deleteOne({ _id: req.sessionId });
  res.clearCookie('token');
  res.json({ message: 'Logged out' });
});

router.post('/forgot-password', async (req, res) => {
  const { email } = req.body || {};
  if (!isEmail(email)) return res.status(400).json({ message: 'Enter a valid email' });
  const user = await User.findOne({ email: clean(email), isVerified: true });
  if (user) await sendOtp(user, 'reset');
  res.json({ message: 'If the account exists, an OTP has been sent.' });
});

router.post('/reset-password', async (req, res) => {
  const { email, otp, password } = req.body || {};
  if (!isStrong(password)) return res.status(400).json({ message: WEAK });
  const user = await checkOtp(email, otp, 'reset');
  if (!user) return res.status(400).json({ message: 'Invalid or expired OTP' });
  user.passwordHash = await bcrypt.hash(password, 12);
  user.otp = undefined;
  await user.save();
  await Session.deleteMany({ userId: user._id });   // log out every device
  res.json({ message: 'Password changed. You can log in now.' });
});

module.exports = router;
