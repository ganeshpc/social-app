const express = require('express');
const router = express.Router();
const { register, login, getMe, updateMe, updatePrivacy, uploadAvatar, removeAvatar } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const upload = require('../config/multer');
const { 
  registerValidation, 
  loginValidation, 
  profileUpdateValidation,
  validate 
} = require('../utils/validators');

// Public routes
router.post('/register', registerValidation, validate, register);
router.post('/login', loginValidation, validate, login);

// Protected routes
router.get('/me', authenticate, getMe);
router.put('/me', authenticate, profileUpdateValidation, validate, updateMe);
router.put('/privacy', authenticate, updatePrivacy);
router.post('/avatar', authenticate, upload.single('avatar'), uploadAvatar);
router.delete('/avatar', authenticate, removeAvatar);

module.exports = router;
