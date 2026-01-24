const { dbAsync } = require('../config/database');

class Post {
  /**
   * Create a new post
   * @param {Object} postData - Post data
   * @returns {Promise<Object>} Created post with user info
   */
  static async create({ userId, imageUrl, caption = null }) {
    const result = await dbAsync.run(
      `INSERT INTO posts (user_id, image_url, caption) VALUES (?, ?, ?)`,
      [userId, imageUrl, caption]
    );
    
    return this.findById(result.lastID);
  }

  /**
   * Find post by ID
   * @param {number} id - Post ID
   * @returns {Promise<Object|null>} Post object with user info
   */
  static async findById(id) {
    const post = await dbAsync.get(
      `SELECT p.*, u.username, u.display_name, u.avatar
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.id = ?`,
      [id]
    );
    
    if (post) {
      return this.formatPost(post);
    }
    return null;
  }

  /**
   * Check if a user can view a post
   * - Own posts: always viewable
   * - Public account posts: always viewable
   * - Private account posts: only if following
   * @param {number} postId - Post ID
   * @param {number} viewerId - Viewer's user ID
   * @returns {Promise<boolean>} True if can view
   */
  static async canView(postId, viewerId) {
    const post = await dbAsync.get(
      `SELECT p.user_id, u.is_private FROM posts p 
       JOIN users u ON p.user_id = u.id
       WHERE p.id = ?`,
      [postId]
    );
    
    if (!post) return false;
    
    // User can always view their own posts
    if (post.user_id === viewerId) return true;
    
    // Public accounts: anyone can view
    if (!post.is_private) return true;
    
    // Private accounts: check if viewer follows the post author
    const follow = await dbAsync.get(
      `SELECT id FROM follows 
       WHERE follower_id = ? AND following_id = ? AND status = 'accepted'`,
      [viewerId, post.user_id]
    );
    
    return !!follow;
  }

  /**
   * Check if a user can view another user's posts
   * @param {number} targetUserId - User whose posts to view
   * @param {number} viewerId - Viewer's user ID
   * @returns {Promise<Object>} { canView, isPrivate, isFollowing }
   */
  static async canViewUserPosts(targetUserId, viewerId) {
    // Same user can always view their own posts
    if (targetUserId === viewerId) {
      return { canView: true, isPrivate: false, isFollowing: false, isOwnProfile: true };
    }

    // Check if target user is private
    const user = await dbAsync.get(
      `SELECT is_private FROM users WHERE id = ?`,
      [targetUserId]
    );
    
    if (!user) {
      return { canView: false, isPrivate: true, isFollowing: false };
    }

    const isPrivate = user.is_private === 1;
    
    // Public account: anyone can view
    if (!isPrivate) {
      return { canView: true, isPrivate: false, isFollowing: false };
    }

    // Private account: check if following
    const follow = await dbAsync.get(
      `SELECT id FROM follows 
       WHERE follower_id = ? AND following_id = ? AND status = 'accepted'`,
      [viewerId, targetUserId]
    );
    
    const isFollowing = !!follow;
    return { canView: isFollowing, isPrivate: true, isFollowing };
  }

  /**
   * Get feed posts with pagination
   * Includes:
   * - Own posts
   * - Posts from followed users (private accounts)
   * - Posts from public accounts
   * @param {number} userId - Current user ID
   * @param {number} page - Page number (1-based)
   * @param {number} limit - Posts per page
   * @returns {Promise<Object>} Object with posts array and pagination info
   */
  static async getFeed(userId, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    
    // Get total count of viewable posts:
    // 1. Own posts
    // 2. Posts from users we follow (for private accounts)
    // 3. Posts from public accounts
    const countResult = await dbAsync.get(
      `SELECT COUNT(*) as total FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.user_id = ? 
       OR u.is_private = 0
       OR p.user_id IN (
         SELECT following_id FROM follows 
         WHERE follower_id = ? AND status = 'accepted'
       )`,
      [userId, userId]
    );
    const total = countResult.total;
    
    // Get paginated posts
    const posts = await dbAsync.all(
      `SELECT p.*, u.username, u.display_name, u.avatar, u.is_private
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.user_id = ? 
       OR u.is_private = 0
       OR p.user_id IN (
         SELECT following_id FROM follows 
         WHERE follower_id = ? AND status = 'accepted'
       )
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, userId, limit, offset]
    );
    
    return {
      posts: posts.map(post => this.formatPost(post)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: offset + posts.length < total
      }
    };
  }

  /**
   * Get all posts (feed) with pagination - DEPRECATED, use getFeed instead
   * @param {number} page - Page number (1-based)
   * @param {number} limit - Posts per page
   * @returns {Promise<Object>} Object with posts array and pagination info
   */
  static async findAll(page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    
    // Get total count
    const countResult = await dbAsync.get('SELECT COUNT(*) as total FROM posts');
    const total = countResult.total;
    
    // Get paginated posts
    const posts = await dbAsync.all(
      `SELECT p.*, u.username, u.display_name, u.avatar
       FROM posts p
       JOIN users u ON p.user_id = u.id
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    
    return {
      posts: posts.map(post => this.formatPost(post)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: offset + posts.length < total
      }
    };
  }

  /**
   * Get posts by user ID with pagination
   * @param {number} userId - User ID
   * @param {number} page - Page number
   * @param {number} limit - Posts per page
   * @returns {Promise<Object>} Object with posts array and pagination info
   */
  static async findByUserId(userId, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    
    // Get total count for user
    const countResult = await dbAsync.get(
      'SELECT COUNT(*) as total FROM posts WHERE user_id = ?',
      [userId]
    );
    const total = countResult.total;
    
    // Get paginated posts
    const posts = await dbAsync.all(
      `SELECT p.*, u.username, u.display_name, u.avatar
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.user_id = ?
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );
    
    return {
      posts: posts.map(post => this.formatPost(post)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: offset + posts.length < total
      }
    };
  }

  /**
   * Delete a post
   * @param {number} id - Post ID
   * @param {number} userId - User ID (for authorization check)
   * @returns {Promise<boolean>} True if deleted
   */
  static async delete(id, userId) {
    const result = await dbAsync.run(
      'DELETE FROM posts WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    
    return result.changes > 0;
  }

  /**
   * Update post caption
   * @param {number} id - Post ID
   * @param {number} userId - User ID (for authorization check)
   * @param {string} caption - New caption
   * @returns {Promise<Object|null>} Updated post or null
   */
  static async update(id, userId, caption) {
    const result = await dbAsync.run(
      `UPDATE posts SET caption = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ? AND user_id = ?`,
      [caption, id, userId]
    );
    
    if (result.changes > 0) {
      return this.findById(id);
    }
    return null;
  }

  /**
   * Format post object for response (camelCase)
   * @param {Object} post - Raw post from database
   * @returns {Object} Formatted post object
   */
  static formatPost(post) {
    return {
      id: post.id,
      userId: post.user_id,
      imageUrl: post.image_url,
      caption: post.caption,
      createdAt: post.created_at,
      updatedAt: post.updated_at,
      user: {
        id: post.user_id,
        username: post.username,
        displayName: post.display_name,
        avatar: post.avatar
      }
    };
  }
}

module.exports = Post;
