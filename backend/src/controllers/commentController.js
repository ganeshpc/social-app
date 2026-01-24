const Comment = require('../models/Comment');
const Post = require('../models/Post');
const { sendSuccess, sendError } = require('../utils/response');

/**
 * @desc    Create a comment
 * @route   POST /api/posts/:postId/comments
 * @access  Private
 */
const createComment = async (req, res, next) => {
  try {
    const postId = parseInt(req.params.postId);
    const userId = req.user.id;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return sendError(res, 'Comment content is required', 400);
    }

    if (content.length > 500) {
      return sendError(res, 'Comment must be less than 500 characters', 400);
    }

    // Check if post exists
    const post = await Post.findById(postId);
    if (!post) {
      return sendError(res, 'Post not found', 404);
    }

    const comment = await Comment.create(userId, postId, content);

    return sendSuccess(res, { comment }, 'Comment created', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get comments for a post
 * @route   GET /api/posts/:postId/comments
 * @access  Private
 */
const getComments = async (req, res, next) => {
  try {
    const postId = parseInt(req.params.postId);
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);

    // Check if post exists
    const post = await Post.findById(postId);
    if (!post) {
      return sendError(res, 'Post not found', 404);
    }

    const result = await Comment.getByPostId(postId, page, limit);

    return sendSuccess(res, result, 'Comments retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a comment
 * @route   DELETE /api/comments/:commentId
 * @access  Private
 */
const deleteComment = async (req, res, next) => {
  try {
    const commentId = parseInt(req.params.commentId);
    const userId = req.user.id;

    const deleted = await Comment.delete(commentId, userId);

    if (!deleted) {
      return sendError(res, 'Comment not found', 404);
    }

    return sendSuccess(res, null, 'Comment deleted');
  } catch (error) {
    if (error.message.includes('Not authorized')) {
      return sendError(res, error.message, 403);
    }
    next(error);
  }
};

module.exports = {
  createComment,
  getComments,
  deleteComment
};