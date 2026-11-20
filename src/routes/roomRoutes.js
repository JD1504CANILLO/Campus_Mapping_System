const db = require('../db/database');
const { requireRole } = require('../middleware/auth');
const { sendJson } = require('../utils/router');

function registerRoomRoutes(router) {
  // 1. Search / List rooms
  router.get('/api/rooms', async (req, res) => {
    const { location_id, search, room_type, floor_level } = req.query;

    let sql = `
      SELECT r.*, l.location_name, l.building_code, l.latitude, l.longitude
      FROM campus_rooms r
      JOIN campus_locations l ON r.location_id = l.location_id
      WHERE l.is_archived = 0
    `;
    const params = [];

    if (location_id) {
      sql += ' AND r.location_id = ?';
      params.push(Number(location_id));
    }

    if (room_type && room_type !== 'all') {
      sql += ' AND LOWER(r.room_type) = LOWER(?)';
      params.push(room_type);
    }

    if (floor_level) {
      sql += ' AND r.floor_level = ?';
      params.push(Number(floor_level));
    }

    if (search && search.trim()) {
      const term = `%${search.trim().toLowerCase()}%`;
      sql += ` AND (
        LOWER(r.room_name) LIKE ? OR
        LOWER(r.room_number) LIKE ? OR
        LOWER(r.department) LIKE ? OR
        LOWER(r.description) LIKE ?
      )`;
      params.push(term, term, term, term);
    }

    sql += ' ORDER BY l.location_name ASC, r.floor_level ASC, r.room_number ASC';

    const rooms = db.queryAll(sql, params);
    sendJson(res, 200, { success: true, count: rooms.length, rooms });
  });

  // 2. Add Room
  router.post('/api/rooms', async (req, res) => {
    const authUser = requireRole(['admin', 'faculty'])(req, res);
    if (!authUser) return;

    const {
      location_id,
      room_number,
      room_name,
      floor_level = 1,
      room_type = 'Classroom',
      department = '',
      description = '',
      is_accessible = 1
    } = req.body;

    if (!location_id || !room_number || !room_name) {
      return sendJson(res, 400, { success: false, error: 'Location, room number, and room name are required.' });
    }

    const location = db.queryOne('SELECT location_id FROM campus_locations WHERE location_id = ?', [Number(location_id)]);
    if (!location) {
      return sendJson(res, 404, { success: false, error: 'Campus location not found.' });
    }

    const result = db.execute(`
      INSERT INTO campus_rooms (
        location_id, room_number, room_name, floor_level, room_type, department, description, is_accessible
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      Number(location_id),
      room_number.trim(),
      room_name.trim(),
      Number(floor_level) || 1,
      room_type.trim(),
      (department || '').trim(),
      (description || '').trim(),
      is_accessible ? 1 : 0
    ]);

    sendJson(res, 201, {
      success: true,
      message: 'Room added successfully.',
      room_id: Number(result.lastInsertRowid)
    });
  });

  // 3. Update Room
  router.put('/api/rooms/:id', async (req, res) => {
    const authUser = requireRole(['admin', 'faculty'])(req, res);
    if (!authUser) return;

    const roomId = Number(req.params.id);
    const {
      location_id,
      room_number,
      room_name,
      floor_level,
      room_type,
      department,
      description,
      is_accessible
    } = req.body;

    const existing = db.queryOne('SELECT * FROM campus_rooms WHERE room_id = ?', [roomId]);
    if (!existing) {
      return sendJson(res, 404, { success: false, error: 'Room not found.' });
    }

    db.execute(`
      UPDATE campus_rooms
      SET location_id = COALESCE(?, location_id),
          room_number = COALESCE(?, room_number),
          room_name = COALESCE(?, room_name),
          floor_level = COALESCE(?, floor_level),
          room_type = COALESCE(?, room_type),
          department = COALESCE(?, department),
          description = COALESCE(?, description),
          is_accessible = COALESCE(?, is_accessible)
      WHERE room_id = ?
    `, [
      location_id ? Number(location_id) : null,
      room_number ? room_number.trim() : null,
      room_name ? room_name.trim() : null,
      floor_level !== undefined ? Number(floor_level) : null,
      room_type ? room_type.trim() : null,
      department !== undefined ? department.trim() : null,
      description !== undefined ? description.trim() : null,
      is_accessible !== undefined ? (is_accessible ? 1 : 0) : null,
      roomId
    ]);

    sendJson(res, 200, { success: true, message: 'Room updated successfully.' });
  });

  // 4. Delete Room
  router.delete('/api/rooms/:id', async (req, res) => {
    const authUser = requireRole(['admin', 'faculty'])(req, res);
    if (!authUser) return;

    const roomId = Number(req.params.id);
    db.execute('DELETE FROM campus_rooms WHERE room_id = ?', [roomId]);
    sendJson(res, 200, { success: true, message: 'Room removed.' });
  });
}

module.exports = registerRoomRoutes;
