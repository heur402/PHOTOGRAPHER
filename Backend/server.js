require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const userRoutes  = require('./routes/userRoutes');
const mediaRoutes = require('./routes/mediaRoutes');
const albumRoutes = require('./routes/albumRoutes');
const shareRoutes = require('./routes/shareRoutes');

connectDB();

const app = express();

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
// Increase JSON limit for any small base64 payloads sent directly
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use('/api/auth',  authRoutes);
app.use('/api/user',  userRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/albums', albumRoutes);
app.use('/api/share',  shareRoutes);

// Health check
app.get('/', (req, res) => res.json({ message: 'Photographer API running' }));

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ message: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
