const express = require('express');
const router = express.Router();
const ApprovalController = require('../controllers/approval.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/rbac.middleware');
const { rejectValidation, uuidParamValidation } = require('../utils/validators');

// All approval routes require authentication + principal role
router.use(authenticate, requireRole('principal'));

// GET /api/approval/all — Get all content (with optional status filter)
router.get('/all', ApprovalController.getAll);

// GET /api/approval/pending — Get all pending content
router.get('/pending', ApprovalController.getPending);

// PUT /api/approval/:id/approve — Approve content
router.put('/:id/approve', uuidParamValidation('id'), ApprovalController.approve);

// PUT /api/approval/:id/reject — Reject content with reason
router.put('/:id/reject', uuidParamValidation('id'), rejectValidation, ApprovalController.reject);

module.exports = router;
