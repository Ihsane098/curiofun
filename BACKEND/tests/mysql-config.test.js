 "use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createMysqlConfig, parseMysqlUrl } = require("../config/mysql-config");

test("lit les variables MYSQL* natives de Railway", () => {
    assert.deepEqual(createMysqlConfig({
        RAILWAY_ENVIRONMENT_NAME: "production",
        MYSQLHOST: "mysql.railway.internal",
        MYSQLPORT: "3306",
        MYSQLDATABASE: "curiofun",
        MYSQLUSER: "curiofun_app",
        MYSQLPASSWORD: "test-password"
    }), {
        host: "mysql.railway.internal",
        port: 3306,
        database: "curiofun",
        user: "curiofun_app",
        password: "test-password"
    });
});

test("préfère les variables MYSQL* liées sur Railway aux anciennes DB_* locales", () => {
    const config = createMysqlConfig({
        RAILWAY_ENVIRONMENT_NAME: "production",
        DB_HOST: "127.0.0.1",
        DB_NAME: "old_local_db",
        DB_USER: "old_local_user",
        DB_PASSWORD: "old-password",
        MYSQLHOST: "mysql.internal",
        MYSQLPORT: "3307",
        MYSQLDATABASE: "railway_db",
        MYSQLUSER: "railway_user",
        MYSQLPASSWORD: "current-password"
    });
    assert.equal(config.host, "mysql.internal");
    assert.equal(config.port, 3307);
    assert.equal(config.database, "railway_db");
    assert.equal(config.user, "railway_user");
    assert.equal(config.password, "current-password");
});

test("accepte MYSQL_URL et décode les identifiants URL", () => {
    const config = createMysqlConfig({
        RAILWAY_ENVIRONMENT_NAME: "production",
        MYSQL_URL: "mysql://railway_user:p%40ss%3Aword@mysql.internal:3308/curiofun_db"
    });
    assert.deepEqual(config, {
        host: "mysql.internal",
        port: 3308,
        database: "curiofun_db",
        user: "railway_user",
        password: "p@ss:word"
    });
});


test("préfère MYSQL_URL à une ancienne DB_URL sur Railway", () => {
    const config = createMysqlConfig({
        RAILWAY_ENVIRONMENT_NAME: "production",
        DB_URL: "mysql://old_user:old-pass@127.0.0.1:3306/old_db",
        MYSQL_URL: "mysql://railway_user:current-pass@mysql.internal:3307/curiofun"
    });

    assert.deepEqual(config, {
        host: "mysql.internal",
        port: 3307,
        database: "curiofun",
        user: "railway_user",
        password: "current-pass"
    });
});

test("conserve la configuration locale DB_* hors Railway", () => {
    const config = createMysqlConfig({ DB_PASSWORD: "local-password" });
    assert.equal(config.host, "127.0.0.1");
    assert.equal(config.port, 3306);
    assert.equal(config.database, "curiofun");
    assert.equal(config.user, "curiofun_app");
});


test("conserve la priorité des variables DB_* personnalisées en local", () => {
    const config = createMysqlConfig({
        DB_HOST: "db.custom.internal",
        DB_PORT: "3307",
        DB_NAME: "custom_db",
        DB_USER: "custom_user",
        DB_PASSWORD: "custom-password",
        MYSQLHOST: "mysql.railway.internal",
        MYSQLPORT: "3306",
        MYSQLDATABASE: "railway_db",
        MYSQLUSER: "railway_user",
        MYSQLPASSWORD: "railway-password"
    });

    assert.deepEqual(config, {
        host: "db.custom.internal",
        port: 3307,
        database: "custom_db",
        user: "custom_user",
        password: "custom-password"
    });
});

test("refuse un hôte localhost sur Railway", () => {
    assert.throws(() => createMysqlConfig({
        RAILWAY_ENVIRONMENT_NAME: "production",
        DB_HOST: "127.0.0.1",
        MYSQLPASSWORD: "test-password"
    }), /Hôte MySQL Railway absent ou local/);
});

test("refuse un mot de passe manquant et un port invalide", () => {
    assert.throws(() => createMysqlConfig({ MYSQLHOST: "mysql.internal" }), /Mot de passe MySQL absent/);
    assert.throws(() => createMysqlConfig({
        MYSQLHOST: "mysql.internal",
        MYSQLPORT: "70000",
        MYSQLPASSWORD: "test-password"
    }), /Port MySQL invalide/);
});

test("refuse les URL qui ne sont pas MySQL", () => {
    assert.throws(() => parseMysqlUrl("https://example.com"), /protocole MySQL attendu/);
});
