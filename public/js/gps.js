// GPS & Campus Geolocation Simulator Manager

const GPS = {
  currentLat: 14.240650, // Default to Main Gate
  currentLng: 120.978600,
  accuracy: 10,
  watchId: null,
  isTracking: false,
  isSimulating: false,
  simulationInterval: null,
  simulationSpeed: 1, // 1x, 2x, 5x

  init() {
    console.log('GPS Manager initialized.');
  },

  // Get real live GPS location
  getCurrentLocation(successCallback, errorCallback) {
    if (!navigator.geolocation) {
      if (errorCallback) errorCallback('GPS Geolocation is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.currentLat = position.coords.latitude;
        this.currentLng = position.coords.longitude;
        this.accuracy = position.coords.accuracy;

        CampusMap.updateUserLocation(this.currentLat, this.currentLng, this.accuracy);
        CampusMap.flyToLocation(this.currentLat, this.currentLng, 19);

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
            msg = 'GPS permission denied. Using Campus Simulator location.';
            break;
          case error.POSITION_UNAVAILABLE:
            msg = 'GPS position unavailable. Using Campus Simulator location.';
            break;
          case error.TIMEOUT:
            msg = 'GPS request timed out. Using Campus Simulator location.';
            break;
        }
        console.warn(msg);
        if (errorCallback) errorCallback(msg);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  },

  // Toggle continuous GPS tracking
  toggleTracking(onUpdate) {
    if (this.isTracking) {
      if (this.watchId !== null) {
        navigator.geolocation.clearWatch(this.watchId);
        this.watchId = null;
      }
      this.isTracking = false;
      return false;
    } else {
      if (!navigator.geolocation) return false;
      this.watchId = navigator.geolocation.watchPosition(
        (pos) => {
          this.currentLat = pos.coords.latitude;
          this.currentLng = pos.coords.longitude;
          CampusMap.updateUserLocation(this.currentLat, this.currentLng);
          if (onUpdate) onUpdate(this.currentLat, this.currentLng);
        },
        (err) => console.warn('WatchPosition error:', err),
        { enableHighAccuracy: true }
      );
      this.isTracking = true;
      return true;
    }
  },

  // Set mock/simulated location to a landmark
  setSimulatedLocation(lat, lng, name = 'Simulated Position') {
    this.stopSimulation();
    this.currentLat = lat;
    this.currentLng = lng;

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
  }
};

window.GPS = GPS;
