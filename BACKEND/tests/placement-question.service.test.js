"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const bank = require("../data/level-test.questions");
const {
    QUESTION_QUOTAS,
    TEST_QUESTION_COUNT,
    selectPlacementQuestions
} = require("../services/placement-question.service");

test("selection aleatoire : 11 questions courtes uniques avec une repartition stable 5/6", () => {
    const set = selectPlacementQuestions(() => 0);
    assert.equal(set.length, 11);
    assert.equal(set.length, TEST_QUESTION_COUNT);
    assert.equal(new Set(set.map(q => q.id)).size, set.length);

    const counts = Object.fromEntries(Object.keys(QUESTION_QUOTAS).map(category => [category, 0]));
    for (const question of set) {
        assert.ok(bank.some(item => item.id === question.id));
        counts[question.category]++;
        assert.ok(question.options.includes(question.correctAnswer));
        assert.equal(new Set(question.options).size, question.options.length);
    }
    assert.deepEqual(counts, QUESTION_QUOTAS);
});

test("des graines aleatoires differentes produisent des ensembles differents", () => {
    const first = selectPlacementQuestions(() => 0).map(q => q.id).sort();
    const second = selectPlacementQuestions(max => max - 1).map(q => q.id).sort();
    assert.notDeepEqual(first, second);
});

test("la banque contient des identifiants et des enonces uniques", () => {
    const ids = bank.map(q => q.id);
    const prompts = bank.map(q => q.question.trim().toLowerCase());
    assert.equal(new Set(ids).size, bank.length);
    assert.equal(new Set(prompts).size, bank.length);
    for (const [category, required] of Object.entries(QUESTION_QUOTAS)) {
        assert.ok(bank.filter(q => q.category === category).length >= required);
    }
    assert.ok(bank.every(q => ["Easy", "Medium", "Advanced"].includes(q.difficulty)));
});
