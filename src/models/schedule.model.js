const { query } = require('../config/db');

/**
 * Schedule Model — SQL query functions for scheduling and live content retrieval.
 */
const ScheduleModel = {
  /**
   * Get all approved, currently active content for a teacher.
   * Active = status='approved', NOW() BETWEEN start_time AND end_time.
   * Optionally filter by subject.
   *
   * Results are joined with content_schedule for rotation_order and duration.
   */
  async getActiveContentForTeacher(teacherId, subject = null) {
    let sql = `
      SELECT
        c.id,
        c.title,
        c.description,
        c.subject,
        c.file_url,
        c.file_type,
        c.file_size,
        c.start_time,
        c.end_time,
        c.rotation_duration,
        c.created_at,
        cs.rotation_order,
        cs.duration AS schedule_duration
      FROM content c
      JOIN content_slots slot ON slot.teacher_id = c.uploaded_by AND LOWER(slot.subject) = LOWER(c.subject)
      JOIN content_schedule cs ON cs.content_id = c.id AND cs.slot_id = slot.id
      WHERE c.uploaded_by = $1
        AND c.status = 'approved'
        AND c.start_time IS NOT NULL
        AND c.end_time IS NOT NULL
        AND NOW() >= c.start_time
        AND NOW() <= c.end_time
    `;
    const params = [teacherId];

    if (subject) {
      sql += ` AND LOWER(c.subject) = LOWER($2)`;
      params.push(subject);
    }

    sql += ` ORDER BY c.subject, cs.rotation_order ASC, c.created_at ASC`;

    const result = await query(sql, params);
    return result.rows;
  },

  /**
   * Get teacher info by ID (minimal — just id and name).
   */
  async getTeacherInfo(teacherId) {
    const sql = `SELECT id, name FROM users WHERE id = $1`;
    const result = await query(sql, [teacherId]);
    return result.rows[0] || null;
  },
};

module.exports = ScheduleModel;
