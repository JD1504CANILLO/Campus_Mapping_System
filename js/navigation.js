// Campus Route Finding & Turn-by-Turn Guidance Manager

const Navigation = {
  currentRoute: null,
  activeStart: null, // { id, name, lat, lng }
  activeEnd: null,   // { id, name, lat, lng }
  lastExternalRouteRequestAt: 0,

  init() {
    this.bindEvents();
  },

  bindEvents() {
    const findRouteBtn = document.getElementById('btn-find-route');
    if (findRouteBtn) {
      findRouteBtn.addEventListener('click', () => this.calculateRoute());
    }

    const clearRouteBtn = document.getElementById('btn-clear-route');
    if (clearRouteBtn) {
      clearRouteBtn.addEventListener('click', () => this.clearRoute());
    }

    const swapBtn = document.getElementById('btn-swap-route');
    if (swapBtn) {
      swapBtn.addEventListener('click', () => this.swapEndpoints());
    }

    const simulateBtn = document.getElementById('btn-start-simulation');
    if (simulateBtn) {
      simulateBtn.addEventListener('click', () => this.startWalkSimulation());
    }

    const saveTripBtn = document.getElementById('btn-save-trip');
    if (saveTripBtn) {
      saveTripBtn.addEventListener('click', () => this.saveTripToHistory());
    }

    const confirmSaveTripBtn = document.getElementById('btn-confirm-save-trip');
    if (confirmSaveTripBtn) {
      confirmSaveTripBtn.addEventListener('click', () => this.confirmSaveTrip());
    }
  },

  setStart(id, name, lat, lng) {
    this.activeStart = { id, name, lat, lng };
    const select = document.getElementById('route-start-select');
    if (select) {
      select.value = id || 'gps';
    }
  },

  setDestination(id, name, lat, lng) {
    this.activeEnd = { id, name, lat, lng };
    const select = document.getElementById('route-end-select');
    if (select) {
      select.value = id;
    }
    // Switch to Map tab if not active
    if (window.App) {
      window.App.switchTab('map');
    }
    // Auto calculate when both valid endpoints are selected.
    if (document.getElementById('route-start-select')?.value && select?.value) {
      this.calculateRoute();
    }
  },

  swapEndpoints() {
    const startSelect = document.getElementById('route-start-select');
    const endSelect = document.getElementById('route-end-select');
    if (!startSelect || !endSelect) return;

    if (!endSelect.value) {
      window.App.notify('Choose a destination before swapping route points.', 'warning');
      return;
    }

    const previousStart = startSelect.value;
    const previousDestination = endSelect.value;
    const matchingStartOption = Array.from(startSelect.options).find(option => option.value === previousDestination);
    const matchingEndOption = Array.from(endSelect.options).find(option => option.value === previousStart);

    if (!matchingStartOption || !matchingEndOption) {
      window.App.notify('This route point cannot be swapped. Select a campus facility as the starting point.', 'warning');
      return;
    }

    startSelect.value = previousDestination;
    endSelect.value = previousStart;

    if (startSelect.value && endSelect.value) {
      this.calculateRoute();
    }
  },

  async calculateRoute() {
    const startSelect = document.getElementById('route-start-select');
    const endSelect = document.getElementById('route-end-select');
    if (!endSelect || !endSelect.value) {
      window.App.notify('Please select a destination building or facility.', 'warning');
      return;
    }

    const startVal = startSelect ? startSelect.value : 'gps';
    const endVal = endSelect.value;
    if (startVal !== 'gps' && startVal === endVal) {
      window.App.notify('Choose a different starting point and destination.', 'warning');
      return;
    }

    const payload = {};

    if (startVal === 'gps') {
      if (!GPS.hasFreshFix()) {
        window.App.setLoading(true, 'Getting your current location...');
        const gpsPosition = await new Promise((resolve, reject) => {
          GPS.getCurrentLocation(resolve, reject, { timeout: 30000, maxAccuracy: 1000 });
        }).catch(error => {
          window.App.setLoading(false);
          window.App.notify(`${error} Select a campus starting point if GPS is unavailable.`, 'warning');
          return null;
        });
        if (!gpsPosition) return;
        window.App.setLoading(false);
      }
      payload.start_lat = GPS.currentLat;
      payload.start_lng = GPS.currentLng;
      payload.start_name = 'My Location (GPS)';
    } else {
      payload.start_location_id = Number(startVal);
    }

    payload.end_location_id = Number(endVal);
    const travelMode = document.getElementById('route-travel-mode')?.value || 'driving';

    try {
      window.App.setLoading(true, `Finding the best ${travelMode} route...`);
      let response;
      const startLocation = startVal === 'gps'
        ? { location_name: 'My Current Location (GPS)', latitude: GPS.currentLat, longitude: GPS.currentLng }
        : window.App.locations.find(location => String(location.location_id) === String(startVal));
      const endLocation = window.App.locations.find(location => String(location.location_id) === String(endVal));
      if (startLocation && endLocation) {
        response = await this.requestOpenStreetMapRoute(startLocation, endLocation, travelMode);
      }
      if (!response) {
        response = await API.calculateRoute({ ...payload, travel_mode: travelMode });
        if (response.route && travelMode === 'walking') response.route.travel_mode = 'Walking';
      }

      if (!response.success || !response.route) {
        throw new Error(response.error || 'Unable to calculate route.');
      }

      if (response.route.coordinates?.length < 2) {
        throw new Error('A road route could not be found between these locations.');
      }

      this.currentRoute = response.route;
      this.renderRouteResult(response.route);
      CampusMap.drawRoute(response.route.coordinates);

      window.App.notify(`${response.route.travel_mode || travelMode} route found: ${response.route.distance}m (${response.route.estimated_time} min).`, 'success');
    } catch (err) {
      window.App.notify(err.message, 'error');
    } finally {
      window.App.setLoading(false);
    }
  },

  async requestOpenStreetMapRoute(start, end, travelMode = 'driving') {
    const waitMs = Math.max(0, 1000 - (Date.now() - this.lastExternalRouteRequestAt));
    if (waitMs) await new Promise(resolve => setTimeout(resolve, waitMs));
    this.lastExternalRouteRequestAt = Date.now();

    const coordinates = `${Number(start.longitude)},${Number(start.latitude)};${Number(end.longitude)},${Number(end.latitude)}`;
    const profile = travelMode === 'walking' ? 'routed-foot/route/v1/foot' : 'routed-car/route/v1/driving';
    const url = `https://routing.openstreetmap.de/${profile}/${coordinates}?overview=full&geometries=geojson&steps=true`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(url, { signal: controller.signal, mode: 'cors' });
      if (!response.ok) throw new Error(`Route service returned ${response.status}.`);
      const data = await response.json();
      const route = data.routes?.[0];
      const line = route?.geometry?.coordinates;
      if (data.code !== 'Ok' || !Array.isArray(line) || line.length < 2) {
        throw new Error('No mapped road route was returned for these locations.');
      }

      CampusMap.map?.attributionControl?.addAttribution('Road routes &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> | Routing by <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener">FOSSGIS</a>');
      const instructions = (route.legs || []).flatMap(leg => leg.steps || [])
        .map(step => {
          const road = step.name ? ` on ${step.name}` : '';
          const type = step.maneuver?.type;
          const modifier = step.maneuver?.modifier;
          const maneuver = type === 'turn' ? `Turn ${modifier || ''}`.trim()
            : type === 'arrive' ? 'Arrive'
            : type === 'depart' ? 'Start'
            : type === 'roundabout' || type === 'rotary' ? 'Enter the roundabout'
            : type === 'merge' ? 'Merge'
            : type === 'fork' ? `Keep ${modifier || 'to the road'}`
            : 'Continue';
          return `${maneuver}${road}`;
        })
        .filter((step, index, all) => step && (index === 0 || step !== all[index - 1]));

      return {
        success: true,
        route: {
          start_name: start.location_name,
          end_name: end.location_name,
          distance: Math.round(route.distance),
          estimated_time: Math.max(1, Math.ceil(route.duration / 60)),
          instructions: instructions.length ? instructions : [`${travelMode === 'walking' ? 'Walk' : 'Drive'} to ${end.location_name}.`],
          coordinates: line.map(([lng, lat]) => [lat, lng]),
          travel_mode: travelMode === 'walking' ? 'Walking' : 'Driving',
          routing_source: 'OpenStreetMap routing'
        }
      };
    } catch (error) {
      console.warn('OSM route unavailable:', error);
      throw new Error(`A mapped ${travelMode} route is unavailable for these locations. Please try again or choose another destination.`);
    } finally {
      clearTimeout(timeout);
    }
  },

  renderRouteResult(route) {
    const resultBox = document.getElementById('route-result-card');
    if (!resultBox) return;

    resultBox.style.display = 'flex';

    document.getElementById('route-result-distance').textContent = `${route.distance}m`;
    document.getElementById('route-result-time').textContent = `${route.estimated_time} min`;
    document.getElementById('route-result-accessible').textContent = route.travel_mode || 'Driving';

    // Populate turn-by-turn steps
    const stepsList = document.getElementById('route-steps-container');
    stepsList.innerHTML = '';

    (route.instructions || []).forEach((step, index) => {
      const li = document.createElement('li');
      li.className = 'route-step-item';
      li.innerHTML = `
        <div class="step-num-badge">${index + 1}</div>
        <div>${step}</div>
      `;
      stepsList.appendChild(li);
    });

    // Reset simulation progress UI
    const progressRow = document.getElementById('simulation-progress-row');
    if (progressRow) progressRow.style.display = 'none';
  },

  clearRoute() {
    this.currentRoute = null;
    this.activeStart = null;
    this.activeEnd = null;
    if (CampusMap) CampusMap.clearRoute();
    GPS.stopSimulation();

    const startSelect = document.getElementById('route-start-select');
    const endSelect = document.getElementById('route-end-select');
    if (startSelect) startSelect.value = 'gps';
    if (endSelect) endSelect.value = '';

    const resultBox = document.getElementById('route-result-card');
    if (resultBox) resultBox.style.display = 'none';

    const progressRow = document.getElementById('simulation-progress-row');
    const progressBar = document.getElementById('simulation-progress-bar');
    const progressLabel = document.getElementById('simulation-progress-label');
    if (progressRow) progressRow.style.display = 'none';
    if (progressBar) progressBar.style.width = '0%';
    if (progressLabel) progressLabel.textContent = 'Progress: 0%';

    const stepsList = document.getElementById('route-steps-container');
    if (stepsList) stepsList.innerHTML = '';

    if (window.App) window.App.notify('Route cleared from map.', 'info');
  },

  startWalkSimulation() {
    if (!this.currentRoute || !this.currentRoute.coordinates) {
      window.App.notify('Please find a route first.', 'warning');
      return;
    }

    const progressRow = document.getElementById('simulation-progress-row');
    const progressBar = document.getElementById('simulation-progress-bar');
    const progressLabel = document.getElementById('simulation-progress-label');

    if (progressRow) progressRow.style.display = 'block';

    window.App.notify('Walking simulation started. Watching route progress...', 'info');

    GPS.simulateWalk(
      this.currentRoute.coordinates,
      (status) => {
        if (progressBar) progressBar.style.width = `${status.progress}%`;
        if (progressLabel) progressLabel.textContent = `Progress: ${status.progress}%`;
      },
      () => {
        if (progressLabel) progressLabel.textContent = 'Arrived at Destination!';
        window.App.notify(`You have arrived at ${this.currentRoute.end_name}!`, 'success');
        this.recordTripToHistory();
      }
    );
  },

  async saveTripToHistory() {
    if (!this.currentRoute) {
      window.App.notify('Please find a route first.', 'warning');
      return;
    }

    window.App.openModal('save-trip-confirm-modal');
  },

  async recordTripToHistory() {
    if (!this.currentRoute) return;
    try {
      const endSelect = document.getElementById('route-end-select');
      const destId = endSelect ? Number(endSelect.value) : null;
      if (!destId) return;
      await API.recordHistory({
        destination_id: destId,
        start_name: this.currentRoute.start_name,
        distance: this.currentRoute.distance,
        walking_time: this.currentRoute.estimated_time
      });
      console.log('Completed trip logged into history.');
    } catch (err) {
      console.warn('Could not save completed trip to history:', err);
    }
  },

  async confirmSaveTrip() {
    if (!this.currentRoute) return;

    try {
      const endSelect = document.getElementById('route-end-select');
      const destId = endSelect ? Number(endSelect.value) : null;
      if (!destId) {
        window.App.notify('Please select a destination before saving.', 'warning');
        return;
      }

      const response = await API.recordHistory({
        destination_id: destId,
        start_name: this.currentRoute.start_name,
        distance: this.currentRoute.distance,
        walking_time: this.currentRoute.estimated_time
      });

      window.App.closeModal('save-trip-confirm-modal');
      window.App.addUnreadTrip(response.history_id);
      window.App.notify('Trip saved to My Trips.', 'success');
    } catch (err) {
      window.App.notify(err.message || 'Could not save trip to My Trips.', 'error');
    }
  }
};

window.Navigation = Navigation;
