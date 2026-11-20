// Dedicated Administrator Dashboard & Management Console (admin.js)

const Admin = {
  currentSubtab: 'overview',
  stats: null,
  locations: [],
  categories: [],
  rooms: [],
  feedbackList: [],
  usersList: [],
  pickerMap: null,
  pickerMarker: null,
  tempPickedLat: 14.241160,
  tempPickedLng: 120.979009,

  init() {
    this.bindEvents();
    this.checkAuthStatus();
  },

  bindEvents() {
    // Admin Subnav Buttons
    document.querySelectorAll('.admin-subnav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tab = e.currentTarget.getAttribute('data-subtab');
        this.switchSubtab(tab);
      });
    });

    // Admin Direct Login Form
    const loginForm = document.getElementById('admin-direct-login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('admin-login-email').value.trim();
        const pass = document.getElementById('admin-login-password').value;
        await this.handleLogin(email, pass);
      });
    }

    // Quick Admin Login Button
    const quickBtn = document.getElementById('btn-quick-admin-login');
    if (quickBtn) {
      quickBtn.addEventListener('click', async () => {
        await this.handleLogin('admin@cvsu.edu.ph', 'Admin@1234');
      });
    }

    // Logout Button — redirect to login.php
    const logoutBtn = document.getElementById('btn-admin-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        API.clearAuth(); // clears cvsu_auth_token + cvsu_current_user
        localStorage.removeItem('campus_nav_token');
        localStorage.removeItem('campus_nav_user');
        window.location.href = 'login.php';
      });
    }

    // Location Form
    const locForm = document.getElementById('admin-location-form');
    if (locForm) {
      locForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveLocation();
      });
    }

    // Room Form
    const roomForm = document.getElementById('admin-room-form');
    if (roomForm) {
      roomForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveRoom();
      });
    }

    // Feedback Response Form
    const fbForm = document.getElementById('admin-feedback-form');
    if (fbForm) {
      fbForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveFeedbackResponse();
      });
    }

    // Close Modals
    document.querySelectorAll('.modal-close-btn, .modal-cancel-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const modal = e.target.closest('.modal-overlay');
        if (modal) modal.classList.remove('active');
      });
    });

    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('active');
      });
    });

    // Close modal on ESC key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active').forEach(modal => {
          modal.classList.remove('active');
        });
      }
    });
  },

  async checkAuthStatus() {
    const loginScreen = document.getElementById('admin-login-screen');
    const dashboardScreen = document.getElementById('admin-dashboard-screen');
    const userBadge = document.getElementById('admin-user-badge');
    const userName = document.getElementById('admin-user-name');

    let user = API.currentUser;
    if (API.token) {
      try {
        const verifiedUser = await API.getMe();
        if (verifiedUser) user = verifiedUser;
      } catch (e) {
        console.warn('API.getMe() error:', e);
      }
    }

    if (user && ['admin', 'faculty'].includes(user.role)) {
      if (loginScreen) loginScreen.style.display = 'none';
      if (dashboardScreen) dashboardScreen.style.display = 'block';
      if (userBadge) {
        userBadge.style.display = 'flex';
        if (userName) userName.textContent = user.full_name;
      }
      this.switchSubtab(this.currentSubtab);
      return;
    }

    // Not authenticated as Admin
    if (loginScreen) loginScreen.style.display = 'flex';
    if (dashboardScreen) dashboardScreen.style.display = 'none';
    if (userBadge) userBadge.style.display = 'none';
  },

  async handleLogin(email, password) {
    try {
      this.setLoading(true, 'Verifying administrator credentials...');
      const response = await API.login(email, password);

      if (!response.success || !response.user) {
        throw new Error(response.error || 'Authentication failed.');
      }

      if (!['admin', 'faculty'].includes(response.user.role)) {
        API.clearAuth();
        throw new Error('Access denied. Administrator privileges required.');
      }

      this.notify(`Authenticated as ${response.user.full_name}`, 'success');
      this.checkAuthStatus();
    } catch (err) {
      this.notify(err.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  switchSubtab(tab) {
    this.currentSubtab = tab;
    document.querySelectorAll('.admin-subnav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-subtab') === tab);
    });

    document.querySelectorAll('.admin-subtab-pane').forEach(pane => {
      pane.style.display = pane.id === `admin-tab-${tab}` ? 'block' : 'none';
    });

    if (tab === 'overview') this.loadOverview();
    else if (tab === 'locations') this.loadLocations();
    else if (tab === 'rooms') this.loadRooms();
    else if (tab === 'feedback') this.loadFeedback();
    else if (tab === 'users') this.loadUsers();
  },

  // 1. Overview Tab
  async loadOverview() {
    try {
      this.setLoading(true, 'Loading system analytics...');
      const response = await API.getAnalyticsDashboard();
      if (!response.success) throw new Error(response.error);

      this.stats = response.stats;
      this.renderOverviewMetrics(response.stats);
    } catch (err) {
      this.notify(err.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  renderOverviewMetrics(stats) {
    document.getElementById('metric-total-locations').textContent = stats.totalLocations;
    document.getElementById('metric-total-rooms').textContent = stats.totalRooms;
    document.getElementById('metric-total-users').textContent = stats.totalUsers;
    document.getElementById('metric-total-trips').textContent = stats.totalTrips;
    document.getElementById('metric-pending-feedback').textContent = stats.pendingFeedback;
    document.getElementById('metric-accessibility-rate').textContent = `${stats.accessibilityRate}%`;

    const topContainer = document.getElementById('admin-top-destinations-list');
    if (topContainer) {
      if (!stats.topDestinations || stats.topDestinations.length === 0) {
        topContainer.innerHTML = '<p style="color: #64748b; font-size: 0.85rem;">No navigation trips recorded yet.</p>';
      } else {
        const maxVisits = Math.max(...stats.topDestinations.map(d => d.visit_count), 1);
        topContainer.innerHTML = stats.topDestinations.map(d => {
          const pct = Math.round((d.visit_count / maxVisits) * 100);
          return `
            <div style="margin-bottom: 12px;">
              <div style="display: flex; justify-content: space-between; font-size: 0.85rem; margin-bottom: 4px;">
                <span style="font-weight: 600; color: #1e293b;">${d.building_code} - ${d.location_name}</span>
                <span style="color: #166534; font-weight: 700;">${d.visit_count} visit(s)</span>
              </div>
              <div style="background: #e2e8f0; height: 8px; border-radius: 999px; overflow: hidden;">
                <div style="background: #166534; height: 100%; width: ${pct}%;"></div>
              </div>
            </div>
          `;
        }).join('');
      }
    }
  },

  // 2. Locations Management
  async loadLocations() {
    try {
      this.setLoading(true, 'Loading campus locations...');
      const [locRes, catRes] = await Promise.all([
        API.getLocations({ include_archived: 'true' }),
        API.getCategories()
      ]);

      this.locations = locRes.locations || [];
      this.categories = catRes.categories || [];
      this.renderLocationsTable();
    } catch (err) {
      this.notify(err.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  renderLocationsTable() {
    const tbody = document.getElementById('admin-locations-table-body');
    if (!tbody) return;

    if (this.locations.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: #64748b;">No locations recorded.</td></tr>';
      return;
    }

    tbody.innerHTML = this.locations.map(loc => `
      <tr>
        <td><strong>${loc.building_code}</strong></td>
        <td>
          <div style="font-weight: 600; color: #0f172a;">${loc.location_name}</div>
          <div style="font-size: 0.75rem; color: #64748b;">${loc.operating_hours || '8:00 AM - 5:00 PM'}</div>
        </td>
        <td>
          <span style="background: ${loc.category_color || '#166534'}; color: white; font-size: 0.72rem; padding: 2px 8px; border-radius: 999px;">
            ${loc.category_name}
          </span>
        </td>
        <td style="font-size: 0.8rem; font-family: monospace;">
          ${Number(loc.latitude).toFixed(6)}, ${Number(loc.longitude).toFixed(6)}
        </td>
        <td>${loc.floor_count} Flr(s)</td>
        <td>
          ${loc.is_archived
            ? '<span style="background: #f1f5f9; color: #64748b; font-size: 0.72rem; padding: 2px 8px; border-radius: 4px;">Archived</span>'
            : '<span style="background: #dcfce7; color: #166534; font-size: 0.72rem; padding: 2px 8px; border-radius: 4px; font-weight: 600;">Active</span>'}
        </td>
        <td>
          <div style="display: flex; gap: 6px;">
            <button class="btn btn-secondary btn-sm" onclick="Admin.viewLocationDetails(${loc.location_id})" title="Quick View">👁️ View</button>
            <button class="btn btn-secondary btn-sm" onclick="Admin.openEditLocation(${loc.location_id})">Edit</button>
            ${loc.is_archived
              ? `<button class="btn btn-primary btn-sm" onclick="Admin.restoreLocation(${loc.location_id})">Restore</button>`
              : `<button class="btn btn-danger btn-sm" onclick="Admin.archiveLocation(${loc.location_id})">Archive</button>`}
          </div>
        </td>
      </tr>
    `).join('');
  },

  openAddLocationModal() {
    document.getElementById('admin-loc-modal-title').textContent = 'Add Campus Location';
    document.getElementById('admin-loc-id').value = '';
    document.getElementById('admin-loc-name').value = '';
    document.getElementById('admin-loc-code').value = '';
    document.getElementById('admin-loc-desc').value = '';
    document.getElementById('admin-loc-lat').value = '14.241160';
    document.getElementById('admin-loc-lng').value = '120.979009';
    document.getElementById('admin-loc-floors').value = '1';
    document.getElementById('admin-loc-hours').value = '8:00 AM - 5:00 PM (Mon-Fri)';
    document.getElementById('admin-loc-contact').value = '+63 (46) 414-0100';
    document.getElementById('admin-loc-email').value = '';
    document.getElementById('admin-loc-image').value = '';
    document.getElementById('admin-loc-accessible').checked = true;

    const select = document.getElementById('admin-loc-category');
    select.innerHTML = '';
    this.categories.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.category_id;
      opt.textContent = c.category_name;
      select.appendChild(opt);
    });

    this.openModal('admin-location-modal');
  },

  openEditLocation(locationId) {
    const loc = this.locations.find(l => l.location_id === locationId);
    if (!loc) return;

    document.getElementById('admin-loc-modal-title').textContent = 'Edit Campus Location';
    document.getElementById('admin-loc-id').value = loc.location_id;
    document.getElementById('admin-loc-name').value = loc.location_name;
    document.getElementById('admin-loc-code').value = loc.building_code;
    document.getElementById('admin-loc-desc').value = loc.description || '';
    document.getElementById('admin-loc-lat').value = loc.latitude;
    document.getElementById('admin-loc-lng').value = loc.longitude;
    document.getElementById('admin-loc-floors').value = loc.floor_count;
    document.getElementById('admin-loc-hours').value = loc.operating_hours || '';
    document.getElementById('admin-loc-contact').value = loc.contact_info || '';
    document.getElementById('admin-loc-email').value = loc.contact_email || '';
    document.getElementById('admin-loc-image').value = loc.primary_image || '';
    document.getElementById('admin-loc-accessible').checked = loc.is_accessible === 1;

    const select = document.getElementById('admin-loc-category');
    select.innerHTML = '';
    this.categories.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.category_id;
      opt.textContent = c.category_name;
      if (c.category_id === loc.category_id) opt.selected = true;
      select.appendChild(opt);
    });

    this.openModal('admin-location-modal');
  },

  // Map Coordinate Picker in Admin
  openMapCoordinatePicker() {
    this.tempPickedLat = parseFloat(document.getElementById('admin-loc-lat').value) || 14.241160;
    this.tempPickedLng = parseFloat(document.getElementById('admin-loc-lng').value) || 120.979009;

    this.openModal('admin-map-picker-modal');

    setTimeout(() => {
      if (!this.pickerMap) {
        this.pickerMap = L.map('admin-map-picker', {
          center: [this.tempPickedLat, this.tempPickedLng],
          zoom: 18
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 21,
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(this.pickerMap);

        const pinIcon = L.divIcon({
          className: 'target-pin',
          html: '<div style="background: #dc2626; color: white; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 18px; border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.4); cursor: grab;">🎯</div>',
          iconSize: [34, 34],
          iconAnchor: [17, 17]
        });

        this.pickerMarker = L.marker([this.tempPickedLat, this.tempPickedLng], {
          icon: pinIcon,
          draggable: true
        }).addTo(this.pickerMap);

        this.pickerMarker.on('dragend', (e) => {
          const pos = e.target.getLatLng();
          this.updatePickerDisplay(pos.lat, pos.lng);
        });

        this.pickerMap.on('click', (e) => {
          this.pickerMarker.setLatLng(e.latlng);
          this.updatePickerDisplay(e.latlng.lat, e.latlng.lng);
        });
      } else {
        this.pickerMap.invalidateSize();
        this.pickerMap.setView([this.tempPickedLat, this.tempPickedLng], 18);
        this.pickerMarker.setLatLng([this.tempPickedLat, this.tempPickedLng]);
      }
      this.updatePickerDisplay(this.tempPickedLat, this.tempPickedLng);
    }, 200);
  },

  updatePickerDisplay(lat, lng) {
    this.tempPickedLat = lat;
    this.tempPickedLng = lng;
    document.getElementById('picker-display-lat').textContent = lat.toFixed(6);
    document.getElementById('picker-display-lng').textContent = lng.toFixed(6);
  },

  confirmPickedCoordinates() {
    document.getElementById('admin-loc-lat').value = this.tempPickedLat.toFixed(6);
    document.getElementById('admin-loc-lng').value = this.tempPickedLng.toFixed(6);
    this.closeModal('admin-map-picker-modal');
    this.notify(`Coordinates updated: ${this.tempPickedLat.toFixed(6)}, ${this.tempPickedLng.toFixed(6)}`, 'success');
  },

  async saveLocation() {
    const locId = document.getElementById('admin-loc-id').value;
    const payload = {
      location_name: document.getElementById('admin-loc-name').value.trim(),
      building_code: document.getElementById('admin-loc-code').value.trim(),
      category_id: Number(document.getElementById('admin-loc-category').value),
      description: document.getElementById('admin-loc-desc').value.trim(),
      latitude: parseFloat(document.getElementById('admin-loc-lat').value),
      longitude: parseFloat(document.getElementById('admin-loc-lng').value),
      floor_count: parseInt(document.getElementById('admin-loc-floors').value) || 1,
      operating_hours: document.getElementById('admin-loc-hours').value.trim(),
      contact_info: document.getElementById('admin-loc-contact').value.trim(),
      contact_email: document.getElementById('admin-loc-email').value.trim(),
      image_url: document.getElementById('admin-loc-image').value.trim(),
      is_accessible: document.getElementById('admin-loc-accessible').checked ? 1 : 0
    };

    if (!payload.location_name || isNaN(payload.latitude) || isNaN(payload.longitude)) {
      this.notify('Name and valid GPS Coordinates are required.', 'warning');
      return;
    }

    try {
      this.setLoading(true, 'Saving location to database...');
      if (locId) {
        await API.updateLocation(locId, payload);
        this.notify('Location updated successfully.', 'success');
      } else {
        await API.createLocation(payload);
        this.notify('Location created successfully.', 'success');
      }

      this.closeModal('admin-location-modal');
      this.loadLocations();
    } catch (err) {
      this.notify(err.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  archiveLocation(locationId) {
    const loc = this.locations.find(l => l.location_id === locationId);
    const name = loc ? loc.location_name : 'this location';
    this.showConfirmDialog(
      'Archive Campus Location?',
      `Are you sure you want to archive "${name}" (${loc?.building_code || ''})? It will be hidden from the public navigation map and directory until restored.`,
      async () => {
        try {
          await API.deleteLocation(locationId, false);
          this.notify('Location archived successfully.', 'info');
          this.loadLocations();
        } catch (err) {
          this.notify(err.message, 'error');
        }
      },
      true
    );
  },

  async restoreLocation(locationId) {
    try {
      await API.updateLocation(locationId, { is_archived: 0 });
      this.notify('Location restored to active.', 'success');
      this.loadLocations();
    } catch (err) {
      this.notify(err.message, 'error');
    }
  },

  // 3. Rooms Management
  async loadRooms() {
    try {
      this.setLoading(true, 'Loading campus rooms...');
      const response = await API.getRooms();
      this.rooms = response.rooms || [];
      this.renderRoomsTable();
    } catch (err) {
      this.notify(err.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  renderRoomsTable() {
    const tbody = document.getElementById('admin-rooms-table-body');
    if (!tbody) return;

    if (this.rooms.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: #64748b;">No rooms recorded.</td></tr>';
      return;
    }

    tbody.innerHTML = this.rooms.map(r => `
      <tr>
        <td><strong>${r.room_number}</strong></td>
        <td>
          <div style="font-weight: 600; color: #0f172a;">${r.room_name}</div>
          ${r.description ? `<div style="font-size: 0.75rem; color: #64748b;">${r.description}</div>` : ''}
        </td>
        <td>${r.building_code} - ${r.location_name}</td>
        <td>Floor ${r.floor_level}</td>
        <td><span style="background: #e2e8f0; font-size: 0.72rem; padding: 2px 6px; border-radius: 4px;">${r.room_type}</span></td>
        <td>${r.department || 'N/A'}</td>
        <td>
          <div style="display: flex; gap: 6px;">
            <button class="btn btn-secondary btn-sm" onclick="Admin.viewRoomDetails(${r.room_id})" title="Quick View">👁️ View</button>
            <button class="btn btn-secondary btn-sm" onclick="Admin.openEditRoom(${r.room_id})">Edit</button>
            <button class="btn btn-danger btn-sm" onclick="Admin.deleteRoom(${r.room_id})">Delete</button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  async openAddRoomModal() {
    if (this.locations.length === 0) {
      const locRes = await API.getLocations();
      this.locations = locRes.locations || [];
    }

    const titleEl = document.getElementById('admin-room-modal-title');
    if (titleEl) titleEl.textContent = 'Register Campus Room / Office';

    document.getElementById('admin-room-id').value = '';
    document.getElementById('admin-room-number').value = '';
    document.getElementById('admin-room-name').value = '';
    document.getElementById('admin-room-floor').value = '1';
    document.getElementById('admin-room-type').value = 'Classroom';
    document.getElementById('admin-room-dept').value = '';
    document.getElementById('admin-room-desc').value = '';

    const select = document.getElementById('admin-room-location');
    select.innerHTML = '';
    this.locations.forEach(l => {
      const opt = document.createElement('option');
      opt.value = l.location_id;
      opt.textContent = `${l.building_code} - ${l.location_name}`;
      select.appendChild(opt);
    });

    this.openModal('admin-room-modal');
  },

  async openEditRoom(roomId) {
    if (this.locations.length === 0) {
      const locRes = await API.getLocations();
      this.locations = locRes.locations || [];
    }
    const r = this.rooms.find(rm => rm.room_id === roomId);
    if (!r) return;

    const titleEl = document.getElementById('admin-room-modal-title');
    if (titleEl) titleEl.textContent = 'Edit Campus Room / Office';

    document.getElementById('admin-room-id').value = r.room_id;
    document.getElementById('admin-room-number').value = r.room_number;
    document.getElementById('admin-room-name').value = r.room_name;
    document.getElementById('admin-room-floor').value = r.floor_level || 1;
    document.getElementById('admin-room-type').value = r.room_type || 'Classroom';
    document.getElementById('admin-room-dept').value = r.department || '';
    document.getElementById('admin-room-desc').value = r.description || '';

    const select = document.getElementById('admin-room-location');
    select.innerHTML = '';
    this.locations.forEach(l => {
      const opt = document.createElement('option');
      opt.value = l.location_id;
      opt.textContent = `${l.building_code} - ${l.location_name}`;
      if (l.location_id === r.location_id) opt.selected = true;
      select.appendChild(opt);
    });

    this.openModal('admin-room-modal');
  },

  async saveRoom() {
    const id = document.getElementById('admin-room-id').value;
    const payload = {
      location_id: Number(document.getElementById('admin-room-location').value),
      room_number: document.getElementById('admin-room-number').value.trim(),
      room_name: document.getElementById('admin-room-name').value.trim(),
      floor_level: parseInt(document.getElementById('admin-room-floor').value) || 1,
      room_type: document.getElementById('admin-room-type').value,
      department: document.getElementById('admin-room-dept').value.trim(),
      description: document.getElementById('admin-room-desc').value.trim(),
      is_accessible: 1
    };

    if (!payload.location_id || !payload.room_number || !payload.room_name) {
      this.notify('Location, Room Number, and Room Name are required.', 'warning');
      return;
    }

    try {
      if (id) {
        await API.updateRoom(id, payload);
        this.notify('Room updated successfully.', 'success');
      } else {
        await API.createRoom(payload);
        this.notify('Room registered successfully.', 'success');
      }
      this.closeModal('admin-room-modal');
      this.loadRooms();
    } catch (err) {
      this.notify(err.message, 'error');
    }
  },

  deleteRoom(roomId) {
    const room = this.rooms.find(r => r.room_id === roomId);
    const name = room ? `${room.room_number} - ${room.room_name}` : 'this room';
    this.showConfirmDialog(
      'Delete Room Record?',
      `Are you sure you want to permanently delete "${name}" from the database?`,
      async () => {
        try {
          await API.deleteRoom(roomId);
          this.notify('Room deleted successfully.', 'info');
          this.loadRooms();
        } catch (err) {
          this.notify(err.message, 'error');
        }
      },
      true
    );
  },

  // 4. Feedback Management
  async loadFeedback() {
    try {
      this.setLoading(true, 'Loading user reports & feedback...');
      const response = await API.getFeedback();
      this.feedbackList = response.feedback || [];
      this.renderFeedbackTable();
    } catch (err) {
      this.notify(err.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  renderFeedbackTable() {
    const tbody = document.getElementById('admin-feedback-table-body');
    if (!tbody) return;

    if (this.feedbackList.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #64748b;">No feedback submissions found.</td></tr>';
      return;
    }

    tbody.innerHTML = this.feedbackList.map(item => `
      <tr>
        <td>
          <span style="font-weight: 700; color: #0f172a;">${item.subject}</span>
          <div style="font-size: 0.78rem; color: #64748b; margin-top: 2px;">${item.message}</div>
        </td>
        <td>${item.location_name ? item.location_name : 'General Campus'}</td>
        <td>${item.submitter_name}<br><span style="font-size: 0.72rem; color: #64748b;">${item.submitter_email || ''}</span></td>
        <td>${'★'.repeat(item.rating || 5)}</td>
        <td>
          <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase;">${item.status.replace('_', ' ')}</span>
        </td>
        <td>
          <button class="btn btn-secondary btn-sm" onclick="Admin.openFeedbackResponse(${item.feedback_id})">Respond</button>
        </td>
      </tr>
    `).join('');
  },

  openFeedbackResponse(feedbackId) {
    const item = this.feedbackList.find(f => f.feedback_id === feedbackId);
    if (!item) return;

    document.getElementById('admin-fb-id').value = item.feedback_id;
    document.getElementById('admin-fb-subject').textContent = item.subject;
    document.getElementById('admin-fb-message').textContent = item.message;
    document.getElementById('admin-fb-status').value = item.status;
    document.getElementById('admin-fb-response').value = item.admin_response || '';

    this.openModal('admin-feedback-modal');
  },

  async saveFeedbackResponse() {
    const fbId = document.getElementById('admin-fb-id').value;
    const payload = {
      status: document.getElementById('admin-fb-status').value,
      admin_response: document.getElementById('admin-fb-response').value.trim()
    };

    try {
      await API.updateFeedback(fbId, payload);
      this.notify('Feedback status & response updated.', 'success');
      this.closeModal('admin-feedback-modal');
      this.loadFeedback();
    } catch (err) {
      this.notify(err.message, 'error');
    }
  },

  // 5. Users Management
  async loadUsers() {
    try {
      this.setLoading(true, 'Loading user accounts...');
      const response = await API.getUsers();
      this.usersList = response.users || [];
      this.renderUsersTable();
    } catch (err) {
      this.notify(err.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  renderUsersTable() {
    const tbody = document.getElementById('admin-users-table-body');
    if (!tbody) return;

    tbody.innerHTML = this.usersList.map(u => `
      <tr>
        <td><strong>${u.full_name}</strong></td>
        <td>${u.email}</td>
        <td><span class="role-pill ${u.role}">${u.role}</span></td>
        <td>${u.department || 'N/A'}</td>
        <td>
          ${u.status === 'active'
            ? '<span style="color: #166534; font-weight: 600;">Active</span>'
            : '<span style="color: #ef4444; font-weight: 600;">Suspended</span>'}
        </td>
        <td>
          <div style="display: flex; gap: 6px;">
            <select style="font-size: 0.75rem; padding: 2px 4px;" onchange="Admin.changeUserRole(${u.user_id}, this.value)">
              <option value="student" ${u.role === 'student' ? 'selected' : ''}>Student</option>
              <option value="faculty" ${u.role === 'faculty' ? 'selected' : ''}>Faculty</option>
              <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
              <option value="guest" ${u.role === 'guest' ? 'selected' : ''}>Guest</option>
            </select>
          </div>
        </td>
      </tr>
    `).join('');
  },

  async changeUserRole(userId, newRole) {
    try {
      await API.updateUser(userId, { role: newRole });
      this.notify('User role updated successfully.', 'success');
      this.loadUsers();
    } catch (err) {
      this.notify(err.message, 'error');
    }
  },

  // Modals & Notifications
  openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
  },

  closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('active');
  },

  showConfirmDialog(title, message, onProceed, isDanger = true) {
    const modal = document.getElementById('admin-confirm-modal');
    if (!modal) {
      if (confirm(message)) onProceed();
      return;
    }

    const titleEl = document.getElementById('confirm-modal-title');
    const msgEl = document.getElementById('confirm-modal-message');
    const iconEl = document.getElementById('confirm-modal-icon');
    const proceedBtn = document.getElementById('confirm-modal-proceed-btn');

    if (titleEl) titleEl.textContent = title;
    if (msgEl) msgEl.textContent = message;

    if (iconEl) {
      iconEl.className = `confirm-icon-box ${isDanger ? 'confirm-icon-danger' : 'confirm-icon-warning'}`;
      iconEl.textContent = isDanger ? '⚠️' : 'ℹ️';
    }

    if (proceedBtn) {
      proceedBtn.className = isDanger ? 'btn btn-danger' : 'btn btn-primary';
      proceedBtn.textContent = isDanger ? 'Yes, Proceed' : 'Yes, Confirm';
      proceedBtn.onclick = async () => {
        this.closeModal('admin-confirm-modal');
        await onProceed();
      };
    }

    this.openModal('admin-confirm-modal');
  },

  viewLocationDetails(locationId) {
    const loc = this.locations.find(l => l.location_id === locationId);
    if (!loc) return;

    const iconEl = document.getElementById('detail-modal-header-icon');
    if (iconEl) iconEl.textContent = '🏛️';
    document.getElementById('detail-modal-title').textContent = loc.location_name;
    document.getElementById('detail-modal-subtitle').textContent = `Building Code: ${loc.building_code} • ${loc.category_name}`;

    const bodyEl = document.getElementById('detail-modal-body');
    bodyEl.innerHTML = `
      ${loc.primary_image ? `
        <div style="width: 100%; height: 210px; border-radius: 12px; overflow: hidden; margin-bottom: 8px; border: 1px solid var(--slate-200); box-shadow: 0 4px 10px rgba(0,0,0,0.05);">
          <img src="${loc.primary_image}" alt="${loc.location_name}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.parentElement.style.display='none'" />
        </div>
      ` : ''}

      <div class="modal-section-card">
        <div class="modal-section-title"><span>📋</span> Overview & Purpose</div>
        <p style="font-size: 0.9rem; color: #334155; line-height: 1.5;">${loc.description || 'No description provided.'}</p>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
        <div class="modal-section-card">
          <div class="modal-section-title"><span>📍</span> GPS Coordinates</div>
          <div style="font-family: monospace; font-size: 0.85rem; font-weight: 700; color: #166534; line-height: 1.6;">
            Latitude: ${Number(loc.latitude).toFixed(6)}° N<br>
            Longitude: ${Number(loc.longitude).toFixed(6)}° E
          </div>
        </div>
        <div class="modal-section-card">
          <div class="modal-section-title"><span>🏢</span> Facility Specs</div>
          <div style="font-size: 0.82rem; color: #475569; line-height: 1.6;">
            Floors: <strong>${loc.floor_count} Floor(s)</strong><br>
            Hours: <strong>${loc.operating_hours || '8:00 AM - 5:00 PM'}</strong><br>
            Access: <strong>${loc.is_accessible ? '♿ Accessible' : 'Standard'}</strong>
          </div>
        </div>
      </div>

      <div class="modal-section-card">
        <div class="modal-section-title"><span>📞</span> Official Contacts</div>
        <div style="font-size: 0.82rem; color: #475569; line-height: 1.6;">
          Phone: <strong>${loc.contact_info || 'Not specified'}</strong><br>
          Email: <strong>${loc.contact_email || 'Not specified'}</strong>
        </div>
      </div>
    `;

    const actionBtn = document.getElementById('detail-modal-action-btn');
    actionBtn.textContent = 'Edit Building';
    actionBtn.onclick = () => {
      this.closeModal('admin-detail-modal');
      this.openEditLocation(locationId);
    };

    this.openModal('admin-detail-modal');
  },

  viewRoomDetails(roomId) {
    const r = this.rooms.find(rm => rm.room_id === roomId);
    if (!r) return;

    const iconEl = document.getElementById('detail-modal-header-icon');
    if (iconEl) iconEl.textContent = '🚪';
    document.getElementById('detail-modal-title').textContent = `${r.room_number} - ${r.room_name}`;
    document.getElementById('detail-modal-subtitle').textContent = `${r.building_code} - ${r.location_name} (Floor ${r.floor_level})`;

    const bodyEl = document.getElementById('detail-modal-body');
    bodyEl.innerHTML = `
      <div class="modal-section-card">
        <div class="modal-section-title"><span>🏷️</span> Classification & Floor</div>
        <div style="display: flex; gap: 8px; margin-bottom: 10px;">
          <span class="role-pill" style="background: #e0f2fe; color: #0369a1; font-weight: 700; padding: 4px 10px; border-radius: 999px;">${r.room_type}</span>
          <span class="role-pill" style="background: #dcfce7; color: #166534; font-weight: 700; padding: 4px 10px; border-radius: 999px;">Floor Level ${r.floor_level}</span>
        </div>
        <p style="font-size: 0.88rem; color: #334155;"><strong>Department:</strong> ${r.department || 'General University Assignment'}</p>
      </div>

      <div class="modal-section-card">
        <div class="modal-section-title"><span>🛠️</span> Equipment & Specifications</div>
        <p style="font-size: 0.88rem; color: #334155; line-height: 1.5;">${r.description || 'No equipment or special specifications listed.'}</p>
      </div>

      <div class="modal-section-card">
        <div class="modal-section-title"><span>🏢</span> Parent Campus Facility</div>
        <div style="font-size: 0.85rem; color: #475569;">
          Located in: <strong>${r.location_name}</strong> (${r.building_code})
        </div>
      </div>
    `;

    const actionBtn = document.getElementById('detail-modal-action-btn');
    actionBtn.textContent = 'Edit Room';
    actionBtn.onclick = () => {
      this.closeModal('admin-detail-modal');
      this.openEditRoom(roomId);
    };

    this.openModal('admin-detail-modal');
  },

  notify(message, type = 'info') {
    const container = document.getElementById('toast-notifications-box');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span style="font-weight: 800;">ℹ</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  },

  setLoading(isLoading, text = 'Loading...') {
    const loader = document.getElementById('global-loading-indicator');
    const label = document.getElementById('loading-indicator-label');
    if (loader) {
      loader.style.display = isLoading ? 'flex' : 'none';
      if (label && text) label.textContent = text;
    }
  }
};

window.Admin = Admin;

document.addEventListener('DOMContentLoaded', () => {
  Admin.init();
});
