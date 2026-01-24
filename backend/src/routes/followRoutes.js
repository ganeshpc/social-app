const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/followController');
const { authenticate } = require('../middleware/auth');

// All routes are protected
router.use(authenticate);

// Get pending follow requests for current user
router.get('/requests', getPendingRequests);

// Get follow counts for current user
router.get('/counts', getFollowCounts);

// Get follow status with a specific user
router.get('/:userId/status', getFollowStatus);

// Get followers of a user
router.get('/:userId/followers', getFollowers);

// Get users that a user is following
router.get('/:userId/following', getFollowing);

// Send follow request
router.post('/:userId', sendFollowRequest);

// Accept follow request
router.put('/:userId/accept', acceptFollowRequest);

// Reject follow request
router.put('/:userId/reject', rejectFollowRequest);

// Remove a follower
router.delete('/:userId/remove', removeFollower);

// Unfollow a user
router.delete('/:userId', unfollow);

module.exports = router;
