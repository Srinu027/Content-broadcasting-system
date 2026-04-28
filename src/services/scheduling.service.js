const ScheduleModel = require('../models/schedule.model');

/**
 * Scheduling Service — CORE ROTATION LOGIC
 *
 * Implements deterministic, wall-clock-based content rotation.
 * No cron jobs or background workers needed.
 *
 * ============================================
 * ROTATION ALGORITHM EXPLANATION
 * ============================================
 *
 * For each teacher, each subject runs its own independent rotation cycle.
 * Content items rotate by their rotation_duration (in minutes).
 * The system uses the current wall-clock time to deterministically
 * compute which content slot is "active".
 *
 * EXAMPLE:
 * --------
 * Teacher1, Maths, window: 09:00-17:00
 * Content A: rotation_duration=5min, rotation_order=0
 * Content B: rotation_duration=5min, rotation_order=1
 * Content C: rotation_duration=10min, rotation_order=2
 * Total cycle = 20 minutes
 *
 * At 09:03 → elapsed=3min  → position=3  → A is active (0-5min range)
 * At 09:07 → elapsed=7min  → position=7  → B is active (5-10min range)
 * At 09:15 → elapsed=15min → position=15 → C is active (10-20min range)
 * At 09:22 → elapsed=22min → position=2  → A is active again (loops: 22%20=2)
 */

const SchedulingService = {
  /**
   * Get the currently active live content for a teacher.
   *
   * @param {string} teacherId - UUID of the teacher
   * @param {string|null} subject - Optional subject filter
   * @returns {{ teacher: object, activeContent: Array }}
   *
   * Algorithm:
   * 1. Query all approved content for this teacher within the active time window
   * 2. Group results by subject
   * 3. For each subject group:
   *    a. Sort by rotation_order ASC, created_at ASC
   *    b. Calculate total cycle duration = SUM(rotation_duration)
   *    c. Use the earliest start_time as the epoch (anchor point)
   *    d. elapsed = NOW() - epoch (in minutes)
   *    e. position_in_cycle = elapsed % total_cycle_duration
   *    f. Walk through content list accumulating durations to find which
   *       content "owns" the current position
   * 4. Return the active content item for each subject
   */
  async getActiveContentForTeacher(teacherId, subject = null) {
    // Get teacher info
    const teacher = await ScheduleModel.getTeacherInfo(teacherId);

    // Edge case: invalid/nonexistent teacherId → return empty (NOT 404)
    if (!teacher) {
      return {
        teacher: { id: teacherId, name: 'Unknown' },
        activeContent: [],
      };
    }

    // Step 1: Query all approved, active-window content
    const rows = await ScheduleModel.getActiveContentForTeacher(teacherId, subject);

    // Edge case: no approved content exists
    if (!rows || rows.length === 0) {
      return {
        teacher: { id: teacher.id, name: teacher.name },
        activeContent: [],
      };
    }

    // Step 2: Group by subject
    const subjectGroups = {};
    for (const row of rows) {
      const subjectKey = row.subject.toLowerCase();
      if (!subjectGroups[subjectKey]) {
        subjectGroups[subjectKey] = [];
      }
      subjectGroups[subjectKey].push(row);
    }

    // Step 3: For each subject, compute the active content
    const now = new Date();
    const activeContent = [];

    for (const [subjectKey, items] of Object.entries(subjectGroups)) {
      // Items are already sorted by rotation_order ASC, created_at ASC from the query

      // Single content item → always show it (no rotation needed)
      if (items.length === 1) {
        activeContent.push({
          subject: items[0].subject,
          content: this._formatContentItem(items[0]),
        });
        continue;
      }

      // Calculate total cycle duration (sum of all durations in this subject group)
      const totalCycleDuration = items.reduce((sum, item) => {
        return sum + (item.schedule_duration || item.rotation_duration || 5);
      }, 0);

      if (totalCycleDuration <= 0) {
        // Fallback: show first item if durations are somehow zero
        activeContent.push({
          subject: items[0].subject,
          content: this._formatContentItem(items[0]),
        });
        continue;
      }

      // Use earliest start_time as the epoch (anchor point)
      const epoch = new Date(items[0].start_time);
      const elapsedMs = now.getTime() - epoch.getTime();
      const elapsedMinutes = elapsedMs / (1000 * 60);

      // Position in current cycle (modulo wraps around)
      const positionInCycle = ((elapsedMinutes % totalCycleDuration) + totalCycleDuration) % totalCycleDuration;

      // Walk through items accumulating durations to find the active one
      let accumulated = 0;
      let activeItem = items[0]; // default fallback

      for (const item of items) {
        const itemDuration = item.schedule_duration || item.rotation_duration || 5;
        if (positionInCycle >= accumulated && positionInCycle < accumulated + itemDuration) {
          activeItem = item;
          break;
        }
        accumulated += itemDuration;
      }

      activeContent.push({
        subject: activeItem.subject,
        content: this._formatContentItem(activeItem),
      });
    }

    return {
      teacher: { id: teacher.id, name: teacher.name },
      activeContent,
    };
  },

  /**
   * Format a content item for the public API response.
   * @private
   */
  _formatContentItem(item) {
    return {
      id: item.id,
      title: item.title,
      description: item.description,
      subject: item.subject,
      file_url: item.file_url,
      file_type: item.file_type,
      rotation_duration: item.schedule_duration || item.rotation_duration,
      start_time: item.start_time,
      end_time: item.end_time,
    };
  },
};

module.exports = SchedulingService;
