const { validationResult } = require('express-validator');
const ApprovalService = require('../services/approval.service');
const { success, error } = require('../utils/response.utils');

/**
 * Approval Controller — thin HTTP layer for content approval endpoints (principal only).
 */
const ApprovalController = {
  /**
   * GET /api/approval/all
   * Get all content (with optional status filter).
   */
  async getAll(req, res, next) {
    try {
      const { status, subject, page, limit } = req.query;
      const result = await ApprovalService.getAllContent({
        status,
        subject,
        page: page ? parseInt(page, 10) : 1,
        limit: limit ? parseInt(limit, 10) : 20,
      });

      return success(res, result, 'Content retrieved successfully.');
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/approval/pending
   * Get all pending content.
   */
  async getPending(req, res, next) {
    try {
      const { page, limit } = req.query;
      const result = await ApprovalService.getPendingContent({
        page: page ? parseInt(page, 10) : 1,
        limit: limit ? parseInt(limit, 10) : 20,
      });

      return success(res, result, 'Pending content retrieved successfully.');
    } catch (err) {
      next(err);
    }
  },

  /**
   * PUT /api/approval/:id/approve
   * Approve a content item.
   */
  async approve(req, res, next) {
    try {
      const content = await ApprovalService.approveContent(req.params.id, req.user.id);
      return success(res, content, 'Content approved successfully.');
    } catch (err) {
      next(err);
    }
  },

  /**
   * PUT /api/approval/:id/reject
   * Reject a content item with a reason.
   */
  async reject(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return error(res, 'Validation failed.', 400, errors.array());
      }

      const { reason } = req.body;
      const content = await ApprovalService.rejectContent(req.params.id, req.user.id, reason);
      return success(res, content, 'Content rejected successfully.');
    } catch (err) {
      next(err);
    }
  },
};

module.exports = ApprovalController;
