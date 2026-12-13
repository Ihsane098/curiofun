"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { calculateActivityRewards, awardActivityRewards, awardWorldCompletionReward } = require("../services/reward.service");

test("participation seule donne 5 XP et aucune etoile", () => {
    assert.deepEqual(calculateActivityRewards({ correct: 0, total: 5 }), {
        xpEarned: 5, starsEarned: 0
    });
});

test("les seuils attribuent 1, 2 ou 3 etoiles", () => {
    assert.deepEqual(calculateActivityRewards({ correct: 3, total: 5 }), { xpEarned: 20, starsEarned: 1 });
    assert.deepEqual(calculateActivityRewards({ correct: 4, total: 5 }), { xpEarned: 25, starsEarned: 2 });
    assert.deepEqual(calculateActivityRewards({ correct: 5, total: 5 }), { xpEarned: 30, starsEarned: 3 });
});

test("les series de trois questions (histoires) utilisent les memes seuils", () => {
    assert.deepEqual(calculateActivityRewards({ correct: 2, total: 3 }), { xpEarned: 15, starsEarned: 1 });
});

test("refuse un score invalide", () => {
    for (const result of [
        { correct: -1, total: 5 },
        { correct: 6, total: 5 },
        { correct: 1, total: 0 },
        { correct: 1.5, total: 5 }
    ]) {
        assert.throws(() => calculateActivityRewards(result), { code: "VALIDATION" });
    }
});

function createMockConnection() {
    const knownBadges = new Set();
    const statements = [];
    return {
        statements,
        async execute(sql, params) {
            statements.push({ sql, params });
            if (sql.includes("UPDATE child_stats")) return [{ affectedRows: 1 }];
            if (sql.includes("INSERT INTO rewards")) return [{ affectedRows: 1 }];
            if (sql.includes("INSERT IGNORE INTO child_rewards")) {
                const id = params[1];
                const exists = knownBadges.has(id);
                knownBadges.add(id);
                return [{ affectedRows: exists ? 0 : 1 }];
            }
            return [{ affectedRows: 1 }];
        }
    };
}

test("attribue les recompenses et incrémente la version des statistiques", async () => {
    const conn = createMockConnection();
    const result = await awardActivityRewards(conn, 12, { correct: 5, total: 5 });
    assert.equal(result.xpEarned, 30);
    assert.equal(result.starsEarned, 3);
    assert.deepEqual(result.badges.map(item => item.id), ["curiofun-first-quest", "curiofun-perfect-score"]);
    const update = conn.statements.find(item => item.sql.includes("UPDATE child_stats"));
    assert.match(update.sql, /version=version\+1/);
});

test("ne renvoie pas deux fois le meme badge", async () => {
    const conn = createMockConnection();
    await awardActivityRewards(conn, 12, { correct: 4, total: 5 });
    const second = await awardActivityRewards(conn, 12, { correct: 4, total: 5 });
    assert.deepEqual(second.badges, []);
});

test("attribue un trophee unique a la fin d'un monde", async () => {
    const conn = createMockConnection();
    const badge = await awardWorldCompletionReward(conn, 12, "prairie-soleil", "Forêt Verte");
    assert.equal(badge.id, "curiofun-world-complete-prairie-soleil");
    assert.equal(badge.kind, "trophy");
});
