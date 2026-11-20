# Cavite State University (CvSU) - Silang Campus
## Smart Campus Navigation & Information System (CvSU NavIQ)

A fully integrated, unified, full-stack campus navigation and information system built from scratch for **Cavite State University - Silang Campus** (Biga I, Silang, Cavite).

Deployed directly in your XAMPP web directory:
📂 **`C:\xampp\htdocs\Campus_mapping_System1`**

---

### 🌐 Two Ways to Run the System

You can run this project either directly through **XAMPP (Apache + PHP / MySQL)** or via **Node.js**:

#### Method 1: Using XAMPP (Apache / PHP) - Recommended for XAMPP users
1. Open the **XAMPP Control Panel**.
2. Click **Start** on **Apache** (and optionally **MySQL**).
3. Open your web browser and visit:
   ```
   http://localhost/Campus_mapping_System1/
   ```
   *(Or `http://localhost/Campus_mapping_System1/index.php`)*
   
> **Note on Database**: If MySQL is started in XAMPP, you can optionally import `database.sql` into phpMyAdmin (`http://localhost/phpmyadmin/`). If MySQL is not started, the system **automatically and seamlessly falls back to the embedded SQLite database (`data/campus_navigation.db`)** so the app works 100% out-of-the-box without crashing!

#### Method 2: Using Node.js
1. Open a terminal in `C:\xampp\htdocs\Campus_mapping_System1`:
   ```powershell
   cd C:\xampp\htdocs\Campus_mapping_System1
   npm start
   ```
2. Open your browser at:
   ```
   http://127.0.0.1:3000
   ```

#### Run Automated Tests
```powershell
cd C:\xampp\htdocs\Campus_mapping_System1
npm test
```
All 13 integration and unit tests run in-process and validate 100% pass rate.

---

### 👥 Test Accounts (All Pre-Seeded)

Use the **Quick Role Switcher** dropdown in the upper right header to switch roles instantly with 1-click, or log in manually:

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@cvsu.edu.ph` | `Admin@1234` | Full access: Locations CRUD with Map Pin Picker, Rooms CRUD, Feedback responses, User management, Analytics |
| **Faculty Chairperson** | `faculty@cvsu.edu.ph` | `Faculty@1234` | Department room directory, facility review, building updates |
| **Student** | `student@cvsu.edu.ph` | `Student@1234` | Live campus navigation, room finder, trip history, feedback submission |
| **Guest / Visitor** | *No login needed* | *N/A* | Public map, campus directory, GPS walkthrough simulator, visitor feedback |

---

### 🌟 Features Built

1. **Digital Interactive Campus Map (Leaflet & Vector Grounds)**:
   - Centered at **CvSU Silang Campus** (`14.2411604, 120.9790092`).
   - Custom vector campus perimeter, entrance palm boulevard, central quadrangle eco-park, and building landmarks.
   - Categorized pins (`ADM-BLDG`, `ACAD-01`, `ACAD-02`, `ACAD-03`, `LIB-01`, `GYM-01`, `SAC-01`, `SCI-01`, `GATE-01`).
   - Category filtering pills: Administrative, Academic Classrooms, Laboratories, Facilities, Sports, Food & Dining.
   - Popups with direct *"Navigate Here"*, *"Start Route Here"*, and *"Explore Rooms"*.

2. **Graph-Based A* Campus Pathfinding & Turn-by-Turn Guidance**:
   - Dijkstra / A* pathfinder algorithm across the CvSU Silang sidewalk network.
   - Distance calculation (Haversine formula in meters) and walking time (in minutes).
   - Turn-by-turn guidance (e.g. *"Depart from Main Gate heading North"*, *"Turn right along technology walkway"*, *"Arrive at Academic Building 3"*).
   - Wheelchair accessibility mode toggle.

3. **GPS Geolocation & Built-In Campus Walkthrough Simulator**:
   - Real-time HTML5 Geolocation (`navigator.geolocation`).
   - **Campus GPS Simulator**: 1-click jumps to Main Gate, Admin Building, Building 3 (IT Hub), Library, Gym.
   - **Animated Walking Simulation**: Animates the user's marker step-by-step along the calculated route with real-time percentage progress and speed controls (1x, 2x, 5x).

4. **Campus Information Directory**:
   - Catalog of buildings and offices with floor-by-floor breakdown (Floors 1 through 5).
   - Lists room numbers, room names, departments, and room types (Computer Labs, Lecture Halls, Dean's Suites, Clinics).
   - Real-time search with instant autocomplete.

5. **Administrator Management Dashboard**:
   - **System Analytics**: Real-time KPI metric cards (Total Buildings, Rooms, Users, Navigations, Pending Reports, Accessibility Rate) and top navigated destinations.
   - **Location CRUD with Map Coordinate Picker**: Click **"🎯 Pick Coordinates on Map"** to place and drag a target pin on the interactive map to capture exact coordinates.
   - **Rooms & Offices CRUD**: Add, edit, and delete rooms assigned to buildings, floors, and departments.
   - **Feedback Management**: Review user reports, filter by status (*Pending*, *Under Review*, *Resolved*), and reply with official administrator responses.
   - **User Accounts Management**: Change roles and activate/suspend accounts.
