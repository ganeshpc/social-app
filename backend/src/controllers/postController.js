const Post = require('../models/Post');
const Like = require('../models/Like');
const Comment = require('../models/Comment');
const { sendSuccess, sendError, sendPaginated } = require('../utils/response');
const fs = require('fs').promises;
const path = require('path');

/**
 * Helper to add like and comment info to posts
 */
const enrichPostsWithInteractions = async (posts, userId) => {
  if (posts.length === 0) return posts;
  
  const postIds = posts.map(p => p.id);
  
  // Get like info for all posts
  const likeInfo = await Like.getLikeInfoForPosts(postIds, userId);
  
  // Get comment counts for all posts
  const commentCounts = await Comment.getCountsForPosts(postIds);
  
  return posts.map(post => ({
    ...post,
    likeCount: likeInfo[post.id]?.count || 0,
    isLiked: likeInfo[post.id]?.isLiked || false,
    commentCount: commentCounts[post.id] || 0
  }));
};

/**
 * @desc    Create a new post with image
 * @route   POST /api/posts
 * @access  Private
 */
const createPost = async (req, res, next) => {
  try {
    if (!req.file) {
      return sendError(res, 'Please upload an image.', 400);
    }
    
    const { caption } = req.body;
    const imageUrl = `/uploads/${req.file.filename}`;
    
    const post = await Post.create({
      userId: req.user.id,
      imageUrl,
      caption
    });
    
    return sendSuccess(res, { post }, 'Post created successfully', 201);
  } catch (error) {
    // Clean up uploaded file if post creation fails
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
 * @desc    Get feed posts (own + followed users only)
 * @route   GET /api/posts
 * @access  Private
 */
const getPosts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50); // Max 50 per page
    
    if (page < 1) {
      return sendError(res, 'Page must be a positive integer.', 400);
    }
    
    // Get feed posts (only from users the current user follows + own posts)
    const result = await Post.getFeed(req.user.id, page, limit);
    
    // Enrich posts with like and comment info
    const enrichedPosts = await enrichPostsWithInteractions(result.posts, req.user.id);
    
    return sendPaginated(res, enrichedPosts, result.pagination, 'Posts retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single post by ID
 * @route   GET /api/posts/:id
 * @access  Private
 */
const getPost = async (req, res, next) => {
  try {
    const postId = parseInt(req.params.id);
    
    if (!postId || postId < 1) {
      return sendError(res, 'Invalid post ID.', 400);
    }
    
    const post = await Post.findById(postId);
    
    if (!post) {
      return sendError(res, 'Post not found.', 404);
    }
    
    // Check if user can view this post (must follow the author or be the author)
    const canView = await Post.canView(postId, req.user.id);
    if (!canView) {
      return sendError(res, 'You must follow this user to view their posts.', 403);
    }
    
    // Enrich with like and comment info
    const [enrichedPost] = await enrichPostsWithInteractions([post], req.user.id);
    
    return sendSuccess(res, { post: enrichedPost }, 'Post retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get posts by user ID
 * @route   GET /api/posts/user/:userId
 * @access  Private
 */
const getUserPosts = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.userId);
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    
    if (!userId || userId < 1) {
      return sendError(res, 'Invalid user ID.', 400);
    }
    
    if (page < 1) {
      return sendError(res, 'Page must be a positive integer.', 400);
    }
    
    // Check if user can view posts based on privacy settings
    const viewAccess = await Post.canViewUserPosts(userId, req.user.id);
    
    if (!viewAccess.canView) {
      return sendSuccess(res, { 
        posts: [], 
        canView: false,
        isPrivate: viewAccess.isPrivate,
        message: 'Follow this user to see their posts'
      }, 'This account is private');
    }
    
    const result = await Post.findByUserId(userId, page, limit);
    
    // Enrich posts with like and comment info
    const enrichedPosts = await enrichPostsWithInteractions(result.posts, req.user.id);
    
    return sendPaginated(res, enrichedPosts, result.pagination, 'User posts retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a post
 * @route   PUT /api/posts/:id
 * @access  Private (owner only)
 */
const updatePost = async (req, res, next) => {
  try {
    const postId = parseInt(req.params.id);
    const { caption } = req.body;
    
    if (!postId || postId < 1) {
      return sendError(res, 'Invalid post ID.', 400);
    }
    
    // Check if post exists
    const existingPost = await Post.findById(postId);
    
    if (!existingPost) {
      return sendError(res, 'Post not found.', 404);
    }
    
    // Check authorization
    if (existingPost.userId !== req.user.id) {
      return sendError(res, 'You are not authorized to update this post.', 403);
    }
    
    const updatedPost = await Post.update(postId, req.user.id, caption);
    
    return sendSuccess(res, { post: updatedPost }, 'Post updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a post
 * @route   DELETE /api/posts/:id
 * @access  Private (owner only)
 */
const deletePost = async (req, res, next) => {
  try {
    const postId = parseInt(req.params.id);
    
    if (!postId || postId < 1) {
      return sendError(res, 'Invalid post ID.', 400);
    }
    
    // Check if post exists and get image URL for cleanup
    const existingPost = await Post.findById(postId);
    
    if (!existingPost) {
      return sendError(res, 'Post not found.', 404);
    }
    
    // Check authorization
    if (existingPost.userId !== req.user.id) {
      return sendError(res, 'You are not authorized to delete this post.', 403);
    }
    
    // Delete post
    const deleted = await Post.delete(postId, req.user.id);
    
    if (deleted) {
      // Clean up image file
      const imagePath = path.join(__dirname, '../../', existingPost.imageUrl);
      try {
        await fs.unlink(imagePath);
      } catch (unlinkError) {
        console.error('Error deleting image file:', unlinkError);
      }
      
      return sendSuccess(res, null, 'Post deleted successfully');
    }
    
    return sendError(res, 'Failed to delete post.', 500);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPost,
  getPosts,
  getPost,
  getUserPosts,
  updatePost,
  deletePost
};
