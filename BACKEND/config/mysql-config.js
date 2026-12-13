/* Configuration MySQL compatible avec les variables DB_* et Railway MYSQL*. */
'use strict';

function firstNonEmpty(...values) {
    return values.find(value =>
        typeof value === 'string' && value.trim().length > 0
    );
}

function parseMysqlUrl(value) {
    if (!value) return null;

    let parsed;
    try {
        parsed = new URL(value);
    } catch {
        throw new Error('MYSQL_URL invalide : URL MySQL illisible');
    }

    if (!['mysql:', 'mysql2:'].includes(parsed.protocol)) {
        throw new Error('MYSQL_URL invalide : protocole MySQL attendu');
    }

    let database = parsed.pathname.replace(/^\//, '');
    try {
        database = decodeURIComponent(database);
    } catch {
        throw new Error('MYSQL_URL invalide : nom de base illisible');
    }

    let user;
    let password;
    try {
        user = decodeURIComponent(parsed.username);
        password = decodeURIComponent(parsed.password);
    } catch {
        throw new Error('MYSQL_URL invalide : identifiants illisibles');
    }

    return {
        host: parsed.hostname || undefined,
        port: parsed.port || undefined,
        database: database || undefined,
        user: user || undefined,
        password: password || undefined
    };
}

function createMysqlConfig(env = process.env) {
    const urlConfig = parseMysqlUrl(firstNonEmpty(env.DB_URL, env.MYSQL_URL));

    const runningOnRailway = Boolean(
        env.RAILWAY_ENVIRONMENT_NAME ||
        env.RAILWAY_PROJECT_ID ||
        env.RAILWAY_PRIVATE_DOMAIN
    );

    // Sur Railway, les variables de la base liée sont prioritaires.
    // En local, les variables DB_* personnalisées restent prioritaires.
    const host = runningOnRailway
        ? firstNonEmpty(env.MYSQLHOST, urlConfig?.host, env.DB_HOST)
        : firstNonEmpty(env.DB_HOST, env.MYSQLHOST, urlConfig?.host);

    const isLoopbackHost = ['127.0.0.1', 'localhost', '::1'].includes(
        String(host || '').toLowerCase()
    );

    // Un backend Railway ne doit jamais tenter de joindre sa propre loopback
    // comme si elle était le serveur MySQL distant.
    if (runningOnRailway && (!host || isLoopbackHost)) {
        throw new Error(
            'Hôte MySQL Railway absent ou local : relie MYSQLHOST ou MYSQL_URL au service backend'
        );
    }

    const rawPort = (runningOnRailway
        ? firstNonEmpty(env.MYSQLPORT, urlConfig?.port, env.DB_PORT)
        : firstNonEmpty(env.DB_PORT, env.MYSQLPORT, urlConfig?.port)
    ) || '3306';

    const config = {
        host: host || '127.0.0.1',
        port: Number(rawPort),
        database: (runningOnRailway
            ? firstNonEmpty(env.MYSQLDATABASE, urlConfig?.database, env.DB_NAME)
            : firstNonEmpty(env.DB_NAME, env.MYSQLDATABASE, urlConfig?.database)
        ) || 'curiofun',
        user: (runningOnRailway
            ? firstNonEmpty(env.MYSQLUSER, urlConfig?.user, env.DB_USER)
            : firstNonEmpty(env.DB_USER, env.MYSQLUSER, urlConfig?.user)
        ) || 'curiofun_app',
        password: runningOnRailway
            ? firstNonEmpty(env.MYSQLPASSWORD, urlConfig?.password, env.DB_PASSWORD)
            : firstNonEmpty(env.DB_PASSWORD, env.MYSQLPASSWORD, urlConfig?.password)
    };

    if (!config.password) {
        throw new Error(
            'Mot de passe MySQL absent : configure DB_PASSWORD ou MYSQLPASSWORD dans l’environnement'
        );
    }

    if (
        !Number.isInteger(config.port) ||
        config.port < 1 ||
        config.port > 65535
    ) {
        throw new Error('Port MySQL invalide');
    }

    return config;
}

module.exports = { createMysqlConfig, parseMysqlUrl };
