const User = require('../models/User');
const Post = require('../models/Post');
const Follow = require('../models/Follow');
const { sendSuccess, sendError } = require('../utils/response');

/**
 * @desc    Get user profile by username
 * @route   GET /api/users/:username
 * @access  Private
 */
const getUserProfile = async (req, res, next) => {
  try {
    const { username } = req.params;
    
    const user = await User.findByUsername(username);
    
    if (!user) {
      return sendError(res, 'User not found.', 404);
    }
    
    // Get user's post count
    const postsResult = await Post.findByUserId(user.id, 1, 1);
    
    // Get follow counts
    const followCounts = await Follow.getCounts(user.id);
    
    // Get follow status with current user
    const currentUserId = req.user.id;
    const outgoing = await Follow.getFollowStatus(currentUserId, user.id);
    const incoming = await Follow.getFollowStatus(user.id, currentUserId);
    
    // Determine if viewer can see posts
    const canViewPosts = !user.isPrivate || 
                         user.id === currentUserId || 
                         outgoing?.status === 'accepted';

    return sendSuccess(res, {
      user: {
        ...user,
        postCount: postsResult.pagination.total,
        followerCount: followCounts.followers,
        followingCount: followCounts.following,
        isFollowing: outgoing?.status === 'accepted',
        isPending: outgoing?.status === 'pending',
        isFollowedBy: incoming?.status === 'accepted',
        canViewPosts
      }
    }, 'User profile retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user profile by ID
 * @route   GET /api/users/id/:id
 * @access  Private
 */
const getUserById = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id);
    
    if (!userId || userId < 1) {
      return sendError(res, 'Invalid user ID.', 400);
    }
    
    const user = await User.findById(userId);
    
    if (!user) {
      return sendError(res, 'User not found.', 404);
    }
    
    // Get user's post count
    const postsResult = await Post.findByUserId(user.id, 1, 1);
    
    // Get follow counts
    const followCounts = await Follow.getCounts(user.id);
    
    // Get follow status with current user
    const currentUserId = req.user.id;
    const outgoing = await Follow.getFollowStatus(currentUserId, user.id);
    const incoming = await Follow.getFollowStatus(user.id, currentUserId);
    
    // Determine if viewer can see posts
    const canViewPosts = !user.isPrivate || 
                         user.id === currentUserId || 
                         outgoing?.status === 'accepted';

    return sendSuccess(res, {
      user: {
        ...user,
        postCount: postsResult.pagination.total,
        followerCount: followCounts.followers,
        followingCount: followCounts.following,
        isFollowing: outgoing?.status === 'accepted',
        isPending: outgoing?.status === 'pending',
        isFollowedBy: incoming?.status === 'accepted',
        canViewPosts
      }
    }, 'User profile retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all users (for testing/development)
 * @route   GET /api/users
 * @access  Private
 */
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.findAll();
    
    return sendSuccess(res, { users }, 'Users retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Search users by username or display name
 * @route   GET /api/users/search?q=query
 * @access  Private
 */
const searchUsers = async (req, res, next) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim().length < 1) {
      return sendSuccess(res, { users: [] }, 'Search query required');
    }
    
    const query = q.trim();
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    
    // Get matching users
    const users = await User.search(query, req.user.id, limit);
    
    // Add follow status for each user
    const usersWithFollowStatus = await Promise.all(
      users.map(async (user) => {
        const followStatus = await Follow.getFollowStatus(req.user.id, user.id);
        return {
          ...user,
          isFollowing: followStatus?.status === 'accepted',
          isPending: followStatus?.status === 'pending'
        };
      })
    );
    
    return sendSuccess(res, { users: usersWithFollowStatus }, 'Search results');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUserProfile,
  getUserById,
  getAllUsers,
  searchUsers
};
