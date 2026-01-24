const express = require('express');
const router = express.Router();
const { getUserProfile, getUserById, getAllUsers, searchUsers } = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');

// All routes are protected
router.use(authenticate);

// Search users - must be before /:username to avoid conflicts
router.get('/search', searchUsers);

// Get all users
router.get('/', getAllUsers);

// Get user by ID
router.get('/id/:id', getUserById);

// Get user by username
router.get('/:username', getUserProfile);

module.exports = router;
