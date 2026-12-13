"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { calculateActivityRewards } = require("../services/reward.service");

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
    assert.deepEqual(calculateActivityRewards({ correct: 2, total: 3 }), { xpEarned: 15, starsEarned: 2 });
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
