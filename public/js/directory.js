// Campus Directory & Building Details Manager

const Directory = {
  locations: [],
  categories: [],
  currentFilterCategory: 'all',
  currentSearchTerm: '',

  init() {
    this.bindEvents();
  },

  bindEvents() {
    const searchInput = document.getElementById('directory-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.currentSearchTerm = e.target.value.toLowerCase().trim();
        this.renderDirectoryGrid();
      });
    }

    const catSelect = document.getElementById('directory-category-filter');
    if (catSelect) {
      catSelect.addEventListener('change', (e) => {
        this.currentFilterCategory = e.target.value;
        this.renderDirectoryGrid();
      });
    }
  },

  async loadDirectory() {
    try {
      const [locRes, catRes] = await Promise.all([
        API.getLocations(),
        API.getCategories()
      ]);

      this.locations = locRes.locations || [];
      this.categories = catRes.categories || [];

      this.populateCategorySelect();
      this.renderDirectoryGrid();
    } catch (err) {
      console.error('Failed to load directory:', err);
    }
  },

  populateCategorySelect() {
    const select = document.getElementById('directory-category-filter');
    if (!select) return;

    select.innerHTML = '<option value="all">All Categories</option>';
    this.categories.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.category_id;
      opt.textContent = c.category_name;
      select.appendChild(opt);
    });
  },

  renderDirectoryGrid() {
    const grid = document.getElementById('directory-cards-grid');
    if (!grid) return;

    grid.innerHTML = '';

    const filtered = this.locations.filter(loc => {
      const matchesCat = (this.currentFilterCategory === 'all' || loc.category_id == this.currentFilterCategory);
      const matchesSearch = !this.currentSearchTerm ||
        loc.location_name.toLowerCase().includes(this.currentSearchTerm) ||
        loc.building_code.toLowerCase().includes(this.currentSearchTerm) ||
        (loc.description && loc.description.toLowerCase().includes(this.currentSearchTerm));
      return matchesCat && matchesSearch;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 48px; background: white; border-radius: 12px; border: 1px dashed #cbd5e1;">
          <div style="font-size: 2rem; margin-bottom: 8px;">🔍</div>
          <h3 style="color: #334155; margin-bottom: 4px;">No campus buildings match your search</h3>
          <p style="color: #64748b; font-size: 0.9rem;">Try searching for another term or selecting "All Categories".</p>
        </div>
      `;
      return;
    }

    filtered.forEach(loc => {
      const card = document.createElement('div');
      card.className = 'building-card';
      const color = loc.category_color || '#166534';
      const imgUrl = loc.primary_image || 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=800&q=80';

      card.innerHTML = `
        <div class="card-img-holder">
          <img src="${imgUrl}" alt="${loc.location_name}" loading="lazy" />
          <div class="card-code-tag">${loc.building_code}</div>
          <div class="card-category-tag" style="background: ${color};">${loc.category_name}</div>
        </div>
        <div class="card-body">
          <h3 class="card-title">${loc.location_name}</h3>
          <p class="card-desc">${loc.description || 'Campus Facility and Academic Offices.'}</p>
          <div class="card-meta-list">
            <div class="card-meta-item">
              <span>🕒</span>
              <span>${loc.operating_hours || '8:00 AM - 5:00 PM'}</span>
            </div>
            <div class="card-meta-item">
              <span>🏢</span>
              <span>${loc.floor_count} Floor(s) • ${loc.room_count || 0} Registered Rooms/Offices</span>
            </div>
            <div class="card-meta-item">
              <span>♿</span>
              <span>${loc.is_accessible ? 'Wheelchair Accessible Ramps' : 'Standard Access'}</span>
            </div>
          </div>
          <div class="card-actions">
            <button class="btn btn-primary btn-sm btn-block" onclick="Directory.openBuildingDetails(${loc.location_id})">
              Explore Rooms & Details
            </button>
            <button class="btn btn-gold btn-sm" onclick="window.App.setNavigationDestination(${loc.location_id}, '${loc.location_name.replace(/'/g, "\\'")}', ${loc.latitude}, ${loc.longitude})" title="Navigate Here">
              🧭
            </button>
          </div>
        </div>
      `;
      grid.appendChild(card);
    });
  },

  async openBuildingDetails(locationId) {
    try {
      window.App.setLoading(true, 'Loading building and room details...');
      const response = await API.getLocation(locationId);

      if (!response.success || !response.location) {
        throw new Error('Location details not found.');
      }

      const loc = response.location;
      const modal = document.getElementById('building-detail-modal');
      const title = document.getElementById('modal-building-name');
      const body = document.getElementById('modal-building-body');

      title.textContent = `${loc.building_code} - ${loc.location_name}`;

      // Group rooms by floor
      const floors = {};
      (loc.rooms || []).forEach(r => {
        if (!floors[r.floor_level]) floors[r.floor_level] = [];
        floors[r.floor_level].push(r);
      });

      let roomsHtml = '';
      const floorKeys = Object.keys(floors).sort((a, b) => a - b);

      if (floorKeys.length === 0) {
        roomsHtml = '<p style="color: #64748b; font-style: italic;">No specific room directory listed for this facility.</p>';
      } else {
        floorKeys.forEach(floor => {
          roomsHtml += `
            <div style="margin-bottom: 16px;">
              <h4 style="font-size: 0.88rem; font-weight: 700; color: #166534; border-bottom: 1.5px solid #dcfce7; padding-bottom: 4px; margin-bottom: 8px;">
                Floor Level ${floor}
              </h4>
              <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 8px;">
                ${floors[floor].map(r => `
                  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; font-size: 0.8rem;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                      <span style="font-weight: 700; color: #0f172a;">${r.room_number}</span>
                      <span style="font-size: 0.7rem; background: #e2e8f0; padding: 2px 6px; border-radius: 4px; color: #475569;">${r.room_type}</span>
                    </div>
                    <div style="font-weight: 600; color: #1e293b;">${r.room_name}</div>
                    ${r.department ? `<div style="font-size: 0.72rem; color: #64748b; margin-top: 2px;">Dept: ${r.department}</div>` : ''}
                    ${r.description ? `<div style="font-size: 0.72rem; color: #64748b; margin-top: 2px;">${r.description}</div>` : ''}
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        });
      }

      body.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 16px;">
          ${loc.images && loc.images.length > 0 ? `
            <div style="height: 220px; border-radius: 10px; overflow: hidden; background: #0f172a;">
              <img src="${loc.images[0].image_url}" alt="${loc.location_name}" style="width: 100%; height: 100%; object-fit: cover;" />
            </div>
          ` : ''}

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; background: #f1f5f9; padding: 14px; border-radius: 10px; font-size: 0.83rem;">
            <div><strong>Category:</strong> ${loc.category_name}</div>
            <div><strong>Operating Hours:</strong> ${loc.operating_hours || 'N/A'}</div>
            <div><strong>Contact:</strong> ${loc.contact_info || 'N/A'}</div>
            <div><strong>Email:</strong> ${loc.contact_email || 'N/A'}</div>
            <div><strong>Total Floors:</strong> ${loc.floor_count} Floor(s)</div>
            <div><strong>Accessibility:</strong> ${loc.is_accessible ? '♿ Accessible' : 'Standard'}</div>
          </div>

          <div>
            <h4 style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin-bottom: 6px;">Building Overview</h4>
            <p style="font-size: 0.85rem; color: #475569; line-height: 1.5;">${loc.description || 'No description available.'}</p>
          </div>

          <div>
            <h4 style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin-bottom: 8px;">Rooms & Offices Directory</h4>
            ${roomsHtml}
          </div>

          <div style="display: flex; gap: 10px; padding-top: 10px; border-top: 1px solid #e2e8f0;">
            <button class="btn btn-primary" style="flex: 1;" onclick="window.App.closeModal('building-detail-modal'); window.App.setNavigationDestination(${loc.location_id}, '${loc.location_name.replace(/'/g, "\\'")}', ${loc.latitude}, ${loc.longitude});">
              🧭 Navigate to this Building
            </button>
            <button class="btn btn-secondary" onclick="window.Feedback.openForLocation(${loc.location_id}, '${loc.location_name.replace(/'/g, "\\'")}')">
              📝 Report / Feedback
            </button>
          </div>
        </div>
      `;

      window.App.openModal('building-detail-modal');
    } catch (err) {
      window.App.notify(err.message, 'error');
    } finally {
      window.App.setLoading(false);
    }
  }
};

window.Directory = Directory;
