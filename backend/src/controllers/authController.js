const User = require('../models/User');
const { generateToken } = require('../middleware/auth');
const { sendSuccess, sendError } = require('../utils/response');
const fs = require('fs').promises;
const path = require('path');

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { username, email, password, displayName } = req.body;
    
    // Check if user already exists
    const exists = await User.exists(email, username);
    
    if (exists.email) {
      return sendError(res, 'Email is already registered.', 409);
    }
    
    if (exists.username) {
      return sendError(res, 'Username is already taken.', 409);
    }
    
    // Create user
    const user = await User.create({
      username,
      email,
      password,
      displayName
    });
    
    // Generate token
    const token = generateToken(user.id);
    
    return sendSuccess(res, {
      user,
      token
    }, 'Registration successful', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    // Find user by email (includes password)
    const user = await User.findByEmail(email);
    
    if (!user) {
      return sendError(res, 'Invalid email or password.', 401);
    }
    
    // Verify password
    const isValidPassword = await User.verifyPassword(password, user.password);
    
    if (!isValidPassword) {
      return sendError(res, 'Invalid email or password.', 401);
    }
    
    // Generate token
    const token = generateToken(user.id);
    
    // Get user without password
    const userResponse = await User.findById(user.id);
    
    return sendSuccess(res, {
      user: userResponse,
      token
    }, 'Login successful');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    return sendSuccess(res, { user: req.user }, 'User profile retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update current user profile
 * @route   PUT /api/auth/me
 * @access  Private
 */
const updateMe = async (req, res, next) => {
  try {
    const { displayName, bio, isPrivate } = req.body;
    
    const updates = {};
    if (displayName !== undefined) updates.displayName = displayName;
    if (bio !== undefined) updates.bio = bio;
    if (isPrivate !== undefined) updates.isPrivate = isPrivate ? 1 : 0;
    
    const updatedUser = await User.update(req.user.id, updates);
    
    return sendSuccess(res, { user: updatedUser }, 'Profile updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update account privacy setting
 * @route   PUT /api/auth/privacy
 * @access  Private
 */
const updatePrivacy = async (req, res, next) => {
  try {
    const { isPrivate } = req.body;
    
    if (typeof isPrivate !== 'boolean') {
      return sendError(res, 'isPrivate must be a boolean value', 400);
    }
    
    const updatedUser = await User.updatePrivacy(req.user.id, isPrivate);
    
    return sendSuccess(res, { user: updatedUser }, 
      `Account is now ${isPrivate ? 'private' : 'public'}`);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload/update profile picture
 * @route   POST /api/auth/avatar
 * @access  Private
 */
const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return sendError(res, 'Please upload an image.', 400);
    }
    
    const avatarUrl = `/uploads/${req.file.filename}`;
    
    // Delete old avatar if exists
    if (req.user.avatar) {
      const oldAvatarPath = path.join(__dirname, '../../', req.user.avatar);
      try {
        await fs.unlink(oldAvatarPath);
      } catch (err) {
        // Ignore error if file doesn't exist
        console.log('Could not delete old avatar:', err.message);
      }
    }
    
    // Update user's avatar
    const updatedUser = await User.update(req.user.id, { avatar: avatarUrl });
    
    return sendSuccess(res, { user: updatedUser }, 'Profile picture updated successfully');
  } catch (error) {
    // Clean up uploaded file if update fails
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (unlinkError) {
        console.error('Error deleting file:', unlinkError);
      }
    }
    next(error);
  }
};

/**
 * @desc    Remove profile picture
 * @route   DELETE /api/auth/avatar
 * @access  Private
 */
const removeAvatar = async (req, res, next) => {
  try {
    if (!req.user.avatar) {
      return sendError(res, 'No profile picture to remove.', 400);
    }
    
    // Delete avatar file
    const avatarPath = path.join(__dirname, '../../', req.user.avatar);
    try {
      await fs.unlink(avatarPath);
    } catch (err) {
      console.log('Could not delete avatar file:', err.message);
    }
    
    // Clear avatar from user record
    const updatedUser = await User.update(req.user.id, { avatar: null });
    
    return sendSuccess(res, { user: updatedUser }, 'Profile picture removed');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateMe,
  updatePrivacy,
  uploadAvatar,
  removeAvatar
};
