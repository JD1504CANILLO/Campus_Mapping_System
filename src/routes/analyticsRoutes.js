const db = require('../db/database');
const { requireRole } = require('../middleware/auth');
const { sendJson } = require('../utils/router');

function registerAnalyticsRoutes(router) {
  router.get('/api/analytics/dashboard', async (req, res) => {
    // Authenticate admin or faculty
    const user = requireRole(['admin', 'faculty'])(req, res);
    if (!user) return;

    // Total buildings
    const totalLocations = db.queryOne('SELECT COUNT(*) as count FROM campus_locations WHERE is_archived = 0').count;
    const archivedLocations = db.queryOne('SELECT COUNT(*) as count FROM campus_locations WHERE is_archived = 1').count;

    // Total rooms
    const totalRooms = db.queryOne('SELECT COUNT(*) as count FROM campus_rooms').count;

    // Rooms by type
    const roomsByType = db.queryAll(`
      SELECT room_type, COUNT(*) as count 
      FROM campus_rooms 
      GROUP BY room_type 
      ORDER BY count DESC
    `);

    // Total users & by role
    const totalUsers = db.queryOne('SELECT COUNT(*) as count FROM users').count;
    const usersByRole = db.queryAll(`
      SELECT role, COUNT(*) as count 
      FROM users 
      GROUP BY role 
      ORDER BY count DESC
    `);

    // Total feedback & pending
    const totalFeedback = db.queryOne('SELECT COUNT(*) as count FROM feedback').count;
    const pendingFeedback = db.queryOne("SELECT COUNT(*) as count FROM feedback WHERE status = 'pending'").count;
    const resolvedFeedback = db.queryOne("SELECT COUNT(*) as count FROM feedback WHERE status = 'resolved'").count;

    // Navigation events
    const totalTrips = db.queryOne('SELECT COUNT(*) as count FROM navigation_history').count;

    // Most visited destinations
    const topDestinations = db.queryAll(`
      SELECT l.location_id, l.location_name, l.building_code, c.category_name, COUNT(h.history_id) as visit_count
      FROM navigation_history h
      JOIN campus_locations l ON h.destination_id = l.location_id
      JOIN location_categories c ON l.category_id = c.category_id
      GROUP BY l.location_id
      ORDER BY visit_count DESC
      LIMIT 5
    `);

    // Accessibility percentage
    const accessibleLocations = db.queryOne('SELECT COUNT(*) as count FROM campus_locations WHERE is_archived = 0 AND is_accessible = 1').count;
    const accessibilityRate = totalLocations > 0 ? Math.round((accessibleLocations / totalLocations) * 100) : 100;

    // Total routes in database
    const totalRoutes = db.queryOne('SELECT COUNT(*) as count FROM routes').count;

    sendJson(res, 200, {
      success: true,
      stats: {
        totalLocations,
        archivedLocations,
        totalRooms,
        totalUsers,
        totalTrips,
        totalRoutes,
        totalFeedback,
        pendingFeedback,
        resolvedFeedback,
        accessibilityRate,
        roomsByType,
        usersByRole,
        topDestinations
      }
    });
  });
}

module.exports = registerAnalyticsRoutes;
