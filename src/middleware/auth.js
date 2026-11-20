const { verifyToken } = require('../utils/crypto');

function extractToken(req) {
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7).trim();
  }
  // Check cookie
  if (req.headers.cookie) {
    const match = req.headers.cookie.match(/(?:^|;\s*)auth_token=([^;]+)/);
    if (match) return match[1];
  }
  // Check url search params
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  return url.searchParams.get('token');
}

function authenticate(req) {
  const token = extractToken(req);
  if (!token) return null;
  return verifyToken(token);
}

function requireAuth(req, res) {
  const user = authenticate(req);
  if (!user) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, error: 'Authentication required. Please log in.' }));
    return null;
  }
  req.user = user;
  return user;
}

function requireRole(allowedRoles = []) {
  return function(req, res) {
    const user = requireAuth(req, res);
    if (!user) return null;

    if (!allowedRoles.includes(user.role)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: false,
        error: `Access denied. Requires one of the following roles: ${allowedRoles.join(', ')}`
      }));
      return null;
    }
    return user;
  };
}

module.exports = {
  extractToken,
  authenticate,
  requireAuth,
  requireRole
};
