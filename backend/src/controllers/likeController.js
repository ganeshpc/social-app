const Like = require('../models/Like');
const Post = require('../models/Post');
const { sendSuccess, sendError } = require('../utils/response');

/**
 * @desc    Like a post
 * @route   POST /api/posts/:postId/like
 * @access  Private
 */
const likePost = async (req, res, next) => {
  try {
    const postId = parseInt(req.params.postId);
    const userId = req.user.id;

    // Check if post exists
    const post = await Post.findById(postId);
    if (!post) {
      return sendError(res, 'Post not found', 404);
    }

    await Like.create(userId, postId);
    const count = await Like.getCount(postId);

    return sendSuccess(res, { 
      liked: true, 
      likeCount: count 
    }, 'Post liked', 201);
  } catch (error) {
    if (error.message.includes('Already liked')) {
      return sendError(res, error.message, 400);
    }
    next(error);
  }
};

/**
 * @desc    Unlike a post
 * @route   DELETE /api/posts/:postId/like
 * @access  Private
 */
const unlikePost = async (req, res, next) => {
  try {
    const postId = parseInt(req.params.postId);
    const userId = req.user.id;

    const unliked = await Like.delete(userId, postId);
    
    if (!unliked) {
      return sendError(res, 'You have not liked this post', 400);
    }

    const count = await Like.getCount(postId);

    return sendSuccess(res, { 
      liked: false, 
      likeCount: count 
    }, 'Post unliked');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get users who liked a post
 * @route   GET /api/posts/:postId/likes
 * @access  Private
 */
const getLikes = async (req, res, next) => {
  try {
    const postId = parseInt(req.params.postId);
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);

    // Check if post exists
    const post = await Post.findById(postId);
    if (!post) {
      return sendError(res, 'Post not found', 404);
    }

    const result = await Like.getLikedBy(postId, page, limit);

    return sendSuccess(res, result, 'Likes retrieved');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  likePost,
  unlikePost,
  getLikes
};