const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'B2G Server is running 🚀' });
});

// Routes (to be added as features are built)
app.use('/api/ai', require('./routes/ai'));
// app.use('/api/auth', require('./routes/auth'));
// app.use('/api/campaigns', require('./routes/campaigns'));
// app.use('/api/donations', require('./routes/donations'));
// app.use('/api/users', require('./routes/users'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 B2G Server running on port ${PORT}`);
});

module.exports = app;
