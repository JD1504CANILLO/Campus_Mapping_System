const db = require('../db/database');
const { haversineDistance, calculateWalkingTime, generateTurnInstructions } = require('./geo');

// A* / Dijkstra pathfinding over campus_waypoints and campus_edges
function findCampusRoute(startLat, startLon, endLat, endLon, options = {}) {
  const { requireAccessible = false, startName = 'Current Location', endName = 'Destination' } = options;

  const waypoints = db.queryAll('SELECT * FROM campus_waypoints');
  let edgesSql = 'SELECT * FROM campus_edges';
  if (requireAccessible) {
    edgesSql += ' WHERE is_accessible = 1';
  }
  const edges = db.queryAll(edgesSql);

  if (waypoints.length === 0) {
    // Fallback: direct geodesic path if graph is empty
    const dist = haversineDistance(startLat, startLon, endLat, endLon);
    const coords = [[startLat, startLon], [endLat, endLon]];
    return {
      coordinates: coords,
      distance: dist,
      estimated_time: calculateWalkingTime(dist),
      instructions: generateTurnInstructions(coords, startName, endName),
      isDirect: true
    };
  }

  // Find closest waypoint to start and end
  let closestStartWp = null;
  let minStartDist = Infinity;
  let closestEndWp = null;
  let minEndDist = Infinity;

  for (const wp of waypoints) {
    const dStart = haversineDistance(startLat, startLon, wp.latitude, wp.longitude);
    if (dStart < minStartDist) {
      minStartDist = dStart;
      closestStartWp = wp;
    }
    const dEnd = haversineDistance(endLat, endLon, wp.latitude, wp.longitude);
    if (dEnd < minEndDist) {
      minEndDist = dEnd;
      closestEndWp = wp;
    }
  }

  // Build adjacency graph (bidirectional walkways)
  const adj = new Map();
  for (const wp of waypoints) {
    adj.set(wp.waypoint_id, []);
  }

  for (const edge of edges) {
    if (adj.has(edge.from_waypoint_id) && adj.has(edge.to_waypoint_id)) {
      adj.get(edge.from_waypoint_id).push({
        to: edge.to_waypoint_id,
        weight: edge.distance,
        description: edge.path_description
      });
      // Bi-directional pedestrian paths
      adj.get(edge.to_waypoint_id).push({
        to: edge.from_waypoint_id,
        weight: edge.distance,
        description: edge.path_description
      });
    }
  }

  // Dijkstra / Priority Queue for shortest path
  const distances = new Map();
  const previous = new Map();
  const visited = new Set();

  for (const wp of waypoints) {
    distances.set(wp.waypoint_id, Infinity);
  }

  const startId = closestStartWp.waypoint_id;
  const endId = closestEndWp.waypoint_id;
  distances.set(startId, 0);

  const unvisited = new Set(waypoints.map(w => w.waypoint_id));

  while (unvisited.size > 0) {
    // Extract node with smallest distance
    let currentId = null;
    let shortest = Infinity;
    for (const id of unvisited) {
      const d = distances.get(id);
      if (d < shortest) {
        shortest = d;
        currentId = id;
      }
    }

    if (currentId === null || shortest === Infinity || currentId === endId) {
      break;
    }

    unvisited.delete(currentId);
    visited.add(currentId);

    const neighbors = adj.get(currentId) || [];
    for (const edge of neighbors) {
      if (visited.has(edge.to)) continue;
      const alt = distances.get(currentId) + edge.weight;
      if (alt < distances.get(edge.to)) {
        distances.set(edge.to, alt);
        previous.set(edge.to, { from: currentId, description: edge.description });
      }
    }
  }

  // Reconstruct path
  const pathWaypoints = [];
  let curr = endId;
  if (previous.has(curr) || curr === startId) {
    while (curr) {
      const wp = waypoints.find(w => w.waypoint_id === curr);
      if (wp) pathWaypoints.unshift(wp);
      const prevInfo = previous.get(curr);
      curr = prevInfo ? prevInfo.from : null;
    }
  }

  // Assemble full coordinates list: start -> closestStartWp -> intermediate waypoints -> closestEndWp -> end
  const pathCoords = [];
  pathCoords.push([startLat, startLon]);

  for (const wp of pathWaypoints) {
    const lastCoord = pathCoords[pathCoords.length - 1];
    // avoid duplicates if exact same coordinates
    if (Math.abs(lastCoord[0] - wp.latitude) > 0.00001 || Math.abs(lastCoord[1] - wp.longitude) > 0.00001) {
      pathCoords.push([wp.latitude, wp.longitude]);
    }
  }

  const lastCoord = pathCoords[pathCoords.length - 1];
  if (Math.abs(lastCoord[0] - endLat) > 0.00001 || Math.abs(lastCoord[1] - endLon) > 0.00001) {
    pathCoords.push([endLat, endLon]);
  }

  // Calculate total path distance
  let totalDist = 0;
  for (let i = 0; i < pathCoords.length - 1; i++) {
    totalDist += haversineDistance(
      pathCoords[i][0], pathCoords[i][1],
      pathCoords[i + 1][0], pathCoords[i + 1][1]
    );
  }
  totalDist = Math.round(totalDist * 10) / 10;

  const instructions = generateTurnInstructions(pathCoords, startName, endName);

  return {
    coordinates: pathCoords,
    distance: totalDist,
    estimated_time: calculateWalkingTime(totalDist),
    instructions,
    viaWaypoints: pathWaypoints.map(w => w.name),
    accessible: requireAccessible
  };
}

module.exports = {
  findCampusRoute
};
