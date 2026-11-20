-- Cavite State University - Silang Campus
-- MySQL / MariaDB Database Dump for phpMyAdmin
-- Database: campus_navigation

CREATE DATABASE IF NOT EXISTS `campus_navigation` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `campus_navigation`;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Users Table
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `user_id` INT AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL UNIQUE,
  `password_hash` VARCHAR(128) NOT NULL,
  `salt` VARCHAR(64) NOT NULL,
  `role` VARCHAR(30) NOT NULL DEFAULT 'student',
  `department` VARCHAR(100) DEFAULT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Location Categories Table
DROP TABLE IF EXISTS `location_categories`;
CREATE TABLE `location_categories` (
  `category_id` INT AUTO_INCREMENT PRIMARY KEY,
  `category_name` VARCHAR(60) NOT NULL UNIQUE,
  `icon` VARCHAR(40) NOT NULL DEFAULT 'map-pin',
  `color` VARCHAR(20) NOT NULL DEFAULT '#166534',
  `description` TEXT DEFAULT NULL,
  `display_order` INT DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Campus Locations Table
DROP TABLE IF EXISTS `campus_locations`;
CREATE TABLE `campus_locations` (
  `location_id` INT AUTO_INCREMENT PRIMARY KEY,
  `category_id` INT NOT NULL,
  `location_name` VARCHAR(150) NOT NULL,
  `building_code` VARCHAR(30) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `latitude` DECIMAL(10, 8) NOT NULL,
  `longitude` DECIMAL(11, 8) NOT NULL,
  `floor_count` INT NOT NULL DEFAULT 1,
  `operating_hours` VARCHAR(100) DEFAULT '8:00 AM - 5:00 PM (Mon-Fri)',
  `contact_info` VARCHAR(100) DEFAULT NULL,
  `contact_email` VARCHAR(120) DEFAULT NULL,
  `is_accessible` TINYINT(1) NOT NULL DEFAULT 1,
  `is_archived` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_cat` (`category_id`),
  CONSTRAINT `fk_loc_category` FOREIGN KEY (`category_id`) REFERENCES `location_categories` (`category_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Building Images Table
DROP TABLE IF EXISTS `building_images`;
CREATE TABLE `building_images` (
  `image_id` INT AUTO_INCREMENT PRIMARY KEY,
  `location_id` INT NOT NULL,
  `image_url` TEXT NOT NULL,
  `caption` VARCHAR(200) DEFAULT NULL,
  `is_primary` TINYINT(1) DEFAULT 0,
  CONSTRAINT `fk_img_loc` FOREIGN KEY (`location_id`) REFERENCES `campus_locations` (`location_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Campus Rooms Table
DROP TABLE IF EXISTS `campus_rooms`;
CREATE TABLE `campus_rooms` (
  `room_id` INT AUTO_INCREMENT PRIMARY KEY,
  `location_id` INT NOT NULL,
  `room_number` VARCHAR(40) NOT NULL,
  `room_name` VARCHAR(150) NOT NULL,
  `floor_level` INT NOT NULL DEFAULT 1,
  `room_type` VARCHAR(50) NOT NULL DEFAULT 'Classroom',
  `department` VARCHAR(100) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `is_accessible` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_room_loc` FOREIGN KEY (`location_id`) REFERENCES `campus_locations` (`location_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Navigation Routes Table
DROP TABLE IF EXISTS `routes`;
CREATE TABLE `routes` (
  `route_id` INT AUTO_INCREMENT PRIMARY KEY,
  `start_location_id` INT NOT NULL,
  `end_location_id` INT NOT NULL,
  `distance` DECIMAL(10, 2) NOT NULL,
  `estimated_time` INT NOT NULL,
  `instructions` TEXT NOT NULL,
  `path_coordinates` TEXT NOT NULL,
  `is_accessible` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_route_start` FOREIGN KEY (`start_location_id`) REFERENCES `campus_locations` (`location_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_route_end` FOREIGN KEY (`end_location_id`) REFERENCES `campus_locations` (`location_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Feedback Table
DROP TABLE IF EXISTS `feedback`;
CREATE TABLE `feedback` (
  `feedback_id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT DEFAULT NULL,
  `location_id` INT DEFAULT NULL,
  `subject` VARCHAR(150) NOT NULL,
  `message` TEXT NOT NULL,
  `rating` INT DEFAULT 5,
  `status` VARCHAR(30) NOT NULL DEFAULT 'pending',
  `admin_response` TEXT DEFAULT NULL,
  `user_name` VARCHAR(120) DEFAULT NULL,
  `user_email` VARCHAR(160) DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_fb_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_fb_loc` FOREIGN KEY (`location_id`) REFERENCES `campus_locations` (`location_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. Navigation History Table
DROP TABLE IF EXISTS `navigation_history`;
CREATE TABLE `navigation_history` (
  `history_id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT DEFAULT NULL,
  `destination_id` INT NOT NULL,
  `start_name` VARCHAR(150) DEFAULT NULL,
  `start_latitude` DECIMAL(10, 8) DEFAULT NULL,
  `start_longitude` DECIMAL(11, 8) DEFAULT NULL,
  `distance` DECIMAL(10, 2) DEFAULT NULL,
  `walking_time` INT DEFAULT NULL,
  `visited_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_hist_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_hist_dest` FOREIGN KEY (`destination_id`) REFERENCES `campus_locations` (`location_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 9. Campus Waypoints & Edges Table
DROP TABLE IF EXISTS `campus_waypoints`;
CREATE TABLE `campus_waypoints` (
  `waypoint_id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `latitude` DECIMAL(10, 8) NOT NULL,
  `longitude` DECIMAL(11, 8) NOT NULL,
  `waypoint_type` VARCHAR(40) DEFAULT 'junction',
  `location_id` INT DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

DROP TABLE IF EXISTS `campus_edges`;
CREATE TABLE `campus_edges` (
  `edge_id` INT AUTO_INCREMENT PRIMARY KEY,
  `from_waypoint_id` INT NOT NULL,
  `to_waypoint_id` INT NOT NULL,
  `distance` DECIMAL(10, 2) NOT NULL,
  `is_accessible` TINYINT(1) NOT NULL DEFAULT 1,
  `path_description` VARCHAR(150) DEFAULT NULL,
  CONSTRAINT `fk_edge_from` FOREIGN KEY (`from_waypoint_id`) REFERENCES `campus_waypoints` (`waypoint_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_edge_to` FOREIGN KEY (`to_waypoint_id`) REFERENCES `campus_waypoints` (`waypoint_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert Seed Categories
INSERT INTO `location_categories` (`category_id`, `category_name`, `icon`, `color`, `description`, `display_order`) VALUES
(1, 'Administrative', 'building-2', '#1e40af', 'Campus executive offices, student records, admissions, and financial services.', 1),
(2, 'Academic Classrooms', 'book-open', '#047857', 'Lecture rooms and faculty offices across college departments.', 2),
(3, 'Computer & Science Laboratories', 'flask-conical', '#b45309', 'Specialized IT computer laboratories, network engineering labs, and natural science labs.', 3),
(4, 'Facilities & Services', 'landmark', '#6b21a8', 'University library, clinics, registrar, and general campus utilities.', 4),
(5, 'Sports & Recreation', 'trophy', '#c2410c', 'Multi-purpose gymnasium, athletic grounds, and campus recreation facilities.', 5),
(6, 'Food & Dining', 'utensils', '#be123c', 'University canteen, dining halls, and student refreshment stalls.', 6);

-- Insert Users
-- Passwords:
-- admin@cvsu.edu.ph -> Admin@1234
-- faculty@cvsu.edu.ph -> Faculty@1234
-- student@cvsu.edu.ph -> Student@1234
-- visitor@gmail.com -> Visitor@1234
INSERT INTO `users` (`user_id`, `full_name`, `email`, `password_hash`, `salt`, `role`, `department`) VALUES
(1, 'Campus Administrator', 'admin@cvsu.edu.ph', 'a63b2fbe0cf5c86807865239a06f3630f0238aa51e6d4c062c3e1e2cfc23945920d3152431aa7e35b71db4f6bb90776b97f02d45b73fe525046e7f2275fc804d', '6f99cfefd779f61b0c0f8623ad2e956e', 'admin', 'Office of the Campus Administrator'),
(2, 'Prof. Marc Clarence Salvador', 'faculty@cvsu.edu.ph', '8c40b8a1c97a8208f23f8b0567df480aa2a3f01c8024fb7e03407bb37604eb651878d3896b014da435e07a3c3c13ff954e17cb58bf4349fb98b31ea673410be4', '5a81831885f86b72a6b4b455ae03e67c', 'faculty', 'Department of Information Technology'),
(3, 'Juan Dela Cruz', 'student@cvsu.edu.ph', 'cf7b7ce7009e51e44f8f41160459a9cce0d8ad7a0641be6f1947b1c411cf4ae9fbc8508eb675ba3158c9735dbe199b5a034989647206141a0e1ec074c72cfcf0', '6c6e7a2b904d98a58a74be6ce75f9d98', 'student', 'BS Information Technology'),
(4, 'Maria Santos (Guest Visitor)', 'visitor@gmail.com', 'bb32ffcfcf32e578c7fa7bf8be708b79ff8c962b9f5e27a96435c2bca93bdf4838da1cf463c631cfaf20b6e680a61a0b363574c8df4f4ee0b938f38fcbcfcf35', '7162b7ae1362e49c7ab015ef2d057a62', 'guest', 'Prospective Student / Visitor');

-- Insert Campus Locations
INSERT INTO `campus_locations` (`location_id`, `category_id`, `location_name`, `building_code`, `description`, `latitude`, `longitude`, `floor_count`, `operating_hours`, `contact_info`, `contact_email`, `is_accessible`) VALUES
(1, 4, 'Campus Main Gate & Security Outpost', 'GATE-01', 'Main campus vehicular and pedestrian entrance with 24/7 security guard post, visitor logbook desk, and campus information signboard.', 14.24065000, 120.97860000, 1, '24/7 Open', '+63 (46) 414-0100 ext 101', 'security.silang@cvsu.edu.ph', 1),
(2, 1, 'Main Administration Building', 'ADM-BLDG', 'Central administrative complex housing the Campus Administrator Dean Suite, Office of the Registrar, Cashier, Accounting Office, Human Resources, and OSAS.', 14.24115000, 120.97880000, 2, '7:00 AM - 6:00 PM (Mon-Fri)', '+63 (46) 414-0100 ext 102', 'silang.admin@cvsu.edu.ph', 1),
(3, 2, 'Academic Building 1 (Teacher Education & Arts)', 'ACAD-01', 'Houses Teacher Education Department and Department of Arts and Sciences lecture rooms, faculty rooms, and student consultation offices.', 14.24140000, 120.97865000, 3, '7:00 AM - 7:00 PM (Mon-Sat)', '+63 (46) 414-0100 ext 104', 'ted.silang@cvsu.edu.ph', 1),
(4, 2, 'Academic Building 2 (Social Sciences & Psychology)', 'ACAD-02', 'Houses Psychology laboratories, Department of Management offices, and general-purpose university classrooms with smart multimedia projectors.', 14.24160000, 120.97890000, 3, '7:00 AM - 7:00 PM (Mon-Sat)', '+63 (46) 414-0100 ext 105', 'mgmt.silang@cvsu.edu.ph', 1),
(5, 3, 'Academic Building 3 (IT & Computer Studies)', 'ACAD-03', 'The 5-storey modern technological flagship building of CvSU Silang Campus. Houses IT computer laboratories, Cisco networking academy lab, software development suites, robotics lab, and department head offices.', 14.24175000, 120.97935000, 5, '7:00 AM - 8:00 PM (Mon-Sat)', '+63 (46) 414-0100 ext 108', 'it.silang@cvsu.edu.ph', 1),
(6, 4, 'University Library & Learning Commons', 'LIB-01', 'Comprehensive campus resource center featuring quiet study areas, thesis repository, digital computer research kiosks, book loan services, and multimedia room.', 14.24125000, 120.97945000, 2, '7:30 AM - 5:30 PM (Mon-Fri)', '+63 (46) 414-0100 ext 106', 'library.silang@cvsu.edu.ph', 1),
(7, 5, 'CvSU Multi-Purpose Gymnasium', 'GYM-01', 'Large institutional auditorium and athletic facility used for graduation ceremonies, university sports tournaments, PE classes, and cultural events.', 14.24185000, 120.97855000, 2, '6:00 AM - 9:00 PM (Daily)', '+63 (46) 414-0100 ext 110', 'sports.silang@cvsu.edu.ph', 1),
(8, 6, 'Student Activity Center & Canteen', 'SAC-01', 'Campus cafeteria serving nutritious meals and snacks, student government headquarters (CSG), university bookstore, and printing cooperative.', 14.24095000, 120.97925000, 2, '6:30 AM - 6:00 PM (Mon-Sat)', '+63 (46) 414-0100 ext 107', 'canteen.silang@cvsu.edu.ph', 1),
(9, 3, 'Science & Technology Laboratories', 'SCI-01', 'Dedicated wet and dry science laboratories for Chemistry, Biology, Physics, and environmental science research.', 14.24150000, 120.97975000, 2, '8:00 AM - 5:00 PM (Mon-Fri)', '+63 (46) 414-0100 ext 109', 'science.silang@cvsu.edu.ph', 1),
(10, 4, 'CvSU Students Eco-Park & Plaza', 'PARK-01', 'Landscaped open-air green space with study gazebos, shaded benches, free campus Wi-Fi access, and flag ceremony quadrangle.', 14.24110000, 120.97905000, 1, '24/7 Open', '+63 (46) 414-0100', 'silang@cvsu.edu.ph', 1);

-- Insert Primary Images
INSERT INTO `building_images` (`location_id`, `image_url`, `caption`, `is_primary`) VALUES
(1, 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=800&q=80', 'Main Gate Entrance', 1),
(2, 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=800&q=80', 'Main Administration Building', 1),
(3, 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=800&q=80', 'Academic Building 1', 1),
(4, 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80', 'Academic Building 2', 1),
(5, 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80', 'Academic Building 3 Tech Hub', 1),
(6, 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=800&q=80', 'University Library', 1),
(7, 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80', 'Multi-Purpose Gymnasium', 1),
(8, 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80', 'Student Activity Center', 1),
(9, 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=800&q=80', 'Science & Technology Labs', 1),
(10, 'https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?auto=format&fit=crop&w=800&q=80', 'Eco-Park & Plaza', 1);

-- Insert Rooms
INSERT INTO `campus_rooms` (`location_id`, `room_number`, `room_name`, `floor_level`, `room_type`, `department`, `description`) VALUES
(2, '101', 'Campus Administrator Suite', 1, 'Office', 'Executive Administration', 'Office of the Campus Dean/Administrator and Executive Secretary.'),
(2, '102', 'Office of the Campus Registrar', 1, 'Office', 'Registrar', 'Student enrollment, grades, transcript of records (TOR), and certifications.'),
(2, '103', 'Cashier & Accounting Office', 1, 'Office', 'Finance & Accounting', 'Tuition fees, student clearance, and financial vouchers.'),
(2, '104', 'University Health & Dental Clinic', 1, 'Clinic', 'Medical Services', 'First-aid, medical consultation, and emergency healthcare.'),
(2, '201', 'Office of Student Affairs & Services (OSAS)', 2, 'Office', 'Student Affairs', 'Scholarships, student organizations, discipline, and student guidance.'),
(3, '101', 'Teacher Education Faculty Center', 1, 'Office', 'Teacher Education', 'Faculty lounge and department chair consultation.'),
(3, '102', 'TED Lecture Room 1', 1, 'Classroom', 'Teacher Education', 'Equipped with teaching podium and 45 student armchairs.'),
(3, '201', 'Microteaching Demonstration Room', 2, 'Laboratory', 'Teacher Education', 'Simulated classroom for practice teaching with AV recording.'),
(4, '101', 'Department of Management Office', 1, 'Office', 'Management Dept', 'Chairperson and faculty advising for business programs.'),
(4, '102', 'Psychology Testing & Assessment Center', 1, 'Laboratory', 'Psychology Dept', 'Psychometric assessment and psychological testing room.'),
(5, '101', 'Department of Information Technology Office', 1, 'Office', 'Information Technology', 'IT Chairperson office and IT faculty workstation.'),
(5, '102', 'Computer Laboratory 1 (Programming)', 1, 'Laboratory', 'Information Technology', '50 high-performance workstations for Web & Software Dev.'),
(5, '201', 'Computer Laboratory 2 (Data Science & AI)', 2, 'Laboratory', 'Information Technology', 'Specialized GPU workstations for AI and machine learning.'),
(5, '202', 'Computer Laboratory 3 (Multimedia & UI/UX)', 2, 'Laboratory', 'Information Technology', 'Graphic design tablets and multimedia rendering stations.'),
(5, '301', 'Cisco Networking & Cybersecurity Lab', 3, 'Laboratory', 'Information Technology', 'Hardware rack cabinets, routers, switches, and patch panels.'),
(5, '302', 'Hardware Troubleshooting & IoT Lab', 3, 'Laboratory', 'Information Technology', 'Microcontroller boards, Raspberry Pi, and hardware soldering stations.'),
(5, '401', 'IT Lecture Room 401', 4, 'Classroom', 'Information Technology', 'Smart lecture hall with dual monitors.'),
(5, '501', 'Technovation Amphitheater', 5, 'Facility', 'Campus Wide', '150-seat conference hall with surround audio for defense presentations.'),
(6, '101', 'Circulation & Book Loaning Desk', 1, 'Library', 'Library Services', 'Book checkouts, returns, and library ID validation.'),
(6, '201', 'E-Library & Digital Research Kiosks', 2, 'Library', 'Library Services', 'Internet research terminals with access to IEEE and ScienceDirect.'),
(7, '101', 'Main Athletic Arena & Basketball Court', 1, 'Facility', 'Sports & PE', 'Regulation hardwood court, scoreboard, and bleachers.'),
(8, '101', 'Main Dining Hall & Food Counters', 1, 'Facility', 'Canteen', 'Affordable meals, snacks, and drinking water station.'),
(8, '201', 'Central Student Government (CSG) Office', 2, 'Office', 'Student Government', 'Headquarters for elected campus student leaders.'),
(9, '101', 'General Chemistry Laboratory', 1, 'Laboratory', 'Natural Sciences', 'Fume hoods, chemical reagent storage, and titration benches.');

-- Insert Waypoints & Edges
INSERT INTO `campus_waypoints` (`waypoint_id`, `name`, `latitude`, `longitude`, `waypoint_type`, `location_id`) VALUES
(1, 'Main Gate Entrance', 14.24065000, 120.97860000, 'gate', 1),
(2, 'Boulevard Entrance Walkway', 14.24085000, 120.97870000, 'junction', NULL),
(3, 'Admin Building Plaza Junction', 14.24115000, 120.97880000, 'building_entrance', 2),
(4, 'Central Quadrangle Junction', 14.24110000, 120.97905000, 'plaza', 10),
(5, 'Canteen & SAC Pathway', 14.24095000, 120.97925000, 'building_entrance', 8),
(6, 'Library Front Walkway', 14.24125000, 120.97945000, 'building_entrance', 6),
(7, 'Academic 1 Entrance Path', 14.24140000, 120.97865000, 'building_entrance', 3),
(8, 'Academic 2 Courtyard Walkway', 14.24160000, 120.97890000, 'building_entrance', 4),
(9, 'Academic 3 Tech Hub Main Entrance', 14.24175000, 120.97935000, 'building_entrance', 5),
(10, 'Science Labs Walkway', 14.24150000, 120.97975000, 'building_entrance', 9),
(11, 'Gymnasium North Promenade', 14.24185000, 120.97855000, 'building_entrance', 7);

INSERT INTO `campus_edges` (`from_waypoint_id`, `to_waypoint_id`, `distance`, `is_accessible`, `path_description`) VALUES
(1, 2, 24.8, 1, 'Main covered palm-lined sidewalk'),
(2, 3, 35.1, 1, 'Paved administration concourse'),
(2, 4, 46.2, 1, 'Garden pathway through eco-park'),
(3, 4, 27.6, 1, 'Eastbound flag plaza promenade'),
(3, 7, 32.4, 1, 'Northbound breezeway along gardens'),
(4, 5, 27.4, 1, 'South-east student pathway'),
(4, 6, 46.2, 1, 'Covered canopy walkway to library'),
(6, 5, 39.7, 1, 'Cafeteria side walk'),
(7, 8, 34.9, 1, 'Inter-academic connected corridor'),
(7, 11, 51.3, 1, 'West athletic field sidewalk'),
(8, 11, 46.7, 1, 'Northwest sports complex corridor'),
(8, 9, 51.4, 1, 'Modern paved link toward IT Building'),
(6, 9, 56.6, 1, 'Technology corridor walkway'),
(6, 10, 42.7, 1, 'East science courtyard path'),
(9, 10, 51.0, 1, 'Laboratory connecting path');

-- Sample Feedback
INSERT INTO `feedback` (`feedback_id`, `location_id`, `subject`, `message`, `rating`, `status`, `admin_response`, `user_name`, `user_email`) VALUES
(1, 5, 'Laboratory 302 Projector Bulb Replacement', 'The ceiling projector in IT Lab 302 was flickering during the Web Development class yesterday.', 4, 'under_review', 'IT Support ticket #419 has been created. Replacement bulb scheduled.', 'Maria Dela Cruz', 'mdcruz@cvsu.edu.ph'),
(2, 6, 'Excellent assistance from campus library staff', 'The library staff were extremely helpful in accessing the thesis archives.', 5, 'resolved', 'Thank you for your commendation! It has been forwarded to the Chief Librarian.', 'Arnel Bautista', 'arnel.b@gmail.com');

SET FOREIGN_KEY_CHECKS = 1;
