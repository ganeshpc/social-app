const express = require('express');
const router = express.Router();
const {
  createPost,
  getPosts,
  getPost,
  getUserPosts,
  updatePost,
  deletePost
} = require('../controllers/postController');
const { likePost, unlikePost, getLikes } = require('../controllers/likeController');
const { createComment, getComments, deleteComment } = require('../controllers/commentController');
const { authenticate } = require('../middleware/auth');
const upload = require('../config/multer');
const { postValidation, validate } = require('../utils/validators');

// All routes are protected
router.use(authenticate);

// Get all posts (feed)
router.get('/', getPosts);

// Get posts by user ID
router.get('/user/:userId', getUserPosts);

// Get single post
router.get('/:id', getPost);

// Create new post with image
router.post('/', upload.single('image'), postValidation, validate, createPost);

// Update post caption
router.put('/:id', postValidation, validate, updatePost);

// Delete post
router.delete('/:id', deletePost);

// Like routes
router.post('/:postId/like', likePost);
router.delete('/:postId/like', unlikePost);
router.get('/:postId/likes', getLikes);

// Comment routes
router.post('/:postId/comments', createComment);
router.get('/:postId/comments', getComments);

module.exports = router;
