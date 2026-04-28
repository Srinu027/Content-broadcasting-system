const { validationResult } = require('express-validator');
const ContentService = require('../services/content.service');
const { success, error } = require('../utils/response.utils');

/**
 * Content Controller — thin HTTP layer for content management endpoints.
 */
const ContentController = {
  /**
   * POST /api/content/upload
   * Upload content with file (teacher only).
   */
  async upload(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return error(res, 'Validation failed.', 400, errors.array());
      }

      if (!req.file) {
        return error(res, 'File is required. Please upload an image (JPEG, PNG, or GIF).', 400);
      }

      const { title, description, subject, start_time, end_time, rotation_duration } = req.body;
      const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;

      const content = await ContentService.uploadContent({
        title,
        description,
        subject,
        file: req.file,
        uploadedBy: req.user.id,
        baseUrl,
        startTime: start_time,
        endTime: end_time,
        rotationDuration: rotation_duration ? parseInt(rotation_duration, 10) : 5,
      });

      return success(res, content, 'Content uploaded successfully.', 201);
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/content/my
   * Get teacher's own content (with optional filters).
   */
  async getMyContent(req, res, next) {
    try {
      const { status, subject, page, limit } = req.query;
      const content = await ContentService.getMyContent(req.user.id, {
        status,
        subject,
        page: page ? parseInt(page, 10) : 1,
        limit: limit ? parseInt(limit, 10) : 20,
      });

      return success(res, content, 'Content retrieved successfully.');
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/content/:id
   * Get a single content item by ID (teacher: own only, principal: any).
   */
  async getById(req, res, next) {
    try {
      const content = await ContentService.getContentById(
        req.params.id,
        req.user.id,
        req.user.role
      );

      return success(res, content, 'Content retrieved successfully.');
    } catch (err) {
      next(err);
    }
  },

  /**
   * DELETE /api/content/:id
   * Delete own pending content (teacher only).
   */
  async deleteContent(req, res, next) {
    try {
      await ContentService.deleteContent(req.params.id, req.user.id);
      return success(res, null, 'Content deleted successfully.');
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/content
   * Get all content (principal only) with pagination and filters.
   */
  async getAllContent(req, res, next) {
    try {
      const { status, subject, teacher_id, page, limit } = req.query;
      const result = await ContentService.getAllContent({
        status,
        subject,
        teacherId: teacher_id,
        page: page ? parseInt(page, 10) : 1,
        limit: limit ? parseInt(limit, 10) : 20,
      });

      return success(res, result, 'Content retrieved successfully.');
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/analytics/subjects
   * Get subject-wise analytics (principal only).
   */
  async getSubjectAnalytics(req, res, next) {
    try {
      const analytics = await ContentService.getSubjectAnalytics();
      return success(res, analytics, 'Subject analytics retrieved successfully.');
    } catch (err) {
      next(err);
    }
  },
};

module.exports = ContentController;
