require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const app = express();

// Security headers (Content-Security-Policy etc.)
app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
app.use(express.json({ limit: '10kb' }));   // reject oversized requests
app.use(cookieParser());
app.use(express.static('public'));          // frontend pages

app.use('/api/auth', require('./routes/auth'));
app.use('/api/user', require('./routes/user'));

// Never show internal error details to the user
app.use((err, req, res, next) => {
  console.error(err.message);
  const status = err.status || 500;
  res.status(status).json({ message: status < 500 ? 'Invalid request' : 'Something went wrong' });
});

const PORT = process.env.PORT || 3000;

if (!process.env.MONGO_URI || process.env.MONGO_URI.includes('PASTE') || !process.env.JWT_SECRET) {
  console.error('Please open the .env file and set MONGO_URI and JWT_SECRET.');
  process.exit(1);
}

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Database error:', err.message);
    process.exit(1);
  });
