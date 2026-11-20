const http = require('node:http');
const path = require('node:path');
const config = require('./src/config');
const { Router } = require('./src/utils/router');
const seedDatabase = require('./src/db/seed');

// Initialize database schema and ensure seed data exists
seedDatabase();

const router = new Router();
const publicDir = path.join(__dirname, 'public');

// Register all modular API routes
require('./src/routes/authRoutes')(router);
require('./src/routes/locationRoutes')(router);
require('./src/routes/roomRoutes')(router);
require('./src/routes/routeRoutes')(router);
require('./src/routes/feedbackRoutes')(router);
require('./src/routes/historyRoutes')(router);
require('./src/routes/analyticsRoutes')(router);

// Health check endpoint
router.get('/api/health', (req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    status: 'online',
    timestamp: new Date().toISOString(),
    system: 'CvSU Silang Campus Navigation & Information System',
    version: '2.0.0'
  }));
});

// Create HTTP server
const server = http.createServer((req, res) => {
  router.handle(req, res, publicDir);
});

if (require.main === module) {
  server.listen(config.PORT, config.HOST, () => {
    console.log(`================================================================`);
    console.log(`  CAVITE STATE UNIVERSITY - SILANG CAMPUS`);
    console.log(`  Smart Campus Navigation & Information System`);
    console.log(`  Server running at: http://${config.HOST}:${config.PORT}`);
    console.log(`================================================================`);
  });
}

module.exports = { server, router };
