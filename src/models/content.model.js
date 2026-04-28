const { query } = require('../config/db');

/**
 * Content Model — SQL query functions for content, content_slots, and content_schedule tables.
 */
const ContentModel = {
  /**
   * Create a new content item.
   */
  async create({ title, description, subject, filePath, fileUrl, fileType, fileSize, uploadedBy, startTime, endTime, rotationDuration }) {
    const sql = `
      INSERT INTO content (title, description, subject, file_path, file_url, file_type, file_size, uploaded_by, start_time, end_time, rotation_duration)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `;
    const result = await query(sql, [
      title, description || null, subject, filePath, fileUrl, fileType, fileSize,
      uploadedBy, startTime || null, endTime || null, rotationDuration || 5,
    ]);
    return result.rows[0];
  },

  /**
   * Find content by ID.
   */
  async findById(id) {
    const sql = `
      SELECT c.*, u.name AS uploader_name, u.email AS uploader_email
      FROM content c
      JOIN users u ON c.uploaded_by = u.id
      WHERE c.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  },

  /**
   * Get all content uploaded by a specific teacher, with optional filters.
   */
  async findByTeacher(teacherId, { status, subject, page = 1, limit = 20 } = {}) {
    let sql = `
      SELECT c.*, u.name AS uploader_name
      FROM content c
      JOIN users u ON c.uploaded_by = u.id
      WHERE c.uploaded_by = $1
    `;
    const params = [teacherId];
    let paramIdx = 2;

    if (status) {
      sql += ` AND c.status = $${paramIdx++}`;
      params.push(status);
    }
    if (subject) {
      sql += ` AND LOWER(c.subject) = LOWER($${paramIdx++})`;
      params.push(subject);
    }

    sql += ` ORDER BY c.created_at DESC`;
    sql += ` LIMIT $${paramIdx++} OFFSET $${paramIdx++}`;
    params.push(limit, (page - 1) * limit);

    const result = await query(sql, params);
    return result.rows;
  },

  /**
   * Get all content with optional filters (for principal).
   */
  async findAll({ status, subject, teacherId, page = 1, limit = 20 } = {}) {
    let whereClauses = 'WHERE 1=1';
    const params = [];
    let paramIdx = 1;

    if (status) {
      whereClauses += ` AND c.status = $${paramIdx++}`;
      params.push(status);
    }
    if (subject) {
      whereClauses += ` AND LOWER(c.subject) = LOWER($${paramIdx++})`;
      params.push(subject);
    }
    if (teacherId) {
      whereClauses += ` AND c.uploaded_by = $${paramIdx++}`;
      params.push(teacherId);
    }

    // Get total count for pagination
    const countSql = `SELECT COUNT(*) FROM content c ${whereClauses}`;
    const countResult = await query(countSql, params);
    const total = parseInt(countResult.rows[0].count, 10);

    const sql = `
      SELECT c.*, u.name AS uploader_name, u.email AS uploader_email
      FROM content c
      JOIN users u ON c.uploaded_by = u.id
      ${whereClauses}
      ORDER BY c.created_at DESC
      LIMIT $${paramIdx++} OFFSET $${paramIdx++}
    `;
    params.push(limit, (page - 1) * limit);

    const result = await query(sql, params);
    return {
      content: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  /**
   * Update content status (for approval/rejection).
   */
  async updateStatus(id, { status, approvedBy, rejectionReason }) {
    const sql = `
      UPDATE content SET
        status = $2::text,
        approved_by = $3,
        approved_at = CASE WHEN $2::text = 'approved' THEN NOW() ELSE NULL END,
        rejection_reason = $4,
        updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
    const result = await query(sql, [id, status, approvedBy || null, rejectionReason || null]);
    return result.rows[0] || null;
  },

  /**
   * Delete content by ID (only if pending and owned by teacher).
   */
  async deleteById(id, teacherId) {
    const sql = `
      DELETE FROM content
      WHERE id = $1 AND uploaded_by = $2 AND status = 'pending'
      RETURNING id
    `;
    const result = await query(sql, [id, teacherId]);
    return result.rows[0] || null;
  },

  /**
   * Get or create a content slot for (subject, teacher) pair.
   */
  async getOrCreateSlot(subject, teacherId) {
    // Try to find existing slot
    let sql = `SELECT * FROM content_slots WHERE LOWER(subject) = LOWER($1) AND teacher_id = $2`;
    let result = await query(sql, [subject, teacherId]);

    if (result.rows[0]) {
      return result.rows[0];
    }

    // Create new slot
    sql = `
      INSERT INTO content_slots (subject, teacher_id)
      VALUES ($1, $2)
      ON CONFLICT (subject, teacher_id) DO UPDATE SET subject = EXCLUDED.subject
      RETURNING *
    `;
    result = await query(sql, [subject, teacherId]);
    return result.rows[0];
  },

  /**
   * Add content to schedule.
   */
  async addToSchedule(contentId, slotId, rotationOrder, duration) {
    const sql = `
      INSERT INTO content_schedule (content_id, slot_id, rotation_order, duration)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const result = await query(sql, [contentId, slotId, rotationOrder, duration]);
    return result.rows[0];
  },

  /**
   * Get the next rotation order for a slot.
   */
  async getNextRotationOrder(slotId) {
    const sql = `SELECT COALESCE(MAX(rotation_order), -1) + 1 AS next_order FROM content_schedule WHERE slot_id = $1`;
    const result = await query(sql, [slotId]);
    return result.rows[0].next_order;
  },

  /**
   * Get subject-wise analytics (for principal).
   */
  async getSubjectAnalytics() {
    const sql = `
      SELECT
        c.subject,
        COUNT(*) AS total_content,
        COUNT(*) FILTER (WHERE c.status = 'pending') AS pending_count,
        COUNT(*) FILTER (WHERE c.status = 'approved') AS approved_count,
        COUNT(*) FILTER (WHERE c.status = 'rejected') AS rejected_count,
        COUNT(DISTINCT c.uploaded_by) AS teacher_count
      FROM content c
      GROUP BY c.subject
      ORDER BY total_content DESC
    `;
    const result = await query(sql);
    return result.rows;
  },
};

module.exports = ContentModel;
