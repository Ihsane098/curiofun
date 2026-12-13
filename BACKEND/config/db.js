// Configuration MySQL compatible avec DB_* et les variables natives Railway MYSQL*.
const mysql = require("mysql2/promise");
const path = require("node:path");
const fs = require("node:fs");
const { createMysqlConfig } = require("./mysql-config");

// Charger le .env local sans écraser les variables déjà injectées par Railway.
try {
    process.loadEnvFile(path.join(__dirname, "..", ".env"));
} catch (error) {
    if (error.code !== "ENOENT") throw error;
}

const runningOnRailway = Boolean(
    process.env.RAILWAY_ENVIRONMENT_NAME ||
    process.env.RAILWAY_PROJECT_ID ||
    process.env.RAILWAY_PRIVATE_DOMAIN
);

const config = {
    ...createMysqlConfig(process.env),
    // Railway private networking is already encrypted with WireGuard. The
    // managed MySQL image uses a self-signed TLS certificate, so encrypt the
    // MySQL session without rejecting that private-network certificate.
    // Local development keeps the driver's default TLS behaviour.
    ...(runningOnRailway ? { ssl: { rejectUnauthorized: false } } : {}),
    waitForConnections: true,
    connectionLimit: 10,
    charset: "utf8mb4",
    decimalNumbers: true,
    dateStrings: true
};

if (process.env.DB_SERVER_PUBLIC_KEY_PATH) {
    config.serverPublicKey = fs.readFileSync(
        path.resolve(__dirname, "..", process.env.DB_SERVER_PUBLIC_KEY_PATH),
        "utf8"
    );
}

const pool = mysql.createPool(config);
module.exports = pool;

module.exports.testConnection = async () => {
    const [[row]] = await pool.query("SELECT 1 AS ok");
    return row.ok === 1;
};

const AUTH_REQUIRED_TABLES = Object.freeze([
    "parents",
    "children",
    "child_stats"
]);

module.exports.testAuthSchema = async () => {
    const placeholders = AUTH_REQUIRED_TABLES.map(() => "?").join(", ");
    const [rows] = await pool.execute(
        `SELECT table_name AS tableName
         FROM information_schema.tables
         WHERE table_schema = DATABASE()
           AND table_name IN (${placeholders})`,
        AUTH_REQUIRED_TABLES
    );

    const found = new Set(rows.map(row => row.tableName));
    const missing = AUTH_REQUIRED_TABLES.filter(name => !found.has(name));
    return { ok: missing.length === 0, missing };
};
