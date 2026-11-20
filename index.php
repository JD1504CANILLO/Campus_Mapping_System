<?php
// Cavite State University - Silang Campus
// Smart Campus Navigation & Information System
// Master Entry Point for Apache / XAMPP

require_once __DIR__ . DIRECTORY_SEPARATOR . 'db.php';

// Verify and initialize MySQL connection
CampusDB::getConnection();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CvSU Silang Campus - Smart Navigation & Information System</title>
  
  <!-- Leaflet CSS for Digital Map Integration -->
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  
  <!-- System Stylesheet -->
  <link rel="stylesheet" href="css/styles.css" />
</head>
<body>

  <!-- Top Application Header -->
  <header class="app-header">
    <div class="header-container">
      <div class="brand-section">
        <div class="brand-logo-badge">CvSU</div>
        <div class="brand-text">
          <h1>CAVITE STATE UNIVERSITY <span class="highlight">SILANG CAMPUS</span></h1>
          <p>Campus Navigation & Information System • Using GPS, Digital Maps & Central Database</p>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <nav class="nav-tabs">
        <button class="nav-tab-btn active" data-tab="map">
          <span>🗺️</span> <span>Campus Map & GPS</span>
        </button>
        <button class="nav-tab-btn" data-tab="directory">
          <span>🏢</span> <span>Campus Directory</span>
        </button>
        <button class="nav-tab-btn" data-tab="history">
          <span>🕒</span> <span>My Trips</span>
        </button>
        <button class="nav-tab-btn" data-tab="feedback">
          <span>📝</span> <span>Reports & Feedback</span>
        </button>
        <button class="nav-tab-btn" data-tab="admin">
          <span>⚙️</span> <span>Admin Dashboard</span>
        </button>
      </nav>

      <!-- Right Header Actions: Live Clock, Quick Role Switcher & User Profile -->
      <div class="header-user-section">
        <div id="live-clock" style="font-size: 0.82rem; font-family: monospace; color: var(--gold-500); font-weight: 700;"></div>
        
        <!-- Quick Role Switcher for instant live evaluation of all roles -->
        <select id="quick-role-select" class="quick-role-select" title="Switch User Role for Evaluation">
          <option value="guest">Role: Guest Visitor</option>
          <option value="student">Role: Student (Juan Dela Cruz)</option>
          <option value="faculty">Role: Faculty (Prof. Salvador)</option>
          <option value="admin">Role: Administrator (Admin Suite)</option>
        </select>

        <div id="header-user-display" class="user-badge" onclick="App.openModal('auth-modal')" style="cursor: pointer;" title="Click to Sign in or view profile">
          <span class="role-pill guest">Visitor</span>
          <span>Guest</span>
        </div>
      </div>
    </div>
  </header>

  <!-- Main Multi-Module View Container -->
  <main class="app-main">

    <!-- 1. CAMPUS MAP & NAVIGATION TAB -->
    <section id="tab-pane-map" class="tab-pane active">
      <div class="map-view-container">
        
        <!-- Left Map Sidebar -->
        <aside class="map-sidebar">
          <div class="sidebar-header">
            <h2><span>🧭</span> Campus Navigation & GPS</h2>
          </div>

          <div class="sidebar-content">
            <!-- Search Input with Live Autocomplete -->
            <div class="search-wrapper">
              <span class="search-icon">🔍</span>
              <input type="text" id="map-search-input" class="search-input" placeholder="Search building, room, or office..." autocomplete="off" />
              <div id="map-autocomplete-dropdown" class="autocomplete-dropdown"></div>
            </div>

            <!-- Category Filter Pills -->
            <div class="category-filter-section">
              <label>Filter by Category</label>
              <div id="map-category-pills" class="category-pills">
                <!-- Injected via JavaScript -->
              </div>
            </div>

            <!-- Route Finder Box -->
            <div class="route-finder-box">
              <div class="route-finder-title">
                <span>Walking Route Finder</span>
                <button id="btn-swap-route" class="btn btn-secondary btn-sm" title="Swap Start and Destination">⇅ Swap</button>
              </div>

              <div class="route-input-group">
                <label>Starting Point:</label>
                <select id="route-start-select" class="select-control">
                  <option value="gps">📍 My Current Location (GPS / Simulated)</option>
                </select>
              </div>

              <div class="route-input-group">
                <label>Destination Building / Facility:</label>
                <select id="route-end-select" class="select-control">
                  <option value="">-- Select Destination --</option>
                </select>
              </div>

              <label class="accessibility-toggle">
                <input type="checkbox" id="route-accessible-toggle" />
                <span>Wheelchair accessible route (ramps & elevators only)</span>
              </label>

              <div style="display: flex; gap: 8px;">
                <button id="btn-find-route" class="btn btn-primary btn-block">
                  <span>🧭</span> Calculate Route
                </button>
                <button id="btn-clear-route" class="btn btn-secondary" title="Clear Route">
                  ✕
                </button>
              </div>

              <!-- Route Result Card (Turn-by-turn guidance) -->
              <div id="route-result-card" class="route-result-card" style="display: none;">
                <div class="route-stats-row">
                  <div class="route-stat-item">
                    <span class="stat-label">Total Distance</span>
                    <span id="route-result-distance" class="stat-val">0m</span>
                  </div>
                  <div class="route-stat-item">
                    <span class="stat-label">Walking Time</span>
                    <span id="route-result-time" class="stat-val">0 min</span>
                  </div>
                  <div class="route-stat-item">
                    <span class="stat-label">Access Mode</span>
                    <span id="route-result-accessible" style="font-size: 0.8rem; font-weight: 700; color: #166534;">Standard</span>
                  </div>
                </div>

                <!-- Simulation Progress Indicator -->
                <div id="simulation-progress-row" style="display: none;">
                  <div style="display: flex; justify-content: space-between; font-size: 0.75rem; color: #166534; font-weight: 600; margin-bottom: 4px;">
                    <span id="simulation-progress-label">Progress: 0%</span>
                    <span>Simulated Walker</span>
                  </div>
                  <div style="background: #e2e8f0; height: 6px; border-radius: 999px; overflow: hidden;">
                    <div id="simulation-progress-bar" style="background: #166534; height: 100%; width: 0%; transition: width 0.2s;"></div>
                  </div>
                </div>

                <div>
                  <h4 style="font-size: 0.82rem; font-weight: 700; color: var(--slate-700); margin-bottom: 6px;">
                    Turn-by-Turn Directions:
                  </h4>
                  <ul id="route-steps-container" class="route-steps-list"></ul>
                </div>

                <div style="display: flex; gap: 8px;">
                  <button id="btn-start-simulation" class="btn btn-gold btn-sm btn-block">
                    ▶ Start Walking Simulation
                  </button>
                  <button id="btn-save-trip" class="btn btn-secondary btn-sm" title="Save to My Trips">
                    💾 Save
                  </button>
                </div>
              </div>
            </div>

            <!-- GPS Campus Walkthrough Simulator Controls -->
            <div class="gps-simulator-bar">
              <div class="simulator-header">
                <span>📍 Campus Location Simulator</span>
                <select id="sim-speed-select" style="background: #334155; color: white; border: none; border-radius: 4px; padding: 2px 6px; font-size: 0.72rem;">
                  <option value="1">1x Speed</option>
                  <option value="2">2x Speed</option>
                  <option value="5">5x Speed</option>
                </select>
              </div>
              <p style="font-size: 0.75rem; color: #cbd5e1; margin-bottom: 4px;">
                Instantly place your position anywhere on campus:
              </p>
              <div class="simulator-controls">
                <button class="btn btn-secondary btn-sm btn-sim-jump" data-lat="14.240650" data-lng="120.978600" data-name="Campus Main Gate">
                  Gate
                </button>
                <button class="btn btn-secondary btn-sm btn-sim-jump" data-lat="14.241150" data-lng="120.978800" data-name="Admin Building">
                  Admin
                </button>
                <button class="btn btn-secondary btn-sm btn-sim-jump" data-lat="14.241750" data-lng="120.979350" data-name="Academic Building 3 (IT)">
                  Bldg 3 (IT)
                </button>
                <button class="btn btn-secondary btn-sm btn-sim-jump" data-lat="14.241250" data-lng="120.979450" data-name="Library">
                  Library
                </button>
                <button class="btn btn-secondary btn-sm btn-sim-jump" data-lat="14.241850" data-lng="120.978550" data-name="Gymnasium">
                  Gym
                </button>
              </div>
            </div>
          </div>
        </aside>

        <!-- Right Leaflet Map Canvas -->
        <div class="map-canvas-wrapper">
          <div id="leaflet-map"></div>

          <!-- Floating Map View Controls -->
          <div class="map-floating-controls">
            <button id="btn-map-my-location" class="floating-btn" title="Center on my GPS Location">
              <span>📍</span> <span>My GPS</span>
            </button>
            <button id="btn-map-reset-view" class="floating-btn" title="Reset Campus View">
              <span>🎯</span> <span>Reset View</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. CAMPUS DIRECTORY & FACILITIES TAB -->
    <section id="tab-pane-directory" class="tab-pane">
      <div class="directory-container">
        <div class="page-intro-header">
          <div>
            <h2>Campus Information Directory</h2>
            <p>Comprehensive catalog of academic buildings, administrative offices, laboratories, and student facilities.</p>
          </div>
          <button class="btn btn-primary" onclick="App.openModal('feedback-modal')">
            <span>📝</span> Submit Facility Report / Suggestion
          </button>
        </div>

        <div class="directory-toolbar">
          <div style="flex: 1; min-width: 280px; position: relative;">
            <input type="text" id="directory-search-input" class="search-input" placeholder="Search buildings, rooms, offices, or departments..." />
          </div>
          <div style="min-width: 220px;">
            <select id="directory-category-filter" class="select-control">
              <option value="all">All Categories</option>
            </select>
          </div>
        </div>

        <!-- Directory Cards Grid -->
        <div id="directory-cards-grid" class="directory-grid">
          <!-- Injected via JavaScript -->
        </div>
      </div>
    </section>

    <!-- 3. NAVIGATION HISTORY TAB -->
    <section id="tab-pane-history" class="tab-pane">
      <div class="directory-container">
        <div class="page-intro-header">
          <div>
            <h2>Navigation History & Recent Trips</h2>
            <p>Review your recent navigation sessions, distance traveled, and re-calculate directions with one click.</p>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="API.clearHistory().then(() => App.loadHistoryTab())">
            Clear Trip History
          </button>
        </div>

        <div id="history-list-container">
          <!-- Injected via JavaScript -->
        </div>
      </div>
    </section>

    <!-- 4. REPORTS & FEEDBACK TAB -->
    <section id="tab-pane-feedback" class="tab-pane">
      <div class="directory-container">
        <div class="page-intro-header">
          <div>
            <h2>Campus Suggestions & Facility Reports</h2>
            <p>Voice campus concerns, submit maintenance requests, or report facility condition issues directly to administration.</p>
          </div>
          <button class="btn btn-primary" onclick="App.openModal('feedback-modal')">
            <span>📝</span> Submit New Feedback
          </button>
        </div>

        <div id="feedback-list-container">
          <!-- Injected via JavaScript -->
        </div>
      </div>
    </section>

    <!-- 5. ADMINISTRATOR DASHBOARD TAB -->
    <section id="tab-pane-admin" class="tab-pane">
      <div class="admin-container">
        <div class="page-intro-header">
          <div>
            <h2>Campus Administration Dashboard</h2>
            <p>Manage campus buildings, GPS coordinates, room allocations, feedback status, and user records.</p>
          </div>
        </div>

        <!-- Admin Subnav -->
        <div class="admin-subnav">
          <button class="admin-subnav-btn active" data-subtab="overview">System Analytics</button>
          <button class="admin-subnav-btn" data-subtab="locations">Manage Locations & GPS</button>
          <button class="admin-subnav-btn" data-subtab="rooms">Manage Rooms & Offices</button>
          <button class="admin-subnav-btn" data-subtab="feedback">Review Feedback & Reports</button>
          <button class="admin-subnav-btn" data-subtab="users">User Accounts & Roles</button>
        </div>

        <!-- Subtab 1: Overview & Metrics -->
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

        <!-- Subtab 2: Manage Locations -->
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
    </section>

  </main>

  <!-- ==================== MODALS ==================== -->

  <!-- 1. Building Detail & Rooms Modal -->
  <div id="building-detail-modal" class="modal-overlay">
    <div class="modal-card">
      <div class="modal-header">
        <h3 id="modal-building-name">Building Information</h3>
        <button class="modal-close-btn">&times;</button>
      </div>
      <div id="modal-building-body" class="modal-body"></div>
    </div>
  </div>

  <!-- 2. Submit Feedback Modal -->
  <div id="feedback-modal" class="modal-overlay">
    <div class="modal-card">
      <div class="modal-header">
        <h3>Campus Feedback & Incident Report</h3>
        <button class="modal-close-btn">&times;</button>
      </div>
      <form id="feedback-submit-form">
        <div class="modal-body">
          <div class="route-input-group">
            <label>Specific Building / Location (Optional):</label>
            <select id="feedback-location-select" class="select-control"></select>
          </div>

          <div class="route-input-group">
            <label>Rating / Facility Condition:</label>
            <div style="font-size: 1.6rem; cursor: pointer; display: flex; gap: 4px;">
              <span class="star-rating-btn" data-rating="1" style="color: #f59e0b;">★</span>
              <span class="star-rating-btn" data-rating="2" style="color: #f59e0b;">★</span>
              <span class="star-rating-btn" data-rating="3" style="color: #f59e0b;">★</span>
              <span class="star-rating-btn" data-rating="4" style="color: #f59e0b;">★</span>
              <span class="star-rating-btn" data-rating="5" style="color: #f59e0b;">★</span>
            </div>
          </div>

          <div class="route-input-group">
            <label>Subject / Title:</label>
            <input type="text" id="feedback-subject-input" class="search-input" placeholder="e.g., Broken projector in room 302" required />
          </div>

          <div class="route-input-group">
            <label>Detailed Message or Suggestion:</label>
            <textarea id="feedback-message-input" class="search-input" rows="4" placeholder="Describe the inquiry or condition..." required></textarea>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div class="route-input-group">
              <label>Your Name:</label>
              <input type="text" id="feedback-user-name" class="search-input" placeholder="Juan Dela Cruz" />
            </div>
            <div class="route-input-group">
              <label>Email Address:</label>
              <input type="email" id="feedback-user-email" class="search-input" placeholder="student@cvsu.edu.ph" />
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary modal-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary">Submit Report</button>
        </div>
      </form>
    </div>
  </div>

  <!-- 3. Admin Location Add/Edit Modal (with Coordinate Picker) -->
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
              <button type="button" class="btn btn-gold btn-sm" onclick="Admin.pickCoordinatesForLocation()">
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

  <!-- 4. Admin Room Add Modal -->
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

  <!-- 5. Admin Feedback Response Modal -->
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

  <!-- 6. Auth Modal (Sign In / Register) -->
  <div id="auth-modal" class="modal-overlay">
    <div class="modal-card" style="max-width: 440px;">
      <div class="modal-header">
        <h3>User Authentication</h3>
        <button class="modal-close-btn">&times;</button>
      </div>
      <div class="modal-body">
        <!-- Auth Tabs Toggle -->
        <div style="display: flex; gap: 8px; border-bottom: 1px solid var(--slate-200); padding-bottom: 8px;">
          <button type="button" id="auth-toggle-login-btn" class="btn btn-secondary btn-sm" style="flex: 1; background: var(--primary-700); color: white;" onclick="document.getElementById('auth-login-section').style.display='block'; document.getElementById('auth-register-section').style.display='none';">Sign In</button>
          <button type="button" id="auth-toggle-reg-btn" class="btn btn-secondary btn-sm" style="flex: 1;" onclick="document.getElementById('auth-login-section').style.display='none'; document.getElementById('auth-register-section').style.display='block';">Create Account</button>
        </div>

        <!-- Login Form -->
        <div id="auth-login-section">
          <form id="auth-login-form" style="display: flex; flex-direction: column; gap: 12px; margin-top: 10px;">
            <div class="route-input-group">
              <label>Email Address:</label>
              <input type="email" id="auth-login-email" class="search-input" value="admin@cvsu.edu.ph" required />
            </div>
            <div class="route-input-group">
              <label>Password:</label>
              <input type="password" id="auth-login-pass" class="search-input" value="Admin@1234" required />
            </div>
            <button type="submit" class="btn btn-primary btn-block">Sign In</button>
          </form>
        </div>

        <!-- Register Form -->
        <div id="auth-register-section" style="display: none;">
          <form id="auth-register-form" style="display: flex; flex-direction: column; gap: 12px; margin-top: 10px;">
            <div class="route-input-group">
              <label>Full Name:</label>
              <input type="text" id="auth-reg-name" class="search-input" placeholder="Juan Dela Cruz" required />
            </div>
            <div class="route-input-group">
              <label>Email Address:</label>
              <input type="email" id="auth-reg-email" class="search-input" placeholder="juan@cvsu.edu.ph" required />
            </div>
            <div class="route-input-group">
              <label>Password (min. 6 characters):</label>
              <input type="password" id="auth-reg-pass" class="search-input" placeholder="••••••••" required />
            </div>
            <div class="route-input-group">
              <label>Account Role:</label>
              <select id="auth-reg-role" class="select-control">
                <option value="student">Student</option>
                <option value="guest">Campus Visitor / Guest</option>
                <option value="faculty">Faculty Member</option>
              </select>
            </div>
            <div class="route-input-group">
              <label>Department / College:</label>
              <input type="text" id="auth-reg-dept" class="search-input" placeholder="e.g., BS Information Technology" />
            </div>
            <button type="submit" class="btn btn-primary btn-block">Register Account</button>
          </form>
        </div>
      </div>
    </div>
  </div>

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

  <!-- Toast Notification Box -->
  <div id="toast-notifications-box" class="toast-container"></div>

  <!-- Leaflet Map JS -->
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

  <!-- Modular Application Scripts -->
  <script src="js/api.js"></script>
  <script src="js/map.js"></script>
  <script src="js/gps.js"></script>
  <script src="js/navigation.js"></script>
  <script src="js/directory.js"></script>
  <script src="js/feedback.js"></script>
  <script src="js/admin.js"></script>
  <script src="js/app.js"></script>

</body>
</html>
