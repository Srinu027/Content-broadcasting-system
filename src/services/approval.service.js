const ContentModel = require('../models/content.model');
const { flushPattern } = require('../config/redis');

/**
 * Approval Service — handles content approval/rejection by the principal.
 */
const ApprovalService = {
  /**
   * Get all content (optionally filtered by status).
   */
  async getAllContent(filters) {
    return ContentModel.findAll(filters);
  },

  /**
   * Get all pending content.
   */
  async getPendingContent({ page = 1, limit = 20 } = {}) {
    return ContentModel.findAll({ status: 'pending', page, limit });
  },

  /**
   * Approve a content item.
   * @throws Error if content not found or already approved/rejected
   */
  async approveContent(contentId, principalId) {
    const content = await ContentModel.findById(contentId);

    if (!content) {
      const err = new Error('Content not found.');
      err.statusCode = 404;
      throw err;
    }

    if (content.status === 'approved') {
      const err = new Error('Content is already approved.');
      err.statusCode = 409;
      throw err;
    }

    if (content.status === 'rejected') {
      const err = new Error('Content has been rejected. Cannot approve rejected content.');
      err.statusCode = 409;
      throw err;
    }

    const updated = await ContentModel.updateStatus(contentId, {
      status: 'approved',
      approvedBy: principalId,
      rejectionReason: null,
    });

    // Flush Redis cache for this teacher
    await flushPattern(`live:${content.uploaded_by}:*`);

    return updated;
  },

  /**
   * Reject a content item with a reason.
   * @throws Error if content not found, already rejected, or reason missing
   */
  async rejectContent(contentId, principalId, reason) {
    if (!reason || !reason.trim()) {
      const err = new Error('Rejection reason is required.');
      err.statusCode = 400;
      throw err;
    }

    const content = await ContentModel.findById(contentId);

    if (!content) {
      const err = new Error('Content not found.');
      err.statusCode = 404;
      throw err;
    }

    if (content.status === 'rejected') {
      const err = new Error('Content is already rejected.');
      err.statusCode = 409;
      throw err;
    }

    const updated = await ContentModel.updateStatus(contentId, {
      status: 'rejected',
      approvedBy: null,
      rejectionReason: reason.trim(),
    });

    // Flush Redis cache for this teacher
    await flushPattern(`live:${content.uploaded_by}:*`);

    return updated;
  },
};

module.exports = ApprovalService;
