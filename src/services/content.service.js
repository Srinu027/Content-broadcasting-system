const ContentModel = require('../models/content.model');

/**
 * Content Service — handles content CRUD business logic.
 */
const ContentService = {
  /**
   * Upload new content.
   * Creates a content record, ensures a slot exists, and adds to schedule.
   */
  async uploadContent({ title, description, subject, file, uploadedBy, baseUrl, startTime, endTime, rotationDuration }) {
    if (!file) {
      const err = new Error('File is required.');
      err.statusCode = 400;
      throw err;
    }

    const filePath = file.path.replace(/\\/g, '/');
    const fileUrl = `${baseUrl}/${filePath}`;
    const fileType = file.mimetype;
    const fileSize = file.size;

    // Create content record
    const content = await ContentModel.create({
      title,
      description,
      subject,
      filePath,
      fileUrl,
      fileType,
      fileSize,
      uploadedBy,
      startTime,
      endTime,
      rotationDuration: rotationDuration || 5,
    });

    // Get or create content slot for this teacher-subject pair
    const slot = await ContentModel.getOrCreateSlot(subject, uploadedBy);

    // Get next rotation order
    const rotationOrder = await ContentModel.getNextRotationOrder(slot.id);

    // Add to schedule
    await ContentModel.addToSchedule(content.id, slot.id, rotationOrder, content.rotation_duration);

    return content;
  },

  /**
   * Get a teacher's own content with optional filters.
   */
  async getMyContent(teacherId, filters) {
    return ContentModel.findByTeacher(teacherId, filters);
  },

  /**
   * Get a single content item by ID.
   * Enforces ownership check for teachers.
   */
  async getContentById(contentId, userId, userRole) {
    const content = await ContentModel.findById(contentId);

    if (!content) {
      const err = new Error('Content not found.');
      err.statusCode = 404;
      throw err;
    }

    // Teachers can only see their own content
    if (userRole === 'teacher' && content.uploaded_by !== userId) {
      const err = new Error('Access denied. You can only view your own content.');
      err.statusCode = 403;
      throw err;
    }

    return content;
  },

  /**
   * Delete a content item (teacher, pending only).
   */
  async deleteContent(contentId, teacherId) {
    const content = await ContentModel.findById(contentId);

    if (!content) {
      const err = new Error('Content not found.');
      err.statusCode = 404;
      throw err;
    }

    if (content.uploaded_by !== teacherId) {
      const err = new Error('Access denied. You can only delete your own content.');
      err.statusCode = 403;
      throw err;
    }

    if (content.status !== 'pending') {
      const err = new Error('Only pending content can be deleted.');
      err.statusCode = 409;
      throw err;
    }

    const deleted = await ContentModel.deleteById(contentId, teacherId);
    if (!deleted) {
      const err = new Error('Failed to delete content.');
      err.statusCode = 500;
      throw err;
    }

    return deleted;
  },

  /**
   * Get all content (principal only) with pagination and filters.
   */
  async getAllContent(filters) {
    return ContentModel.findAll(filters);
  },

  /**
   * Get subject-wise analytics.
   */
  async getSubjectAnalytics() {
    return ContentModel.getSubjectAnalytics();
  },
};

module.exports = ContentService;
