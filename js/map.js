// Leaflet Map Manager & Campus Geospatial Renderer

const CampusMap = {
  map: null,
  markersLayer: null,
  routeLayer: null,
  campusPolygonsLayer: null,
  baseLayers: null,
  userLocationMarker: null,
  userAccuracyCircle: null,
  pickerMarker: null,
  isPickingCoordinates: false,
  onCoordinatePickedCallback: null,

  defaultCenter: [14.2411604, 120.9790092],
  defaultZoom: 18,

  init(containerId = 'leaflet-map') {
    if (this.map) return;

    // Check if Leaflet is loaded
    if (typeof L === 'undefined') {
      console.warn('Leaflet not loaded, waiting...');
      return;
    }

    this.map = L.map(containerId, {
      center: this.defaultCenter,
      zoom: this.defaultZoom,
      minZoom: 15,
      maxZoom: 21,
      zoomControl: true
    });

    // Basemaps available from Leaflet's layer switcher
    const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 21,
      attribution: '&copy; OpenStreetMap contributors | Cavite State University - Silang Campus'
    }).addTo(this.map);

    const terrainLayer = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      maxZoom: 17,
      attribution: 'Map data &copy; OpenStreetMap contributors, SRTM | Map style &copy; OpenTopoMap'
    });
    const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: 'Tiles &copy; Esri'
    });
    const transitLayer = L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors, Tiles style by Humanitarian OpenStreetMap Team'
    });
    const bikingLayer = L.tileLayer('https://{s}.tile.waymarkedtrails.org/cycling/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors | Waymarked Trails'
    });

    this.baseLayers = {
      'Map': streetLayer,
      'Terrain': terrainLayer,
      'Satellite': satelliteLayer,
      'Transit': transitLayer
    };
    this.overlayLayers = { 'Biking': bikingLayer };

    // Layer groups
    this.campusPolygonsLayer = L.layerGroup();
    this.routeLayer = L.layerGroup().addTo(this.map);
    this.markersLayer = L.layerGroup().addTo(this.map);
    this.addMapLayerPicker();

    // Render campus grounds and building polygons
    this.renderCampusVectorBase();

    // Setup map click listener (for coordinate picker and deselect)
    this.map.on('click', (e) => {
      if (this.isPickingCoordinates) {
        this.setPickerPosition(e.latlng.lat, e.latlng.lng);
        if (this.onCoordinatePickedCallback) {
          this.onCoordinatePickedCallback(e.latlng.lat, e.latlng.lng);
        }
      }
    });

    console.log('CvSU Silang Campus map initialized.');
  },

  addMapLayerPicker() {
    const control = L.control({ position: 'topright' });
    control.onAdd = () => {
      const root = L.DomUtil.create('div', 'campus-layer-picker');
      root.innerHTML = `
        <button type="button" class="campus-layer-trigger" aria-expanded="false" aria-label="Open map layers"><span class="layer-trigger-preview"></span><span class="layer-trigger-caption"><span aria-hidden="true">◇</span> Layers</span></button>
        <div class="campus-layer-menu" hidden>
        <div class="campus-layer-options" role="group" aria-label="Map layers">
          <button type="button" class="campus-layer-option is-active" data-layer="Map" aria-pressed="true"><span class="layer-preview layer-preview-map">▱</span><span>Map</span></button>
          <button type="button" class="campus-layer-option" data-layer="Satellite" aria-pressed="false"><span class="layer-preview layer-preview-satellite"></span><span>Satellite</span></button>
          <button type="button" class="campus-layer-option" data-layer="Terrain" aria-pressed="false"><span class="layer-preview layer-preview-terrain">⌁</span><span>Terrain</span></button>
          <button type="button" class="campus-layer-option" data-layer="Transit" aria-pressed="false"><span class="layer-preview layer-preview-transit">▣</span><span>Transit</span></button>
          <button type="button" class="campus-layer-option" data-more="Biking" aria-expanded="false"><span class="layer-preview layer-preview-biking">⌁</span><span>Biking</span></button>
          <button type="button" class="campus-layer-option campus-layer-more" aria-expanded="false"><span class="layer-more-icon">◇</span><span>More</span></button>
        </div>
        <div class="campus-layer-extra" hidden>
          <label class="campus-campus-overlay"><input class="campus-biking-toggle" type="checkbox"> Biking paths</label>
          <label class="campus-campus-overlay"><input class="campus-grounds-toggle" type="checkbox"> Campus Grounds</label>
        </div></div>`;
      L.DomEvent.disableClickPropagation(root);
      L.DomEvent.disableScrollPropagation(root);
      L.DomEvent.on(root, 'click', L.DomEvent.stopPropagation);

      root.querySelectorAll('[data-layer]').forEach(button => {
        L.DomEvent.on(button, 'click', () => {
          if (button.getAttribute('aria-disabled') === 'true') return;
          const selected = button.dataset.layer;
          Object.entries(this.baseLayers).forEach(([name, layer]) => {
            if (this.map.hasLayer(layer)) this.map.removeLayer(layer);
            if (name === selected) this.map.addLayer(layer);
          });
          root.querySelectorAll('[data-layer]:not(.campus-layer-more)').forEach(option => {
            const active = option.dataset.layer === selected;
            option.classList.toggle('is-active', active);
            option.setAttribute('aria-pressed', String(active));
          });
          root.querySelector('.campus-layer-trigger').setAttribute('aria-expanded', 'false');
          root.querySelector('.campus-layer-menu').hidden = true;
          root.classList.remove('is-open');
        });
      });

      const bikingButton = root.querySelector('[data-more="Biking"]');
      const more = root.querySelector('.campus-layer-more');
      L.DomEvent.on(bikingButton, 'click', () => {
        const extra = root.querySelector('.campus-layer-extra');
        const expanded = bikingButton.getAttribute('aria-expanded') === 'true';
        bikingButton.setAttribute('aria-expanded', String(!expanded));
        more.setAttribute('aria-expanded', 'false');
        extra.hidden = expanded;
      });

      L.DomEvent.on(more, 'click', () => {
        const extra = root.querySelector('.campus-layer-extra');
        const expanded = more.getAttribute('aria-expanded') === 'true';
        more.setAttribute('aria-expanded', String(!expanded));
        bikingButton.setAttribute('aria-expanded', 'false');
        extra.hidden = expanded;
      });
      const trigger = root.querySelector('.campus-layer-trigger');
      L.DomEvent.on(trigger, 'click', () => {
        const menu = root.querySelector('.campus-layer-menu');
        const expanded = trigger.getAttribute('aria-expanded') === 'true';
        trigger.setAttribute('aria-expanded', String(!expanded));
        menu.hidden = expanded;
        root.classList.toggle('is-open', !expanded);
      });
      const groundsToggle = root.querySelector('.campus-grounds-toggle');
      L.DomEvent.on(groundsToggle, 'change', () => {
        if (groundsToggle.checked) this.map.addLayer(this.campusPolygonsLayer);
        else this.map.removeLayer(this.campusPolygonsLayer);
      });
      const bikingToggle = root.querySelector('.campus-biking-toggle');
      L.DomEvent.on(bikingToggle, 'change', () => {
        if (bikingToggle.checked) this.map.addLayer(bikingLayer);
        else this.map.removeLayer(bikingLayer);
      });
      return root;
    };
    control.addTo(this.map);
  },

  // Render authentic vector grounds, walkways, and building footprints
  renderCampusVectorBase() {
    this.campusPolygonsLayer.clearLayers();

    // 1. Campus Boundary / Outer Perimeter
    const campusBoundary = [
      [14.24040, 120.97820],
      [14.24040, 120.98010],
      [14.24210, 120.98010],
      [14.24210, 120.97820]
    ];
    L.polygon(campusBoundary, {
      color: '#15803d',
      weight: 2,
      dashArray: '6, 6',
      fillColor: '#f0fdf4',
      fill: false,
      interactive: false
    }).addTo(this.campusPolygonsLayer);

    // 2. Central Green Park / Eco-Quadrangle Lawn
    const ecoPark = [
      [14.24090, 120.97890],
      [14.24090, 120.97920],
      [14.24130, 120.97920],
      [14.24130, 120.97890]
    ];
    L.polygon(ecoPark, {
      color: '#16a34a',
      weight: 1.5,
      fillColor: '#86efac',
      fill: false,
      interactive: false
    }).addTo(this.campusPolygonsLayer);

    // 3. Main Entrance Walkway & CvSU Avenue Boulevard
    const mainAvenue = [
      [14.24045, 120.97860],
      [14.24065, 120.97860],
      [14.24115, 120.97880],
      [14.24160, 120.97890],
      [14.24175, 120.97935]
    ];
    L.polyline(mainAvenue, {
      color: '#94a3b8',
      weight: 4,
      opacity: 0.55,
      lineCap: 'round',
      interactive: false
    }).addTo(this.campusPolygonsLayer);

    // Inner paved sidewalk line
    L.polyline(mainAvenue, {
      color: '#64748b',
      weight: 1.5,
      opacity: 0.65,
      dashArray: '3, 6',
      interactive: false
    }).addTo(this.campusPolygonsLayer);
  },

  // Render location markers on map
  renderLocations(locations, activeCategory = 'all') {
    this.markersLayer.clearLayers();

    const filtered = (activeCategory && activeCategory !== 'all')
      ? locations.filter(l => l.category_id == activeCategory || l.category_name.toLowerCase() === activeCategory.toLowerCase())
      : locations;

    filtered.forEach(loc => {
      // Create custom HTML marker pin with category color and building initials
      const color = loc.category_color || '#166534';
      const code = loc.building_code || 'BLDG';
      const markerWidth = Math.max(68, Math.ceil(code.length * 7.2) + 43);

      const customIcon = L.divIcon({
        className: 'custom-map-pin',
        html: `
          <div style="
            background: ${color};
            color: white;
            box-sizing: border-box;
            min-width: ${markerWidth}px;
            padding: 4px 9px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 700;
            border: 2px solid white;
            box-shadow: 0 4px 10px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            white-space: nowrap;
            line-height: 1.2;
            cursor: pointer;
          ">
            <span>📍</span>
            <span>${code}</span>
          </div>
        `,
        iconSize: [markerWidth, 28],
        iconAnchor: [markerWidth / 2, 14]
      });

      const marker = L.marker([loc.latitude, loc.longitude], { icon: customIcon });

      // Rich popup content
      const popupContent = `
        <div style="font-family: system-ui, sans-serif; min-width: 220px; max-width: 280px; padding: 2px;">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
            <span style="background: ${color}; color: white; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 999px;">${loc.category_name}</span>
            <span style="font-size: 11px; color: #64748b; font-weight: 600;">${loc.building_code}</span>
          </div>
          <h4 style="font-size: 14px; font-weight: 700; color: #0f172a; margin: 0 0 6px 0;">${loc.location_name}</h4>
          <p style="font-size: 12px; color: #475569; margin: 0 0 8px 0; line-height: 1.4;">${loc.description || 'Campus Facility'}</p>
          <div style="font-size: 11px; color: #64748b; margin-bottom: 10px;">
            <div>🕒 ${loc.operating_hours || '8:00 AM - 5:00 PM'}</div>
            <div>🏢 ${loc.floor_count} Floor(s) ${loc.is_accessible ? '• ♿ Accessible' : ''}</div>
          </div>
          <div style="display: flex; gap: 6px; flex-direction: column;">
            <button onclick="window.App.setNavigationDestination(${loc.location_id}, '${loc.location_name.replace(/'/g, "\\'")}', ${loc.latitude}, ${loc.longitude})"
                    style="background: #166534; color: white; border: none; padding: 8px 12px; border-radius: 6px; font-size: 12px; font-weight: 600; cursor: pointer;">
              🧭 Navigate Here
            </button>
            <div style="display: flex; gap: 6px;">
              <button onclick="window.App.setNavigationStart(${loc.location_id}, '${loc.location_name.replace(/'/g, "\\'")}', ${loc.latitude}, ${loc.longitude})"
                      style="flex: 1; background: #e2e8f0; color: #1e293b; border: none; padding: 6px; border-radius: 6px; font-size: 11px; font-weight: 600; cursor: pointer;">
                Start From Here
              </button>
              <button onclick="window.Directory.openBuildingDetails(${loc.location_id})"
                      style="flex: 1; background: #0284c7; color: white; border: none; padding: 6px; border-radius: 6px; font-size: 11px; font-weight: 600; cursor: pointer;">
                View Rooms
              </button>
            </div>
          </div>
        </div>
      `;

      marker.bindPopup(popupContent);
      this.markersLayer.addLayer(marker);
    });
  },

  // Focus on a specific location on map
  flyToLocation(lat, lng, zoom = 19) {
    if (!this.map) return;
    this.map.flyTo([lat, lng], zoom, {
      duration: 1.2,
      easeLinearity: 0.25
    });
  },

  // Reset to default campus view
  resetView() {
    if (!this.map) return;
    this.map.flyTo(this.defaultCenter, this.defaultZoom, { duration: 1.0 });
  },

  // Draw animated navigation route on map
  drawRoute(coordinates, fitBounds = true) {
    this.routeLayer.clearLayers();
    if (!coordinates || coordinates.length < 2) return;

    // High-contrast walking path kept above map tiles and campus overlays.
    const glowPath = L.polyline(coordinates, {
      color: '#ffffff',
      weight: 10,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round'
    });

    // Solid route line for clear visibility at campus zoom levels.
    const mainPath = L.polyline(coordinates, {
      color: '#2563eb',
      weight: 6,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round'
    });
    this.routeLayer.addLayer(glowPath);
    this.routeLayer.addLayer(mainPath);

    if (fitBounds) {
      this.map.fitBounds(mainPath.getBounds(), { padding: [50, 50] });
    }
  },

  clearRoute() {
    if (this.routeLayer) this.routeLayer.clearLayers();
  },

  // Update user's current GPS marker
  updateUserLocation(lat, lng, accuracy = 0) {
    if (!this.map) return;

    if (accuracy > 0) {
      if (!this.userAccuracyCircle) {
        this.userAccuracyCircle = L.circle([lat, lng], {
          radius: accuracy,
          color: '#2563eb',
          weight: 1,
          fillColor: '#3b82f6',
          fillOpacity: 0.12,
          interactive: false
        }).addTo(this.map);
      } else {
        this.userAccuracyCircle.setLatLng([lat, lng]);
        this.userAccuracyCircle.setRadius(accuracy);
      }
    } else if (this.userAccuracyCircle) {
      this.map.removeLayer(this.userAccuracyCircle);
      this.userAccuracyCircle = null;
    }

    if (!this.userLocationMarker) {
      const userIcon = L.divIcon({
        className: 'user-gps-pulse-wrapper',
        html: '<div class="pulse-location-marker"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      });

      this.userLocationMarker = L.marker([lat, lng], { icon: userIcon, zIndexOffset: 1000 })
        .addTo(this.map);
    } else {
      this.userLocationMarker.setLatLng([lat, lng]);
    }
    const accuracyText = accuracy > 0 ? `<br><small>Reported accuracy: ±${Math.round(accuracy)} m</small>` : '';
    this.userLocationMarker.bindPopup(`<b>Your Current Location</b>${accuracyText}`);
  },

  clearUserLocation() {
    if (!this.map) return;
    if (this.userLocationMarker) {
      this.map.removeLayer(this.userLocationMarker);
      this.userLocationMarker = null;
    }
    if (this.userAccuracyCircle) {
      this.map.removeLayer(this.userAccuracyCircle);
      this.userAccuracyCircle = null;
    }
  },

  // Admin Coordinate Picker mode
  startCoordinatePicking(initialLat, initialLng, callback) {
    this.isPickingCoordinates = true;
    this.onCoordinatePickedCallback = callback;
    document.getElementById('leaflet-map').style.cursor = 'crosshair';

    const lat = initialLat || this.defaultCenter[0];
    const lng = initialLng || this.defaultCenter[1];
    this.setPickerPosition(lat, lng);
    this.flyToLocation(lat, lng, 19);
  },

  setPickerPosition(lat, lng) {
    if (!this.pickerMarker) {
      const pickerIcon = L.divIcon({
        className: 'picker-pin',
        html: '<div style="background: #dc2626; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px; border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.4);">🎯</div>',
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      this.pickerMarker = L.marker([lat, lng], { icon: pickerIcon, draggable: true })
        .addTo(this.map);

      this.pickerMarker.on('dragend', (e) => {
        const pos = e.target.getLatLng();
        if (this.onCoordinatePickedCallback) {
          this.onCoordinatePickedCallback(pos.lat, pos.lng);
        }
      });
    } else {
      this.pickerMarker.setLatLng([lat, lng]);
    }
  },

  stopCoordinatePicking() {
    this.isPickingCoordinates = false;
    this.onCoordinatePickedCallback = null;
    document.getElementById('leaflet-map').style.cursor = '';
    if (this.pickerMarker) {
      this.map.removeLayer(this.pickerMarker);
      this.pickerMarker = null;
    }
  }
};

window.CampusMap = CampusMap;
