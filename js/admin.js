// Administrator Dashboard & System Records Manager

const Admin = {
  currentSubtab: 'overview',
  stats: null,
  locations: [],
  categories: [],
  rooms: [],
  feedbackList: [],
  usersList: [],

  init() {
    this.bindEvents();
  },

  bindEvents() {
    // Admin subnav tabs
    const subnavBtns = document.querySelectorAll('.admin-subnav-btn');
    subnavBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tab = e.currentTarget.getAttribute('data-subtab');
        this.switchSubtab(tab);
      });
    });

    // Add Location Form
    const locForm = document.getElementById('admin-location-form');
    if (locForm) {
      locForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveLocation();
      });
    }

    // Add Room Form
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

  async loadDashboard() {
    // Check role
    if (!API.currentUser || !['admin', 'faculty'].includes(API.currentUser.role)) {
      window.App.notify('Administrator or Faculty login required for this module.', 'warning');
      window.App.openModal('auth-modal');
      return;
    }
    this.switchSubtab(this.currentSubtab);
  },

  // 1. Overview Tab
  async loadOverview() {
    try {
      window.App.setLoading(true, 'Loading system analytics...');
      const response = await API.getAnalyticsDashboard();
      if (!response.success) throw new Error(response.error);

      this.stats = response.stats;
      this.renderOverviewMetrics(response.stats);
    } catch (err) {
      window.App.notify(err.message, 'error');
    } finally {
      window.App.setLoading(false);
    }
  },

  renderOverviewMetrics(stats) {
    document.getElementById('metric-total-locations').textContent = stats.totalLocations;
    document.getElementById('metric-total-rooms').textContent = stats.totalRooms;
    document.getElementById('metric-total-users').textContent = stats.totalUsers;
    document.getElementById('metric-total-trips').textContent = stats.totalTrips;
    document.getElementById('metric-pending-feedback').textContent = stats.pendingFeedback;
    document.getElementById('metric-accessibility-rate').textContent = `${stats.accessibilityRate}%`;

    // Top Destinations
    const topContainer = document.getElementById('admin-top-destinations-list');
    if (topContainer) {
      if (!stats.topDestinations || stats.topDestinations.length === 0) {
        topContainer.innerHTML = '<p style="color: #64748b; font-size: 0.85rem;">No trips logged yet.</p>';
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
      window.App.setLoading(true, 'Loading campus locations...');
      const [locRes, catRes] = await Promise.all([
        API.getLocations({ include_archived: 'true' }),
        API.getCategories()
      ]);

      this.locations = locRes.locations || [];
      this.categories = catRes.categories || [];
      this.renderLocationsTable();
    } catch (err) {
      window.App.notify(err.message, 'error');
    } finally {
      window.App.setLoading(false);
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

    // Populate category dropdown
    const select = document.getElementById('admin-loc-category');
    select.innerHTML = '';
    this.categories.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.category_id;
      opt.textContent = c.category_name;
      select.appendChild(opt);
    });

    window.App.openModal('admin-location-modal');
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

    window.App.openModal('admin-location-modal');
  },

  pickCoordinatesForLocation() {
    window.App.closeModal('admin-location-modal');
    window.App.switchTab('map');
    window.App.notify('Click anywhere on the map or drag the target pin to set coordinates.', 'info');

    const curLat = parseFloat(document.getElementById('admin-loc-lat').value) || 14.241160;
    const curLng = parseFloat(document.getElementById('admin-loc-lng').value) || 120.979009;

    CampusMap.startCoordinatePicking(curLat, curLng, (pickedLat, pickedLng) => {
      document.getElementById('admin-loc-lat').value = pickedLat.toFixed(6);
      document.getElementById('admin-loc-lng').value = pickedLng.toFixed(6);
      window.App.notify(`Coordinates picked: ${pickedLat.toFixed(6)}, ${pickedLng.toFixed(6)}`, 'success');
      CampusMap.stopCoordinatePicking();
      window.App.openModal('admin-location-modal');
    });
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
      window.App.notify('Name and valid GPS Coordinates are required.', 'warning');
      return;
    }

    try {
      window.App.setLoading(true, 'Saving location to database...');
      if (locId) {
        await API.updateLocation(locId, payload);
        window.App.notify('Location updated successfully.', 'success');
      } else {
        await API.createLocation(payload);
        window.App.notify('Location created successfully.', 'success');
      }

      window.App.closeModal('admin-location-modal');
      this.loadLocations();
      // Reload map locations as well
      window.App.loadInitialData();
    } catch (err) {
      window.App.notify(err.message, 'error');
    } finally {
      window.App.setLoading(false);
    }
  },

  async archiveLocation(locationId) {
    if (!confirm('Are you sure you want to archive this location?')) return;
    try {
      await API.deleteLocation(locationId, false);
      window.App.notify('Location archived.', 'info');
      this.loadLocations();
      window.App.loadInitialData();
    } catch (err) {
      window.App.notify(err.message, 'error');
    }
  },

  async restoreLocation(locationId) {
    try {
      await API.updateLocation(locationId, { is_archived: 0 });
      window.App.notify('Location restored to active.', 'success');
      this.loadLocations();
      window.App.loadInitialData();
    } catch (err) {
      window.App.notify(err.message, 'error');
    }
  },

  // 3. Rooms Management
  async loadRooms() {
    try {
      window.App.setLoading(true, 'Loading campus rooms...');
      const response = await API.getRooms();
      this.rooms = response.rooms || [];
      this.renderRoomsTable();
    } catch (err) {
      window.App.notify(err.message, 'error');
    } finally {
      window.App.setLoading(false);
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
          <button class="btn btn-danger btn-sm" onclick="Admin.deleteRoom(${r.room_id})">Delete</button>
        </td>
      </tr>
    `).join('');
  },

  openAddRoomModal() {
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

    window.App.openModal('admin-room-modal');
  },

  async saveRoom() {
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
      window.App.notify('Location, Room Number, and Room Name are required.', 'warning');
      return;
    }

    try {
      await API.createRoom(payload);
      window.App.notify('Room registered successfully.', 'success');
      window.App.closeModal('admin-room-modal');
      this.loadRooms();
    } catch (err) {
      window.App.notify(err.message, 'error');
    }
  },

  async deleteRoom(roomId) {
    if (!confirm('Are you sure you want to delete this room?')) return;
    try {
      await API.deleteRoom(roomId);
      window.App.notify('Room deleted.', 'info');
      this.loadRooms();
    } catch (err) {
      window.App.notify(err.message, 'error');
    }
  },

  // 4. Feedback Management
  async loadFeedback() {
    try {
      window.App.setLoading(true, 'Loading user reports & feedback...');
      const response = await API.getFeedback();
      this.feedbackList = response.feedback || [];
      this.renderFeedbackTable();
    } catch (err) {
      window.App.notify(err.message, 'error');
    } finally {
      window.App.setLoading(false);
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

    window.App.openModal('admin-feedback-modal');
  },

  async saveFeedbackResponse() {
    const fbId = document.getElementById('admin-fb-id').value;
    const payload = {
      status: document.getElementById('admin-fb-status').value,
      admin_response: document.getElementById('admin-fb-response').value.trim()
    };

    try {
      await API.updateFeedback(fbId, payload);
      window.App.notify('Feedback status & response updated.', 'success');
      window.App.closeModal('admin-feedback-modal');
      this.loadFeedback();
    } catch (err) {
      window.App.notify(err.message, 'error');
    }
  },

  // 5. Users Management
  async loadUsers() {
    try {
      window.App.setLoading(true, 'Loading user accounts...');
      const response = await API.getUsers();
      this.usersList = response.users || [];
      this.renderUsersTable();
    } catch (err) {
      window.App.notify(err.message, 'error');
    } finally {
      window.App.setLoading(false);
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
      window.App.notify('User role updated successfully.', 'success');
      this.loadUsers();
    } catch (err) {
      window.App.notify(err.message, 'error');
    }
  }
};

window.Admin = Admin;
