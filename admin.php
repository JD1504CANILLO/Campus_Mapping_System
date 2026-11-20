<?php
// Cavite State University - Silang Campus
// Dedicated Administrative Portal (admin.php)

require_once __DIR__ . DIRECTORY_SEPARATOR . 'db.php';
CampusDB::getConnection();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CvSU Silang Campus - Administrative Portal</title>
  
  <!-- Leaflet CSS for Admin Coordinate Picker Map -->
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  
  <!-- System Stylesheet -->
  <link rel="stylesheet" href="css/styles.css" />
  <style>
    .admin-login-wrapper {
      min-height: 80vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .admin-login-card {
      background: white;
      border-radius: var(--radius-lg);
      padding: 32px;
      max-width: 440px;
      width: 100%;
      box-shadow: var(--shadow-xl);
      border: 1px solid var(--slate-200);
      text-align: center;
    }
    .admin-brand-icon {
      width: 64px;
      height: 64px;
      background: var(--primary-800);
      color: white;
      border-radius: var(--radius-md);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.8rem;
      font-weight: 800;
      margin-bottom: 16px;
      border: 3px solid var(--gold-500);
    }
    .admin-map-picker-container {
      height: 380px;
      width: 100%;
      border-radius: 8px;
      overflow: hidden;
      margin: 12px 0;
      border: 2px solid var(--primary-700);
    }
  </style>
</head>
<body>

  <!-- Top Administrator Header -->
  <header class="app-header">
    <div class="header-container">
      <div class="brand-section">
        <div class="brand-logo-badge">CvSU</div>
        <div class="brand-text">
          <h1>CAVITE STATE UNIVERSITY <span class="highlight">ADMIN PORTAL</span></h1>
          <p>Campus Management Console • Silang Campus</p>
        </div>
      </div>

      <!-- Right Header Actions -->
      <div class="header-user-section">
        <a href="index.php" class="btn btn-secondary btn-sm" style="text-decoration: none;">
          <span>🌐</span> View Public Campus Map
        </a>

        <div id="admin-user-badge" class="user-badge" style="display: none;">
          <span class="role-pill admin">ADMIN</span>
          <span id="admin-user-name">Administrator</span>
          <button id="btn-admin-logout" class="btn btn-danger btn-sm" style="padding: 2px 8px; font-size: 0.72rem; margin-left: 6px;">
            Logout
          </button>
        </div>
      </div>
    </div>
  </header>

  <!-- Main Container -->
  <main class="app-main">

    <!-- 1. Dedicated Admin Login Screen (Visible when not authenticated) -->
    <div id="admin-login-screen" class="admin-login-wrapper">
      <div class="admin-login-card">
        <div class="admin-brand-icon">🏛️</div>
        <h2 style="font-size: 1.35rem; color: var(--primary-900); margin-bottom: 6px;">Administrator Sign In</h2>
        <p style="font-size: 0.85rem; color: var(--slate-600); margin-bottom: 20px;">
          Access the facility database, GPS coordinates, room allocations, and student reports.
        </p>

        <form id="admin-direct-login-form" style="display: flex; flex-direction: column; gap: 14px; text-align: left;">
          <div class="route-input-group">
            <label>Administrator Email:</label>
            <input type="email" id="admin-login-email" class="search-input" value="admin@cvsu.edu.ph" required />
          </div>
          <div class="route-input-group">
            <label>Password:</label>
            <input type="password" id="admin-login-password" class="search-input" value="Admin@1234" required />
          </div>
          
          <button type="submit" class="btn btn-primary btn-block" style="padding: 12px;">
            Sign In to Admin Dashboard
          </button>

          <button type="button" id="btn-quick-admin-login" class="btn btn-gold btn-block btn-sm">
            ⚡ 1-Click Demo Login as Admin
          </button>
        </form>

        <div style="margin-top: 20px; font-size: 0.8rem; color: var(--slate-500); border-top: 1px solid var(--slate-100); padding-top: 14px;">
          Not an administrator? <a href="index.php" style="color: var(--primary-700); font-weight: 600;">Return to Public Campus Map</a>
        </div>
      </div>
    </div>

    <!-- 2. Admin Management Dashboard (Visible when authenticated) -->
    <div id="admin-dashboard-screen" class="admin-container" style="display: none;">
      
      <div class="page-intro-header">
        <div>
          <h2>Campus Administration Console</h2>
          <p>Centralized management of buildings, rooms, navigation walkways, and student feedback.</p>
        </div>
      </div>

      <!-- Admin Subnav Tabs -->
      <div class="admin-subnav">
        <button class="admin-subnav-btn active" data-subtab="overview">System Analytics</button>
        <button class="admin-subnav-btn" data-subtab="locations">Manage Locations & GPS</button>
        <button class="admin-subnav-btn" data-subtab="rooms">Manage Rooms & Offices</button>
        <button class="admin-subnav-btn" data-subtab="feedback">Review Feedback & Reports</button>
        <button class="admin-subnav-btn" data-subtab="users">User Accounts & Roles</button>
      </div>

      <!-- Subtab 1: Analytics Overview -->
      <div id="admin-tab-overview" class="admin-subtab-pane">
        <div class="metrics-row">
          <div class="metric-card">
            <div class="metric-info">
              <h4>Campus Buildings</h4>
              <div id="metric-total-locations" class="metric-num">0</div>
            </div>
            <div class="metric-icon-box" style="background: var(--primary-100); color: var(--primary-800);">🏢</div>
          </div>

          <div class="metric-card">
            <div class="metric-info">
              <h4>Registered Rooms</h4>
              <div id="metric-total-rooms" class="metric-num">0</div>
            </div>
            <div class="metric-icon-box" style="background: #e0f2fe; color: #0369a1;">🚪</div>
          </div>

          <div class="metric-card">
            <div class="metric-info">
              <h4>System Users</h4>
              <div id="metric-total-users" class="metric-num">0</div>
            </div>
            <div class="metric-icon-box" style="background: #fef3c7; color: #b45309;">👥</div>
          </div>

          <div class="metric-card">
            <div class="metric-info">
              <h4>Navigations Logged</h4>
              <div id="metric-total-trips" class="metric-num">0</div>
            </div>
            <div class="metric-icon-box" style="background: #f3e8ff; color: #7e22ce;">🧭</div>
          </div>

          <div class="metric-card">
            <div class="metric-info">
              <h4>Pending Feedback</h4>
              <div id="metric-pending-feedback" class="metric-num">0</div>
            </div>
            <div class="metric-icon-box" style="background: #fee2e2; color: #b91c1c;">📋</div>
          </div>

          <div class="metric-card">
            <div class="metric-info">
              <h4>Accessibility Rate</h4>
              <div id="metric-accessibility-rate" class="metric-num">100%</div>
            </div>
            <div class="metric-icon-box" style="background: #dcfce7; color: #15803d;">♿</div>
          </div>
        </div>

        <div style="background: white; border-radius: var(--radius-lg); padding: 20px; border: 1px solid var(--slate-200); box-shadow: var(--shadow-sm);">
          <h3 style="font-size: 1.05rem; color: #0f172a; margin-bottom: 12px;">Top Navigated Campus Destinations</h3>
          <div id="admin-top-destinations-list"></div>
        </div>
      </div>

      <!-- Subtab 2: Manage Locations & GPS -->
      <div id="admin-tab-locations" class="admin-subtab-pane" style="display: none;">
        <div class="data-table-wrapper">
          <div class="table-header-bar">
            <h3 style="font-size: 1.05rem; color: var(--slate-800);">Campus Locations & GPS Coordinates</h3>
            <button class="btn btn-primary btn-sm" onclick="Admin.openAddLocationModal()">
              + Add New Location
            </button>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Location / Building Name</th>
                <th>Category</th>
                <th>GPS Coordinates (Lat, Lng)</th>
                <th>Floors</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="admin-locations-table-body"></tbody>
          </table>
        </div>
      </div>

      <!-- Subtab 3: Manage Rooms -->
      <div id="admin-tab-rooms" class="admin-subtab-pane" style="display: none;">
        <div class="data-table-wrapper">
          <div class="table-header-bar">
            <h3 style="font-size: 1.05rem; color: var(--slate-800);">Rooms, Laboratories & Offices</h3>
            <button class="btn btn-primary btn-sm" onclick="Admin.openAddRoomModal()">
              + Add New Room
            </button>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Room #</th>
                <th>Room Name</th>
                <th>Building Location</th>
                <th>Floor</th>
                <th>Room Type</th>
                <th>Department</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="admin-rooms-table-body"></tbody>
          </table>
        </div>
      </div>

      <!-- Subtab 4: Manage Feedback -->
      <div id="admin-tab-feedback" class="admin-subtab-pane" style="display: none;">
        <div class="data-table-wrapper">
          <div class="table-header-bar">
            <h3 style="font-size: 1.05rem; color: var(--slate-800);">User Suggestions & Incident Reports</h3>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Subject & Details</th>
                <th>Target Facility</th>
                <th>Submitted By</th>
                <th>Rating</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="admin-feedback-table-body"></tbody>
          </table>
        </div>
      </div>

      <!-- Subtab 5: Manage Users -->
      <div id="admin-tab-users" class="admin-subtab-pane" style="display: none;">
        <div class="data-table-wrapper">
          <div class="table-header-bar">
            <h3 style="font-size: 1.05rem; color: var(--slate-800);">Registered User Accounts & Roles</h3>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Full Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Department</th>
                <th>Account Status</th>
                <th>Change Role</th>
              </tr>
            </thead>
            <tbody id="admin-users-table-body"></tbody>
          </table>
        </div>
      </div>

    </div>

  </main>

  <!-- ==================== ADMIN MODALS ==================== -->

  <!-- 1. Admin Location Add/Edit Modal (with Coordinate Picker) -->
  <div id="admin-location-modal" class="modal-overlay">
    <div class="modal-card">
      <div class="modal-header">
        <h3 id="admin-loc-modal-title">Campus Location Details</h3>
        <button class="modal-close-btn">&times;</button>
      </div>
      <form id="admin-location-form">
        <div class="modal-body">
          <input type="hidden" id="admin-loc-id" />

          <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 10px;">
            <div class="route-input-group">
              <label>Building / Location Name:</label>
              <input type="text" id="admin-loc-name" class="search-input" required />
            </div>
            <div class="route-input-group">
              <label>Building Code:</label>
              <input type="text" id="admin-loc-code" class="search-input" placeholder="ACAD-04" required />
            </div>
          </div>

          <div class="route-input-group">
            <label>Classification Category:</label>
            <select id="admin-loc-category" class="select-control" required></select>
          </div>

          <div class="route-input-group">
            <label>Description & Purpose:</label>
            <textarea id="admin-loc-desc" class="search-input" rows="2"></textarea>
          </div>

          <div style="background: var(--primary-50); border: 1.5px solid var(--primary-100); padding: 12px; border-radius: var(--radius-md);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <label style="font-weight: 700; color: var(--primary-800); font-size: 0.8rem;">GPS Location Coordinates:</label>
              <button type="button" class="btn btn-gold btn-sm" onclick="Admin.openMapCoordinatePicker()">
                🎯 Pick Coordinates on Map
              </button>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
              <div class="route-input-group">
                <label>Latitude:</label>
                <input type="number" step="any" id="admin-loc-lat" class="search-input" required />
              </div>
              <div class="route-input-group">
                <label>Longitude:</label>
                <input type="number" step="any" id="admin-loc-lng" class="search-input" required />
              </div>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div class="route-input-group">
              <label>Number of Floors:</label>
              <input type="number" id="admin-loc-floors" min="1" max="10" value="1" class="search-input" />
            </div>
            <div class="route-input-group">
              <label>Operating Hours:</label>
              <input type="text" id="admin-loc-hours" class="search-input" value="8:00 AM - 5:00 PM (Mon-Fri)" />
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div class="route-input-group">
              <label>Contact Phone:</label>
              <input type="text" id="admin-loc-contact" class="search-input" />
            </div>
            <div class="route-input-group">
              <label>Official Email:</label>
              <input type="email" id="admin-loc-email" class="search-input" />
            </div>
          </div>

          <div class="route-input-group">
            <label>Primary Image URL:</label>
            <input type="url" id="admin-loc-image" class="search-input" placeholder="https://..." />
          </div>

          <label class="accessibility-toggle">
            <input type="checkbox" id="admin-loc-accessible" checked />
            <span>Wheelchair accessible ramps and access paths available</span>
          </label>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary modal-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Campus Location</button>
        </div>
      </form>
    </div>
  </div>

  <!-- 2. Admin Interactive Map Coordinate Picker Modal -->
  <div id="admin-map-picker-modal" class="modal-overlay">
    <div class="modal-card" style="max-width: 720px;">
      <div class="modal-header">
        <h3>Click on Map to Pick Coordinates</h3>
        <button class="modal-close-btn">&times;</button>
      </div>
      <div class="modal-body">
        <p style="font-size: 0.85rem; color: var(--slate-600); margin-bottom: 6px;">
          Click anywhere on the campus grounds or drag the red target marker to capture coordinates precisely.
        </p>
        <div id="admin-map-picker" class="admin-map-picker-container"></div>
        <div style="display: flex; justify-content: space-between; font-size: 0.82rem; background: #f8fafc; padding: 10px; border-radius: 6px;">
          <span>Selected Lat: <strong id="picker-display-lat">14.241160</strong></span>
          <span>Selected Lng: <strong id="picker-display-lng">120.979009</strong></span>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary modal-cancel-btn">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="Admin.confirmPickedCoordinates()">
          Use These Coordinates
        </button>
      </div>
    </div>
  </div>

  <!-- 3. Admin Room Add Modal -->
  <div id="admin-room-modal" class="modal-overlay">
    <div class="modal-card">
      <div class="modal-header">
        <h3>Register Campus Room / Office</h3>
        <button class="modal-close-btn">&times;</button>
      </div>
      <form id="admin-room-form">
        <div class="modal-body">
          <input type="hidden" id="admin-room-id" />

          <div class="route-input-group">
            <label>Campus Building:</label>
            <select id="admin-room-location" class="select-control" required></select>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 10px;">
            <div class="route-input-group">
              <label>Room Number:</label>
              <input type="text" id="admin-room-number" class="search-input" placeholder="e.g., 301" required />
            </div>
            <div class="route-input-group">
              <label>Room / Office Name:</label>
              <input type="text" id="admin-room-name" class="search-input" placeholder="e.g., IT Computer Lab 4" required />
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div class="route-input-group">
              <label>Floor Level:</label>
              <input type="number" id="admin-room-floor" min="1" max="10" value="1" class="search-input" required />
            </div>
            <div class="route-input-group">
              <label>Room Type:</label>
              <select id="admin-room-type" class="select-control">
                <option value="Classroom">Classroom</option>
                <option value="Laboratory">Laboratory</option>
                <option value="Office">Office</option>
                <option value="Facility">Facility</option>
                <option value="Clinic">Clinic</option>
                <option value="Library">Library</option>
              </select>
            </div>
          </div>

          <div class="route-input-group">
            <label>Department / In-Charge:</label>
            <input type="text" id="admin-room-dept" class="search-input" placeholder="e.g., Department of Information Technology" />
          </div>

          <div class="route-input-group">
            <label>Description / Equipment:</label>
            <textarea id="admin-room-desc" class="search-input" rows="2" placeholder="e.g., 40 Desktop PCs with Cisco routers"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary modal-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Room</button>
        </div>
      </form>
    </div>
  </div>

  <!-- 4. Admin Feedback Response Modal -->
  <div id="admin-feedback-modal" class="modal-overlay">
    <div class="modal-card">
      <div class="modal-header">
        <h3>Respond to Campus Report</h3>
        <button class="modal-close-btn">&times;</button>
      </div>
      <form id="admin-feedback-form">
        <div class="modal-body">
          <input type="hidden" id="admin-fb-id" />
          <div>
            <h4 id="admin-fb-subject" style="font-size: 1rem; color: #0f172a; margin-bottom: 4px;"></h4>
            <p id="admin-fb-message" style="font-size: 0.85rem; color: #475569; background: #f8fafc; padding: 10px; border-radius: 6px;"></p>
          </div>

          <div class="route-input-group">
            <label>Change Status:</label>
            <select id="admin-fb-status" class="select-control">
              <option value="pending">Pending</option>
              <option value="under_review">Under Review / Maintenance Dispatched</option>
              <option value="resolved">Resolved / Action Completed</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div class="route-input-group">
            <label>Official Administrator Response:</label>
            <textarea id="admin-fb-response" class="search-input" rows="3" placeholder="Explain the resolution or updates to the submitter..." required></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary modal-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Response</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Toast Notification Box -->
  <div id="toast-notifications-box" class="toast-container"></div>

  <!-- Global Loading Indicator -->
  <div id="global-loading-indicator" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.45); z-index: 5000; align-items: center; justify-content: center; backdrop-filter: blur(2px);">
    <div style="background: white; padding: 20px 30px; border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.2); display: flex; align-items: center; gap: 14px;">
      <div style="width: 24px; height: 24px; border: 3px solid #e2e8f0; border-top-color: #166534; border-radius: 50%; animation: spin 0.8s linear infinite;"></div>
      <span id="loading-indicator-label" style="font-weight: 600; color: #1e293b; font-size: 0.9rem;">Processing...</span>
    </div>
  </div>
  <style>
    @keyframes spin { 100% { transform: rotate(360deg); } }
  </style>

  <!-- Leaflet Map JS -->
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

  <!-- Scripts -->
  <script src="js/api.js"></script>
  <script src="js/admin.js"></script>

</body>
</html>
