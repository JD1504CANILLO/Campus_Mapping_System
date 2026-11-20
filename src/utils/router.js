const fs = require('node:fs');
const path = require('node:path');
const url = require('node:url');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

class Router {
  constructor() {
    this.routes = [];
  }

  add(method, pattern, handler) {
    // Convert pattern like "/api/locations/:id" to regex
    const paramNames = [];
    const regexPattern = pattern.replace(/:([a-zA-Z0-9_]+)/g, (_, paramName) => {
      paramNames.push(paramName);
      return '([^\\/]+)';
    });
    const regex = new RegExp(`^${regexPattern}$`);

    this.routes.push({
      method: method.toUpperCase(),
      pattern,
      regex,
      paramNames,
      handler
    });
  }

  get(pattern, handler) { this.add('GET', pattern, handler); }
  post(pattern, handler) { this.add('POST', pattern, handler); }
  put(pattern, handler) { this.add('PUT', pattern, handler); }
  delete(pattern, handler) { this.add('DELETE', pattern, handler); }
  patch(pattern, handler) { this.add('PATCH', pattern, handler); }

  async handle(req, res, publicDir) {
    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;
    req.pathname = pathname;
    req.query = Object.fromEntries(parsedUrl.searchParams.entries());

    // Match API routes
    for (const route of this.routes) {
      if (route.method === req.method) {
        const match = pathname.match(route.regex);
        if (match) {
          req.params = {};
          route.paramNames.forEach((name, index) => {
            req.params[name] = decodeURIComponent(match[index + 1]);
          });

          // Parse JSON body for mutation requests
          if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
            req.body = await parseBody(req);
          }

          try {
            await route.handler(req, res);
          } catch (err) {
            console.error('Route error:', err);
            sendJson(res, 500, { success: false, error: err.message || 'Internal Server Error' });
          }
          return;
        }
      }
    }

    // Serve static files if not matched
    if (publicDir && req.method === 'GET') {
      let reqFile = pathname === '/' ? 'index.php' : pathname;
      let filePath = path.join(publicDir, reqFile);

      // Security check: avoid directory traversal
      if (!filePath.startsWith(publicDir)) {
        sendJson(res, 403, { success: false, error: 'Access forbidden' });
        return;
      }

      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        const contentType = ext === '.php' ? 'text/html; charset=utf-8' : (MIME_TYPES[ext] || 'application/octet-stream');
        res.writeHead(200, { 'Content-Type': contentType });
        fs.createReadStream(filePath).pipe(res);
        return;
      }

      // Single Page Application fallback: if requesting HTML route, serve index.php
      const indexPath = path.join(publicDir, 'index.php');
      if (fs.existsSync(indexPath) && !pathname.startsWith('/api/')) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        fs.createReadStream(indexPath).pipe(res);
        return;
      }
    }

    sendJson(res, 404, { success: false, error: `Route ${req.method} ${pathname} not found` });
  }
}

function parseBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
      if (body.length > 10 * 1024 * 1024) { // 10MB limit
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch {
        resolve({ raw: body });
      }
    });
  });
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

module.exports = {
  Router,
  sendJson
};
