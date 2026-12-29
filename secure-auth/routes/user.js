const router = require('express').Router();
const User = require('../models/User');
const { requireLogin, requireRole } = require('../middleware/auth');

router.get('/me', requireLogin, (req, res) => {
  const { name, email, role } = req.user;
  res.json({ name, email, role });
});

// Admin only
router.get('/all', requireLogin, requireRole('admin'), async (req, res) => {
  res.json(await User.find({}, 'name email role isVerified -_id'));
});

module.exports = router;
