<?php
// Cavite State University - Silang Campus
// Smart Database Connection with Dual MySQL & SQLite Engine

class CampusDB {
    private static ?PDO $pdo = null;
    private static string $driver = 'unknown';

    public static function getConnection(): PDO {
        if (self::$pdo !== null) {
            return self::$pdo;
        }

        $mysqlHost = '127.0.0.1';
        $mysqlUser = 'root';
        $mysqlPass = '';
        $mysqlDb   = 'campus_navigation';

        // 1. Attempt MySQL / MariaDB connection (Standard XAMPP)
        try {
            // First check if server is reachable
            $testPdo = new PDO("mysql:host=$mysqlHost;charset=utf8mb4", $mysqlUser, $mysqlPass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_TIMEOUT => 2
            ]);

            // Ensure database exists
            $testPdo->exec("CREATE DATABASE IF NOT EXISTS `$mysqlDb` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;");
            
            // Connect to database
            self::$pdo = new PDO("mysql:host=$mysqlHost;dbname=$mysqlDb;charset=utf8mb4", $mysqlUser, $mysqlPass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false
            ]);
            self::$driver = 'mysql';

            // Check if tables exist, auto-seed if empty
            $check = self::$pdo->query("SHOW TABLES LIKE 'campus_locations'");
            if ($check->rowCount() === 0) {
                self::initMySQLSchema();
            }

            return self::$pdo;
        } catch (Throwable $e) {
            // MySQL is not running or not accessible; seamlessly fallback to SQLite
            // This prevents system crashes in XAMPP when MySQL service isn't started
        }

        // 2. Portable SQLite fallback (Zero-configuration, always works)
        $sqliteDir = __DIR__ . DIRECTORY_SEPARATOR . 'data';
        if (!is_dir($sqliteDir)) {
            mkdir($sqliteDir, 0777, true);
        }
        $sqliteFile = $sqliteDir . DIRECTORY_SEPARATOR . 'campus_navigation.db';

        self::$pdo = new PDO("sqlite:" . $sqliteFile, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
        ]);
        self::$pdo->exec("PRAGMA foreign_keys = ON;");
        self::$driver = 'sqlite';

        // Check if SQLite schema exists
        $check = self::$pdo->query("SELECT name FROM sqlite_master WHERE type='table' AND name='campus_locations'");
        if (!$check->fetch()) {
            self::initSQLiteSchema();
        }

        return self::$pdo;
    }

    public static function getDriver(): string {
        self::getConnection();
        return self::$driver;
    }

    private static function initMySQLSchema(): void {
        $sqlPath = __DIR__ . DIRECTORY_SEPARATOR . 'database.sql';
        if (file_exists($sqlPath)) {
            $sql = file_get_contents($sqlPath);
            self::$pdo->exec($sql);
        }
    }

    private static function initSQLiteSchema(): void {
        $schemaPath = __DIR__ . DIRECTORY_SEPARATOR . 'src' . DIRECTORY_SEPARATOR . 'db' . DIRECTORY_SEPARATOR . 'schema.sql';
        if (file_exists($schemaPath)) {
            $sql = file_get_contents($schemaPath);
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
