const { dbAsync } = require('../config/database');

class Follow {
  /**
   * Send a follow request
   * @param {number} followerId - ID of user sending the request
   * @param {number} followingId - ID of user to follow
   * @returns {Promise<Object>} Follow request object
   */
  static async sendRequest(followerId, followingId) {
    // Check if request already exists
    const existing = await dbAsync.get(
      'SELECT * FROM follows WHERE follower_id = ? AND following_id = ?',
      [followerId, followingId]
    );

    if (existing) {
      if (existing.status === 'accepted') {
        throw new Error('Already following this user');
      } else if (existing.status === 'pending') {
        throw new Error('Follow request already pending');
      } else if (existing.status === 'rejected') {
        // Update rejected request to pending
        await dbAsync.run(
          `UPDATE follows SET status = 'pending', updated_at = CURRENT_TIMESTAMP 
           WHERE follower_id = ? AND following_id = ?`,
          [followerId, followingId]
        );
        return this.getFollowStatus(followerId, followingId);
      }
    }

    const result = await dbAsync.run(
      `INSERT INTO follows (follower_id, following_id, status) VALUES (?, ?, 'pending')`,
      [followerId, followingId]
    );

    return this.findById(result.lastID);
  }

  /**
   * Accept a follow request
   * @param {number} followerId - ID of user who sent the request
   * @param {number} followingId - ID of user accepting (current user)
   * @returns {Promise<Object>} Updated follow object
   */
  static async acceptRequest(followerId, followingId) {
    const result = await dbAsync.run(
      `UPDATE follows SET status = 'accepted', updated_at = CURRENT_TIMESTAMP 
       WHERE follower_id = ? AND following_id = ? AND status = 'pending'`,
      [followerId, followingId]
    );

    if (result.changes === 0) {
      throw new Error('No pending follow request found');
    }

    return this.getFollowStatus(followerId, followingId);
  }

  /**
   * Reject a follow request
   * @param {number} followerId - ID of user who sent the request
   * @param {number} followingId - ID of user rejecting (current user)
   * @returns {Promise<boolean>} True if rejected
   */
  static async rejectRequest(followerId, followingId) {
    const result = await dbAsync.run(
      `UPDATE follows SET status = 'rejected', updated_at = CURRENT_TIMESTAMP 
       WHERE follower_id = ? AND following_id = ? AND status = 'pending'`,
      [followerId, followingId]
    );

    return result.changes > 0;
  }

  /**
   * Unfollow a user (or cancel pending request)
   * @param {number} followerId - ID of user unfollowing
   * @param {number} followingId - ID of user to unfollow
   * @returns {Promise<boolean>} True if unfollowed
   */
  static async unfollow(followerId, followingId) {
    const result = await dbAsync.run(
      'DELETE FROM follows WHERE follower_id = ? AND following_id = ?',
      [followerId, followingId]
    );

    return result.changes > 0;
  }

  /**
   * Remove a follower
   * @param {number} followerId - ID of follower to remove
   * @param {number} followingId - ID of current user
   * @returns {Promise<boolean>} True if removed
   */
  static async removeFollower(followerId, followingId) {
    const result = await dbAsync.run(
      'DELETE FROM follows WHERE follower_id = ? AND following_id = ? AND status = ?',
      [followerId, followingId, 'accepted']
    );

    return result.changes > 0;
  }

  /**
   * Get follow status between two users
   * @param {number} followerId - ID of potential follower
   * @param {number} followingId - ID of user being followed
   * @returns {Promise<Object|null>} Follow status
   */
  static async getFollowStatus(followerId, followingId) {
    const follow = await dbAsync.get(
      `SELECT f.*, u.username, u.display_name, u.avatar
       FROM follows f
       JOIN users u ON f.following_id = u.id
       WHERE f.follower_id = ? AND f.following_id = ?`,
      [followerId, followingId]
    );

    if (follow) {
      return this.formatFollow(follow);
    }
    return null;
  }

  /**
   * Find follow by ID
   * @param {number} id - Follow ID
   * @returns {Promise<Object|null>} Follow object
   */
  static async findById(id) {
    const follow = await dbAsync.get(
      `SELECT f.*, u.username, u.display_name, u.avatar
       FROM follows f
       JOIN users u ON f.following_id = u.id
       WHERE f.id = ?`,
      [id]
    );

    if (follow) {
      return this.formatFollow(follow);
    }
    return null;
  }

  /**
   * Get pending follow requests for a user
   * @param {number} userId - User ID
   * @returns {Promise<Array>} Array of pending requests with requester info
   */
  static async getPendingRequests(userId) {
    const requests = await dbAsync.all(
      `SELECT f.*, u.id as user_id, u.username, u.display_name, u.avatar
       FROM follows f
       JOIN users u ON f.follower_id = u.id
       WHERE f.following_id = ? AND f.status = 'pending'
       ORDER BY f.created_at DESC`,
      [userId]
    );

    return requests.map(req => ({
      id: req.id,
      status: req.status,
      createdAt: req.created_at,
      user: {
        id: req.user_id,
        username: req.username,
        displayName: req.display_name,
        avatar: req.avatar
      }
    }));
  }

