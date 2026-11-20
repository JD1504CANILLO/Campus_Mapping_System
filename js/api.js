// Centralized API Client for CvSU Silang Campus Navigation System

const API = {
  token: localStorage.getItem('cvsu_auth_token') || '',
  currentUser: JSON.parse(localStorage.getItem('cvsu_current_user') || 'null'),

  setAuth(token, user) {
    this.token = token || '';
    this.currentUser = user || null;
    if (token) {
      localStorage.setItem('cvsu_auth_token', token);
      localStorage.setItem('cvsu_current_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('cvsu_auth_token');
      localStorage.removeItem('cvsu_current_user');
    }
    window.dispatchEvent(new CustomEvent('auth-changed', { detail: { user } }));
  },

  clearAuth() {
    this.setAuth('', null);
  },

  resolveUrl(endpoint) {
    // If running under Apache/XAMPP or PHP web server, route to api.php?action=...
    if (window.location.port !== '3000' && (window.location.pathname.includes('Campus_mapping_System1') || window.location.pathname.endsWith('.php') || window.location.protocol === 'file:')) {
      const clean = endpoint.replace(/^\/api\//, '');
      const parts = clean.split('?');
      const action = parts[0];
      const query = parts[1] ? '&' + parts[1] : '';
      return `api.php?action=${action}${query}`;
    }
    return endpoint;
  },

  async request(endpoint, options = {}) {
    const url = this.resolveUrl(endpoint);
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const res = await fetch(url, {
        ...options,
        headers
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      return data;
    } catch (err) {
      console.error(`API Error on ${url}:`, err);
      throw err;
    }
  },

  // Auth Endpoints
  async login(email, password) {
    const data = await this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    this.setAuth(data.token, data.user);
    return data;
  },

  async register(full_name, email, password, role = 'student', department = '') {
    const data = await this.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ full_name, email, password, role, department })
    });
    this.setAuth(data.token, data.user);
    return data;
  },

  async getMe() {
    if (!this.token) return null;
    try {
      const data = await this.request('/api/auth/me');
      this.currentUser = data.user;
      return data.user;
    } catch {
      this.clearAuth();
      return null;
    }
  },

  async getUsers() {
    return this.request('/api/auth/users');
  },

  async updateUser(userId, payload) {
    return this.request(`/api/auth/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  async deleteUser(userId) {
    return this.request(`/api/auth/users/${userId}`, {
      method: 'DELETE'
    });
  },

  // Location Endpoints
  async getCategories() {
    return this.request('/api/categories');
  },

  async getLocations(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/api/locations${query ? '?' + query : ''}`);
  },

  async getLocation(id) {
    return this.request(`/api/locations/${id}`);
  },

  async createLocation(payload) {
    return this.request('/api/locations', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async updateLocation(id, payload) {
    return this.request(`/api/locations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  async deleteLocation(id, hardDelete = false) {
    return this.request(`/api/locations/${id}${hardDelete ? '?hard_delete=true' : ''}`, {
      method: 'DELETE'
    });
  },

  // Room Endpoints
  async getRooms(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/api/rooms${query ? '?' + query : ''}`);
  },

  async createRoom(payload) {
    return this.request('/api/rooms', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async updateRoom(id, payload) {
    return this.request(`/api/rooms/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  async deleteRoom(id) {
    return this.request(`/api/rooms/${id}`, {
      method: 'DELETE'
    });
  },

  // Route & Navigation Endpoints
  async calculateRoute(payload) {
    return this.request('/api/routes/calculate', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async getRoutes() {
    return this.request('/api/routes');
  },

  async getWaypoints() {
    return this.request('/api/waypoints');
  },

  // Feedback Endpoints
  async getFeedback(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/api/feedback${query ? '?' + query : ''}`);
  },

  async submitFeedback(payload) {
    return this.request('/api/feedback', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async updateFeedback(id, payload) {
    return this.request(`/api/feedback/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  async deleteFeedback(id) {
    return this.request(`/api/feedback/${id}`, {
      method: 'DELETE'
    });
  },

  // Navigation History Endpoints
  async getHistory() {
    return this.request('/api/history');
  },

  async recordHistory(payload) {
    return this.request('/api/history', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async clearHistory() {
    return this.request('/api/history', {
      method: 'DELETE'
    });
  },

  // Analytics Endpoints
  async getAnalyticsDashboard() {
    return this.request('/api/analytics/dashboard');
  }
};

window.API = API;
