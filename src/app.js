const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const routes = require('./routes');
const { errorHandler } = require('./middlewares/errorHandler.middleware');

/**
 * Create and configure the Express application.
 */
const createApp = () => {
  const app = express();

  // ─── Security Middleware ───────────────────────────
  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));
  app.use(cors());

  // ─── Request Parsing ──────────────────────────────
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // ─── Logging ──────────────────────────────────────
  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  }

  // ─── Static File Serving ──────────────────────────
  // Serve uploaded files at /uploads/*
  const uploadDir = process.env.UPLOAD_DIR || 'uploads';
  app.use('/uploads', express.static(path.resolve(uploadDir)));

  // ─── Routes ───────────────────────────────────────
  app.use('/', routes);

  // ─── 404 Handler ──────────────────────────────────
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // ─── Global Error Handler (must be last) ──────────
  app.use(errorHandler);

  return app;
};

module.exports = createApp;
