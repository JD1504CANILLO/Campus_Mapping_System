// GPS & Campus Geolocation Simulator Manager

const GPS = {
  currentLat: null,
  currentLng: null,
  accuracy: null,
  lastFixAt: null,
  lastPosition: null,
  bestAccuracy: Infinity,
  bestPosition: null,
  watchId: null,
  isTracking: false,
  isSimulating: false,
  simulationInterval: null,
  simulationSpeed: 1, // 1x, 2x, 5x

  init() {
    console.log('GPS Manager initialized.');
  },

  // Get real live GPS location
  getCurrentLocation(successCallback, errorCallback, options = {}) {
    if (!navigator.geolocation) {
      if (errorCallback) errorCallback('GPS Geolocation is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!Number.isFinite(position.coords.latitude) || !Number.isFinite(position.coords.longitude)) {
          if (errorCallback) errorCallback('The device returned an invalid location. Please try again.');
          return;
        }
        this.currentLat = position.coords.latitude;
        this.currentLng = position.coords.longitude;
        this.accuracy = position.coords.accuracy;
        this.lastFixAt = position.timestamp || Date.now();
        this.lastPosition = position;

        CampusMap.updateUserLocation(this.currentLat, this.currentLng, this.accuracy);
        CampusMap.flyToLocation(this.currentLat, this.currentLng, this.getLocationZoom(this.accuracy));

        if (successCallback) {
          successCallback({
            lat: this.currentLat,
            lng: this.currentLng,
            accuracy: this.accuracy
          });
        }
      },
      (error) => {
        let msg = 'Unable to acquire GPS signal.';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            msg = 'Location permission was denied. Allow location access in your browser to use My GPS.';
            break;
          case error.POSITION_UNAVAILABLE:
            msg = 'Your device could not determine its location. Try again outdoors or check device location settings.';
            break;
          case error.TIMEOUT:
            msg = 'Location request timed out. Please try again.';
            break;
        }
        console.warn(msg);
        if (errorCallback) errorCallback(msg);
      },
      {
        enableHighAccuracy: true,
        timeout: options.timeout || 30000,
        maximumAge: 0
      }
    );
  },

  getLocationZoom(accuracy) {
    if (CampusMap?.map) return CampusMap.map.getZoom();
    return 18;
  },

  // Toggle continuous GPS tracking
  toggleTracking(onUpdate, onError) {
    if (this.isTracking) {
      if (this.watchId !== null) {
        navigator.geolocation.clearWatch(this.watchId);
        this.watchId = null;
      }
      this.isTracking = false;
      return false;
    } else {
      if (!navigator.geolocation) return false;
      this.bestAccuracy = Infinity;
      this.bestPosition = null;
      this.watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const nextAccuracy = pos.coords.accuracy;
          const currentFixIsFresh = this.hasFreshFix(15000);
          if (!Number.isFinite(pos.coords.latitude) || !Number.isFinite(pos.coords.longitude) || !Number.isFinite(nextAccuracy)) {
            if (onError) onError('The device returned an invalid location. Please try again.');
            return;
          }
          const ageMs = Date.now() - (pos.timestamp || Date.now());
          // Ignore stale or very rough readings until the browser can deliver a better fix.
          if (ageMs > 30000) return;
          if (currentFixIsFresh && nextAccuracy > this.accuracy + 15 && nextAccuracy > 100) return;
          if (nextAccuracy < this.bestAccuracy) {
            this.bestAccuracy = nextAccuracy;
            this.bestPosition = pos;
          }
          this.currentLat = pos.coords.latitude;
          this.currentLng = pos.coords.longitude;
          this.accuracy = nextAccuracy;
          this.lastFixAt = pos.timestamp || Date.now();
          this.lastPosition = pos;
          CampusMap.updateUserLocation(this.currentLat, this.currentLng, this.accuracy);
          if (window.App && nextAccuracy > 100) window.App.setGpsAccuracyStatus(nextAccuracy);
          if (onUpdate) onUpdate(this.currentLat, this.currentLng, {
            accepted: true,
            accurateForRouting: nextAccuracy <= 100,
            accuracy: nextAccuracy,
            ageMs
          });
        },
        (err) => {
          let message = 'Live location update failed.';
          if (err.code === err.PERMISSION_DENIED) message = 'Location permission was denied.';
          else if (err.code === err.POSITION_UNAVAILABLE) message = 'Device location is unavailable.';
          else if (err.code === err.TIMEOUT) message = 'Waiting for a GPS fix timed out.';
          console.warn(message, err);
          if (onError) onError(message);
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 60000 }
      );
      this.isTracking = true;
      return true;
    }
  },

  stopTracking() {
    if (this.watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.watchId);
    }
    this.watchId = null;
    this.isTracking = false;
    this.clearCurrentLocation();
  },

  useBestPosition() {
    const pos = this.bestPosition;
    if (!pos) return null;
    this.currentLat = pos.coords.latitude;
    this.currentLng = pos.coords.longitude;
    this.accuracy = pos.coords.accuracy;
    this.lastFixAt = pos.timestamp || Date.now();
    this.lastPosition = pos;
    CampusMap.updateUserLocation(this.currentLat, this.currentLng, this.accuracy);
    CampusMap.flyToLocation(this.currentLat, this.currentLng, this.getLocationZoom(this.accuracy));
    if (window.App) {
      window.App.setGpsAccuracyStatus(this.accuracy);
    }
    return { lat: this.currentLat, lng: this.currentLng, accuracy: this.accuracy };
  },

  clearCurrentLocation() {
    this.currentLat = null;
    this.currentLng = null;
    this.accuracy = null;
    this.lastFixAt = null;
    this.lastPosition = null;
    this.bestAccuracy = Infinity;
    this.bestPosition = null;
    if (window.CampusMap) CampusMap.clearUserLocation();
  },

  // Set mock/simulated location to a landmark
  setSimulatedLocation(lat, lng, name = 'Simulated Position') {
    this.stopSimulation();
    this.currentLat = lat;
    this.currentLng = lng;
    this.accuracy = null;
    this.lastFixAt = null;
    this.lastPosition = null;
    this.bestAccuracy = Infinity;

    CampusMap.updateUserLocation(lat, lng);
    CampusMap.flyToLocation(lat, lng, 19);

    if (window.App) {
      window.App.notify(`Simulated location set to: ${name}`, 'info');
    }
  },

  // Animate user marker step-by-step along route polyline
  simulateWalk(coordinates, onStep, onFinish) {
    if (!coordinates || coordinates.length < 2) return;
    this.stopSimulation();
    this.isSimulating = true;

    // Interpolate points for smooth movement
    const finePoints = [];
    for (let i = 0; i < coordinates.length - 1; i++) {
      const p1 = coordinates[i];
      const p2 = coordinates[i + 1];
      const steps = 15; // 15 sub-steps per segment
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        finePoints.push([
          p1[0] + (p2[0] - p1[0]) * t,
          p1[1] + (p2[1] - p1[1]) * t
        ]);
      }
    }
    finePoints.push(coordinates[coordinates.length - 1]);

    let currentIndex = 0;
    const baseInterval = 120; // ms per sub-step

    this.simulationInterval = setInterval(() => {
      if (currentIndex >= finePoints.length) {
        this.stopSimulation();
        if (onFinish) onFinish();
        return;
      }

      const point = finePoints[currentIndex];
      this.currentLat = point[0];
      this.currentLng = point[1];
      this.accuracy = null;
      this.lastFixAt = null;
      this.lastPosition = null;

      CampusMap.updateUserLocation(point[0], point[1]);

      if (onStep) {
        const progress = Math.round((currentIndex / (finePoints.length - 1)) * 100);
        onStep({ lat: point[0], lng: point[1], progress });
      }

      currentIndex++;
    }, Math.max(30, baseInterval / this.simulationSpeed));
  },

  setSimulationSpeed(speedMultiplier) {
    this.simulationSpeed = speedMultiplier;
  },

  stopSimulation() {
    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
      this.simulationInterval = null;
    }
    this.isSimulating = false;
  },

  hasFreshFix(maxAgeMs = 30000, maxAccuracy = 100) {
    return Number.isFinite(this.currentLat) && Number.isFinite(this.currentLng) &&
      Number.isFinite(this.lastFixAt) && Date.now() - this.lastFixAt <= maxAgeMs &&
      Number.isFinite(this.accuracy) && this.accuracy <= maxAccuracy;
  }
};

window.GPS = GPS;
