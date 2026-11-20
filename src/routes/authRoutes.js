const db = require('../db/database');
const { hashPassword, verifyPassword, generateToken } = require('../utils/crypto');
const { requireAuth, requireRole, authenticate } = require('../middleware/auth');
const { sendJson } = require('../utils/router');

function registerAuthRoutes(router) {
  // User Registration
  router.post('/api/auth/register', async (req, res) => {
    const { full_name, email, password, role = 'student', department = '' } = req.body;

    if (!full_name || !email || !password) {
      return sendJson(res, 400, { success: false, error: 'Full name, email, and password are required.' });
    }

    if (password.length < 6) {
      return sendJson(res, 400, { success: false, error: 'Password must be at least 6 characters.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return sendJson(res, 400, { success: false, error: 'Invalid email address.' });
    }

    const existing = db.queryOne('SELECT user_id FROM users WHERE LOWER(email) = LOWER(?)', [email.trim()]);
    if (existing) {
      return sendJson(res, 409, { success: false, error: 'An account with this email already exists.' });
    }

    // Role safety: public registration can be student or guest. Only admin can create faculty or admin.
    const allowedPublicRoles = ['student', 'guest', 'faculty'];
    const assignedRole = allowedPublicRoles.includes(role) ? role : 'student';

    const { hash, salt } = hashPassword(password);
    const result = db.execute(
      `INSERT INTO users (full_name, email, password_hash, salt, role, department)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [full_name.trim(), email.trim().toLowerCase(), hash, salt, assignedRole, department.trim()]
    );

    const user = {
      user_id: Number(result.lastInsertRowid),
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      role: assignedRole,
      department: department.trim()
    };

    const token = generateToken(user);
    sendJson(res, 201, {
      success: true,
      message: 'Account registered successfully.',
      token,
      user
    });
  });

  // User Login
  router.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendJson(res, 400, { success: false, error: 'Email and password are required.' });
    }

    const user = db.queryOne(
      'SELECT user_id, full_name, email, password_hash, salt, role, department, status FROM users WHERE LOWER(email) = LOWER(?)',
      [email.trim()]
    );

    if (!user) {
      return sendJson(res, 401, { success: false, error: 'Invalid email or password.' });
    }

    if (user.status === 'suspended') {
      return sendJson(res, 403, { success: false, error: 'Your account is suspended. Please contact administrator.' });
    }

    const isValid = verifyPassword(password, user.password_hash, user.salt);
    if (!isValid) {
      return sendJson(res, 401, { success: false, error: 'Invalid email or password.' });
    }

    const safeUser = {
      user_id: user.user_id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      department: user.department
    };

    const token = generateToken(safeUser);
    sendJson(res, 200, {
      success: true,
      message: 'Login successful.',
      token,
      user: safeUser
    });
  });

  // Current Logged-in User Profile
  router.get('/api/auth/me', async (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;

    const dbUser = db.queryOne(
      'SELECT user_id, full_name, email, role, department, status, created_at FROM users WHERE user_id = ?',
      [user.user_id]
    );

    if (!dbUser) {
      return sendJson(res, 404, { success: false, error: 'User not found.' });
    }

    sendJson(res, 200, { success: true, user: dbUser });
  });

  // Update Profile
  router.put('/api/auth/profile', async (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;

    const { full_name, department, current_password, new_password } = req.body;

    if (!full_name) {
      return sendJson(res, 400, { success: false, error: 'Full name cannot be empty.' });
    }

    if (new_password) {
      if (!current_password) {
        return sendJson(res, 400, { success: false, error: 'Current password is required to set a new password.' });
      }
      const existing = db.queryOne('SELECT password_hash, salt FROM users WHERE user_id = ?', [user.user_id]);
      if (!verifyPassword(current_password, existing.password_hash, existing.salt)) {
        return sendJson(res, 400, { success: false, error: 'Current password does not match.' });
      }
      const { hash, salt } = hashPassword(new_password);
      db.execute(
        'UPDATE users SET full_name = ?, department = ?, password_hash = ?, salt = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        [full_name.trim(), (department || '').trim(), hash, salt, user.user_id]
      );
    } else {
      db.execute(
        'UPDATE users SET full_name = ?, department = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        [full_name.trim(), (department || '').trim(), user.user_id]
      );
    }

    sendJson(res, 200, {
      success: true,
      message: 'Profile updated successfully.',
      user: {
        user_id: user.user_id,
        full_name: full_name.trim(),
        email: user.email,
        role: user.role,
        department: (department || '').trim()
      }
    });
  });

  // Admin: Get all users
  router.get('/api/auth/users', async (req, res) => {
    const user = requireRole(['admin'])(req, res);
    if (!user) return;

    const users = db.queryAll(
      'SELECT user_id, full_name, email, role, department, status, created_at FROM users ORDER BY created_at DESC'
    );
    sendJson(res, 200, { success: true, users });
  });

  // Admin: Create new user
  router.post('/api/auth/users', async (req, res) => {
    const adminUser = requireRole(['admin'])(req, res);
    if (!adminUser) return;

    const { full_name, email, password, role = 'student', department = '' } = req.body;
    if (!full_name || !email || !password) {
      return sendJson(res, 400, { success: false, error: 'Full name, email, and password are required.' });
    }

    const existing = db.queryOne('SELECT user_id FROM users WHERE LOWER(email) = LOWER(?)', [email.trim()]);
    if (existing) {
      return sendJson(res, 409, { success: false, error: 'User with this email already exists.' });
    }

    const { hash, salt } = hashPassword(password);
    const result = db.execute(
      'INSERT INTO users (full_name, email, password_hash, salt, role, department) VALUES (?, ?, ?, ?, ?, ?)',
      [full_name.trim(), email.trim().toLowerCase(), hash, salt, role, department.trim()]
    );

    sendJson(res, 201, {
      success: true,
      message: 'User created successfully.',
      user_id: Number(result.lastInsertRowid)
    });
  });

  // Admin: Update user role / status
  router.put('/api/auth/users/:id', async (req, res) => {
    const adminUser = requireRole(['admin'])(req, res);
    if (!adminUser) return;

    const targetId = Number(req.params.id);
    const { full_name, role, department, status, password } = req.body;

    const existing = db.queryOne('SELECT user_id, email FROM users WHERE user_id = ?', [targetId]);
    if (!existing) {
      return sendJson(res, 404, { success: false, error: 'User not found.' });
    }

    // Protect last admin from demotion
    if (existing.user_id === adminUser.user_id && role && role !== 'admin') {
      return sendJson(res, 400, { success: false, error: 'Cannot demote your own administrator account.' });
    }

    let updates = [];
    let params = [];

    if (full_name) { updates.push('full_name = ?'); params.push(full_name.trim()); }
    if (role) { updates.push('role = ?'); params.push(role); }
    if (department !== undefined) { updates.push('department = ?'); params.push(department.trim()); }
    if (status) { updates.push('status = ?'); params.push(status); }

    if (password && password.length >= 6) {
      const { hash, salt } = hashPassword(password);
      updates.push('password_hash = ?', 'salt = ?');
      params.push(hash, salt);
    }

    if (updates.length > 0) {
      updates.push('updated_at = CURRENT_TIMESTAMP');
      params.push(targetId);
      db.execute(`UPDATE users SET ${updates.join(', ')} WHERE user_id = ?`, params);
    }

    sendJson(res, 200, { success: true, message: 'User updated successfully.' });
  });

  // Admin: Delete user
  router.delete('/api/auth/users/:id', async (req, res) => {
    const adminUser = requireRole(['admin'])(req, res);
    if (!adminUser) return;

    const targetId = Number(req.params.id);
    if (targetId === adminUser.user_id) {
      return sendJson(res, 400, { success: false, error: 'You cannot delete your own account.' });
    }

    db.execute('DELETE FROM users WHERE user_id = ?', [targetId]);
    sendJson(res, 200, { success: true, message: 'User account deleted.' });
  });
}

module.exports = registerAuthRoutes;
