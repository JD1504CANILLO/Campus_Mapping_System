# Cavite State University (CvSU) - Silang Campus
## Smart Campus Navigation & Information System (CvSU NavIQ)

A fully integrated, unified campus navigation and information system built from scratch for **Cavite State University - Silang Campus** (Biga I, Silang, Cavite).

Deployed directly in your XAMPP web directory:
📂 **`C:\xampp\htdocs\Campus_mapping_System1`**

---

### 🌐 Paano Patakbuhin ang System sa XAMPP

1. Buksan ang **XAMPP Control Panel**.
2. I-click ang **Start** sa **Apache** at **MySQL**.
3. Buksan ang iyong web browser at pumunta sa:
   ```
   http://localhost/Campus_mapping_System1/
   ```

---

### 🗄️ Database (Nag-iisang MySQL Database)

- **Database Name**: `campus_navigation`
- **Database File**: [database.sql](file:///C:/xampp/htdocs/Campus_mapping_System1/database.sql)
- **Database Connection**: [db.php](file:///C:/xampp/htdocs/Campus_mapping_System1/db.php)

> **Auto-Setup**: Kapag naka-start ang MySQL sa XAMPP at binuksan mo ang website, **kusa nitong gagawin ang database na `campus_navigation` at ilalagay ang lahat ng tables at CvSU records**.
> Maaari mo rin itong i-import nang manu-mano sa **phpMyAdmin**: `http://localhost/phpmyadmin/`

---

### 👥 Mga Pre-Seeded Accounts para sa Evaluation

Maaari mong gamitin ang **Quick Role Switcher** dropdown sa kanang itaas ng header para sa 1-click role testing, o mag-login gamit ang:

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@cvsu.edu.ph` | `Admin@1234` | Buong Admin Access: Locations CRUD gamit ang Map Pin Picker, Rooms CRUD, Feedback responses, User management, Analytics |
| **Faculty Chairperson** | `faculty@cvsu.edu.ph` | `Faculty@1234` | Department room directory, facility review, building updates |
| **Student** | `student@cvsu.edu.ph` | `Student@1234` | Live campus navigation, room finder, trip history, feedback submission |
| **Guest / Visitor** | *Walang login* | *N/A* | Public map, campus directory, GPS walkthrough simulator, visitor feedback |

---

### 📂 Malinis na Structure ng Proyekto

```
Campus_mapping_System1/
├── css/
│   └── styles.css          # CvSU responsive stylesheet (Green & Gold)
├── js/
│   ├── api.js              # Centralized API client
│   ├── map.js              # Leaflet digital map & campus vector grounds
│   ├── gps.js              # GPS tracking & animated Walkthrough Simulator
│   ├── navigation.js       # Turn-by-turn route finder & guidance
│   ├── directory.js        # Searchable campus buildings & rooms
│   ├── feedback.js         # Facility reports & suggestion manager
│   ├── admin.js            # Admin CRUD dashboard na may map pin picker
│   └── app.js              # Master state coordinator & role switcher
├── api.php                 # Unified backend PHP REST API
├── db.php                  # Nag-iisang database connection file (MySQL)
├── database.sql            # Nag-iisang database script para sa phpMyAdmin
├── index.php               # Master application frontend
└── README.md               # Gabay sa pagpapatakbo
```
