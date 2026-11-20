const assert = require('node:assert');
const { Readable } = require('node:stream');
const { EventEmitter } = require('node:events');
const { router } = require('./server');

const path = require('node:path');
const publicDir = path.join(__dirname, 'public');

let authTokenAdmin = '';
let authTokenStudent = '';

// In-process mock HTTP request dispatcher (works 100% in sandbox without network sockets)
function request(method, reqPath, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : '';
    
    // Create mock request
    const req = new Readable({
      read() {
        if (payload) {
          this.push(payload);
        }
        this.push(null);
      }
    });

    req.method = method.toUpperCase();
    req.url = reqPath;
    req.headers = {
      'content-type': 'application/json',
      host: 'localhost',
      ...Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]))
    };

    // Create mock response
    class MockResponse extends EventEmitter {
      constructor() {
        super();
        this.statusCode = 200;
        this.headers = {};
        this.body = '';
      }

      setHeader(name, value) {
        this.headers[name.toLowerCase()] = value;
      }

      writeHead(statusCode, headers = {}) {
        this.statusCode = statusCode;
        Object.entries(headers).forEach(([k, v]) => {
          this.headers[k.toLowerCase()] = v;
        });
      }

      write(chunk) {
        this.body += chunk ? chunk.toString() : '';
        return true;
      }

      end(chunk) {
        if (chunk) {
          this.body += chunk.toString();
        }
        this.emit('finish');
        let parsed;
        try {
          parsed = JSON.parse(this.body);
        } catch {
          parsed = this.body;
        }
        resolve({
          status: this.statusCode,
          headers: this.headers,
          data: parsed
        });
      }
    }

    const res = new MockResponse();

    router.handle(req, res, publicDir).catch(reject);
  });
}

