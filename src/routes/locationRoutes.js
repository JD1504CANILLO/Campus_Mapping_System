const db = require('../db/database');
const { requireRole, requireAuth } = require('../middleware/auth');
const { sendJson } = require('../utils/router');

function registerLocationRoutes(router) {
  // 1. Get all categories
  router.get('/api/categories', async (req, res) => {
    const categories = db.queryAll('SELECT * FROM location_categories ORDER BY display_order ASC, category_name ASC');
    sendJson(res, 200, { success: true, categories });
  });

  // 2. Admin: Add category
  router.post('/api/categories', async (req, res) => {
    const admin = requireRole(['admin'])(req, res);
    if (!admin) return;

    const { category_name, icon = 'map-pin', color = '#166534', description = '', display_order = 0 } = req.body;
    if (!category_name) {
      return sendJson(res, 400, { success: false, error: 'Category name is required.' });
    }

    try {
      const result = db.execute(
        'INSERT INTO location_categories (category_name, icon, color, description, display_order) VALUES (?, ?, ?, ?, ?)',
        [category_name.trim(), icon.trim(), color.trim(), description.trim(), Number(display_order)]
      );
      sendJson(res, 201, { success: true, message: 'Category added.', category_id: Number(result.lastInsertRowid) });
    } catch (err) {
      sendJson(res, 409, { success: false, error: 'Category name already exists.' });
    }
  });

  // 3. Admin: Update category
  router.put('/api/categories/:id', async (req, res) => {
    const admin = requireRole(['admin'])(req, res);
    if (!admin) return;

    const categoryId = Number(req.params.id);
    const { category_name, icon, color, description, display_order } = req.body;

    db.execute(
      `UPDATE location_categories 
       SET category_name = COALESCE(?, category_name),
           icon = COALESCE(?, icon),
           color = COALESCE(?, color),
           description = COALESCE(?, description),
           display_order = COALESCE(?, display_order)
       WHERE category_id = ?`,
      [category_name, icon, color, description, display_order, categoryId]
    );
    sendJson(res, 200, { success: true, message: 'Category updated.' });
  });

  // 4. Admin: Delete category
  router.delete('/api/categories/:id', async (req, res) => {
    const admin = requireRole(['admin'])(req, res);
    if (!admin) return;

    const categoryId = Number(req.params.id);
    const inUse = db.queryOne('SELECT COUNT(*) as cnt FROM campus_locations WHERE category_id = ?', [categoryId]);
    if (inUse && inUse.cnt > 0) {
      return sendJson(res, 400, { success: false, error: `Cannot delete category: ${inUse.cnt} locations are assigned to it.` });
    }

    db.execute('DELETE FROM location_categories WHERE category_id = ?', [categoryId]);
    sendJson(res, 200, { success: true, message: 'Category deleted.' });
  });

  // 5. Get all campus locations (with filtering, search, category)
  router.get('/api/locations', async (req, res) => {
    const { category, search, include_archived } = req.query;

    let sql = `
      SELECT l.*, c.category_name, c.icon as category_icon, c.color as category_color,
             (SELECT COUNT(*) FROM campus_rooms r WHERE r.location_id = l.location_id) as room_count,
             (SELECT image_url FROM building_images bi WHERE bi.location_id = l.location_id AND bi.is_primary = 1 LIMIT 1) as primary_image
      FROM campus_locations l
      JOIN location_categories c ON l.category_id = c.category_id
      WHERE 1=1
    `;
    const params = [];

    if (!include_archived || include_archived === 'false') {
      sql += ' AND l.is_archived = 0';
    }

    if (category && category !== 'all') {
      sql += ' AND (l.category_id = ? OR LOWER(c.category_name) = LOWER(?))';
      params.push(category, category);
    }

    if (search && search.trim()) {
      const term = `%${search.trim().toLowerCase()}%`;
      sql += ` AND (
        LOWER(l.location_name) LIKE ? OR 
        LOWER(l.building_code) LIKE ? OR 
        LOWER(l.description) LIKE ? OR
        EXISTS (SELECT 1 FROM campus_rooms r WHERE r.location_id = l.location_id AND (LOWER(r.room_name) LIKE ? OR LOWER(r.room_number) LIKE ?))
      )`;
      params.push(term, term, term, term, term);
    }

    sql += ' ORDER BY l.location_name ASC';

    const locations = db.queryAll(sql, params);
    sendJson(res, 200, { success: true, count: locations.length, locations });
  });

  // 6. Get single location details (including rooms, images, feedback count)
  router.get('/api/locations/:id', async (req, res) => {
    const locationId = Number(req.params.id);

    const location = db.queryOne(`
      SELECT l.*, c.category_name, c.icon as category_icon, c.color as category_color
      FROM campus_locations l
      JOIN location_categories c ON l.category_id = c.category_id
      WHERE l.location_id = ?
    `, [locationId]);

    if (!location) {
      return sendJson(res, 404, { success: false, error: 'Campus location not found.' });
    }

    // Load rooms
    const rooms = db.queryAll(
      'SELECT * FROM campus_rooms WHERE location_id = ? ORDER BY floor_level ASC, room_number ASC',
      [locationId]
    );

    // Load images
    const images = db.queryAll(
      'SELECT * FROM building_images WHERE location_id = ? ORDER BY is_primary DESC, image_id ASC',
      [locationId]
    );

    // Load recent approved feedback
    const feedbackList = db.queryAll(`
      SELECT f.feedback_id, f.subject, f.message, f.rating, f.admin_response, f.created_at,
             COALESCE(u.full_name, f.user_name, 'Campus Visitor') as author_name
      FROM feedback f
      LEFT JOIN users u ON f.user_id = u.user_id
      WHERE f.location_id = ? AND f.status != 'archived'
      ORDER BY f.created_at DESC LIMIT 5
    `, [locationId]);

    sendJson(res, 200, {
      success: true,
      location: {
        ...location,
        rooms,
        images,
        feedback: feedbackList
      }
    });
  });

  // 7. Admin: Create new location
  router.post('/api/locations', async (req, res) => {
    const admin = requireRole(['admin', 'faculty'])(req, res);
    if (!admin) return;

    const {
      category_id,
      location_name,
      building_code,
      description,
      latitude,
      longitude,
      floor_count = 1,
      operating_hours = '8:00 AM - 5:00 PM (Mon-Fri)',
      contact_info = '',
      contact_email = '',
      is_accessible = 1,
      image_url = ''
    } = req.body;

    if (!location_name || !latitude || !longitude || !category_id) {
      return sendJson(res, 400, {
        success: false,
        error: 'Location name, category, latitude, and longitude are required.'
      });
    }

    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);
    if (isNaN(lat) || isNaN(lon)) {
      return sendJson(res, 400, { success: false, error: 'Latitude and Longitude must be valid numbers.' });
    }

    const result = db.execute(`
      INSERT INTO campus_locations (
        category_id, location_name, building_code, description, latitude, longitude,
        floor_count, operating_hours, contact_info, contact_email, is_accessible
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      Number(category_id),
      location_name.trim(),
      (building_code || location_name.substring(0, 4).toUpperCase()).trim(),
      (description || '').trim(),
      lat,
      lon,
      Math.max(1, parseInt(floor_count) || 1),
      (operating_hours || '').trim(),
      (contact_info || '').trim(),
      (contact_email || '').trim(),
      is_accessible ? 1 : 0
    ]);

    const newLocationId = Number(result.lastInsertRowid);

    // Save image if provided
    if (image_url && image_url.trim()) {
      db.execute(
        'INSERT INTO building_images (location_id, image_url, caption, is_primary) VALUES (?, ?, ?, 1)',
        [newLocationId, image_url.trim(), `${location_name} Main View`]
      );
    }

    // Also automatically register a waypoint for this location so it's instantly navigable!
    db.execute(
      'INSERT INTO campus_waypoints (name, latitude, longitude, waypoint_type, location_id) VALUES (?, ?, ?, ?, ?)',
      [`${location_name} Entrance`, lat, lon, 'building_entrance', newLocationId]
    );

    sendJson(res, 201, {
      success: true,
      message: 'Campus location added successfully.',
      location_id: newLocationId
    });
  });

  // 8. Admin: Update location
  router.put('/api/locations/:id', async (req, res) => {
    const admin = requireRole(['admin', 'faculty'])(req, res);
    if (!admin) return;

    const locationId = Number(req.params.id);
    const {
      category_id,
      location_name,
      building_code,
      description,
      latitude,
      longitude,
      floor_count,
      operating_hours,
      contact_info,
      contact_email,
      is_accessible,
      is_archived
    } = req.body;

    const existing = db.queryOne('SELECT * FROM campus_locations WHERE location_id = ?', [locationId]);
    if (!existing) {
      return sendJson(res, 404, { success: false, error: 'Location not found.' });
    }

    db.execute(`
      UPDATE campus_locations
      SET category_id = COALESCE(?, category_id),
          location_name = COALESCE(?, location_name),
          building_code = COALESCE(?, building_code),
          description = COALESCE(?, description),
          latitude = COALESCE(?, latitude),
          longitude = COALESCE(?, longitude),
          floor_count = COALESCE(?, floor_count),
          operating_hours = COALESCE(?, operating_hours),
          contact_info = COALESCE(?, contact_info),
          contact_email = COALESCE(?, contact_email),
          is_accessible = COALESCE(?, is_accessible),
          is_archived = COALESCE(?, is_archived),
          updated_at = CURRENT_TIMESTAMP
      WHERE location_id = ?
    `, [
      category_id ? Number(category_id) : null,
      location_name ? location_name.trim() : null,
      building_code ? building_code.trim() : null,
      description !== undefined ? description.trim() : null,
      latitude !== undefined ? parseFloat(latitude) : null,
      longitude !== undefined ? parseFloat(longitude) : null,
      floor_count !== undefined ? parseInt(floor_count) : null,
      operating_hours !== undefined ? operating_hours.trim() : null,
      contact_info !== undefined ? contact_info.trim() : null,
      contact_email !== undefined ? contact_email.trim() : null,
      is_accessible !== undefined ? (is_accessible ? 1 : 0) : null,
      is_archived !== undefined ? (is_archived ? 1 : 0) : null,
      locationId
    ]);

    // Update waypoint coordinates if changed
    if (latitude !== undefined && longitude !== undefined) {
      db.execute(
        'UPDATE campus_waypoints SET latitude = ?, longitude = ? WHERE location_id = ?',
        [parseFloat(latitude), parseFloat(longitude), locationId]
      );
    }

    sendJson(res, 200, { success: true, message: 'Campus location updated successfully.' });
  });

  // 9. Admin: Delete or Archive location
  router.delete('/api/locations/:id', async (req, res) => {
    const admin = requireRole(['admin'])(req, res);
    if (!admin) return;

    const locationId = Number(req.params.id);
    const { hard_delete } = req.query;

    if (hard_delete === 'true') {
      db.execute('DELETE FROM campus_locations WHERE location_id = ?', [locationId]);
      sendJson(res, 200, { success: true, message: 'Campus location permanently deleted.' });
    } else {
      // Soft-delete / archive
      db.execute('UPDATE campus_locations SET is_archived = 1, updated_at = CURRENT_TIMESTAMP WHERE location_id = ?', [locationId]);
      sendJson(res, 200, { success: true, message: 'Campus location archived.' });
    }
  });

  // 10. Admin: Add building image
  router.post('/api/locations/:id/images', async (req, res) => {
    const admin = requireRole(['admin', 'faculty'])(req, res);
    if (!admin) return;

    const locationId = Number(req.params.id);
    const { image_url, caption = '', is_primary = 0 } = req.body;

    if (!image_url) {
      return sendJson(res, 400, { success: false, error: 'Image URL or data is required.' });
    }

    if (is_primary) {
      db.execute('UPDATE building_images SET is_primary = 0 WHERE location_id = ?', [locationId]);
    }

    const result = db.execute(
      'INSERT INTO building_images (location_id, image_url, caption, is_primary) VALUES (?, ?, ?, ?)',
      [locationId, image_url.trim(), caption.trim(), is_primary ? 1 : 0]
    );

    sendJson(res, 201, { success: true, message: 'Image added.', image_id: Number(result.lastInsertRowid) });
  });

  // 11. Admin: Delete image
  router.delete('/api/locations/images/:imageId', async (req, res) => {
    const admin = requireRole(['admin', 'faculty'])(req, res);
    if (!admin) return;

    const imageId = Number(req.params.imageId);
    db.execute('DELETE FROM building_images WHERE image_id = ?', [imageId]);
    sendJson(res, 200, { success: true, message: 'Image deleted.' });
  });
}

module.exports = registerLocationRoutes;
