"use strict";

const { randomInt } = require("node:crypto");
const questionBank = require("../data/level-test.questions");

const QUESTION_QUOTAS = Object.freeze({
    Vocabulary: 4,
    Grammar: 4,
    Reading: 3
});
const TEST_QUESTION_COUNT = Object.values(QUESTION_QUOTAS)
    .reduce((total, count) => total + count, 0);

function shuffle(items, randomIndex = randomInt) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = randomIndex(i + 1);
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

function selectPlacementQuestions(randomIndex = randomInt) {
    const selected = [];

    for (const [category, count] of Object.entries(QUESTION_QUOTAS)) {
        const pool = questionBank.filter(question => question.category === category);
        if (pool.length < count) {
            throw new Error(`Banque de questions insuffisante pour la categorie ${category}`);
        }
        selected.push(...shuffle(pool, randomIndex).slice(0, count));
    }

    // Mélange également l'ordre d'affichage, sans modifier les corrections.
    return shuffle(selected, randomIndex);
}

module.exports = {
    QUESTION_QUOTAS,
    TEST_QUESTION_COUNT,
    selectPlacementQuestions
};