async function runTests() {
  console.log('\n=============================================================');
  console.log('--- STARTING CVSU SILANG CAMPUS SYSTEM IN-PROCESS TEST SUITE ---');
  console.log('=============================================================\n');

  // 1. Health check
  console.log('Test 1: Health check endpoint');
  const health = await request('GET', '/api/health');
  assert.strictEqual(health.status, 200);
  assert.strictEqual(health.data.status, 'online');
  console.log('✓ Health check passed');

  // 2. Authentication - Admin Login
  console.log('\nTest 2: Admin Login');
  const adminLogin = await request('POST', '/api/auth/login', {
    email: 'admin@cvsu.edu.ph',
    password: 'Admin@1234'
  });
  assert.strictEqual(adminLogin.status, 200);
  assert.strictEqual(adminLogin.data.success, true);
  assert.strictEqual(adminLogin.data.user.role, 'admin');
  authTokenAdmin = adminLogin.data.token;
  console.log('✓ Admin login succeeded, token acquired');

  // 3. Authentication - Student Login
  console.log('\nTest 3: Student Login');
  const studentLogin = await request('POST', '/api/auth/login', {
    email: 'student@cvsu.edu.ph',
    password: 'Student@1234'
  });
  assert.strictEqual(studentLogin.status, 200);
  assert.strictEqual(studentLogin.data.user.role, 'student');
  authTokenStudent = studentLogin.data.token;
  console.log('✓ Student login succeeded');

  // 4. Role Authorization: Student trying to access Admin users list
  console.log('\nTest 4: Role-based Authorization check');
  const forbidden = await request('GET', '/api/auth/users', null, {
    Authorization: `Bearer ${authTokenStudent}`
  });
  assert.strictEqual(forbidden.status, 403);
  console.log('✓ Access correctly forbidden (403) for non-admin');

  const allowed = await request('GET', '/api/auth/users', null, {
    Authorization: `Bearer ${authTokenAdmin}`
  });
  assert.strictEqual(allowed.status, 200);
  assert.ok(Array.isArray(allowed.data.users));
  console.log(`✓ Admin successfully retrieved user list (${allowed.data.users.length} users)`);

  // 5. Locations - Retrieve all locations
  console.log('\nTest 5: Retrieve Campus Locations');
  const locs = await request('GET', '/api/locations');
  assert.strictEqual(locs.status, 200);
  assert.ok(locs.data.locations.length >= 10);
  const itBuilding = locs.data.locations.find(l => l.building_code === 'ACAD-03');
  assert.ok(itBuilding, 'Academic Building 3 found');
  console.log(`✓ Retrieved ${locs.data.locations.length} campus locations, found IT Building`);

  // 6. Search location by keyword
  console.log('\nTest 6: Search Locations');
  const searchRes = await request('GET', '/api/locations?search=Library');
  assert.strictEqual(searchRes.status, 200);
  assert.ok(searchRes.data.locations.some(l => l.location_name.includes('Library')));
  console.log('✓ Search for "Library" returned matching records');

  // 7. Single Location Details with rooms and images
  console.log('\nTest 7: Location Details with attached rooms');
  const singleLoc = await request('GET', `/api/locations/${itBuilding.location_id}`);
  assert.strictEqual(singleLoc.status, 200);
  assert.strictEqual(singleLoc.data.location.building_code, 'ACAD-03');
  assert.ok(singleLoc.data.location.rooms.length > 0);
  console.log(`✓ Location details loaded with ${singleLoc.data.location.rooms.length} rooms`);

  // 8. Navigation Route calculation using campus graph pathfinder
  console.log('\nTest 8: Campus Graph Navigation Pathfinding (Main Gate to Academic 3)');
  const gateLoc = locs.data.locations.find(l => l.building_code === 'GATE-01');
  const routeRes = await request('POST', '/api/routes/calculate', {
    start_location_id: gateLoc.location_id,
    end_location_id: itBuilding.location_id
  });
  assert.strictEqual(routeRes.status, 200);
  assert.ok(routeRes.data.route.coordinates.length >= 3);
  assert.ok(routeRes.data.route.distance > 0);
  assert.ok(routeRes.data.route.instructions.length > 0);
  console.log(`✓ Route generated: ${routeRes.data.route.distance}m, ${routeRes.data.route.estimated_time} min walking, ${routeRes.data.route.instructions.length} turn steps`);

  // 9. Feedback submission & status updating
  console.log('\nTest 9: Submit User Feedback & Admin Response');
  const fbRes = await request('POST', '/api/feedback', {
    location_id: itBuilding.location_id,
    subject: 'Automated Test: High-speed Wi-Fi in Lab 201',
    message: 'The new Wi-Fi 6 access point is performing very smoothly.',
    rating: 5,
    user_name: 'Test Student',
    user_email: 'test@cvsu.edu.ph'
  });
  assert.strictEqual(fbRes.status, 201);
  const fbId = fbRes.data.feedback_id;

  // Admin updates feedback status
  const updateFb = await request('PUT', `/api/feedback/${fbId}`, {
    status: 'resolved',
    admin_response: 'Glad to hear! The network upgrade is complete.'
  }, { Authorization: `Bearer ${authTokenAdmin}` });
  assert.strictEqual(updateFb.status, 200);
  console.log('✓ Feedback submitted and resolved by admin');

  // 10. Record Navigation History
  console.log('\nTest 10: Record & Retrieve Navigation History');
  const histRes = await request('POST', '/api/history', {
    destination_id: itBuilding.location_id,
    start_name: 'Main Gate',
    distance: 165,
    walking_time: 2
  }, { Authorization: `Bearer ${authTokenStudent}` });
  assert.strictEqual(histRes.status, 201);

  const getHist = await request('GET', '/api/history', null, {
    Authorization: `Bearer ${authTokenStudent}`
  });
  assert.strictEqual(getHist.status, 200);
  assert.ok(getHist.data.history.length > 0);
  console.log(`✓ Navigation history logged and retrieved (${getHist.data.history.length} records)`);

  // 11. Admin CRUD: Add New Location, Update, Archive
  console.log('\nTest 11: Admin Location CRUD');
  const addLoc = await request('POST', '/api/locations', {
    category_id: 1,
    location_name: 'Test Innovation Center',
    building_code: 'TEST-01',
    description: 'Newly constructed research wing',
    latitude: 14.242000,
    longitude: 120.979100,
    floor_count: 2
  }, { Authorization: `Bearer ${authTokenAdmin}` });
  assert.strictEqual(addLoc.status, 201);
  const newLocId = addLoc.data.location_id;

  // Update
  const updateLoc = await request('PUT', `/api/locations/${newLocId}`, {
    description: 'Updated research wing description'
  }, { Authorization: `Bearer ${authTokenAdmin}` });
  assert.strictEqual(updateLoc.status, 200);

  // Archive
  const archiveLoc = await request('DELETE', `/api/locations/${newLocId}`, null, {
    Authorization: `Bearer ${authTokenAdmin}`
  });
  assert.strictEqual(archiveLoc.status, 200);
  console.log('✓ Location created, updated, and archived successfully');

  // 12. Analytics Dashboard
  console.log('\nTest 12: Analytics Dashboard');
  const analytics = await request('GET', '/api/analytics/dashboard', null, {
    Authorization: `Bearer ${authTokenAdmin}`
  });
  assert.strictEqual(analytics.status, 200);
  assert.ok(analytics.data.stats.totalLocations > 0);
  assert.ok(analytics.data.stats.totalRooms > 0);
  assert.ok(analytics.data.stats.topDestinations.length > 0);
  console.log(`✓ Analytics dashboard returned: ${analytics.data.stats.totalLocations} buildings, ${analytics.data.stats.totalRooms} rooms, ${analytics.data.stats.accessibilityRate}% accessible`);

  // 13. Static Files & Frontend Serving
  console.log('\nTest 13: Static Frontend Files Serving');
  const indexHtml = await request('GET', '/');
  assert.strictEqual(indexHtml.status, 200);
  assert.ok(typeof indexHtml.data === 'string' && indexHtml.data.includes('CAVITE STATE UNIVERSITY'));
  console.log('✓ Served index.html with CvSU Silang Campus branding');

  const stylesCss = await request('GET', '/css/styles.css');
  assert.strictEqual(stylesCss.status, 200);
  assert.ok(typeof stylesCss.data === 'string' && stylesCss.data.includes('--primary-800'));
  console.log('✓ Served styles.css');

  const appJs = await request('GET', '/js/app.js');
  assert.strictEqual(appJs.status, 200);
  assert.ok(typeof appJs.data === 'string' && appJs.data.includes('App'));
  console.log('✓ Served app.js');

  console.log('\n========================================================');
  console.log('  ALL 13 SYSTEM & INTEGRATION TESTS PASSED WITH 100% SUCCESS');
  console.log('========================================================\n');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
