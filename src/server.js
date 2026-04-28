require('dotenv').config();

const createApp = require('./app');
const { pool } = require('./config/db');
const { initRedis } = require('./config/redis');
const UploadService = require('./services/upload.service');

const PORT = process.env.PORT || 3000;

/**
 * Start the server.
 */
const startServer = async () => {
  try {
    // Verify database connection
    const dbResult = await pool.query('SELECT NOW()');
    console.log(`[Server] PostgreSQL connected at: ${dbResult.rows[0].now}`);

    // Initialize Redis (graceful — app works without it)
    initRedis();

    // Ensure upload directory exists
    UploadService.ensureUploadDir();

    // Create and start Express app
    const app = createApp();

    app.listen(PORT, () => {
      console.log(`
╔══════════════════════════════════════════════════════╗
║   Content Broadcasting System                        ║
║   Running on: http://localhost:${PORT}                  ║
║   Environment: ${process.env.NODE_ENV || 'development'}                      ║
║   Database: Connected                                ║
╚══════════════════════════════════════════════════════╝
      `);
    });
  } catch (err) {
    console.error('[Server] Failed to start:', err.message);
    process.exit(1);
  }
};

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('[Server] Uncaught Exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('[Server] Unhandled Rejection:', reason);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('[Server] SIGTERM received. Shutting down gracefully...');
  await pool.end();
  process.exit(0);
});

startServer();
