const db = require('../db/database');
const { requireRole, authenticate } = require('../middleware/auth');
const { sendJson } = require('../utils/router');

function registerFeedbackRoutes(router) {
  // 1. Get Feedback list (filter by location or status)
  router.get('/api/feedback', async (req, res) => {
    const { status, location_id } = req.query;

    let sql = `
      SELECT f.*, 
             l.location_name, l.building_code,
             COALESCE(u.full_name, f.user_name, 'Anonymous') as submitter_name,
             COALESCE(u.email, f.user_email) as submitter_email
      FROM feedback f
      LEFT JOIN campus_locations l ON f.location_id = l.location_id
      LEFT JOIN users u ON f.user_id = u.user_id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'all') {
      sql += ' AND f.status = ?';
      params.push(status);
    }

    if (location_id) {
      sql += ' AND f.location_id = ?';
      params.push(Number(location_id));
    }

    sql += ' ORDER BY f.created_at DESC';

    const feedback = db.queryAll(sql, params);
    sendJson(res, 200, { success: true, count: feedback.length, feedback });
  });

  // 2. Submit Feedback (students, faculty, or guests)
  router.post('/api/feedback', async (req, res) => {
    const user = authenticate(req);
    const {
      location_id,
      subject,
      message,
      rating = 5,
      user_name,
      user_email
    } = req.body;

    if (!subject || !message) {
      return sendJson(res, 400, { success: false, error: 'Subject and message are required.' });
    }

    const userId = user ? user.user_id : null;
    const authorName = user ? user.full_name : (user_name || 'Campus Visitor');
    const authorEmail = user ? user.email : (user_email || '');
    const validRating = Math.max(1, Math.min(5, parseInt(rating) || 5));

    const result = db.execute(`
      INSERT INTO feedback (user_id, location_id, subject, message, rating, user_name, user_email, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
    `, [
      userId,
      location_id ? Number(location_id) : null,
      subject.trim(),
      message.trim(),
      validRating,
      authorName.trim(),
      authorEmail.trim()
    ]);

    sendJson(res, 201, {
      success: true,
      message: 'Thank you! Your feedback or report has been submitted to campus administration.',
      feedback_id: Number(result.lastInsertRowid)
    });
  });

  // 3. Admin: Update feedback status and response
  router.put('/api/feedback/:id', async (req, res) => {
    const admin = requireRole(['admin'])(req, res);
    if (!admin) return;

    const feedbackId = Number(req.params.id);
    const { status, admin_response } = req.body;

    const existing = db.queryOne('SELECT feedback_id FROM feedback WHERE feedback_id = ?', [feedbackId]);
    if (!existing) {
      return sendJson(res, 404, { success: false, error: 'Feedback record not found.' });
    }

    db.execute(`
      UPDATE feedback
      SET status = COALESCE(?, status),
          admin_response = COALESCE(?, admin_response),
          updated_at = CURRENT_TIMESTAMP
      WHERE feedback_id = ?
    `, [status, admin_response !== undefined ? admin_response.trim() : null, feedbackId]);

    sendJson(res, 200, { success: true, message: 'Feedback updated successfully.' });
  });

  // 4. Admin: Delete feedback
  router.delete('/api/feedback/:id', async (req, res) => {
    const admin = requireRole(['admin'])(req, res);
    if (!admin) return;

    const feedbackId = Number(req.params.id);
    db.execute('DELETE FROM feedback WHERE feedback_id = ?', [feedbackId]);
    sendJson(res, 200, { success: true, message: 'Feedback deleted.' });
  });
}

module.exports = registerFeedbackRoutes;
