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
    <div class="modal-card" style="max-width: 700px;">
      <div class="modal-header">
        <div class="modal-header-content">
          <div class="modal-header-icon">🏛️</div>
          <div>
            <h3 id="admin-loc-modal-title">Campus Building Details</h3>
            <p>Register or update physical building info & GPS coordinates</p>
          </div>
        </div>
        <button class="modal-close-btn" title="Close Modal">&times;</button>
      </div>
      <form id="admin-location-form">
        <div class="modal-body">
          <input type="hidden" id="admin-loc-id" />

          <!-- Section 1: Identification -->
          <div class="modal-section-card">
            <div class="modal-section-title">
              <span>🏷️</span> Building Identification & Classification
            </div>
            <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 12px;">
              <div class="route-input-group">
                <label>Building / Facility Name:</label>
                <input type="text" id="admin-loc-name" class="search-input" placeholder="e.g., Academic Building 3 (IT)" required />
              </div>
              <div class="route-input-group">
                <label>Building Code:</label>
                <input type="text" id="admin-loc-code" class="search-input" placeholder="ACAD-03" required />
              </div>
            </div>

            <div class="route-input-group">
              <label>Classification Category:</label>
              <select id="admin-loc-category" class="select-control" required></select>
            </div>

            <div class="route-input-group">
              <label>Description & Purpose:</label>
              <textarea id="admin-loc-desc" class="search-input" rows="2" placeholder="Brief overview of departments, services, or units inside this building..."></textarea>
            </div>
          </div>

          <!-- Section 2: GPS Geospatial Location -->
          <div class="modal-section-card" style="background: #f0fdf4; border-color: #bbf7d0;">
            <div class="modal-section-title" style="color: var(--primary-800); border-bottom-color: #bbf7d0;">
              <span>📍</span> Geospatial Coordinates (Leaflet GPS Integration)
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
              <span style="font-size: 0.8rem; color: #166534;">Pin the precise latitude and longitude on the campus map:</span>
              <button type="button" class="btn btn-gold btn-sm" onclick="Admin.openMapCoordinatePicker()" style="box-shadow: 0 2px 6px rgba(245,158,11,0.3);">
                🎯 Open Map Picker
              </button>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
              <div class="route-input-group">
                <label>Latitude (°N):</label>
                <input type="number" step="any" id="admin-loc-lat" class="search-input" placeholder="14.241750" required />
              </div>
              <div class="route-input-group">
                <label>Longitude (°E):</label>
                <input type="number" step="any" id="admin-loc-lng" class="search-input" placeholder="120.979350" required />
              </div>
            </div>
          </div>

          <!-- Section 3: Facility Specifications & Contact -->
          <div class="modal-section-card">
            <div class="modal-section-title">
              <span>🏢</span> Specifications & Contact Information
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1.5fr; gap: 12px;">
              <div class="route-input-group">
                <label>Total Floor Count:</label>
                <input type="number" id="admin-loc-floors" min="1" max="15" value="1" class="search-input" />
              </div>
              <div class="route-input-group">
                <label>Operating Hours:</label>
                <input type="text" id="admin-loc-hours" class="search-input" value="7:00 AM - 7:00 PM (Mon-Sat)" />
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
              <div class="route-input-group">
                <label>Contact Phone / Intercom:</label>
                <input type="text" id="admin-loc-contact" class="search-input" placeholder="+63 (46) 414-0100" />
              </div>
              <div class="route-input-group">
                <label>Official Department Email:</label>
                <input type="email" id="admin-loc-email" class="search-input" placeholder="dept.silang@cvsu.edu.ph" />
              </div>
            </div>

            <div class="route-input-group">
              <label>Building Banner / Photo URL:</label>
              <input type="url" id="admin-loc-image" class="search-input" placeholder="https://example.com/building-photo.jpg" />
            </div>

            <label class="accessibility-toggle" style="margin-top: 4px;">
              <input type="checkbox" id="admin-loc-accessible" checked />
              <span>♿ Wheelchair accessible ramps and elevator paths available</span>
            </label>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary modal-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary" style="min-width: 150px;">💾 Save Location</button>
        </div>
      </form>
    </div>
  </div>

  <!-- 2. Admin Interactive Map Coordinate Picker Modal -->
  <div id="admin-map-picker-modal" class="modal-overlay">
    <div class="modal-card" style="max-width: 760px;">
      <div class="modal-header">
        <div class="modal-header-content">
          <div class="modal-header-icon" style="background: rgba(245,158,11,0.2); border-color: var(--gold-500); color: var(--gold-400);">🎯</div>
          <div>
            <h3>Interactive GPS Coordinate Picker</h3>
            <p>Click on campus grounds or drag the crosshair to capture coordinates</p>
          </div>
        </div>
        <button class="modal-close-btn" title="Close Modal">&times;</button>
      </div>
      <div class="modal-body">
        <div style="background: #e0f2fe; border: 1px solid #bae6fd; color: #0369a1; padding: 10px 14px; border-radius: 10px; font-size: 0.82rem; display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 1.1rem;">💡</span>
          <span><strong>Tip:</strong> Click anywhere on the map or drag the red marker to set the exact entrance or center coordinates of the building.</span>
        </div>
        <div id="admin-map-picker" class="admin-map-picker-container" style="border-radius: 12px; border: 2px solid var(--slate-200); box-shadow: inset 0 2px 6px rgba(0,0,0,0.06); height: 380px;"></div>
        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.85rem; background: #0f172a; color: white; padding: 12px 18px; border-radius: 12px;">
          <div>
            <span style="color: #94a3b8; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.5px;">Selected GPS Coordinates:</span><br>
            <span style="font-family: monospace; font-size: 0.95rem; font-weight: 700; color: var(--gold-400);">
              Lat: <span id="picker-display-lat">14.241160</span>, Lng: <span id="picker-display-lng">120.979009</span>
            </span>
          </div>
          <button type="button" class="btn btn-gold btn-sm" onclick="Admin.confirmPickedCoordinates()" style="font-weight: 700;">
            ✓ Use Coordinates
          </button>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary modal-cancel-btn">Close</button>
        <button type="button" class="btn btn-primary" onclick="Admin.confirmPickedCoordinates()">
          Apply to Location Form
        </button>
      </div>
    </div>
  </div>

  <!-- 3. Admin Room Add Modal -->
  <div id="admin-room-modal" class="modal-overlay">
    <div class="modal-card" style="max-width: 640px;">
      <div class="modal-header">
        <div class="modal-header-content">
          <div class="modal-header-icon">🚪</div>
          <div>
            <h3 id="admin-room-modal-title">Register Campus Room / Office</h3>
            <p>Allocate academic classrooms, labs, offices, and facilities</p>
          </div>
        </div>
        <button class="modal-close-btn" title="Close Modal">&times;</button>
      </div>
      <form id="admin-room-form">
        <div class="modal-body">
          <input type="hidden" id="admin-room-id" />

          <div class="modal-section-card">
            <div class="modal-section-title">
              <span>🏢</span> Location & Floor
            </div>
            <div class="route-input-group">
              <label>Campus Building:</label>
              <select id="admin-room-location" class="select-control" required></select>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
              <div class="route-input-group">
                <label>Floor Level:</label>
                <select id="admin-room-floor" class="select-control" required>
                  <option value="1">1st Floor (Ground Level)</option>
                  <option value="2">2nd Floor</option>
                  <option value="3">3rd Floor</option>
                  <option value="4">4th Floor</option>
                  <option value="5">5th Floor</option>
                </select>
              </div>
              <div class="route-input-group">
                <label>Room Category / Type:</label>
                <select id="admin-room-type" class="select-control">
                  <option value="Classroom">Classroom / Lecture Hall</option>
                  <option value="Laboratory">Laboratory / Computer Lab</option>
                  <option value="Office">Administrative Office</option>
                  <option value="Facility">Facility / Amenity</option>
                  <option value="Clinic">Medical / Dental Clinic</option>
                  <option value="Library">Library Study Room</option>
                </select>
              </div>
            </div>
          </div>

          <div class="modal-section-card">
            <div class="modal-section-title">
              <span>🏷️</span> Room Identification & Assignment
            </div>
            <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 12px;">
              <div class="route-input-group">
                <label>Room Number:</label>
                <input type="text" id="admin-room-number" class="search-input" placeholder="e.g., 301" required />
              </div>
              <div class="route-input-group">
                <label>Room / Office Full Name:</label>
                <input type="text" id="admin-room-name" class="search-input" placeholder="e.g., IT Computer Lab 4" required />
              </div>
            </div>

            <div class="route-input-group">
              <label>Department / College In-Charge:</label>
              <input type="text" id="admin-room-dept" class="search-input" placeholder="e.g., Department of Information Technology" />
            </div>

            <div class="route-input-group">
              <label>Equipment & Room Specifications:</label>
              <textarea id="admin-room-desc" class="search-input" rows="2" placeholder="e.g., 40 Desktop PCs with Cisco routers, air-conditioned, smart projector"></textarea>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary modal-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary" style="min-width: 140px;">💾 Save Room</button>
        </div>
      </form>
    </div>
  </div>

  <!-- 4. Admin Feedback Response Modal -->
  <div id="admin-feedback-modal" class="modal-overlay">
    <div class="modal-card" style="max-width: 600px;">
      <div class="modal-header">
        <div class="modal-header-content">
          <div class="modal-header-icon" style="background: rgba(239,68,68,0.15); border-color: #fca5a5; color: #ef4444;">💬</div>
          <div>
            <h3>Campus Report & Feedback Resolution</h3>
            <p>Take administrative action or reply to campus concerns</p>
          </div>
        </div>
        <button class="modal-close-btn" title="Close Modal">&times;</button>
      </div>
      <form id="admin-feedback-form">
        <div class="modal-body">
          <input type="hidden" id="admin-fb-id" />

          <div class="modal-section-card" style="background: #f8fafc;">
            <div class="modal-section-title">
              <span>📋</span> Submitter Report Details
            </div>
            <h4 id="admin-fb-subject" style="font-size: 1.05rem; color: #0f172a; margin-bottom: 6px; font-weight: 700;"></h4>
            <p id="admin-fb-message" style="font-size: 0.88rem; color: #334155; background: white; padding: 12px; border-radius: 8px; border: 1px solid #e2e8f0; line-height: 1.5;"></p>
            <div id="admin-fb-meta" style="font-size: 0.78rem; color: #64748b; margin-top: 4px;"></div>
          </div>

          <div class="modal-section-card">
            <div class="modal-section-title">
              <span>⚙️</span> Update Action & Status
            </div>
            <div class="route-input-group">
              <label>Administrative Status:</label>
              <select id="admin-fb-status" class="select-control">
                <option value="pending">⏳ Pending Review</option>
                <option value="under_review">🔧 Under Review / Maintenance Dispatched</option>
                <option value="resolved">✅ Resolved / Action Completed</option>
                <option value="archived">📁 Archived</option>
              </select>
            </div>

            <div class="route-input-group">
              <label>Official Response / Resolution Notes:</label>
              <textarea id="admin-fb-response" class="search-input" rows="3" placeholder="Provide feedback or update to the submitter (e.g. Maintenance team has inspected and repaired the facility)..." required></textarea>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary modal-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary" style="min-width: 140px;">Send Official Response</button>
        </div>
      </form>
    </div>
  </div>

  <!-- 5. NEW: Custom Confirmation Pop-up Modal (replaces browser confirm) -->
  <div id="admin-confirm-modal" class="modal-overlay">
    <div class="modal-card confirm-modal-card">
      <div class="modal-body" style="padding: 32px 24px; text-align: center;">
        <div id="confirm-modal-icon" class="confirm-icon-box confirm-icon-danger">
          ⚠️
        </div>
        <h3 id="confirm-modal-title" style="font-size: 1.25rem; font-weight: 800; color: #0f172a; margin-bottom: 8px;">
          Confirm Action
        </h3>
        <p id="confirm-modal-message" style="font-size: 0.9rem; color: #64748b; line-height: 1.5; margin-bottom: 20px;">
          Are you sure you want to proceed with this action? This operation cannot be undone.
        </p>
        <div style="display: flex; gap: 10px; justify-content: center;">
          <button type="button" class="btn btn-secondary" onclick="Admin.closeModal('admin-confirm-modal')" style="min-width: 110px;">
            Cancel
          </button>
          <button type="button" id="confirm-modal-proceed-btn" class="btn btn-danger" style="min-width: 140px;">
            Yes, Proceed
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- 6. NEW: Detailed Facility & Record Inspector Modal -->
  <div id="admin-detail-modal" class="modal-overlay">
    <div class="modal-card" style="max-width: 650px;">
      <div class="modal-header">
        <div class="modal-header-content">
          <div class="modal-header-icon" id="detail-modal-header-icon">🔍</div>
          <div>
            <h3 id="detail-modal-title">Facility Details</h3>
            <p id="detail-modal-subtitle">Comprehensive campus record information</p>
          </div>
        </div>
        <button class="modal-close-btn" title="Close Modal">&times;</button>
      </div>
      <div id="detail-modal-body" class="modal-body">
        <!-- Injected via JavaScript -->
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary modal-cancel-btn">Close</button>
        <button type="button" id="detail-modal-action-btn" class="btn btn-primary">Edit Record</button>
      </div>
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
