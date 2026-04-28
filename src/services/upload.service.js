const fs = require('fs');
const path = require('path');

/**
 * Upload Service — handles file system operations for uploaded content.
 * Abstracted to allow easy swap to S3 or other storage in the future.
 */
const UploadService = {
  /**
   * Delete a file from the uploads directory.
   * @param {string} filePath - Relative path to the file (e.g., 'uploads/filename.jpg')
   */
  async deleteFile(filePath) {
    try {
      const absolutePath = path.resolve(filePath);
      if (fs.existsSync(absolutePath)) {
        fs.unlinkSync(absolutePath);
        console.log(`[Upload] Deleted file: ${absolutePath}`);
      }
    } catch (err) {
      console.error(`[Upload] Failed to delete file: ${filePath}`, err.message);
    }
  },

  /**
   * Generate the absolute URL for a file.
   * @param {import('express').Request} req - Express request object
   * @param {string} filePath - Relative file path
   * @returns {string} Absolute URL
   */
  generateFileUrl(req, filePath) {
    const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
    return `${baseUrl}/${filePath.replace(/\\/g, '/')}`;
  },

  /**
   * Ensure the uploads directory exists.
   */
  ensureUploadDir() {
    const uploadDir = process.env.UPLOAD_DIR || 'uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
      console.log(`[Upload] Created upload directory: ${uploadDir}`);
    }
  },
};

module.exports = UploadService;
