
// Importation des bibliotheques
const mysql = require('mysql2/promise');
const path = require('node:path');
const fs = require('node:fs');
const { createMysqlConfig } = require('./mysql-config');

// Charger les variables du fichier .env
try {
    process.loadEnvFile(
        path.join(__dirname, '..', '.env')
    );
} catch (e) {
    if (e.code !== 'ENOENT') throw e;
}

// Configuration de la connexion MySQL.
// DB_* est prioritaire ; les variables natives MYSQL* de Railway sont aussi reconnues.
const config = {
    ...createMysqlConfig(process.env),
    waitForConnections: true,
    connectionLimit: 10,
    charset: 'utf8mb4',
    decimalNumbers: true,
    dateStrings: true
};

// NOUVEAU : charger la cle publique RSA locale
if (process.env.DB_SERVER_PUBLIC_KEY_PATH) {
    config.serverPublicKey = fs.readFileSync(
        path.resolve(
            __dirname,
            '..',
            process.env.DB_SERVER_PUBLIC_KEY_PATH
        ),
        'utf8'
    );
}

// Verifier le mot de passe
if (!config.password) {
    throw new Error(
        'Mot de passe MySQL manquant dans DB_PASSWORD ou MYSQLPASSWORD'
    );
}

// Verifier le port
if (!Number.isInteger(config.port) ||
    config.port < 1 ||
    config.port > 65535) {
    throw new Error('DB_PORT invalide');
}

// Creer le pool de connexions
const pool = mysql.createPool(config);

// Exporter le pool pour les modeles
module.exports = pool;

// Fonction de test de connexion
module.exports.testConnection = async () => {
    const [[row]] = await pool.query(
        'SELECT 1 AS ok'
    );

    return row.ok === 1;
};

// Read-only check of the tables required by the parent/child login flow.
const AUTH_REQUIRED_TABLES = Object.freeze([
    'parents',
    'children',
    'child_stats'
]);

module.exports.testAuthSchema = async () => {
    const placeholders = AUTH_REQUIRED_TABLES.map(() => '?').join(', ');
    const [rows] = await pool.execute(
        `SELECT table_name AS tableName
         FROM information_schema.tables
         WHERE table_schema = DATABASE()
           AND table_name IN (${placeholders})`,
        AUTH_REQUIRED_TABLES
    );

    const found = new Set(rows.map(row => row.tableName));
    const missing = AUTH_REQUIRED_TABLES.filter(name => !found.has(name));

    return {
        ok: missing.length === 0,
        missing
    };
};
