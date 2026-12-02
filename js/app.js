// Master Application Coordinator & State Controller

const App = {
  currentTab: 'map',
  locations: [],
  categories: [],
  unreadTripIds: [],

  async init() {
    console.log('Starting CvSU Silang Campus Navigation & Information System...');

    // Live Header Clock
    this.startClock();
    this.loadUnreadTrips();
    this.updateMyTripsCount();

    // Check existing auth
    if (API.token) {
      await API.getMe();
    }
    this.updateUserUI();

    // Initialize sub-modules
    CampusMap.init();
    GPS.init();
    Navigation.init();
    Directory.init();
    Feedback.init();

    // Bind UI tabs & buttons
    this.bindEvents();

    // Load initial data
    await this.loadInitialData();

    // Check for direct tab in hash (e.g. #directory, #feedback)
    const hash = window.location.hash.replace('#', '');
    if (['map', 'directory', 'history', 'feedback'].includes(hash)) {
      this.switchTab(hash);
    } else {
      this.switchTab('map');
    }
  },

  startClock() {
    const clockEl = document.getElementById('live-clock');
    if (!clockEl) return;
    const update = () => {
      const now = new Date();
      clockEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    };
    update();
    setInterval(update, 1000);
  },

  bindEvents() {
    // Navigation Tabs
    const tabBtns = document.querySelectorAll('.nav-tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tab = e.currentTarget.getAttribute('data-tab');
        this.switchTab(tab);
      });
    });

    // Quick Role Demo Switcher - removed (admin-only feature moved to admin.php)

    // Auth Modal Forms
    const loginForm = document.getElementById('auth-login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleManualLogin();
      });
    }

    const regForm = document.getElementById('auth-register-form');
    if (regForm) {
      regForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleManualRegister();
      });
    }

    // Map Search with Autocomplete
    const mapSearch = document.getElementById('map-search-input');
    const autoDropdown = document.getElementById('map-autocomplete-dropdown');
    if (mapSearch && autoDropdown) {
      mapSearch.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        this.renderMapAutocomplete(query);
      });

      // Close dropdown when clicking outside
      document.addEventListener('click', (e) => {
        if (!mapSearch.contains(e.target) && !autoDropdown.contains(e.target)) {
          autoDropdown.style.display = 'none';
        }
      });
    }

    // Modal Close buttons
    document.querySelectorAll('.modal-close-btn, .modal-cancel-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const modal = e.target.closest('.modal-overlay');
        if (modal) modal.classList.remove('active');
      });
    });

    // Close modal on background click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('active');
      });
    });

    // GPS & Simulator Floating Map Controls
    const myLocBtn = document.getElementById('btn-map-my-location');
    if (myLocBtn) {
      myLocBtn.addEventListener('click', () => {
        if (GPS.isTracking) {
          GPS.stopTracking();
          myLocBtn.classList.remove('active');
          myLocBtn.title = 'Center on my GPS Location';
          this.notify('Live location stopped.', 'info');
          return;
        }

        if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
          this.notify('My GPS needs a secure HTTPS connection (or localhost) and browser location permission.', 'warning');
          return;
        }

        GPS.clearCurrentLocation();
        let centeredOnFix = false;
        GPS.toggleTracking((lat, lng, fix) => {
          const accuracy = Math.round(fix?.accuracy || GPS.accuracy || 0);
          myLocBtn.title = `Live location accuracy: about ${accuracy} m`;
          myLocBtn.classList.add('active');
          if (!centeredOnFix && accuracy <= 100) {
            centeredOnFix = true;
            CampusMap.flyToLocation(lat, lng, GPS.getLocationZoom(accuracy));
          }
        }, (message) => {
          myLocBtn.classList.remove('active');
          myLocBtn.title = 'Could not get current location';
          GPS.stopTracking();
          this.notify(message, 'warning');
        });
        myLocBtn.title = 'Waiting for a fresh device location…';
        myLocBtn.classList.add('active');
        this.notify('Getting a fresh location. Keep the map open for several seconds so it can choose the best GPS reading.', 'info');
        window.setTimeout(() => {
          if (!GPS.isTracking || centeredOnFix) return;
          const bestFix = GPS.useBestPosition();
          if (bestFix) {
            centeredOnFix = true;
            const accuracy = Math.round(bestFix.accuracy);
            myLocBtn.title = `Best available location accuracy: about ${accuracy} m`;
            this.notify(`Centered on the best available location. Device accuracy is about ±${accuracy} m.`, accuracy <= 100 ? 'success' : 'warning');
          } else {
            this.notify('No usable GPS reading yet. Check Chrome location permission, device location services, and try near a window or outdoors.', 'warning');
          }
        }, 12000);
      });
    }

    const resetViewBtn = document.getElementById('btn-map-reset-view');
    if (resetViewBtn) {
      resetViewBtn.addEventListener('click', () => {
        CampusMap.resetView();
      });
    }

    // Simulation Jump Buttons
    document.querySelectorAll('.btn-sim-jump').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const lat = parseFloat(e.currentTarget.getAttribute('data-lat'));
        const lng = parseFloat(e.currentTarget.getAttribute('data-lng'));
        const name = e.currentTarget.getAttribute('data-name');
        GPS.setSimulatedLocation(lat, lng, name);
      });
    });

    // Simulation Speed Toggle
    const speedSelect = document.getElementById('sim-speed-select');
    if (speedSelect) {
      speedSelect.addEventListener('change', (e) => {
        GPS.setSimulationSpeed(parseFloat(e.target.value));
      });
    }
  },

  switchTab(tab) {
    this.currentTab = tab;
    window.location.hash = tab;

    // Update nav tab buttons
    document.querySelectorAll('.nav-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
    });

    // Update tab panes
    document.querySelectorAll('.tab-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === `tab-pane-${tab}`);
    });

    if (tab === 'map') {
      setTimeout(() => {
        if (CampusMap.map) CampusMap.map.invalidateSize();
      }, 100);
    } else if (tab === 'directory') {
      Directory.loadDirectory();
    } else if (tab === 'history') {
      this.clearUnreadTrips();
      this.loadHistoryTab();
    } else if (tab === 'feedback') {
      Feedback.loadFeedbackTab();
    }
  },

  async loadInitialData() {
    try {
      const [locRes, catRes] = await Promise.all([
        API.getLocations(),
        API.getCategories()
      ]);

      this.locations = locRes.locations || [];
      this.categories = catRes.categories || [];

      // Render map markers
      CampusMap.renderLocations(this.locations);

      // Populate navigation dropdowns
      this.populateNavigationDropdowns();

      // Render category filter pills
      this.renderCategoryPills();

      // Populate feedback location select
      const fbSelect = document.getElementById('feedback-location-select');
      if (fbSelect) {
        fbSelect.innerHTML = '<option value="">-- General Campus (No Specific Building) --</option>';
        this.locations.forEach(l => {
          fbSelect.innerHTML += `<option value="${l.location_id}">${l.building_code} - ${l.location_name}</option>`;
        });
      }
    } catch (err) {
      console.error('Failed to load initial campus data:', err);
    }
  },

  populateNavigationDropdowns() {
    const startSelect = document.getElementById('route-start-select');
    const endSelect = document.getElementById('route-end-select');

    if (startSelect) {
      startSelect.innerHTML = `
        <option value="gps">📍 My Current Location (GPS)</option>
      `;
      this.locations.forEach(l => {
        startSelect.innerHTML += `<option value="${l.location_id}">${l.building_code} - ${l.location_name}</option>`;
      });
      startSelect.value = 'gps';
    }

    if (endSelect) {
      endSelect.innerHTML = `
        <option value="">-- Choose Destination Building --</option>
      `;
      this.locations.forEach(l => {
        endSelect.innerHTML += `<option value="${l.location_id}">${l.building_code} - ${l.location_name}</option>`;
      });
    }
  },

  renderCategoryPills() {
    const container = document.getElementById('map-category-pills');
    if (!container) return;

    container.innerHTML = `
      <div class="category-pill active" data-cat="all">All Buildings</div>
    `;

    this.categories.forEach(c => {
      container.innerHTML += `
        <div class="category-pill" data-cat="${c.category_id}">
          <span style="color: ${c.color}">●</span> ${c.category_name}
        </div>
      `;
    });

    container.querySelectorAll('.category-pill').forEach(pill => {
      pill.addEventListener('click', (e) => {
        container.querySelectorAll('.category-pill').forEach(p => p.classList.remove('active'));
        e.currentTarget.classList.add('active');
        const cat = e.currentTarget.getAttribute('data-cat');
        CampusMap.renderLocations(this.locations, cat);
      });
    });
  },

  renderMapAutocomplete(query) {
    const dropdown = document.getElementById('map-autocomplete-dropdown');
    if (!dropdown) return;

    if (!query) {
      dropdown.style.display = 'none';
      return;
    }

    const matches = this.locations.filter(l =>
      l.location_name.toLowerCase().includes(query) ||
      l.building_code.toLowerCase().includes(query) ||
      (l.description && l.description.toLowerCase().includes(query))
    ).slice(0, 6);

    if (matches.length === 0) {
      dropdown.style.display = 'none';
      return;
    }

    dropdown.innerHTML = matches.map(l => `
      <div class="autocomplete-item" onclick="App.selectSearchResult(${l.location_id}, '${l.location_name.replace(/'/g, "\\'")}', ${l.latitude}, ${l.longitude})">
        <strong>${l.building_code} - ${l.location_name}</strong>
        <span>${l.category_name} • ${l.operating_hours || 'Open'}</span>
      </div>
    `).join('');

    dropdown.style.display = 'block';
  },

  selectSearchResult(id, name, lat, lng) {
    document.getElementById('map-search-input').value = name;
    document.getElementById('map-autocomplete-dropdown').style.display = 'none';
    CampusMap.flyToLocation(lat, lng, 20);

    // Prompt navigation
    this.setNavigationDestination(id, name, lat, lng);
  },

  setNavigationStart(id, name, lat, lng) {
    Navigation.setStart(id, name, lat, lng);
    this.notify(`Starting point set to: ${name}`, 'info');
  },

  setNavigationDestination(id, name, lat, lng) {
    Navigation.setDestination(id, name, lat, lng);
    this.notify(`Destination set to: ${name}`, 'info');
  },

  // Role Switching & Auth Handling - simplified (no admin role switching on user page)
  async handleManualLogin() {
    const email = document.getElementById('auth-login-email').value.trim();
    const pass = document.getElementById('auth-login-pass').value;

    try {
      this.setLoading(true, 'Signing in...');
      await API.login(email, pass);
      this.updateUserUI();
      this.closeModal('auth-modal');
      this.notify(`Welcome, ${API.currentUser.full_name}!`, 'success');
    } catch (err) {
      this.notify(err.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  async handleManualRegister() {
    const name = document.getElementById('auth-reg-name').value.trim();
    const email = document.getElementById('auth-reg-email').value.trim();
    const pass = document.getElementById('auth-reg-pass').value;
    const role = document.getElementById('auth-reg-role').value;
    const dept = document.getElementById('auth-reg-dept').value.trim();

    try {
      this.setLoading(true, 'Creating account...');
      await API.register(name, email, pass, role, dept);
      this.updateUserUI();
      this.closeModal('auth-modal');
      this.notify('Account created and logged in!', 'success');
    } catch (err) {
      this.notify(err.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  updateUserUI() {
    const badge     = document.getElementById('header-user-display');
    const btnLogin  = document.getElementById('btn-user-login');
    const btnLogout = document.getElementById('btn-user-logout');
    const btnAdmin  = document.getElementById('btn-header-admin');

    if (btnAdmin) {
      btnAdmin.style.display = API.currentUser?.role === 'admin' ? 'inline-flex' : 'none';
    }

    const navTabs = document.querySelector('.nav-tabs');
    if (navTabs) {
      navTabs.style.display = API.currentUser?.role === 'admin' ? 'none' : '';
    }

    if (!badge) return;

    if (API.currentUser) {
      badge.innerHTML = `
        <span class="role-pill ${API.currentUser.role}">${API.currentUser.role}</span>
        <span style="font-weight: 600;">${API.currentUser.full_name.split(' ')[0]}</span>
      `;
      if (btnLogin)  btnLogin.style.display  = 'none';
      if (btnLogout) btnLogout.style.display  = 'inline-flex';
    } else {
      badge.innerHTML = `
        <span class="role-pill guest">Visitor</span>
        <span>Guest</span>
      `;
      if (btnLogin)  btnLogin.style.display  = 'inline-flex';
      if (btnLogout) btnLogout.style.display  = 'none';
    }
  },

  handleLogout() {
    this.openModal('logout-confirm-modal');
  },

  confirmLogout() {
    API.clearAuth(); // clears cvsu_auth_token + cvsu_current_user
    localStorage.removeItem('campus_nav_token');
    localStorage.removeItem('campus_nav_user');
    window.location.href = 'login.php';
  },

  // Navigation History Tab
  async loadHistoryTab() {
    const container = document.getElementById('history-list-container');
    if (!container) return;

    try {
      this.setLoading(true, 'Loading navigation history...');
      const response = await API.getHistory();
      const list = response.history || [];

      if (list.length === 0) {
        container.innerHTML = `
          <div style="text-align: center; padding: 48px; background: white; border-radius: 12px; border: 1px dashed #cbd5e1;">
            <div style="font-size: 2.2rem; margin-bottom: 8px;">🧭</div>
            <h3 style="color: #334155;">No navigation history recorded yet</h3>
            <p style="color: #64748b; font-size: 0.9rem; margin-top: 4px;">Search for any building on the map and calculate directions to start tracking trips!</p>
          </div>
        `;
        return;
      }

      container.innerHTML = list.map(item => `
        <div style="background: white; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
          <div>
            <div style="font-size: 0.75rem; color: #64748b;">
              Trip recorded on: ${new Date(item.visited_at).toLocaleString()}
            </div>
            <div style="font-size: 1rem; font-weight: 700; color: #0f172a; margin: 4px 0;">
              ${item.start_name || 'My Location'} ➔ <span style="color: #166534;">${item.destination_name}</span>
            </div>
            <div style="font-size: 0.8rem; color: #475569;">
              Distance: <strong>${item.distance || 0}m</strong> • Driving time: ~<strong>${item.walking_time || 1} min</strong>
            </div>
          </div>
          <button class="btn btn-primary btn-sm" onclick="App.repeatTrip(${item.destination_id}, '${item.destination_name.replace(/'/g, "\\'")}', ${item.dest_lat}, ${item.dest_lng})">
            Repeat Navigation
          </button>
        </div>
      `).join('');
    } catch (err) {
      this.notify(err.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  loadUnreadTrips() {
    try {
      const saved = JSON.parse(localStorage.getItem('cvsu_unread_trip_ids') || '[]');
      this.unreadTripIds = Array.isArray(saved) ? saved : [];
    } catch (_) {
      this.unreadTripIds = [];
    }
  },

  updateMyTripsCount() {
    const badge = document.getElementById('my-trips-count');
    if (!badge) return;
    const count = this.unreadTripIds.length;
    badge.textContent = count > 99 ? '99+' : String(count);
    badge.style.display = count ? 'inline-flex' : 'none';
    badge.setAttribute('aria-label', `${count} unread saved ${count === 1 ? 'trip' : 'trips'}`);
  },

  addUnreadTrip(historyId) {
    if (!historyId) return;
    const id = String(historyId);
    if (!this.unreadTripIds.includes(id)) this.unreadTripIds.push(id);
    localStorage.setItem('cvsu_unread_trip_ids', JSON.stringify(this.unreadTripIds));
    this.updateMyTripsCount();
  },

  clearUnreadTrips() {
    this.unreadTripIds = [];
    localStorage.removeItem('cvsu_unread_trip_ids');
    this.updateMyTripsCount();
  },

  repeatTrip(destId, destName, destLat, destLng) {
    this.switchTab('map');
    this.setNavigationDestination(destId, destName, destLat, destLng);
  },

  // Modals
  openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
  },

  closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('active');
  },

  // Toast Notification System
  notify(message, type = 'info') {
    const container = document.getElementById('toast-notifications-box');
    if (!container) return;

    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ'
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span style="font-weight: 800; font-size: 1.1rem;">${icons[type] || 'ℹ'}</span>
      <span style="flex: 1;">${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(20px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  },

  setGpsAccuracyStatus(accuracy) {
    if (!Number.isFinite(accuracy) || accuracy <= 100) return;
    const rounded = Math.round(accuracy);
    const btn = document.getElementById('btn-map-my-location');
    if (btn) btn.title = `Location accuracy: about ±${rounded} m`;
  },

  // Global loading overlay
  setLoading(isLoading, text = 'Loading...') {
    const loader = document.getElementById('global-loading-indicator');
    const label = document.getElementById('loading-indicator-label');
    if (loader) {
      loader.style.display = isLoading ? 'flex' : 'none';
      if (label && text) label.textContent = text;
    }
  }
};

window.App = App;

// Bootstrap on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
