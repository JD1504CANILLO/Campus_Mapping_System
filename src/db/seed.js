const db = require('./database');
const { hashPassword } = require('../utils/crypto');
const { haversineDistance } = require('../utils/geo');

function seedDatabase() {
  console.log('Seeding Cavite State University - Silang Campus database...');

  // 1. Seed Categories
  const categories = [
    {
      category_name: 'Administrative',
      icon: 'building-2',
      color: '#1e40af', // Blue
      description: 'Campus executive offices, student records, admissions, and financial services.',
      display_order: 1
    },
    {
      category_name: 'Academic Classrooms',
      icon: 'book-open',
      color: '#047857', // Green
      description: 'Lecture rooms and faculty offices across college departments.',
      display_order: 2
    },
    {
      category_name: 'Computer & Science Laboratories',
      icon: 'flask-conical',
      color: '#b45309', // Amber
      description: 'Specialized IT computer laboratories, network engineering labs, and natural science labs.',
      display_order: 3
    },
    {
      category_name: 'Facilities & Services',
      icon: 'landmark',
      color: '#6b21a8', // Purple
      description: 'University library, clinics, registrar, and general campus utilities.',
      display_order: 4
    },
    {
      category_name: 'Sports & Recreation',
      icon: 'trophy',
      color: '#c2410c', // Orange
      description: 'Multi-purpose gymnasium, athletic grounds, and campus recreation facilities.',
      display_order: 5
    },
    {
      category_name: 'Food & Dining',
      icon: 'utensils',
      color: '#be123c', // Rose
      description: 'University canteen, dining halls, and student refreshment stalls.',
      display_order: 6
    }
  ];

  for (const cat of categories) {
    const existing = db.queryOne('SELECT category_id FROM location_categories WHERE category_name = ?', [cat.category_name]);
    if (!existing) {
      db.execute(
        'INSERT INTO location_categories (category_name, icon, color, description, display_order) VALUES (?, ?, ?, ?, ?)',
        [cat.category_name, cat.icon, cat.color, cat.description, cat.display_order]
      );
    }
  }

  // 2. Seed Users
  const users = [
    {
      full_name: 'Campus Administrator',
      email: 'admin@cvsu.edu.ph',
      password: 'Admin@1234',
      role: 'admin',
      department: 'Office of the Campus Administrator'
    },
    {
      full_name: 'Prof. Marc Clarence Salvador',
      email: 'faculty@cvsu.edu.ph',
      password: 'Faculty@1234',
      role: 'faculty',
      department: 'Department of Information Technology'
    },
    {
      full_name: 'Juan Dela Cruz',
      email: 'student@cvsu.edu.ph',
      password: 'Student@1234',
      role: 'student',
      department: 'BS Information Technology'
    },
    {
      full_name: 'Maria Santos (Guest Visitor)',
      email: 'visitor@gmail.com',
      password: 'Visitor@1234',
      role: 'guest',
      department: 'Prospective Student / Visitor'
    }
  ];

  for (const u of users) {
    const existing = db.queryOne('SELECT user_id FROM users WHERE LOWER(email) = LOWER(?)', [u.email]);
    if (!existing) {
      const { hash, salt } = hashPassword(u.password);
      db.execute(
        'INSERT INTO users (full_name, email, password_hash, salt, role, department) VALUES (?, ?, ?, ?, ?, ?)',
        [u.full_name, u.email.toLowerCase(), hash, salt, u.role, u.department]
      );
    }
  }

  // Map category names to IDs
  const catRows = db.queryAll('SELECT category_id, category_name FROM location_categories');
  const catMap = {};
  catRows.forEach(c => { catMap[c.category_name] = c.category_id; });

  // 3. Seed Campus Locations (CvSU Silang Campus Coordinates around 14.2411604, 120.9790092)
  const locations = [
    {
      location_name: 'Campus Main Gate & Security Outpost',
      building_code: 'GATE-01',
      category_id: catMap['Facilities & Services'],
      description: 'Main campus vehicular and pedestrian entrance with 24/7 security guard post, visitor logbook desk, and campus information signboard.',
      latitude: 14.240650,
      longitude: 120.978600,
      floor_count: 1,
      operating_hours: '24/7 Open',
      contact_info: '+63 (46) 414-0100 ext 101',
      contact_email: 'security.silang@cvsu.edu.ph',
      is_accessible: 1,
      image: 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=800&q=80'
    },
    {
      location_name: 'Main Administration Building',
      building_code: 'ADM-BLDG',
      category_id: catMap['Administrative'],
      description: 'Central administrative complex housing the Campus Administrator Dean Suite, Office of the Registrar, Cashier, Accounting Office, Human Resources, and OSAS (Office of Student Affairs).',
      latitude: 14.241150,
      longitude: 120.978800,
      floor_count: 2,
      operating_hours: '7:00 AM - 6:00 PM (Mon-Fri)',
      contact_info: '+63 (46) 414-0100 ext 102',
      contact_email: 'silang.admin@cvsu.edu.ph',
      is_accessible: 1,
      image: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=800&q=80'
    },
    {
      location_name: 'Academic Building 1 (Teacher Education & Arts)',
      building_code: 'ACAD-01',
      category_id: catMap['Academic Classrooms'],
      description: 'Houses Teacher Education Department and Department of Arts and Sciences lecture rooms, faculty rooms, and student consultation offices.',
      latitude: 14.241400,
      longitude: 120.978650,
      floor_count: 3,
      operating_hours: '7:00 AM - 7:00 PM (Mon-Sat)',
      contact_info: '+63 (46) 414-0100 ext 104',
      contact_email: 'ted.silang@cvsu.edu.ph',
      is_accessible: 1,
      image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=800&q=80'
    },
    {
      location_name: 'Academic Building 2 (Social Sciences & Psychology)',
      building_code: 'ACAD-02',
      category_id: catMap['Academic Classrooms'],
      description: 'Houses Psychology laboratories, Department of Management offices, and general-purpose university classrooms with smart multimedia projectors.',
      latitude: 14.241600,
      longitude: 120.978900,
      floor_count: 3,
      operating_hours: '7:00 AM - 7:00 PM (Mon-Sat)',
      contact_info: '+63 (46) 414-0100 ext 105',
      contact_email: 'mgmt.silang@cvsu.edu.ph',
      is_accessible: 1,
      image: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80'
    },
    {
      location_name: 'Academic Building 3 (IT & Computer Studies)',
      building_code: 'ACAD-03',
      category_id: catMap['Computer & Science Laboratories'],
      description: 'The 5-storey modern technological flagship building of CvSU Silang Campus. Houses IT computer laboratories, Cisco networking academy lab, software development suites, robotics lab, and department head offices.',
      latitude: 14.241750,
      longitude: 120.979350,
      floor_count: 5,
      operating_hours: '7:00 AM - 8:00 PM (Mon-Sat)',
      contact_info: '+63 (46) 414-0100 ext 108',
      contact_email: 'it.silang@cvsu.edu.ph',
      is_accessible: 1,
      image: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80'
    },
    {
      location_name: 'University Library & Learning Commons',
      building_code: 'LIB-01',
      category_id: catMap['Facilities & Services'],
      description: 'Comprehensive campus resource center featuring quiet study areas, thesis repository, digital computer research kiosks, book loan services, and multimedia room.',
      latitude: 14.241250,
      longitude: 120.979450,
      floor_count: 2,
      operating_hours: '7:30 AM - 5:30 PM (Mon-Fri)',
      contact_info: '+63 (46) 414-0100 ext 106',
      contact_email: 'library.silang@cvsu.edu.ph',
      is_accessible: 1,
      image: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=800&q=80'
    },
    {
      location_name: 'CvSU Multi-Purpose Gymnasium',
      building_code: 'GYM-01',
      category_id: catMap['Sports & Recreation'],
      description: 'Large institutional auditorium and athletic facility used for graduation ceremonies, university sports tournaments, PE classes, and cultural events.',
      latitude: 14.241850,
      longitude: 120.978550,
      floor_count: 2,
      operating_hours: '6:00 AM - 9:00 PM (Daily)',
      contact_info: '+63 (46) 414-0100 ext 110',
      contact_email: 'sports.silang@cvsu.edu.ph',
      is_accessible: 1,
      image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80'
    },
    {
      location_name: 'Student Activity Center & Canteen',
      building_code: 'SAC-01',
      category_id: catMap['Food & Dining'],
      description: 'Campus cafeteria serving nutritious meals and snacks, student government headquarters (CSG), university bookstore, and printing cooperative.',
      latitude: 14.240950,
      longitude: 120.979250,
      floor_count: 2,
      operating_hours: '6:30 AM - 6:00 PM (Mon-Sat)',
      contact_info: '+63 (46) 414-0100 ext 107',
      contact_email: 'canteen.silang@cvsu.edu.ph',
      is_accessible: 1,
      image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'
    },
    {
      location_name: 'Science & Technology Laboratories',
      building_code: 'SCI-01',
      category_id: catMap['Computer & Science Laboratories'],
      description: 'Dedicated wet and dry science laboratories for Chemistry, Biology, Physics, and environmental science research.',
      latitude: 14.241500,
      longitude: 120.979750,
      floor_count: 2,
      operating_hours: '8:00 AM - 5:00 PM (Mon-Fri)',
      contact_info: '+63 (46) 414-0100 ext 109',
      contact_email: 'science.silang@cvsu.edu.ph',
      is_accessible: 1,
      image: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=800&q=80'
    },
    {
      location_name: 'CvSU Students Eco-Park & Plaza',
      building_code: 'PARK-01',
      category_id: catMap['Facilities & Services'],
      description: 'Landscaped open-air green space with study gazebos, shaded benches, free campus Wi-Fi access, and flag ceremony quadrangle.',
      latitude: 14.241100,
      longitude: 120.979050,
      floor_count: 1,
      operating_hours: '24/7 Open',
      contact_info: '+63 (46) 414-0100',
      contact_email: 'silang@cvsu.edu.ph',
      is_accessible: 1,
      image: 'https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?auto=format&fit=crop&w=800&q=80'
    }
  ];

  for (const loc of locations) {
    const existing = db.queryOne('SELECT location_id FROM campus_locations WHERE building_code = ?', [loc.building_code]);
    let locId;
    if (!existing) {
      const res = db.execute(`
        INSERT INTO campus_locations (
          category_id, location_name, building_code, description, latitude, longitude,
          floor_count, operating_hours, contact_info, contact_email, is_accessible
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        loc.category_id, loc.location_name, loc.building_code, loc.description,
        loc.latitude, loc.longitude, loc.floor_count, loc.operating_hours,
        loc.contact_info, loc.contact_email, loc.is_accessible
      ]);
      locId = Number(res.lastInsertRowid);

      // Add primary image
      db.execute(
        'INSERT INTO building_images (location_id, image_url, caption, is_primary) VALUES (?, ?, ?, 1)',
        [locId, loc.image, `${loc.location_name} Exterior View`]
      );
    }
  }

  // Map location codes to IDs
  const locRows = db.queryAll('SELECT location_id, building_code, location_name FROM campus_locations');
  const locMap = {};
  locRows.forEach(l => { locMap[l.building_code] = l.location_id; });

  // 4. Seed Detailed Campus Rooms
  const rooms = [
    // ADM-BLDG
    { loc: 'ADM-BLDG', num: '101', name: "Campus Administrator's Office", floor: 1, type: 'Office', dept: 'Executive Administration', desc: 'Office of the Campus Dean/Administrator and Executive Secretary.' },
    { loc: 'ADM-BLDG', num: '102', name: 'Office of the Campus Registrar', floor: 1, type: 'Office', dept: 'Registrar', desc: 'Student enrollment, grades, transcript of records (TOR), and certifications.' },
    { loc: 'ADM-BLDG', num: '103', name: 'Cashier & Accounting Office', floor: 1, type: 'Office', dept: 'Finance & Accounting', desc: 'Tuition fees, student clearance, and financial vouchers.' },
    { loc: 'ADM-BLDG', num: '104', name: 'University Health & Dental Clinic', floor: 1, type: 'Clinic', dept: 'Medical Services', desc: 'First-aid, medical consultation, and emergency healthcare.' },
    { loc: 'ADM-BLDG', num: '201', name: 'Office of Student Affairs & Services (OSAS)', floor: 2, type: 'Office', dept: 'Student Affairs', desc: 'Scholarships, student organizations, discipline, and student guidance.' },
    { loc: 'ADM-BLDG', num: '202', name: 'Human Resource Management Office', floor: 2, type: 'Office', dept: 'HR & Personnel', desc: 'Faculty and staff personnel affairs and administration.' },

    // ACAD-01
    { loc: 'ACAD-01', num: '101', name: 'Teacher Education Faculty Center', floor: 1, type: 'Office', dept: 'Teacher Education', desc: 'Faculty lounge and department chair consultation.' },
    { loc: 'ACAD-01', num: '102', name: 'TED Lecture Room 1', floor: 1, type: 'Classroom', dept: 'Teacher Education', desc: 'Equipped with teaching podium and 45 student armchairs.' },
    { loc: 'ACAD-01', num: '201', name: 'Microteaching Demonstration Room', floor: 2, type: 'Laboratory', dept: 'Teacher Education', desc: 'Simulated classroom for practice teaching with AV recording.' },
    { loc: 'ACAD-01', num: '301', name: 'Arts & Sciences Faculty Office', floor: 3, type: 'Office', dept: 'Arts and Sciences', desc: 'General education faculty consultation room.' },

    // ACAD-02
    { loc: 'ACAD-02', num: '101', name: 'Department of Management Office', floor: 1, type: 'Office', dept: 'Management Dept', desc: 'Chairperson and faculty advising for business programs.' },
    { loc: 'ACAD-02', num: '102', name: 'Psychology Testing & Assessment Center', floor: 1, type: 'Laboratory', dept: 'Psychology Dept', desc: 'Psychometric assessment and psychological testing room.' },
    { loc: 'ACAD-02', num: '201', name: 'Observation & Counseling Suite', floor: 2, type: 'Laboratory', dept: 'Psychology Dept', desc: 'One-way mirror observation room for psychological counseling.' },
    { loc: 'ACAD-02', num: '301', name: 'Lecture Hall 201', floor: 3, type: 'Classroom', dept: 'General Education', desc: 'Smart whiteboard and multimedia projector classroom.' },

    // ACAD-03 (5-Storey Tech Building)
    { loc: 'ACAD-03', num: '101', name: 'Department of Information Technology Office', floor: 1, type: 'Office', dept: 'Information Technology', desc: 'IT Chairperson office and IT faculty workstation.' },
    { loc: 'ACAD-03', num: '102', name: 'Computer Laboratory 1 (Programming)', floor: 1, type: 'Laboratory', dept: 'Information Technology', desc: '50 high-performance workstations for Web & Software Dev.' },
    { loc: 'ACAD-03', num: '201', name: 'Computer Laboratory 2 (Data Science & AI)', floor: 2, type: 'Laboratory', dept: 'Information Technology', desc: 'Specialized GPU workstations for AI and machine learning.' },
    { loc: 'ACAD-03', num: '202', name: 'Computer Laboratory 3 (Multimedia & UI/UX)', floor: 2, type: 'Laboratory', dept: 'Information Technology', desc: 'Graphic design tablets and multimedia rendering stations.' },
    { loc: 'ACAD-03', num: '301', name: 'Cisco Networking & Cybersecurity Lab', floor: 3, type: 'Laboratory', dept: 'Information Technology', desc: 'Hardware rack cabinets, routers, switches, and patch panels.' },
    { loc: 'ACAD-03', num: '302', name: 'Hardware Troubleshooting & IoT Lab', floor: 3, type: 'Laboratory', dept: 'Information Technology', desc: 'Microcontroller boards, Raspberry Pi, and hardware soldering stations.' },
    { loc: 'ACAD-03', num: '401', name: 'IT Lecture Room 401', floor: 4, type: 'Classroom', dept: 'Information Technology', desc: 'Smart lecture hall with dual monitors.' },
    { loc: 'ACAD-03', num: '402', name: 'IT Lecture Room 402', floor: 4, type: 'Classroom', dept: 'Information Technology', desc: 'Interactive classroom for IT ethics and capstone reviews.' },
    { loc: 'ACAD-03', num: '501', name: 'Technovation Amphitheater / Audio-Visual Hall', floor: 5, type: 'Facility', dept: 'Campus Wide', desc: '150-seat conference hall with surround audio for defense presentations.' },

    // LIB-01
    { loc: 'LIB-01', num: '101', name: 'Circulation & Book Loaning Desk', floor: 1, type: 'Library', dept: 'Library Services', desc: 'Book checkouts, returns, and library ID validation.' },
    { loc: 'LIB-01', num: '102', name: 'General Reference & Periodicals Section', floor: 1, type: 'Library', dept: 'Library Services', desc: 'Journals, encyclopedias, and current national newspapers.' },
    { loc: 'LIB-01', num: '201', name: 'E-Library & Digital Research Kiosks', floor: 2, type: 'Library', dept: 'Library Services', desc: 'Internet research terminals with access to IEEE and ScienceDirect.' },
    { loc: 'LIB-01', num: '202', name: 'Undergraduate Thesis & Archives Room', floor: 2, type: 'Library', dept: 'Library Services', desc: 'Repository of completed CvSU student capstone projects.' },

    // GYM-01
    { loc: 'GYM-01', num: '101', name: 'Main Athletic Arena & Basketball Court', floor: 1, type: 'Facility', dept: 'Sports & PE', desc: 'Regulation hardwood court, scoreboard, and bleachers.' },
    { loc: 'GYM-01', num: '102', name: 'Sports Equipment Custodian Room', floor: 1, type: 'Facility', dept: 'Sports & PE', desc: 'Locker room, balls, nets, and fitness training equipment.' },

    // SAC-01
    { loc: 'SAC-01', num: '101', name: 'Main Dining Hall & Food Counters', floor: 1, type: 'Facility', dept: 'Canteen', desc: 'Affordable meals, snacks, and drinking water station.' },
    { loc: 'SAC-01', num: '201', name: 'Central Student Government (CSG) Office', floor: 2, type: 'Office', dept: 'Student Government', desc: 'Headquarters for elected campus student leaders.' },
    { loc: 'SAC-01', num: '202', name: 'Campus Publications & Printing Hub', floor: 2, type: 'Facility', dept: 'Student Publications', desc: 'Official student paper editorial room and photocopying center.' },

    // SCI-01
    { loc: 'SCI-01', num: '101', name: 'General Chemistry Laboratory', floor: 1, type: 'Laboratory', dept: 'Natural Sciences', desc: 'Fume hoods, chemical reagent storage, and titration benches.' },
    { loc: 'SCI-01', num: '201', name: 'Biology & Microbiology Laboratory', floor: 2, type: 'Laboratory', dept: 'Natural Sciences', desc: 'Compound microscopes, autoclaves, and specimen culture incubators.' }
  ];

  for (const r of rooms) {
    const locId = locMap[r.loc];
    if (locId) {
      const existing = db.queryOne('SELECT room_id FROM campus_rooms WHERE location_id = ? AND room_number = ?', [locId, r.num]);
      if (!existing) {
        db.execute(`
          INSERT INTO campus_rooms (location_id, room_number, room_name, floor_level, room_type, department, description, is_accessible)
          VALUES (?, ?, ?, ?, ?, ?, ?, 1)
        `, [locId, r.num, r.name, r.floor, r.type, r.dept, r.desc]);
      }
    }
  }

  // 5. Seed Campus Walkway Waypoints & Graph Edges
  // This defines the realistic pedestrian network of CvSU Silang Campus
  const waypoints = [
    { name: 'Main Gate Entrance', lat: 14.240650, lon: 120.978600, type: 'gate', code: 'GATE-01' },
    { name: 'Boulevard Entrance Walkway', lat: 14.240850, lon: 120.978700, type: 'junction' },
    { name: 'Admin Building Plaza Junction', lat: 14.241150, lon: 120.978800, type: 'building_entrance', code: 'ADM-BLDG' },
    { name: 'Central Quadrangle Junction', lat: 14.241100, lon: 120.979050, type: 'plaza', code: 'PARK-01' },
    { name: 'Canteen & SAC Pathway', lat: 14.240950, lon: 120.979250, type: 'building_entrance', code: 'SAC-01' },
    { name: 'Library Front Walkway', lat: 14.241250, lon: 120.979450, type: 'building_entrance', code: 'LIB-01' },
    { name: 'Academic 1 Entrance Path', lat: 14.241400, lon: 120.978650, type: 'building_entrance', code: 'ACAD-01' },
    { name: 'Academic 2 Courtyard Walkway', lat: 14.241600, lon: 120.978900, type: 'building_entrance', code: 'ACAD-02' },
    { name: 'Academic 3 Tech Hub Main Entrance', lat: 14.241750, lon: 120.979350, type: 'building_entrance', code: 'ACAD-03' },
    { name: 'Science Labs Walkway', lat: 14.241500, lon: 120.979750, type: 'building_entrance', code: 'SCI-01' },
    { name: 'Gymnasium North Promenade', lat: 14.241850, lon: 120.978550, type: 'building_entrance', code: 'GYM-01' }
  ];

  const wpMap = {};
  for (const wp of waypoints) {
    const locId = wp.code ? locMap[wp.code] : null;
    const existing = db.queryOne('SELECT waypoint_id FROM campus_waypoints WHERE name = ?', [wp.name]);
    if (!existing) {
      const res = db.execute(
        'INSERT INTO campus_waypoints (name, latitude, longitude, waypoint_type, location_id) VALUES (?, ?, ?, ?, ?)',
        [wp.name, wp.lat, wp.lon, wp.type, locId]
      );
      wpMap[wp.name] = Number(res.lastInsertRowid);
    } else {
      wpMap[wp.name] = existing.waypoint_id;
    }
  }

  // Define Walkway Edges between Waypoints
  const edges = [
    { from: 'Main Gate Entrance', to: 'Boulevard Entrance Walkway', desc: 'Main covered palm-lined sidewalk' },
    { from: 'Boulevard Entrance Walkway', to: 'Admin Building Plaza Junction', desc: 'Paved administration concourse' },
    { from: 'Boulevard Entrance Walkway', to: 'Central Quadrangle Junction', desc: 'Garden pathway through eco-park' },
    { from: 'Admin Building Plaza Junction', to: 'Central Quadrangle Junction', desc: 'Eastbound flag plaza promenade' },
    { from: 'Admin Building Plaza Junction', to: 'Academic 1 Entrance Path', desc: 'Northbound breezeway along gardens' },
    { from: 'Central Quadrangle Junction', to: 'Canteen & SAC Pathway', desc: 'South-east student pathway' },
    { from: 'Central Quadrangle Junction', to: 'Library Front Walkway', desc: 'Covered canopy walkway to library' },
    { from: 'Library Front Walkway', to: 'Canteen & SAC Pathway', desc: 'Cafeteria side walk' },
    { from: 'Academic 1 Entrance Path', to: 'Academic 2 Courtyard Walkway', desc: 'Inter-academic connected corridor' },
    { from: 'Academic 1 Entrance Path', to: 'Gymnasium North Promenade', desc: 'West athletic field sidewalk' },
    { from: 'Academic 2 Courtyard Walkway', to: 'Gymnasium North Promenade', desc: 'Northwest sports complex corridor' },
    { from: 'Academic 2 Courtyard Walkway', to: 'Academic 3 Tech Hub Main Entrance', desc: 'Modern paved link toward IT Building' },
    { from: 'Library Front Walkway', to: 'Academic 3 Tech Hub Main Entrance', desc: 'Technology corridor walkway' },
    { from: 'Library Front Walkway', to: 'Science Labs Walkway', desc: 'East science courtyard path' },
    { from: 'Academic 3 Tech Hub Main Entrance', to: 'Science Labs Walkway', desc: 'Laboratory connecting path' }
  ];

  for (const e of edges) {
    const idA = wpMap[e.from];
    const idB = wpMap[e.to];
    if (idA && idB) {
      const existing = db.queryOne(
        'SELECT edge_id FROM campus_edges WHERE (from_waypoint_id = ? AND to_waypoint_id = ?) OR (from_waypoint_id = ? AND to_waypoint_id = ?)',
        [idA, idB, idB, idA]
      );
      if (!existing) {
        // Calculate distance
        const wpA = waypoints.find(w => w.name === e.from);
        const wpB = waypoints.find(w => w.name === e.to);
        const dist = haversineDistance(wpA.lat, wpA.lon, wpB.lat, wpB.lon);
        db.execute(
          'INSERT INTO campus_edges (from_waypoint_id, to_waypoint_id, distance, is_accessible, path_description) VALUES (?, ?, ?, 1, ?)',
          [idA, idB, dist, e.desc]
        );
      }
    }
  }

  // 6. Seed Sample Realistic Feedback
  const sampleFeedbacks = [
    {
      locCode: 'ACAD-03',
      name: 'Maria Dela Cruz',
      email: 'mdcruz@cvsu.edu.ph',
      subject: 'Laboratory 302 Projector Bulb Replacement',
      message: 'The ceiling projector in IT Lab 302 was flickering during the Web Development class yesterday. Please verify with IT maintenance.',
      rating: 4,
      status: 'under_review',
      response: 'IT Support ticket #419 has been created. Replacement bulb scheduled for installation.'
    },
    {
      locCode: 'LIB-01',
      name: 'Arnel Bautista',
      email: 'arnel.b@gmail.com',
      subject: 'Excellent assistance from campus library staff',
      message: 'I visited the campus to conduct research on agricultural technology. The library staff were extremely helpful in accessing the thesis archives.',
      rating: 5,
      status: 'resolved',
      response: 'Thank you for your commendation! It has been forwarded to the Chief Librarian.'
    },
    {
      locCode: 'ADM-BLDG',
      name: 'Carla Reyes',
      email: 'carla.r@cvsu.edu.ph',
      subject: 'Inquiry regarding Registrar window operating hours',
      message: 'Are transcript evaluation windows open on Saturday mornings for graduating seniors?',
      rating: 5,
      status: 'resolved',
      response: 'Yes, special registrar advisory hours run every Saturday 8:00 AM to 12:00 PM during mid-terms and finals.'
    }
  ];

  for (const fb of sampleFeedbacks) {
    const locId = locMap[fb.locCode];
    const existing = db.queryOne('SELECT feedback_id FROM feedback WHERE subject = ?', [fb.subject]);
    if (!existing) {
      db.execute(`
        INSERT INTO feedback (location_id, subject, message, rating, user_name, user_email, status, admin_response)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [locId, fb.subject, fb.message, fb.rating, fb.name, fb.email, fb.status, fb.response]);
    }
  }

  // 7. Seed Sample Navigation History
  const sampleTrips = [
    { code: 'ACAD-03', start: 'Main Gate Entrance', dist: 165, time: 2 },
    { code: 'LIB-01', start: 'Academic Building 1', dist: 95, time: 1 },
    { code: 'ADM-BLDG', start: 'Main Gate Entrance', dist: 60, time: 1 },
    { code: 'GYM-01', start: 'Academic Building 3', dist: 140, time: 2 }
  ];

  for (const trip of sampleTrips) {
    const locId = locMap[trip.code];
    if (locId) {
      db.execute(`
        INSERT INTO navigation_history (destination_id, start_name, distance, walking_time)
        VALUES (?, ?, ?, ?)
      `, [locId, trip.start, trip.dist, trip.time]);
    }
  }

  console.log('Database seeded successfully with CvSU Silang Campus records!');
}

if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;
