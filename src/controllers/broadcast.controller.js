const SchedulingService = require('../services/scheduling.service');
const { getCache, setCache } = require('../config/redis');

/**
 * Broadcast Controller — public endpoints for live content delivery.
 * Includes Redis caching with 60-second TTL.
 */
const BroadcastController = {
  /**
   * GET /content/live/:teacherId
   * Get currently active live content for a teacher.
   * Optional query: ?subject=maths
   *
   * This is a PUBLIC endpoint — no authentication required.
   */
  async getLiveContent(req, res, next) {
    try {
      const { teacherId } = req.params;
      const { subject } = req.query;
      const subjectFilter = subject || null;

      // Try Redis cache first
      const cacheKey = `live:${teacherId}:${subjectFilter || 'all'}`;
      const cached = await getCache(cacheKey);

      if (cached) {
        return res.status(200).json({
          success: true,
          message: cached.activeContent.length > 0
            ? 'Live content retrieved (cached)'
            : 'No content available',
          teacher: cached.teacher,
          activeContent: cached.activeContent,
        });
      }

      // Cache miss — compute from DB
      const result = await SchedulingService.getActiveContentForTeacher(teacherId, subjectFilter);

      // Cache result for 60 seconds
      await setCache(cacheKey, result, 60);

      return res.status(200).json({
        success: true,
        message: result.activeContent.length > 0
          ? 'Live content retrieved'
          : 'No content available',
        teacher: result.teacher,
        activeContent: result.activeContent,
      });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = BroadcastController;
