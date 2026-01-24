const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const postRoutes = require('./postRoutes');
const userRoutes = require('./userRoutes');
const followRoutes = require('./followRoutes');
const { deleteComment } = require('../controllers/commentController');
const { authenticate } = require('../middleware/auth');

// API routes
router.use('/auth', authRoutes);
router.use('/posts', postRoutes);
router.use('/users', userRoutes);
router.use('/follows', followRoutes);

// Comment delete route (separate from posts to avoid route conflicts)
router.delete('/comments/:commentId', authenticate, deleteComment);

// Health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API is running',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