  /**
   * Get followers of a user (accepted only)
   * @param {number} userId - User ID
   * @param {number} page - Page number
   * @param {number} limit - Items per page
   * @returns {Promise<Object>} Followers with pagination
   */
  static async getFollowers(userId, page = 1, limit = 20) {
    const offset = (page - 1) * limit;

    const countResult = await dbAsync.get(
      `SELECT COUNT(*) as total FROM follows 
       WHERE following_id = ? AND status = 'accepted'`,
      [userId]
    );

    const followers = await dbAsync.all(
      `SELECT u.id, u.username, u.display_name, u.avatar, f.created_at as followed_at
       FROM follows f
       JOIN users u ON f.follower_id = u.id
       WHERE f.following_id = ? AND f.status = 'accepted'
       ORDER BY f.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );

    return {
      followers: followers.map(f => ({
        id: f.id,
        username: f.username,
        displayName: f.display_name,
        avatar: f.avatar,
        followedAt: f.followed_at
      })),
      pagination: {
        page,
        limit,
        total: countResult.total,
        totalPages: Math.ceil(countResult.total / limit),
        hasMore: offset + followers.length < countResult.total
      }
    };
  }

  /**
   * Get users that a user is following (accepted only)
   * @param {number} userId - User ID
   * @param {number} page - Page number
   * @param {number} limit - Items per page
   * @returns {Promise<Object>} Following with pagination
   */
  static async getFollowing(userId, page = 1, limit = 20) {
    const offset = (page - 1) * limit;

    const countResult = await dbAsync.get(
      `SELECT COUNT(*) as total FROM follows 
       WHERE follower_id = ? AND status = 'accepted'`,
      [userId]
    );

    const following = await dbAsync.all(
      `SELECT u.id, u.username, u.display_name, u.avatar, f.created_at as followed_at
       FROM follows f
       JOIN users u ON f.following_id = u.id
       WHERE f.follower_id = ? AND f.status = 'accepted'
       ORDER BY f.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );

    return {
      following: following.map(f => ({
        id: f.id,
        username: f.username,
        displayName: f.display_name,
        avatar: f.avatar,
        followedAt: f.followed_at
      })),
      pagination: {
        page,
        limit,
        total: countResult.total,
        totalPages: Math.ceil(countResult.total / limit),
        hasMore: offset + following.length < countResult.total
      }
    };
  }

  /**
   * Get IDs of users that a user is following (accepted only)
   * @param {number} userId - User ID
   * @returns {Promise<Array<number>>} Array of user IDs
   */
  static async getFollowingIds(userId) {
    const result = await dbAsync.all(
      `SELECT following_id FROM follows 
       WHERE follower_id = ? AND status = 'accepted'`,
      [userId]
    );

    return result.map(r => r.following_id);
  }

  /**
   * Check if user is following another user
   * @param {number} followerId - Follower ID
   * @param {number} followingId - Following ID
   * @returns {Promise<boolean>} True if following
   */
  static async isFollowing(followerId, followingId) {
    const result = await dbAsync.get(
      `SELECT id FROM follows 
       WHERE follower_id = ? AND following_id = ? AND status = 'accepted'`,
      [followerId, followingId]
    );

    return !!result;
  }

  /**
   * Get follower and following counts for a user
   * @param {number} userId - User ID
   * @returns {Promise<Object>} Counts object
   */
  static async getCounts(userId) {
    const followerCount = await dbAsync.get(
      `SELECT COUNT(*) as count FROM follows 
       WHERE following_id = ? AND status = 'accepted'`,
      [userId]
    );

    const followingCount = await dbAsync.get(
      `SELECT COUNT(*) as count FROM follows 
       WHERE follower_id = ? AND status = 'accepted'`,
      [userId]
    );

    const pendingCount = await dbAsync.get(
      `SELECT COUNT(*) as count FROM follows 
       WHERE following_id = ? AND status = 'pending'`,
      [userId]
    );

    return {
      followers: followerCount.count,
      following: followingCount.count,
      pendingRequests: pendingCount.count
    };
  }

  /**
   * Format follow object for response
   * @param {Object} follow - Raw follow from database
   * @returns {Object} Formatted follow object
   */
  static formatFollow(follow) {
    return {
      id: follow.id,
      followerId: follow.follower_id,
      followingId: follow.following_id,
      status: follow.status,
      createdAt: follow.created_at,
      updatedAt: follow.updated_at
    };
  }
}

module.exports = Follow;
