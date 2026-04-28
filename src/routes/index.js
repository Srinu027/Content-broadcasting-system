const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const contentRoutes = require('./content.routes');
const approvalRoutes = require('./approval.routes');
const broadcastRoutes = require('./broadcast.routes');

const ContentController = require('../controllers/content.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/rbac.middleware');

// API routes (require auth where specified)
router.use('/api/auth', authRoutes);
router.use('/api/content', contentRoutes);
router.use('/api/approval', approvalRoutes);

// Analytics route (principal only)
router.get(
  '/api/analytics/subjects',
  authenticate,
  requireRole('principal'),
  ContentController.getSubjectAnalytics
);

// Public broadcast routes (no auth)
router.use('/content', broadcastRoutes);

// Health check
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Content Broadcasting System is running.',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API info
router.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Content Broadcasting System API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      content: '/api/content',
      approval: '/api/approval',
      broadcast: '/content/live/:teacherId',
      analytics: '/api/analytics/subjects',
      health: '/health',
    },
  });
});

module.exports = router;
