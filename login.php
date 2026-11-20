<?php
// Cavite State University - Silang Campus
// Campus Navigation & Information System — Login Gateway
require_once __DIR__ . DIRECTORY_SEPARATOR . 'db.php';
CampusDB::getConnection(); // Ensure DB is initialized
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CvSU Silang Campus — Login</title>
  <style>
    :root {
      --green-900: #052e16;
      --green-800: #14532d;
      --green-700: #166534;
      --green-600: #15803d;
      --green-500: #22c55e;
      --green-100: #dcfce7;
      --green-50:  #f0fdf4;
      --gold-600:  #d97706;
      --gold-500:  #f59e0b;
      --gold-400:  #fbbf24;
      --gold-100:  #fef3c7;
      --slate-900: #0f172a;
      --slate-800: #1e293b;
      --slate-700: #334155;
      --slate-600: #475569;
      --slate-400: #94a3b8;
      --slate-200: #e2e8f0;
      --slate-100: #f1f5f9;
      --slate-50:  #f8fafc;
      --danger:    #ef4444;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background: linear-gradient(135deg, var(--green-900) 0%, var(--green-800) 40%, #0c3522 100%);
      position: relative;
      overflow-x: hidden;
    }

    /* Decorative background elements */
    body::before {
      content: '';
      position: fixed;
      top: -120px; right: -120px;
      width: 500px; height: 500px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(245,158,11,0.12) 0%, transparent 70%);
      pointer-events: none;
    }
    body::after {
      content: '';
      position: fixed;
      bottom: -100px; left: -100px;
      width: 400px; height: 400px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(34,197,94,0.1) 0%, transparent 70%);
      pointer-events: none;
    }

    /* ─── Page Layout ─── */
    .login-page {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      min-height: 100vh;
    }

    .login-wrapper {
      display: grid;
      grid-template-columns: 1fr 1fr;
      max-width: 980px;
      width: 100%;
      background: white;
      border-radius: 24px;
      overflow: hidden;
      box-shadow: 0 32px 64px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.1);
    }

    /* ─── Left Panel (Branding) ─── */
    .brand-panel {
      background: linear-gradient(160deg, var(--green-800) 0%, var(--green-900) 60%, #021a0d 100%);
      padding: 48px 40px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      overflow: hidden;
      color: white;
    }
    .brand-panel::before {
      content: '';
      position: absolute;
      top: -60px; right: -60px;
      width: 240px; height: 240px;
      border-radius: 50%;
      background: rgba(245,158,11,0.1);
    }
    .brand-panel::after {
      content: '';
      position: absolute;
      bottom: -80px; left: -40px;
      width: 280px; height: 280px;
      border-radius: 50%;
      background: rgba(34,197,94,0.07);
    }

    .brand-logo {
      display: flex;
      align-items: center;
      gap: 16px;
      position: relative;
      z-index: 1;
    }
    .brand-seal {
      width: 72px; height: 72px;
      background: linear-gradient(135deg, var(--gold-500), var(--gold-600));
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-size: 1.6rem; font-weight: 900;
      color: var(--green-900);
      box-shadow: 0 4px 16px rgba(245,158,11,0.4), inset 0 1px 0 rgba(255,255,255,0.3);
      flex-shrink: 0;
      letter-spacing: -1px;
    }
    .brand-name h1 {
      font-size: 1rem; font-weight: 800;
      line-height: 1.2;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .brand-name p {
      font-size: 0.72rem;
      color: var(--gold-400);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-top: 2px;
    }

    .brand-headline {
      position: relative; z-index: 1;
    }
    .brand-headline h2 {
      font-size: 1.75rem; font-weight: 800;
      line-height: 1.25;
      margin-bottom: 12px;
      color: white;
    }
    .brand-headline h2 span {
      color: var(--gold-400);
    }
    .brand-headline p {
      font-size: 0.88rem;
      color: rgba(255,255,255,0.65);
      line-height: 1.6;
    }

    .brand-features {
      position: relative; z-index: 1;
      display: flex; flex-direction: column; gap: 10px;
    }
    .feature-item {
      display: flex; align-items: center; gap: 10px;
      font-size: 0.82rem; color: rgba(255,255,255,0.75);
    }
    .feature-icon {
      width: 32px; height: 32px;
      background: rgba(255,255,255,0.08);
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 8px;
      display: flex; align-items: center; justify-content: center;
      font-size: 0.95rem; flex-shrink: 0;
    }

    /* ─── Right Panel (Form) ─── */
    .form-panel {
      padding: 48px 44px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      background: white;
    }

    .form-header {
      margin-bottom: 28px;
    }
    .form-header h3 {
      font-size: 1.5rem; font-weight: 800;
      color: var(--slate-900);
      margin-bottom: 6px;
    }
    .form-header p {
      font-size: 0.85rem; color: var(--slate-600);
    }

    /* Tabs */
    .auth-tabs {
      display: flex;
      background: var(--slate-100);
      border-radius: 10px;
      padding: 4px;
      margin-bottom: 24px;
      gap: 4px;
    }
    .auth-tab-btn {
      flex: 1;
      padding: 9px;
      border: none;
      background: transparent;
      border-radius: 7px;
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--slate-500);
      cursor: pointer;
      transition: all 0.2s;
    }
    .auth-tab-btn.active {
      background: white;
      color: var(--green-700);
      box-shadow: 0 1px 4px rgba(0,0,0,0.12);
    }

    /* Form Fields */
    .field-group {
      display: flex; flex-direction: column;
      gap: 5px; margin-bottom: 14px;
    }
    .field-group label {
      font-size: 0.78rem; font-weight: 700;
      color: var(--slate-700);
      text-transform: uppercase; letter-spacing: 0.4px;
    }
    .field-input-wrap {
      position: relative;
    }
    .field-icon {
      position: absolute; left: 12px; top: 50%;
      transform: translateY(-50%);
      font-size: 1rem; pointer-events: none;
      opacity: 0.5;
    }
    .field-input {
      width: 100%;
      padding: 11px 14px 11px 38px;
      border: 1.5px solid var(--slate-200);
      border-radius: 9px;
      font-size: 0.9rem;
      color: var(--slate-800);
      background: var(--slate-50);
      transition: all 0.2s;
      outline: none;
      font-family: inherit;
    }
    .field-input:focus {
      border-color: var(--green-600);
      background: white;
      box-shadow: 0 0 0 3px rgba(22,101,52,0.1);
    }
    .field-input.error {
      border-color: var(--danger);
      box-shadow: 0 0 0 3px rgba(239,68,68,0.1);
    }

    /* Buttons */
    .btn-primary {
      width: 100%;
      padding: 13px;
      background: linear-gradient(135deg, var(--green-700), var(--green-800));
      color: white;
      border: none;
      border-radius: 10px;
      font-size: 0.95rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s;
      display: flex; align-items: center; justify-content: center;
      gap: 8px;
      margin-top: 4px;
    }
    .btn-primary:hover {
      background: linear-gradient(135deg, var(--green-600), var(--green-700));
      transform: translateY(-1px);
      box-shadow: 0 6px 20px rgba(22,101,52,0.35);
    }
    .btn-primary:active { transform: translateY(0); }
    .btn-primary:disabled {
      opacity: 0.65; cursor: not-allowed; transform: none;
    }

    .btn-guest {
      width: 100%;
      padding: 11px;
      background: transparent;
      color: var(--slate-600);
      border: 1.5px dashed var(--slate-300);
      border-radius: 10px;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      margin-top: 10px;
      text-decoration: none;
      display: flex; align-items: center; justify-content: center;
      gap: 7px;
    }
    .btn-guest:hover {
      border-color: var(--green-600);
      color: var(--green-700);
      background: var(--green-50);
    }

    /* Divider */
    .or-divider {
      display: flex; align-items: center; gap: 10px;
      margin: 14px 0;
    }
    .or-divider hr {
      flex: 1; border: none; border-top: 1px solid var(--slate-200);
    }
    .or-divider span {
      font-size: 0.75rem; font-weight: 600;
      color: var(--slate-400); text-transform: uppercase; letter-spacing: 0.5px;
    }

    /* Error / Success alerts */
    .alert {
      padding: 11px 14px;
      border-radius: 9px;
      font-size: 0.84rem;
      font-weight: 600;
      margin-bottom: 14px;
      display: none;
      align-items: center;
      gap: 8px;
    }
    .alert.show { display: flex; }
    .alert-error {
      background: #fee2e2; color: #b91c1c;
      border: 1px solid #fca5a5;
    }
    .alert-success {
      background: #dcfce7; color: #15803d;
      border: 1px solid #86efac;
    }

    /* Role badge (register) */
    .role-select {
      width: 100%;
      padding: 11px 14px 11px 38px;
      border: 1.5px solid var(--slate-200);
      border-radius: 9px;
      font-size: 0.9rem;
      color: var(--slate-800);
      background: var(--slate-50);
      cursor: pointer;
      outline: none;
      font-family: inherit;
      transition: all 0.2s;
      appearance: none;
    }
    .role-select:focus {
      border-color: var(--green-600);
      background: white;
      box-shadow: 0 0 0 3px rgba(22,101,52,0.1);
    }

    /* Spinner */
    .spinner {
      width: 18px; height: 18px;
      border: 2.5px solid rgba(255,255,255,0.4);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
      display: none;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* Footer note */
    .form-footer-note {
      margin-top: 20px;
      text-align: center;
      font-size: 0.75rem;
      color: var(--slate-400);
      line-height: 1.6;
    }

    /* Responsive */
    @media (max-width: 700px) {
      .login-wrapper { grid-template-columns: 1fr; }
      .brand-panel { display: none; }
      .form-panel { padding: 36px 24px; }
    }
  </style>
</head>
<body>

<div class="login-page">
  <div class="login-wrapper">

    <!-- ══ LEFT: Branding Panel ══ -->
    <div class="brand-panel">
      <div class="brand-logo">
        <div class="brand-seal">CvSU</div>
        <div class="brand-name">
          <h1>Cavite State University<br>Silang Campus</h1>
          <p>Est. 1906 · Silang, Cavite</p>
        </div>
      </div>

      <div class="brand-headline">
        <h2>Smart Campus <span>Navigation</span> &amp; Information System</h2>
        <p>Explore campus buildings, navigate to any room or facility, and access real-time campus information using GPS and interactive digital maps.</p>
      </div>

      <div class="brand-features">
        <div class="feature-item">
          <div class="feature-icon">🗺️</div>
          <span>Interactive Leaflet map with real GPS positioning</span>
        </div>
        <div class="feature-item">
          <div class="feature-icon">🧭</div>
          <span>Turn-by-turn walking route finder between buildings</span>
        </div>
        <div class="feature-item">
          <div class="feature-icon">🏢</div>
          <span>Complete campus directory with room-level details</span>
        </div>
        <div class="feature-item">
          <div class="feature-icon">📝</div>
          <span>Submit facility reports and campus feedback</span>
        </div>
        <div class="feature-item">
          <div class="feature-icon">⚙️</div>
          <span>Admin portal for managing locations, rooms &amp; users</span>
        </div>
      </div>
    </div>

    <!-- ══ RIGHT: Auth Form Panel ══ -->
    <div class="form-panel">

      <div class="form-header">
        <h3>Welcome Back 👋</h3>
        <p>Sign in to your account or create one to get started.</p>
      </div>

      <!-- Error / Success alerts -->
      <div id="alert-box" class="alert alert-error">
        <span>⚠️</span>
        <span id="alert-msg">Something went wrong.</span>
      </div>

      <!-- Tab Switcher -->
      <div class="auth-tabs">
        <button class="auth-tab-btn active" id="tab-btn-login" onclick="showTab('login')">Sign In</button>
        <button class="auth-tab-btn" id="tab-btn-register" onclick="showTab('register')">Create Account</button>
      </div>

      <!-- ── LOGIN FORM ── -->
      <div id="section-login">
        <form id="login-form" onsubmit="handleLogin(event)">
          <div class="field-group">
            <label>Email Address</label>
            <div class="field-input-wrap">
              <span class="field-icon">📧</span>
              <input type="email" id="login-email" class="field-input"
                     placeholder="yourname@cvsu.edu.ph" required autocomplete="email" />
            </div>
          </div>

          <div class="field-group">
            <label>Password</label>
            <div class="field-input-wrap">
              <span class="field-icon">🔒</span>
              <input type="password" id="login-pass" class="field-input"
                     placeholder="••••••••" required autocomplete="current-password" />
            </div>
          </div>

          <button type="submit" class="btn-primary" id="btn-login">
            <div class="spinner" id="spinner-login"></div>
            <span id="btn-login-text">Sign In to Campus System</span>
          </button>
        </form>

        <div class="or-divider">
          <hr /><span>or</span><hr />
        </div>

        <a href="index.php" class="btn-guest">
          🌐 Continue as Guest Visitor (No Login)
        </a>

        <div class="form-footer-note">
          🔑 <strong>Admin / Faculty</strong> — will be redirected to the Admin Portal automatically.<br>
          🎓 <strong>Students &amp; Guests</strong> — will access the Campus Navigation System.
        </div>
      </div>

      <!-- ── REGISTER FORM ── -->
      <div id="section-register" style="display:none;">
        <form id="register-form" onsubmit="handleRegister(event)">
          <div class="field-group">
            <label>Full Name</label>
            <div class="field-input-wrap">
              <span class="field-icon">👤</span>
              <input type="text" id="reg-name" class="field-input"
                     placeholder="Juan Dela Cruz" required autocomplete="name" />
            </div>
          </div>

          <div class="field-group">
            <label>Email Address</label>
            <div class="field-input-wrap">
              <span class="field-icon">📧</span>
              <input type="email" id="reg-email" class="field-input"
                     placeholder="juan@cvsu.edu.ph" required autocomplete="email" />
            </div>
          </div>

          <div class="field-group">
            <label>Password <span style="font-weight:400;color:#94a3b8;">(min. 6 characters)</span></label>
            <div class="field-input-wrap">
              <span class="field-icon">🔒</span>
              <input type="password" id="reg-pass" class="field-input"
                     placeholder="••••••••" required minlength="6" autocomplete="new-password" />
            </div>
          </div>

          <div class="field-group">
            <label>Account Role</label>
            <div class="field-input-wrap">
              <span class="field-icon">🎓</span>
              <select id="reg-role" class="role-select">
                <option value="student">Student</option>
                <option value="guest">Campus Visitor / Guest</option>
                <option value="faculty">Faculty Member</option>
              </select>
            </div>
          </div>

          <div class="field-group">
            <label>Department / College <span style="font-weight:400;color:#94a3b8;">(optional)</span></label>
            <div class="field-input-wrap">
              <span class="field-icon">🏫</span>
              <input type="text" id="reg-dept" class="field-input"
                     placeholder="e.g., BS Information Technology" />
            </div>
          </div>

          <button type="submit" class="btn-primary" id="btn-register">
            <div class="spinner" id="spinner-register"></div>
            <span id="btn-register-text">Create My Account</span>
          </button>
        </form>
      </div>

    </div><!-- /form-panel -->
  </div><!-- /login-wrapper -->
</div><!-- /login-page -->

<script>
  // ── API base resolver (same logic as api.js) ──────────────────────────
  function resolveApiUrl(action) {
    const isLocalhost = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (isLocalhost && location.port !== '3000') {
      const base = location.pathname.replace(/\/[^\/]*$/, ''); // strip filename
      return `${base}/api.php?action=${action}`;
    }
    return `/api/${action}`;
  }

  // ── Tab toggling ──────────────────────────────────────────────────────
  function showTab(tab) {
    document.getElementById('section-login').style.display    = tab === 'login'    ? 'block' : 'none';
    document.getElementById('section-register').style.display = tab === 'register' ? 'block' : 'none';
    document.getElementById('tab-btn-login').classList.toggle('active', tab === 'login');
    document.getElementById('tab-btn-register').classList.toggle('active', tab === 'register');
    hideAlert();
  }

  // ── Alert helpers ─────────────────────────────────────────────────────
  function showAlert(msg, type = 'error') {
    const box = document.getElementById('alert-box');
    document.getElementById('alert-msg').textContent = msg;
    box.className = `alert alert-${type} show`;
  }
  function hideAlert() {
    document.getElementById('alert-box').classList.remove('show');
  }

  // ── Loading state ─────────────────────────────────────────────────────
  function setLoading(formId, isLoading) {
    const suffix = formId === 'login' ? 'login' : 'register';
    document.getElementById(`btn-${suffix}`).disabled = isLoading;
    document.getElementById(`spinner-${suffix}`).style.display = isLoading ? 'block' : 'none';
    document.getElementById(`btn-${suffix}-text`).style.opacity = isLoading ? '0.5' : '1';
  }

  // ── Redirect by role ──────────────────────────────────────────────────
  function redirectByRole(role, token, user) {
    // Save auth using the SAME keys as api.js (cvsu_auth_token / cvsu_current_user)
    localStorage.setItem('cvsu_auth_token', token);
    localStorage.setItem('cvsu_current_user', JSON.stringify(user));
    // Also keep our own keys for the auto-redirect check
    localStorage.setItem('campus_nav_token', token);
    localStorage.setItem('campus_nav_user', JSON.stringify(user));

    if (role === 'admin' || role === 'faculty') {
      window.location.href = 'admin.php';
    } else {
      window.location.href = 'index.php';
    }
  }

  // ── LOGIN handler ─────────────────────────────────────────────────────
  async function handleLogin(e) {
    e.preventDefault();
    hideAlert();

    const email = document.getElementById('login-email').value.trim();
    const pass  = document.getElementById('login-pass').value;

    if (!email || !pass) {
      showAlert('Please enter your email and password.');
      return;
    }

    setLoading('login', true);

    try {
      const res = await fetch(resolveApiUrl('auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pass })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || 'Login failed. Check your credentials.');
      }

      showAlert(`Welcome, ${data.user.full_name}! Redirecting...`, 'success');
      setTimeout(() => {
        redirectByRole(data.user.role, data.token, data.user);
      }, 800);

    } catch (err) {
      showAlert(err.message || 'Unable to connect. Please ensure XAMPP is running.');
    } finally {
      setLoading('login', false);
    }
  }

  // ── REGISTER handler ──────────────────────────────────────────────────
  async function handleRegister(e) {
    e.preventDefault();
    hideAlert();

    const name  = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const pass  = document.getElementById('reg-pass').value;
    const role  = document.getElementById('reg-role').value;
    const dept  = document.getElementById('reg-dept').value.trim();

    if (!name || !email || !pass) {
      showAlert('Please fill in all required fields.');
      return;
    }
    if (pass.length < 6) {
      showAlert('Password must be at least 6 characters.');
      return;
    }

    setLoading('register', true);

    try {
      const res = await fetch(resolveApiUrl('auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: name, email, password: pass, role, department: dept })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || 'Registration failed.');
      }

      showAlert(`Account created! Welcome, ${data.user.full_name}! Redirecting...`, 'success');
      setTimeout(() => {
        redirectByRole(data.user.role, data.token, data.user);
      }, 900);

    } catch (err) {
      showAlert(err.message || 'Unable to connect. Please ensure XAMPP is running.');
    } finally {
      setLoading('register', false);
    }
  }

  // ── Auto-redirect if already logged in (checks api.js keys) ─────────
  (function checkExistingSession() {
    const token = localStorage.getItem('cvsu_auth_token');
    const user  = localStorage.getItem('cvsu_current_user');
    if (token && user) {
      try {
        const u = JSON.parse(user);
        if (u && u.role) {
          if (u.role === 'admin' || u.role === 'faculty') {
            window.location.href = 'admin.php';
          } else {
            window.location.href = 'index.php';
          }
        }
      } catch (_) {}
    }
  })();
</script>
</body>
</html>
