const path = require('node:path');

module.exports = {
  PORT: process.env.PORT || 3000,
  HOST: process.env.HOST || '127.0.0.1',
  JWT_SECRET: process.env.JWT_SECRET || 'cvsu-silang-secure-jwt-token-key-2026',
  DB_PATH: path.join(__dirname, '..', 'data', 'campus_navigation.db'),
  DEFAULT_CAMPUS: {
    NAME: 'Cavite State University - Silang Campus',
    ADDRESS: 'CvSU Avenue, Brgy. Biga I, Silang, Cavite 4118, Philippines',
    LATITUDE: 14.2411604,
    LONGITUDE: 120.9790092,
    DEFAULT_ZOOM: 18,
    MIN_ZOOM: 16,
    MAX_ZOOM: 21,
    WALKING_SPEED_MPS: 1.3 // meters per second (~4.7 km/h)
  }
};
