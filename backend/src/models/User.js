const bcrypt = require('bcryptjs');
const { dbAsync } = require('../config/database');

class User {
  /**
   * Create a new user
   * @param {Object} userData - User data
   * @returns {Promise<Object>} Created user (without password)
   */
  static async create({ username, email, password, displayName = null }) {
    const hashedPassword = await bcrypt.hash(password, 12);
    
    const result = await dbAsync.run(
      `INSERT INTO users (username, email, password, display_name) VALUES (?, ?, ?, ?)`,
      [username, email, hashedPassword, displayName || username]
    );
    
    return this.findById(result.lastID);
  }

  /**
   * Find user by ID
   * @param {number} id - User ID
   * @returns {Promise<Object|null>} User object without password
   */
  static async findById(id) {
    const user = await dbAsync.get(
      `SELECT id, username, email, display_name, avatar, bio, is_private, created_at, updated_at 
       FROM users WHERE id = ?`,
      [id]
    );
    
    if (user) {
      return this.formatUser(user);
    }
    return null;
  }

  /**
   * Find user by email (includes password for auth)
   * @param {string} email - User email
   * @returns {Promise<Object|null>} User object with password
   */
  static async findByEmail(email) {
    return dbAsync.get(
      `SELECT * FROM users WHERE email = ?`,
      [email]
    );
  }

  /**
   * Find user by username
   * @param {string} username - Username
   * @returns {Promise<Object|null>} User object without password
   */
  static async findByUsername(username) {
    const user = await dbAsync.get(
      `SELECT id, username, email, display_name, avatar, bio, is_private, created_at, updated_at 
       FROM users WHERE username = ?`,
      [username]
    );
    
    if (user) {
      return this.formatUser(user);
    }
    return null;
  }

  /**
   * Check if email or username exists
   * @param {string} email - Email to check
   * @param {string} username - Username to check
   * @returns {Promise<Object>} Object indicating what exists
   */
  static async exists(email, username) {
    const emailExists = await dbAsync.get(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );
    const usernameExists = await dbAsync.get(
      'SELECT id FROM users WHERE username = ?',
      [username]
    );
    
    return {
      email: !!emailExists,
      username: !!usernameExists
    };
  }

  /**
   * Update user profile
   * @param {number} id - User ID
   * @param {Object} updates - Fields to update
   * @returns {Promise<Object>} Updated user
   */
  static async update(id, updates) {
    const allowedFields = ['display_name', 'avatar', 'bio', 'is_private'];
    const setClause = [];
    const values = [];
    
    // Map camelCase to snake_case
    const fieldMap = {
      displayName: 'display_name',
      avatar: 'avatar',
      bio: 'bio',
      isPrivate: 'is_private'
    };
    
    for (const [key, value] of Object.entries(updates)) {
      const dbField = fieldMap[key] || key;
      if (allowedFields.includes(dbField)) {
        setClause.push(`${dbField} = ?`);
        values.push(value);
      }
    }
    
    if (setClause.length === 0) {
      return this.findById(id);
    }
    
    setClause.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    
    await dbAsync.run(
      `UPDATE users SET ${setClause.join(', ')} WHERE id = ?`,
      values
    );
    
    return this.findById(id);
  }

  /**
   * Verify user password
   * @param {string} plainPassword - Plain text password
   * @param {string} hashedPassword - Hashed password from database
   * @returns {Promise<boolean>} True if password matches
   */
  static async verifyPassword(plainPassword, hashedPassword) {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  /**
   * Format user object for response (camelCase)
   * @param {Object} user - Raw user from database
   * @returns {Object} Formatted user object
   */
  static formatUser(user) {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.display_name,
      avatar: user.avatar,
      bio: user.bio,
      isPrivate: user.is_private === 1 || user.is_private === true,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    };
  }

  /**
   * Get all users (for admin/testing)
   * @returns {Promise<Array>} Array of users
   */
  static async findAll() {
    const users = await dbAsync.all(
      `SELECT id, username, email, display_name, avatar, bio, is_private, created_at, updated_at 
       FROM users ORDER BY created_at DESC`
    );
    return users.map(user => this.formatUser(user));
  }

  /**
   * Search users by username or display name
   * @param {string} query - Search query
   * @param {number} currentUserId - Current user's ID (to exclude from results)
   * @param {number} limit - Max results
   * @returns {Promise<Array>} Array of matching users
   */
  static async search(query, currentUserId, limit = 20) {
    const searchPattern = `%${query}%`;
    const users = await dbAsync.all(
      `SELECT id, username, display_name, avatar, bio, is_private, created_at
       FROM users 
       WHERE id != ? AND (username LIKE ? OR display_name LIKE ?)
       ORDER BY 
         CASE 
           WHEN username LIKE ? THEN 1
           WHEN display_name LIKE ? THEN 2
           ELSE 3
         END,
         username ASC
       LIMIT ?`,
      [currentUserId, searchPattern, searchPattern, query + '%', query + '%', limit]
    );
    return users.map(user => this.formatUser(user));
  }

  /**
   * Update user privacy setting
   * @param {number} id - User ID
   * @param {boolean} isPrivate - Privacy setting
   * @returns {Promise<Object>} Updated user
   */
  static async updatePrivacy(id, isPrivate) {
    await dbAsync.run(
      `UPDATE users SET is_private = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [isPrivate ? 1 : 0, id]
    );
    return this.findById(id);
  }
}

module.exports = User;
