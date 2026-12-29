const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Session = require('../models/Session');

// Allows the request only with a valid JWT AND an active session
async function requireLogin(req, res, next) {
  let data;
  try {
    data = jwt.verify(req.cookies.token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Please log in' });
  }

  const session = await Session.findOne({ _id: data.sid, expiresAt: { $gt: new Date() } });
  const user = session && await User.findById(session.userId);
  if (!user) return res.status(401).json({ message: 'Session expired, please log in' });

  req.user = user;          // role is read from the database, not from the browser
  req.sessionId = session._id;
  next();
}

// Role-based authorization
const requireRole = (role) => (req, res, next) =>
  req.user.role === role ? next() : res.status(403).json({ message: 'Access denied' });

module.exports = { requireLogin, requireRole };
