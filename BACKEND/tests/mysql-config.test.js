'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createMysqlConfig, parseMysqlUrl } = require('../config/mysql-config');

test('lit directement les variables natives Railway MYSQL*', () => {
    const config = createMysqlConfig({
        RAILWAY_ENVIRONMENT_NAME: 'production',
        MYSQLHOST: 'mysql.railway.internal',
        MYSQLPORT: '3306',
        MYSQLDATABASE: 'curiofun',
        MYSQLUSER: 'curiofun_app',
        MYSQLPASSWORD: 'test-password'
    });

    assert.deepEqual(config, {
        host: 'mysql.railway.internal',
        port: 3306,
        database: 'curiofun',
        user: 'curiofun_app',
        password: 'test-password'
    });
});

test('les variables DB_* explicites restent prioritaires', () => {
    const config = createMysqlConfig({
        DB_HOST: 'db.custom.internal',
        DB_PORT: '3307',
        DB_NAME: 'custom_db',
        DB_USER: 'custom_user',
        DB_PASSWORD: 'custom-password',
        MYSQLHOST: 'mysql.railway.internal',
        MYSQLPORT: '3306',
        MYSQLDATABASE: 'railway_db',
        MYSQLUSER: 'railway_user',
        MYSQLPASSWORD: 'railway-password'
    });

    assert.equal(config.host, 'db.custom.internal');
    assert.equal(config.port, 3307);
    assert.equal(config.database, 'custom_db');
    assert.equal(config.user, 'custom_user');
    assert.equal(config.password, 'custom-password');
});

test('utilise MYSQL_URL lorsque les variables individuelles sont absentes', () => {
    const config = createMysqlConfig({
        RAILWAY_ENVIRONMENT_NAME: 'production',
        MYSQL_URL: 'mysql://railway_user:p%40ss%3Aword@mysql.internal:3308/curiofun_db'
    });

    assert.deepEqual(config, {
        host: 'mysql.internal',
        port: 3308,
        database: 'curiofun_db',
        user: 'railway_user',
        password: 'p@ss:word'
    });
});

test('conserve les valeurs locales par défaut hors Railway', () => {
    const config = createMysqlConfig({
        DB_PASSWORD: 'local-password'
    });

    assert.equal(config.host, '127.0.0.1');
    assert.equal(config.port, 3306);
    assert.equal(config.database, 'curiofun');
    assert.equal(config.user, 'curiofun_app');
});

test('refuse localhost implicite si le service tourne sur Railway sans hôte configuré', () => {
    assert.throws(
        () => createMysqlConfig({
            RAILWAY_ENVIRONMENT_NAME: 'production',
            MYSQLPASSWORD: 'test-password'
        }),
        /Hôte MySQL absent/
    );
});

test('refuse un mot de passe manquant', () => {
    assert.throws(
        () => createMysqlConfig({
            MYSQLHOST: 'mysql.internal'
        }),
        /Mot de passe MySQL absent/
    );
});

test('refuse un port hors plage', () => {
    assert.throws(
        () => createMysqlConfig({
            MYSQLHOST: 'mysql.internal',
            MYSQLPORT: '70000',
            MYSQLPASSWORD: 'test-password'
        }),
        /Port MySQL invalide/
    );
});

test('refuse les URL dont le protocole ne correspond pas à MySQL', () => {
    assert.throws(
        () => parseMysqlUrl('https://example.com'),
        /protocole MySQL attendu/
    );
});
