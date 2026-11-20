// Campus Route Finding & Turn-by-Turn Guidance Manager

const Navigation = {
  currentRoute: null,
  activeStart: null, // { id, name, lat, lng }
  activeEnd: null,   // { id, name, lat, lng }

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
    // Auto calculate if start is already set
    if (this.activeStart || document.getElementById('route-start-select')?.value) {
      this.calculateRoute();
    }
  },

  swapEndpoints() {
    const startSelect = document.getElementById('route-start-select');
    const endSelect = document.getElementById('route-end-select');
    if (!startSelect || !endSelect) return;

    const tmpVal = startSelect.value;
    startSelect.value = endSelect.value;
    endSelect.value = tmpVal;

    const tmpObj = this.activeStart;
    this.activeStart = this.activeEnd;
    this.activeEnd = tmpObj;

    if (this.activeStart && this.activeEnd) {
      this.calculateRoute();
    }
  },

  async calculateRoute() {
    const startSelect = document.getElementById('route-start-select');
    const endSelect = document.getElementById('route-end-select');
    const accessibleCheck = document.getElementById('route-accessible-toggle');

    if (!endSelect || !endSelect.value) {
      window.App.notify('Please select a destination building or facility.', 'warning');
      return;
    }

    const startVal = startSelect ? startSelect.value : 'gps';
    const endVal = endSelect.value;
    const isAccessible = accessibleCheck ? accessibleCheck.checked : false;

    const payload = {
      accessible: isAccessible
    };

    if (startVal === 'gps') {
      payload.start_lat = GPS.currentLat;
      payload.start_lng = GPS.currentLng;
      payload.start_name = 'My Location (GPS)';
    } else {
      payload.start_location_id = Number(startVal);
    }

    payload.end_location_id = Number(endVal);

    try {
      window.App.setLoading(true, 'Calculating optimal campus walking route...');
      const response = await API.calculateRoute(payload);

      if (!response.success || !response.route) {
        throw new Error(response.error || 'Unable to calculate route.');
      }

      this.currentRoute = response.route;
      this.renderRouteResult(response.route);
      CampusMap.drawRoute(response.route.coordinates);

      window.App.notify(`Route found: ${response.route.distance}m (${response.route.estimated_time} min walking)`, 'success');
    } catch (err) {
      window.App.notify(err.message, 'error');
    } finally {
      window.App.setLoading(false);
    }
  },

  renderRouteResult(route) {
    const resultBox = document.getElementById('route-result-card');
    if (!resultBox) return;

    resultBox.style.display = 'flex';

    document.getElementById('route-result-distance').textContent = `${route.distance}m`;
    document.getElementById('route-result-time').textContent = `${route.estimated_time} min`;
    document.getElementById('route-result-accessible').textContent = route.is_accessible ? '♿ Accessible' : 'Standard';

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
    CampusMap.clearRoute();
    GPS.stopSimulation();

    const resultBox = document.getElementById('route-result-card');
    if (resultBox) resultBox.style.display = 'none';

    window.App.notify('Route cleared from map.', 'info');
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
        this.saveTripToHistory();
      }
    );
  },

  async saveTripToHistory() {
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

      console.log('Trip logged into history.');
    } catch (err) {
      console.warn('Could not save trip to history:', err);
    }
  }
};

window.Navigation = Navigation;
