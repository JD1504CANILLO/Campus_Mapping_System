-- Cavite State University - Silang Campus Database Schema
-- Unified Campus Navigation and Information System

PRAGMA foreign_keys = ON;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
  user_id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(128) NOT NULL,
  salt VARCHAR(64) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'student', -- 'admin', 'faculty', 'student', 'guest'
  department VARCHAR(100),
  status VARCHAR(20) NOT NULL DEFAULT 'active', -- 'active', 'suspended'
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Location Categories Table
CREATE TABLE IF NOT EXISTS location_categories (
  category_id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_name VARCHAR(60) NOT NULL UNIQUE,
  icon VARCHAR(40) NOT NULL DEFAULT 'map-pin',
  color VARCHAR(20) NOT NULL DEFAULT '#166534',
  description TEXT,
  display_order INTEGER DEFAULT 0
);

-- 3. Campus Locations (Buildings, Facilities, Landmarks) Table
CREATE TABLE IF NOT EXISTS campus_locations (
  location_id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES location_categories(category_id) ON DELETE RESTRICT,
  location_name VARCHAR(150) NOT NULL,
  building_code VARCHAR(30) NOT NULL,
  description TEXT,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  floor_count INTEGER NOT NULL DEFAULT 1,
  operating_hours VARCHAR(100) DEFAULT '8:00 AM - 5:00 PM (Mon-Fri)',
  contact_info VARCHAR(100),
  contact_email VARCHAR(120),
  is_accessible INTEGER NOT NULL DEFAULT 1, -- 1: wheelchair accessible, 0: limited/no ramp
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. Building Images Table
CREATE TABLE IF NOT EXISTS building_images (
  image_id INTEGER PRIMARY KEY AUTOINCREMENT,
  location_id INTEGER NOT NULL REFERENCES campus_locations(location_id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  caption VARCHAR(200),
  is_primary INTEGER DEFAULT 0
);

-- 5. Campus Rooms & Offices Table
CREATE TABLE IF NOT EXISTS campus_rooms (
  room_id INTEGER PRIMARY KEY AUTOINCREMENT,
  location_id INTEGER NOT NULL REFERENCES campus_locations(location_id) ON DELETE CASCADE,
  room_number VARCHAR(40) NOT NULL,
  room_name VARCHAR(150) NOT NULL,
  floor_level INTEGER NOT NULL DEFAULT 1,
  room_type VARCHAR(50) NOT NULL DEFAULT 'Classroom', -- 'Office', 'Laboratory', 'Classroom', 'Facility', 'Clinic', 'Library'
  department VARCHAR(100),
  description TEXT,
  is_accessible INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 6. Navigation Routes Table
CREATE TABLE IF NOT EXISTS routes (
  route_id INTEGER PRIMARY KEY AUTOINCREMENT,
  start_location_id INTEGER NOT NULL REFERENCES campus_locations(location_id) ON DELETE CASCADE,
  end_location_id INTEGER NOT NULL REFERENCES campus_locations(location_id) ON DELETE CASCADE,
  distance REAL NOT NULL, -- in meters
  estimated_time INTEGER NOT NULL, -- in minutes
  instructions TEXT NOT NULL, -- JSON array of strings
  path_coordinates TEXT NOT NULL, -- JSON array of [lat, lng]
  is_accessible INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 7. Feedback & Incident Reports Table
CREATE TABLE IF NOT EXISTS feedback (
  feedback_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  location_id INTEGER REFERENCES campus_locations(location_id) ON DELETE SET NULL,
  subject VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  rating INTEGER DEFAULT 5, -- 1-5 scale
  status VARCHAR(30) NOT NULL DEFAULT 'pending', -- 'pending', 'under_review', 'resolved', 'archived'
  admin_response TEXT,
  user_email VARCHAR(160),
  user_name VARCHAR(120),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 8. Navigation History Table
CREATE TABLE IF NOT EXISTS navigation_history (
  history_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  destination_id INTEGER NOT NULL REFERENCES campus_locations(location_id) ON DELETE CASCADE,
  start_name VARCHAR(150),
  start_latitude REAL,
  start_longitude REAL,
  distance REAL,
  walking_time INTEGER,
  visited_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 9. Campus Waypoints & Graph Edges (for dynamic A* campus routing)
CREATE TABLE IF NOT EXISTS campus_waypoints (
  waypoint_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(100) NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  waypoint_type VARCHAR(40) DEFAULT 'junction', -- 'gate', 'junction', 'building_entrance', 'plaza'
  location_id INTEGER REFERENCES campus_locations(location_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS campus_edges (
  edge_id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_waypoint_id INTEGER NOT NULL REFERENCES campus_waypoints(waypoint_id) ON DELETE CASCADE,
  to_waypoint_id INTEGER NOT NULL REFERENCES campus_waypoints(waypoint_id) ON DELETE CASCADE,
  distance REAL NOT NULL, -- in meters
  is_accessible INTEGER NOT NULL DEFAULT 1, -- wheelchair ramp available
  path_description VARCHAR(150)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_campus_locations_category ON campus_locations(category_id);
CREATE INDEX IF NOT EXISTS idx_campus_locations_name ON campus_locations(location_name);
CREATE INDEX IF NOT EXISTS idx_campus_rooms_location ON campus_rooms(location_id);
CREATE INDEX IF NOT EXISTS idx_campus_rooms_name ON campus_rooms(room_name);
CREATE INDEX IF NOT EXISTS idx_feedback_status ON feedback(status);
CREATE INDEX IF NOT EXISTS idx_feedback_location ON feedback(location_id);
CREATE INDEX IF NOT EXISTS idx_navigation_history_user ON navigation_history(user_id);
