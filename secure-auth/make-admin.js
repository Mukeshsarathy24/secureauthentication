// Usage: node make-admin.js you@example.com
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

(async () => {
  const email = (process.argv[2] || '').toLowerCase();
  await mongoose.connect(process.env.MONGO_URI);
  const user = await User.findOneAndUpdate({ email }, { role: 'admin' });
  console.log(user ? `${email} is now an admin` : 'No user found with that email');
  await mongoose.disconnect();
})();
