// Leaflet Map Manager & Campus Geospatial Renderer

const CampusMap = {
  map: null,
  markersLayer: null,
  routeLayer: null,
  campusPolygonsLayer: null,
  userLocationMarker: null,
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

    // OpenStreetMap standard tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 21,
      attribution: '&copy; OpenStreetMap contributors | Cavite State University - Silang Campus'
    }).addTo(this.map);

    // Layer groups
    this.campusPolygonsLayer = L.layerGroup().addTo(this.map);
    this.routeLayer = L.layerGroup().addTo(this.map);
    this.markersLayer = L.layerGroup().addTo(this.map);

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
      fillOpacity: 0.35,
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
      fillOpacity: 0.5,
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
      color: '#cbd5e1',
      weight: 8,
      opacity: 0.8,
      lineCap: 'round',
      interactive: false
    }).addTo(this.campusPolygonsLayer);

    // Inner paved sidewalk line
    L.polyline(mainAvenue, {
      color: '#94a3b8',
      weight: 3,
      opacity: 0.9,
      dashArray: '5, 5',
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

      const customIcon = L.divIcon({
        className: 'custom-map-pin',
        html: `
          <div style="
            background: ${color};
            color: white;
            padding: 4px 8px;
            border-radius: 14px;
            font-size: 11px;
            font-weight: 700;
            border: 2px solid white;
            box-shadow: 0 4px 10px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            gap: 4px;
            white-space: nowrap;
            cursor: pointer;
          ">
            <span>📍</span>
            <span>${code}</span>
          </div>
        `,
        iconSize: [60, 24],
        iconAnchor: [30, 12]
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

    // Glowing background path
    const glowPath = L.polyline(coordinates, {
      color: '#3b82f6',
      weight: 8,
      opacity: 0.4,
      lineCap: 'round',
      lineJoin: 'round'
    });

    // Primary route polyline
    const mainPath = L.polyline(coordinates, {
      color: '#166534',
      weight: 5,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round',
      dashArray: '8, 6'
    });

    // Start marker
    const startCoord = coordinates[0];
    const startPin = L.circleMarker(startCoord, {
      radius: 7,
      fillColor: '#2563eb',
      color: '#ffffff',
      weight: 3,
      fillOpacity: 1
    }).bindPopup('<b>Starting Point</b>');

    // End marker
    const endCoord = coordinates[coordinates.length - 1];
    const endPin = L.circleMarker(endCoord, {
      radius: 9,
      fillColor: '#dc2626',
      color: '#ffffff',
      weight: 3,
      fillOpacity: 1
    }).bindPopup('<b>Destination</b>');

    this.routeLayer.addLayer(glowPath);
    this.routeLayer.addLayer(mainPath);
    this.routeLayer.addLayer(startPin);
    this.routeLayer.addLayer(endPin);

    if (fitBounds) {
      this.map.fitBounds(mainPath.getBounds(), { padding: [50, 50] });
    }
  },

  clearRoute() {
    this.routeLayer.clearLayers();
  },

  // Update user's current GPS marker
  updateUserLocation(lat, lng, accuracy = 0) {
    if (!this.map) return;

    if (!this.userLocationMarker) {
      const userIcon = L.divIcon({
        className: 'user-gps-pulse-wrapper',
        html: '<div class="pulse-location-marker"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      });

      this.userLocationMarker = L.marker([lat, lng], { icon: userIcon, zIndexOffset: 1000 })
        .bindPopup('<b>Your Current Location (GPS)</b>')
        .addTo(this.map);
    } else {
      this.userLocationMarker.setLatLng([lat, lng]);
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
