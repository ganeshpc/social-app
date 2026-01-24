const { dbAsync } = require('../config/database');

class Comment {
  /**
   * Create a comment
   * @param {number} userId - User ID
   * @param {number} postId - Post ID
   * @param {string} content - Comment content
   * @returns {Promise<Object>} Comment object
   */
  static async create(userId, postId, content) {
    const result = await dbAsync.run(
      'INSERT INTO comments (user_id, post_id, content) VALUES (?, ?, ?)',
      [userId, postId, content.trim()]
    );
    return this.findById(result.lastID);
  }

  /**
   * Find comment by ID
   * @param {number} id - Comment ID
   * @returns {Promise<Object|null>} Comment object
   */
  static async findById(id) {
    const comment = await dbAsync.get(
      `SELECT c.*, u.username, u.display_name, u.avatar
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.id = ?`,
      [id]
    );

    if (comment) {
      return this.formatComment(comment);
    }
    return null;
  }

  /**
   * Delete a comment
   * @param {number} id - Comment ID
   * @param {number} userId - User ID (for authorization)
   * @returns {Promise<boolean>} True if deleted
   */
  static async delete(id, userId) {
    // First check if user owns the comment or the post
    const comment = await dbAsync.get(
      `SELECT c.user_id as comment_user, p.user_id as post_user
       FROM comments c
       JOIN posts p ON c.post_id = p.id
       WHERE c.id = ?`,
      [id]
    );

    if (!comment) {
      return false;
    }

    // User can delete if they own the comment or the post
    if (comment.comment_user !== userId && comment.post_user !== userId) {
      throw new Error('Not authorized to delete this comment');
    }

    const result = await dbAsync.run('DELETE FROM comments WHERE id = ?', [id]);
    return result.changes > 0;
  }

  /**
   * Get comments for a post
   * @param {number} postId - Post ID
   * @param {number} page - Page number
   * @param {number} limit - Items per page
   * @returns {Promise<Object>} Comments with pagination
   */
  static async getByPostId(postId, page = 1, limit = 20) {
    const offset = (page - 1) * limit;

    const countResult = await dbAsync.get(
      'SELECT COUNT(*) as total FROM comments WHERE post_id = ?',
      [postId]
    );

    const comments = await dbAsync.all(
      `SELECT c.*, u.username, u.display_name, u.avatar
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.post_id = ?
       ORDER BY c.created_at ASC
       LIMIT ? OFFSET ?`,
      [postId, limit, offset]
    );

    return {
      comments: comments.map(c => this.formatComment(c)),
      pagination: {
        page,
        limit,
        total: countResult.total,
        totalPages: Math.ceil(countResult.total / limit),
        hasMore: offset + comments.length < countResult.total
      }
    };
  }

  /**
   * Get comment count for a post
   * @param {number} postId - Post ID
   * @returns {Promise<number>} Comment count
   */
  static async getCount(postId) {
    const result = await dbAsync.get(
      'SELECT COUNT(*) as count FROM comments WHERE post_id = ?',
      [postId]
    );
    return result.count;
  }

  /**
   * Get comment counts for multiple posts
   * @param {number[]} postIds - Array of post IDs
   * @returns {Promise<Object>} Map of postId to count
   */
  static async getCountsForPosts(postIds) {
    if (postIds.length === 0) return {};

    const placeholders = postIds.map(() => '?').join(',');
    
    const counts = await dbAsync.all(
      `SELECT post_id, COUNT(*) as count 
       FROM comments 
       WHERE post_id IN (${placeholders})
       GROUP BY post_id`,
      postIds
    );

    const result = {};
    postIds.forEach(id => {
      result[id] = 0;
    });
    counts.forEach(c => {
      result[c.post_id] = c.count;
    });

    return result;
  }

  /**
   * Format comment for response
   * @param {Object} comment - Raw comment from database
   * @returns {Object} Formatted comment
   */
  static formatComment(comment) {
    return {
      id: comment.id,
      postId: comment.post_id,
      content: comment.content,
      createdAt: comment.created_at,
      updatedAt: comment.updated_at,
      user: {
        id: comment.user_id,
        username: comment.username,
        displayName: comment.display_name,
        avatar: comment.avatar
      }
    };
  }
}

module.exports = Comment;