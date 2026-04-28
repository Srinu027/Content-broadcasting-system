const { query } = require('../config/db');

/**
 * User Model — SQL query functions for the users table.
 */
const UserModel = {
  /**
   * Create a new user.
   */
  async create({ name, email, passwordHash, role }) {
    const sql = `
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, email, role, created_at
    `;
    const result = await query(sql, [name, email, passwordHash, role]);
    return result.rows[0];
  },

  /**
   * Find a user by email.
   */
  async findByEmail(email) {
    const sql = `SELECT * FROM users WHERE email = $1`;
    const result = await query(sql, [email]);
    return result.rows[0] || null;
  },

  /**
   * Find a user by ID.
   */
  async findById(id) {
    const sql = `SELECT id, name, email, role, created_at FROM users WHERE id = $1`;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  },

  /**
   * Check if an email is already registered.
   */
  async emailExists(email) {
    const sql = `SELECT 1 FROM users WHERE email = $1`;
    const result = await query(sql, [email]);
    return result.rows.length > 0;
  },
};

module.exports = UserModel;
