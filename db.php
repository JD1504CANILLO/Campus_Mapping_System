<?php
// Cavite State University - Silang Campus
// Dedicated MySQL / MariaDB Database Connection (Pure MySQL)

class CampusDB {
    private static ?PDO $pdo = null;

    public static function getConnection(): PDO {
        if (self::$pdo !== null) {
            return self::$pdo;
        }

        $mysqlHost = '127.0.0.1';
        $mysqlUser = 'root';
        $mysqlPass = '';
        $mysqlDb   = 'campus_navigation';

        try {
            // Connect to MySQL Server
            $initPdo = new PDO("mysql:host=$mysqlHost;charset=utf8mb4", $mysqlUser, $mysqlPass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_TIMEOUT => 3
            ]);

            // Ensure MySQL Database exists
            $initPdo->exec("CREATE DATABASE IF NOT EXISTS `$mysqlDb` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;");

            // Connect to campus_navigation MySQL database
            self::$pdo = new PDO("mysql:host=$mysqlHost;dbname=$mysqlDb;charset=utf8mb4", $mysqlUser, $mysqlPass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false
            ]);

            // Check if tables exist; if empty, automatically import database.sql
            $check = self::$pdo->query("SHOW TABLES LIKE 'campus_locations'");
            if ($check->rowCount() === 0) {
                self::initSchema();
            }

            return self::$pdo;
        } catch (Throwable $e) {
            if (isset($_GET['action'])) {
                header('Content-Type: application/json; charset=utf-8');
                http_response_code(500);
                echo json_encode([
                    'success' => false,
                    'error' => 'Cannot connect to MySQL. Paki-Start po ang MySQL sa XAMPP Control Panel.',
                    'details' => $e->getMessage()
                ]);
                exit;
            }

            header('Content-Type: text/html; charset=utf-8');
            http_response_code(500);
            echo "<div style='font-family: system-ui, sans-serif; max-width: 650px; margin: 40px auto; padding: 24px; border: 2px solid #ef4444; border-radius: 12px; background: #fef2f2; color: #991b1b;'>";
            echo "<h2 style='margin-top: 0;'>⚠️ MySQL Database Not Started</h2>";
            echo "<p>Ang <strong>CvSU Silang Campus Navigation System</strong> ay naka-set para sa <strong>MySQL Database</strong> lamang alinsunod sa iyong requirement.</p>";
            echo "<p>Paki-click ang <strong>Start</strong> button sa tapat ng <strong>MySQL</strong> sa iyong <strong>XAMPP Control Panel</strong>.</p>";
            echo "<div style='background: white; border: 1px solid #fca5a5; padding: 12px; border-radius: 8px; font-family: monospace; font-size: 0.85rem; color: #b91c1c;'>";
            echo "Error Details: " . htmlspecialchars($e->getMessage());
            echo "</div>";
            echo "<p style='margin-bottom: 0; margin-top: 16px;'><a href='' onclick='window.location.reload(); return false;' style='background: #166534; color: white; padding: 10px 18px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;'>🔄 I-refresh ang Page</a></p>";
            echo "</div>";
            exit;
        }
    }

    public static function getDriver(): string {
        return 'mysql';
    }

    private static function initSchema(): void {
        $sqlPath = __DIR__ . DIRECTORY_SEPARATOR . 'database.sql';
        if (file_exists($sqlPath)) {
            $sql = file_get_contents($sqlPath);
            self::$pdo->exec($sql);
        }
    }

    public static function queryAll(string $sql, array $params = []): array {
        $stmt = self::getConnection()->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public static function queryOne(string $sql, array $params = []): ?array {
        $stmt = self::getConnection()->prepare($sql);
        $stmt->execute($params);
        $res = $stmt->fetch();
        return $res ?: null;
    }

    public static function execute(string $sql, array $params = []): int {
        $stmt = self::getConnection()->prepare($sql);
        $stmt->execute($params);
        return (int)self::getConnection()->lastInsertId();
    }
}
