const db = require('../db/database');
const { findCampusRoute } = require('../utils/pathfinder');
const { haversineDistance, calculateWalkingTime } = require('../utils/geo');
const { requireRole } = require('../middleware/auth');
const { sendJson } = require('../utils/router');

function registerRouteRoutes(router) {
  // 1. Calculate dynamic navigation route
  router.post('/api/routes/calculate', async (req, res) => {
    let {
      start_location_id,
      end_location_id,
      start_lat,
      start_lng,
      end_lat,
      end_lng,
      start_name,
      end_name,
      accessible = false
    } = req.body;

    let startCoord = null;
    let endCoord = null;

    // Resolve start coordinate
    if (start_location_id) {
      const loc = db.queryOne('SELECT location_name, latitude, longitude FROM campus_locations WHERE location_id = ?', [Number(start_location_id)]);
      if (loc) {
        startCoord = [loc.latitude, loc.longitude];
        if (!start_name) start_name = loc.location_name;
      }
    } else if (start_lat !== undefined && start_lng !== undefined) {
      startCoord = [parseFloat(start_lat), parseFloat(start_lng)];
      if (!start_name) start_name = 'My Location';
    }

    // Resolve end coordinate
    if (end_location_id) {
      const loc = db.queryOne('SELECT location_name, latitude, longitude FROM campus_locations WHERE location_id = ?', [Number(end_location_id)]);
      if (loc) {
        endCoord = [loc.latitude, loc.longitude];
        if (!end_name) end_name = loc.location_name;
      }
    } else if (end_lat !== undefined && end_lng !== undefined) {
      endCoord = [parseFloat(end_lat), parseFloat(end_lng)];
      if (!end_name) end_name = 'Selected Destination';
    }

    if (!startCoord || !endCoord) {
      return sendJson(res, 400, {
        success: false,
        error: 'Both start and destination locations or coordinates must be provided.'
      });
    }

    // Check if predefined route exists in routes table
    if (start_location_id && end_location_id) {
      const predefined = db.queryOne(
        'SELECT * FROM routes WHERE start_location_id = ? AND end_location_id = ?',
        [Number(start_location_id), Number(end_location_id)]
      );
      if (predefined) {
        try {
          return sendJson(res, 200, {
            success: true,
            route: {
              route_id: predefined.route_id,
              start_name,
              end_name,
              distance: predefined.distance,
              estimated_time: predefined.estimated_time,
              instructions: JSON.parse(predefined.instructions),
              coordinates: JSON.parse(predefined.path_coordinates),
              is_accessible: predefined.is_accessible === 1,
              source: 'curated'
            }
          });
        } catch {}
      }
    }

    // Calculate route using campus graph pathfinder
    const result = findCampusRoute(
      startCoord[0], startCoord[1],
      endCoord[0], endCoord[1],
      {
        requireAccessible: Boolean(accessible),
        startName: start_name,
        endName: end_name
      }
    );

    sendJson(res, 200, {
      success: true,
      route: {
        start_name,
        end_name,
        distance: result.distance,
        estimated_time: result.estimated_time,
        instructions: result.instructions,
        coordinates: result.coordinates,
        viaWaypoints: result.viaWaypoints || [],
        is_accessible: result.accessible,
        source: 'graph_pathfinder'
      }
    });
  });

  // 2. List saved curated routes
  router.get('/api/routes', async (req, res) => {
    const routes = db.queryAll(`
      SELECT r.*, 
             s.location_name as start_location_name, s.building_code as start_code,
             e.location_name as end_location_name, e.building_code as end_code
      FROM routes r
      JOIN campus_locations s ON r.start_location_id = s.location_id
      JOIN campus_locations e ON r.end_location_id = e.location_id
      ORDER BY r.route_id DESC
    `);

    // Parse JSON fields
    const parsedRoutes = routes.map(r => {
      try {
        return {
          ...r,
          instructions: JSON.parse(r.instructions),
          path_coordinates: JSON.parse(r.path_coordinates)
        };
      } catch {
        return r;
      }
    });

    sendJson(res, 200, { success: true, routes: parsedRoutes });
  });

  // 3. Admin: Create curated route
  router.post('/api/routes', async (req, res) => {
    const admin = requireRole(['admin'])(req, res);
    if (!admin) return;

    const {
      start_location_id,
      end_location_id,
      distance,
      estimated_time,
      instructions,
      path_coordinates,
      is_accessible = 1
    } = req.body;

    if (!start_location_id || !end_location_id || !path_coordinates) {
      return sendJson(res, 400, { success: false, error: 'Start location, end location, and path coordinates are required.' });
    }

    const instrStr = Array.isArray(instructions) ? JSON.stringify(instructions) : JSON.stringify([instructions || 'Follow path.']);
    const coordsStr = typeof path_coordinates === 'string' ? path_coordinates : JSON.stringify(path_coordinates);

    const result = db.execute(`
      INSERT INTO routes (
        start_location_id, end_location_id, distance, estimated_time, instructions, path_coordinates, is_accessible
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      Number(start_location_id),
      Number(end_location_id),
      parseFloat(distance) || 0,
      parseInt(estimated_time) || 1,
      instrStr,
      coordsStr,
      is_accessible ? 1 : 0
    ]);

    sendJson(res, 201, {
      success: true,
      message: 'Campus route saved successfully.',
      route_id: Number(result.lastInsertRowid)
    });
  });

  // 4. Admin: Delete curated route
  router.delete('/api/routes/:id', async (req, res) => {
    const admin = requireRole(['admin'])(req, res);
    if (!admin) return;

    const routeId = Number(req.params.id);
    db.execute('DELETE FROM routes WHERE route_id = ?', [routeId]);
    sendJson(res, 200, { success: true, message: 'Route deleted.' });
  });

  // 5. Campus Waypoints & Graph data
  router.get('/api/waypoints', async (req, res) => {
    const waypoints = db.queryAll('SELECT * FROM campus_waypoints ORDER BY waypoint_id ASC');
    const edges = db.queryAll('SELECT * FROM campus_edges ORDER BY edge_id ASC');
    sendJson(res, 200, { success: true, waypoints, edges });
  });
}

module.exports = registerRouteRoutes;
