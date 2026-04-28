const express = require('express');
const router = express.Router();
const BroadcastController = require('../controllers/broadcast.controller');
const { broadcastLimiter } = require('../middlewares/rateLimiter.middleware');

// GET /content/live/:teacherId — Public (no auth required)
// Rate limited: 100 requests per 15 minutes per IP
router.get('/live/:teacherId', broadcastLimiter, BroadcastController.getLiveContent);

module.exports = router;
