const Follow = require('../models/Follow');
const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/response');

/**
 * @desc    Send a follow request
 * @route   POST /api/follows/:userId
 * @access  Private
 */
const sendFollowRequest = async (req, res, next) => {
  try {
    const followingId = parseInt(req.params.userId);
    const followerId = req.user.id;

    if (followingId === followerId) {
      return sendError(res, 'You cannot follow yourself.', 400);
    }

    // Check if target user exists
    const targetUser = await User.findById(followingId);
    if (!targetUser) {
      return sendError(res, 'User not found.', 404);
    }

    const followRequest = await Follow.sendRequest(followerId, followingId);

    return sendSuccess(res, { 
      follow: followRequest,
      message: 'Follow request sent successfully'
    }, 'Follow request sent', 201);
  } catch (error) {
    if (error.message.includes('Already following') || 
        error.message.includes('already pending')) {
      return sendError(res, error.message, 400);
    }
    next(error);
  }
};

/**
 * @desc    Accept a follow request
 * @route   PUT /api/follows/:userId/accept
 * @access  Private
 */
const acceptFollowRequest = async (req, res, next) => {
  try {
    const followerId = parseInt(req.params.userId);
    const followingId = req.user.id;

    const follow = await Follow.acceptRequest(followerId, followingId);

    return sendSuccess(res, { follow }, 'Follow request accepted');
  } catch (error) {
    if (error.message.includes('No pending')) {
      return sendError(res, error.message, 404);
    }
    next(error);
  }
};

/**
 * @desc    Reject a follow request
 * @route   PUT /api/follows/:userId/reject
 * @access  Private
 */
const rejectFollowRequest = async (req, res, next) => {
  try {
    const followerId = parseInt(req.params.userId);
    const followingId = req.user.id;

    const rejected = await Follow.rejectRequest(followerId, followingId);

    if (!rejected) {
      return sendError(res, 'No pending follow request found.', 404);
    }

    return sendSuccess(res, null, 'Follow request rejected');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Unfollow a user or cancel pending request
 * @route   DELETE /api/follows/:userId
 * @access  Private
 */
const unfollow = async (req, res, next) => {
  try {
    const followingId = parseInt(req.params.userId);
    const followerId = req.user.id;

    const unfollowed = await Follow.unfollow(followerId, followingId);

    if (!unfollowed) {
      return sendError(res, 'You are not following this user.', 400);
    }

    return sendSuccess(res, null, 'Unfollowed successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove a follower
 * @route   DELETE /api/follows/:userId/remove
 * @access  Private
 */
const removeFollower = async (req, res, next) => {
  try {
    const followerId = parseInt(req.params.userId);
    const followingId = req.user.id;

    const removed = await Follow.removeFollower(followerId, followingId);

    if (!removed) {
      return sendError(res, 'This user is not following you.', 400);
    }

    return sendSuccess(res, null, 'Follower removed successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get pending follow requests
 * @route   GET /api/follows/requests
 * @access  Private
 */
const getPendingRequests = async (req, res, next) => {
  try {
    const requests = await Follow.getPendingRequests(req.user.id);

    return sendSuccess(res, { requests }, 'Pending requests retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get followers of a user
 * @route   GET /api/follows/:userId/followers
 * @access  Private
 */
const getFollowers = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.userId);
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);

    const result = await Follow.getFollowers(userId, page, limit);

    return sendSuccess(res, result, 'Followers retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get users that a user is following
 * @route   GET /api/follows/:userId/following
 * @access  Private
 */
const getFollowing = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.userId);
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);

    const result = await Follow.getFollowing(userId, page, limit);

    return sendSuccess(res, result, 'Following retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get follow status with a user
 * @route   GET /api/follows/:userId/status
 * @access  Private
 */
const getFollowStatus = async (req, res, next) => {
  try {
    const targetUserId = parseInt(req.params.userId);
    const currentUserId = req.user.id;

    // Check if current user follows target
    const outgoing = await Follow.getFollowStatus(currentUserId, targetUserId);
    
    // Check if target follows current user
    const incoming = await Follow.getFollowStatus(targetUserId, currentUserId);

    return sendSuccess(res, {
      isFollowing: outgoing?.status === 'accepted',
      isPending: outgoing?.status === 'pending',
      isFollowedBy: incoming?.status === 'accepted',
      hasPendingRequest: incoming?.status === 'pending'
    }, 'Follow status retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get follow counts for current user
 * @route   GET /api/follows/counts
 * @access  Private
 */
const getFollowCounts = async (req, res, next) => {
  try {
    const counts = await Follow.getCounts(req.user.id);

    return sendSuccess(res, { counts }, 'Follow counts retrieved');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  sendFollowRequest,
  acceptFollowRequest,
  rejectFollowRequest,
  unfollow,
  removeFollower,
  getPendingRequests,
  getFollowers,
  getFollowing,
  getFollowStatus,
  getFollowCounts
};
