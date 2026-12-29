const mongoose = require('mongoose');

// One document per login. Deleting it logs that device out.
const sessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  expiresAt: { type: Date, required: true, expires: 0 }   // MongoDB removes expired sessions
});

module.exports = mongoose.model('Session', sessionSchema);
