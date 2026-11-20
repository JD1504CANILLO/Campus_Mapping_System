const db = require('../db/database');
const { authenticate } = require('../middleware/auth');
const { sendJson } = require('../utils/router');

function registerHistoryRoutes(router) {
  // 1. Get user navigation history
  router.get('/api/history', async (req, res) => {
    const user = authenticate(req);
    const userId = user ? user.user_id : null;

    let sql = `
      SELECT h.*, l.location_name as destination_name, l.building_code, l.latitude as dest_lat, l.longitude as dest_lng,
             c.category_name, c.color as category_color
      FROM navigation_history h
      JOIN campus_locations l ON h.destination_id = l.location_id
      JOIN location_categories c ON l.category_id = c.category_id
    `;
    const params = [];

    if (userId) {
      sql += ' WHERE h.user_id = ?';
      params.push(userId);
    } else {
      sql += ' WHERE h.user_id IS NULL';
    }

    sql += ' ORDER BY h.visited_at DESC LIMIT 30';

    const history = db.queryAll(sql, params);
    sendJson(res, 200, { success: true, history });
  });

  // 2. Record navigation event
  router.post('/api/history', async (req, res) => {
    const user = authenticate(req);
    const userId = user ? user.user_id : null;

    const {
      destination_id,
      start_name = 'My Location',
      start_lat,
      start_lng,
      distance,
      walking_time
    } = req.body;

    if (!destination_id) {
      return sendJson(res, 400, { success: false, error: 'Destination ID is required.' });
    }

    const result = db.execute(`
      INSERT INTO navigation_history (user_id, destination_id, start_name, start_latitude, start_longitude, distance, walking_time)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      userId,
      Number(destination_id),
      start_name,
      start_lat !== undefined ? parseFloat(start_lat) : null,
      start_lng !== undefined ? parseFloat(start_lng) : null,
      distance !== undefined ? parseFloat(distance) : null,
      walking_time !== undefined ? parseInt(walking_time) : null
    ]);

    sendJson(res, 201, {
      success: true,
      message: 'Navigation recorded.',
      history_id: Number(result.lastInsertRowid)
    });
  });

  // 3. Clear history
  router.delete('/api/history', async (req, res) => {
    const user = authenticate(req);
    if (user) {
      db.execute('DELETE FROM navigation_history WHERE user_id = ?', [user.user_id]);
    } else {
      db.execute('DELETE FROM navigation_history WHERE user_id IS NULL');
    }
    sendJson(res, 200, { success: true, message: 'Navigation history cleared.' });
  });
}

module.exports = registerHistoryRoutes;
