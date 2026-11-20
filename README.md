# Cavite State University (CvSU) - Silang Campus
## Smart Campus Navigation & Information System (CvSU NavIQ)

A fully integrated, unified, full-stack campus navigation and information system built from scratch for **Cavite State University - Silang Campus** (Biga I, Silang, Cavite).

---

### 🌟 System Overview & Highlights

1. **Digital Interactive Campus Map (Leaflet & Vector Grounds)**:
   - Centered accurately at **CvSU Silang Campus** coordinates `[14.2411604, 120.9790092]`.
   - Renders authentic campus boundary, palm-lined entrance avenue, academic concourse, central quadrangle eco-park, and building landmarks.
   - Categorized building markers with university color codes and building initials (e.g., `ADM-BLDG`, `ACAD-01`, `ACAD-02`, `ACAD-03`, `LIB-01`, `GYM-01`, `SAC-01`, `SCI-01`, `GATE-01`).
   - Category filtering pills: Administrative, Academic Classrooms, Laboratories, Facilities, Sports, Food & Dining.
   - Interactive popups with direct *"Navigate Here"*, *"Start Route Here"*, and *"Explore Rooms"* actions.

2. **Graph-Based A* Campus Pathfinding & Turn-by-Turn Guidance**:
   - Dijkstra / A* pathfinder algorithm computed across the CvSU Silang pedestrian walkway network.
   - Precise distance calculation (Haversine formula in meters) and estimated walking time (in minutes).
   - Dynamic step-by-step turn instructions (e.g., *"Depart from Main Gate heading North"*, *"Turn right along technology walkway"*, *"Arrive at Academic Building 3"*).
   - Wheelchair accessibility mode toggle (guarantees elevator-equipped, ramp-accessible pathways).

3. **GPS Geolocation & Built-In Campus Walkthrough Simulator**:
   - Real-time HTML5 Geolocation (`navigator.geolocation.getCurrentPosition` & `watchPosition`).
   - **Interactive Campus GPS Simulator**: Allows users and evaluators anywhere in the world to simulate physical campus presence:
     - 1-click jumps: Main Gate, Admin Building, 5-Storey Tech Building (AB3), Library, Gym.
     - **Live Animated Walking Simulation**: Moves the user's pulsating GPS marker step-by-step along the calculated polyline with live progress % and speed multipliers (1x, 2x, 5x).

4. **Campus Information Directory**:
   - Comprehensive directory of campus buildings, facilities, offices, and laboratories.
   - Floor-by-floor breakdown (Floors 1 through 5) of room numbers, room names, department in-charge, and room types (Classrooms, Computer Labs, Deans' Suites, Clinics, Libraries).
   - Real-time search by room number, faculty/department, building name, or facility keyword.

5. **Role-Based Authentication & Authorization (RBAC)**:
   - Secure PBKDF2 hashing with cryptographic salts (100,000 iterations) and tamper-proof HMAC-SHA256 JWT tokens.
   - 4 Pre-seeded roles:
     - **Administrator**: `admin@cvsu.edu.ph` / `Admin@1234`
     - **Faculty Chairperson**: `faculty@cvsu.edu.ph` / `Faculty@1234`
     - **Student**: `student@cvsu.edu.ph` / `Student@1234`
     - **Guest / Visitor**: Anonymous access without login or via `visitor@gmail.com` / `Visitor@1234`
   - Quick Demo Role Switcher in header for instant evaluation of all 4 roles.

6. **Administrator Management Dashboard**:
   - **System Analytics**: Real-time KPI metric cards (Total Buildings, Registered Rooms, Total Users, Completed Navigations, Pending Reports, Accessibility Rate) and top navigated destinations.
   - **Campus Locations CRUD**: Create, edit, archive, and delete buildings with **Interactive Map Coordinate Picker** (click or drag target pin directly on map to capture exact latitude & longitude).
   - **Rooms & Offices CRUD**: Assign rooms to buildings, floors, and departments.
   - **Feedback Management**: Review user reports, filter by status (Pending, Under Review, Resolved), and reply with official administrator responses.
   - **User Accounts Management**: Change roles, activate/suspend accounts.

---

### 🗄️ Database Architecture (`campus_navigation.db`)

The relational database is implemented using Node.js built-in `node:sqlite` with strict foreign key constraints and WAL journaling mode:

1. `users` — User credentials, roles (`admin`, `faculty`, `student`, `guest`), department, and status.
2. `location_categories` — Classifications (`Administrative`, `Classroom`, `Laboratory`, `Facility`, `Sports`, `Dining`) with colors and icons.
3. `campus_locations` — Buildings and facilities with building codes, descriptions, GPS coordinates, floor count, operating hours, contact info, and accessibility status.
4. `building_images` — Architectural photographs and captions.
5. `campus_rooms` — Detailed room numbers, names, floor levels, types, and departments.
6. `routes` — Curated preset and recorded campus paths with distance and instructions JSON.
7. `campus_waypoints` & `campus_edges` — Pedestrian graph network for real-time A* pathfinding.
8. `feedback` — User suggestions and incident reports with 1-5 star ratings, status, and admin responses.
9. `navigation_history` — User navigation logs and repeat trip records.

---

### 🚀 Running the System

#### 1. Start the Server
```bash
npm start
# Or
node server.js
```
The server will start at: `http://127.0.0.1:3000`

#### 2. Run the Automated Test Suite
```bash
npm test
# Or
node test.js
```
All 13 integration tests run in-process and validate health, auth, role enforcement, locations CRUD, room searches, pathfinding calculations, feedback lifecycles, history logging, analytics, and static asset delivery.
