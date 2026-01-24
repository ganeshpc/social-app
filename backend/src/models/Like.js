const { dbAsync } = require('../config/database');

class Like {
  /**
   * Like a post
   * @param {number} userId - User ID
   * @param {number} postId - Post ID
   * @returns {Promise<Object>} Like object
   */
  static async create(userId, postId) {
    try {
      const result = await dbAsync.run(
        'INSERT INTO likes (user_id, post_id) VALUES (?, ?)',
        [userId, postId]
      );
      return { id: result.lastID, userId, postId };
    } catch (err) {
      if (err.message.includes('UNIQUE constraint')) {
        throw new Error('Already liked this post');
      }
      throw err;
    }
  }

  /**
   * Unlike a post
   * @param {number} userId - User ID
   * @param {number} postId - Post ID
   * @returns {Promise<boolean>} True if unliked
   */
  static async delete(userId, postId) {
    const result = await dbAsync.run(
      'DELETE FROM likes WHERE user_id = ? AND post_id = ?',
      [userId, postId]
    );
    return result.changes > 0;
  }

  /**
   * Check if user liked a post
   * @param {number} userId - User ID
   * @param {number} postId - Post ID
   * @returns {Promise<boolean>} True if liked
   */
  static async hasLiked(userId, postId) {
    const like = await dbAsync.get(
      'SELECT id FROM likes WHERE user_id = ? AND post_id = ?',
      [userId, postId]
    );
    return !!like;
  }

  /**
   * Get like count for a post
   * @param {number} postId - Post ID
   * @returns {Promise<number>} Like count
   */
  static async getCount(postId) {
    const result = await dbAsync.get(
      'SELECT COUNT(*) as count FROM likes WHERE post_id = ?',
      [postId]
    );
    return result.count;
  }

  /**
   * Get users who liked a post
   * @param {number} postId - Post ID
   * @param {number} page - Page number
   * @param {number} limit - Items per page
   * @returns {Promise<Object>} Users with pagination
   */
  static async getLikedBy(postId, page = 1, limit = 20) {
    const offset = (page - 1) * limit;

    const countResult = await dbAsync.get(
      'SELECT COUNT(*) as total FROM likes WHERE post_id = ?',
      [postId]
    );

    const users = await dbAsync.all(
      `SELECT u.id, u.username, u.display_name, u.avatar, l.created_at as liked_at
       FROM likes l
       JOIN users u ON l.user_id = u.id
       WHERE l.post_id = ?
       ORDER BY l.created_at DESC
       LIMIT ? OFFSET ?`,
      [postId, limit, offset]
    );

    return {
      users: users.map(u => ({
        id: u.id,
        username: u.username,
        displayName: u.display_name,
        avatar: u.avatar,
        likedAt: u.liked_at
      })),
      pagination: {
        page,
        limit,
        total: countResult.total,
        totalPages: Math.ceil(countResult.total / limit),
        hasMore: offset + users.length < countResult.total
      }
    };
  }

  /**
   * Get like info for multiple posts (for feed)
   * @param {number[]} postIds - Array of post IDs
   * @param {number} userId - Current user ID
   * @returns {Promise<Object>} Map of postId to like info
   */
  static async getLikeInfoForPosts(postIds, userId) {
    if (postIds.length === 0) return {};

    const placeholders = postIds.map(() => '?').join(',');
    
    // Get counts
    const counts = await dbAsync.all(
      `SELECT post_id, COUNT(*) as count 
       FROM likes 
       WHERE post_id IN (${placeholders})
       GROUP BY post_id`,
      postIds
    );

    // Get user's likes
    const userLikes = await dbAsync.all(
      `SELECT post_id FROM likes 
       WHERE post_id IN (${placeholders}) AND user_id = ?`,
      [...postIds, userId]
    );

    const countMap = {};
    counts.forEach(c => {
      countMap[c.post_id] = c.count;
    });

    const userLikeSet = new Set(userLikes.map(l => l.post_id));

    const result = {};
    postIds.forEach(id => {
      result[id] = {
        count: countMap[id] || 0,
        isLiked: userLikeSet.has(id)
      };
    });

    return result;
  }
}

module.exports = Like;