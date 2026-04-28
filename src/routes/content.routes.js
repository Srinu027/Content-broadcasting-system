const express = require('express');
const router = express.Router();
const ContentController = require('../controllers/content.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/rbac.middleware');
const { uploadSingle } = require('../middlewares/upload.middleware');
const { uploadContentValidation, uuidParamValidation } = require('../utils/validators');

// All content routes require authentication
router.use(authenticate);

// POST /api/content/upload — Teacher only
router.post(
  '/upload',
  requireRole('teacher'),
  uploadSingle,
  uploadContentValidation,
  ContentController.upload
);

// GET /api/content/my — Teacher only (own content with filters)
router.get('/my', requireRole('teacher'), ContentController.getMyContent);

// GET /api/content — Principal only (all content, paginated)
router.get('/', requireRole('principal'), ContentController.getAllContent);

// GET /api/content/:id — Teacher (own) or Principal
router.get('/:id', uuidParamValidation('id'), ContentController.getById);

// DELETE /api/content/:id — Teacher (own, pending only)
router.delete(
  '/:id',
  requireRole('teacher'),
  uuidParamValidation('id'),
  ContentController.deleteContent
);

module.exports = router;
