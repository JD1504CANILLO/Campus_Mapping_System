const config = require('../config');

// Calculate Haversine distance in meters between two lat/lng coordinates
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth radius in meters
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10; // Rounded to 1 decimal
}

function toRad(degrees) {
  return degrees * (Math.PI / 180);
}

function toDeg(radians) {
  return radians * (180 / Math.PI);
}

// Calculate compass bearing from point 1 to point 2 (0 - 360 deg)
function calculateBearing(lat1, lon1, lat2, lon2) {
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δλ = toRad(lon2 - lon1);

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const θ = Math.atan2(y, x);
  return (toDeg(θ) + 360) % 360;
}

// Convert degrees to human cardinal direction
function bearingToCardinal(bearing) {
  const directions = [
    'North', 'North-East', 'East', 'South-East',
    'South', 'South-West', 'West', 'North-West'
  ];
  const index = Math.round(bearing / 45) % 8;
  return directions[index];
}

// Calculate estimated walking time in minutes
function calculateWalkingTime(distanceMeters, speedMps = config.DEFAULT_CAMPUS.WALKING_SPEED_MPS) {
  const seconds = distanceMeters / speedMps;
  const minutes = Math.ceil(seconds / 60);
  return Math.max(1, minutes);
}

// Calculate total distance for a polyline
function calculatePolylineDistance(coordinates) {
  if (!coordinates || coordinates.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < coordinates.length - 1; i++) {
    total += haversineDistance(
      coordinates[i][0], coordinates[i][1],
      coordinates[i + 1][0], coordinates[i + 1][1]
    );
  }
  return Math.round(total * 10) / 10;
}

// Generate human-friendly turn-by-turn instructions
function generateTurnInstructions(coordinates, startName, endName) {
  if (!coordinates || coordinates.length < 2) {
    return [`Proceed from ${startName} to ${endName}.`];
  }

  const instructions = [];
  const startBearing = calculateBearing(
    coordinates[0][0], coordinates[0][1],
    coordinates[1][0], coordinates[1][1]
  );
  instructions.push(`Depart from ${startName} heading ${bearingToCardinal(startBearing)}.`);

  for (let i = 1; i < coordinates.length - 1; i++) {
    const prev = coordinates[i - 1];
    const curr = coordinates[i];
    const next = coordinates[i + 1];

    const segDist = Math.round(haversineDistance(prev[0], prev[1], curr[0], curr[1]));
    const b1 = calculateBearing(prev[0], prev[1], curr[0], curr[1]);
    const b2 = calculateBearing(curr[0], curr[1], next[0], next[1]);

    let diff = (b2 - b1 + 360) % 360;
    let turnAction = 'Continue straight';
    if (diff > 30 && diff < 150) turnAction = 'Turn right';
    else if (diff >= 150 && diff < 210) turnAction = 'Turn around / reverse path';
    else if (diff >= 210 && diff < 330) turnAction = 'Turn left';

    if (turnAction !== 'Continue straight' || segDist > 40) {
      instructions.push(`After ${segDist}m, ${turnAction.toLowerCase()} along the campus walkway.`);
    }
  }

  const lastDist = Math.round(haversineDistance(
    coordinates[coordinates.length - 2][0], coordinates[coordinates.length - 2][1],
    coordinates[coordinates.length - 1][0], coordinates[coordinates.length - 1][1]
  ));
  instructions.push(`Walk ${lastDist}m and arrive at ${endName}.`);

  return instructions;
}

module.exports = {
  haversineDistance,
  calculateBearing,
  bearingToCardinal,
  calculateWalkingTime,
  calculatePolylineDistance,
  generateTurnInstructions
};
