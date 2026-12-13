"use strict";

const questions = require("../data/level-test.questions");
const { QUESTION_QUOTAS, TEST_QUESTION_COUNT } = require("./placement-question.service");
const CATEGORIES = Object.freeze(Object.keys(QUESTION_QUOTAS));
const LEGACY_CATEGORIES = Object.freeze([...CATEGORIES, "Reading"]);

function fail() {
    throw Object.assign(new Error("Resultats par competence invalides"), { code: "VALIDATION" });
}

function emptySkills() {
    return Object.fromEntries(CATEGORIES.map(category => [category, { correct: 0, total: 0 }]));
}

function calculateSkillResults(results) {
    if (!Array.isArray(results) || results.length !== TEST_QUESTION_COUNT) fail();

    const skills = emptySkills();
    const seen = new Set();

    for (const result of results) {
        const q = questions.find(item => item.id === result?.questionId);
        if (!q || seen.has(q.id) || !Object.hasOwn(skills, q.category) ||
            result.category !== q.category || !q.options.includes(result.studentAnswer)) fail();

        seen.add(q.id);
        skills[q.category].total++;
        // Recalcul depuis le corrige serveur, pas depuis isCorrect ou le score du client.
        if (result.studentAnswer === q.correctAnswer) skills[q.category].correct++;
    }

    for (const category of CATEGORIES) {
        if (skills[category].total !== QUESTION_QUOTAS[category]) fail();
    }
    return skills;
}

function validateSkillResults(skills, score, maxScore) {
    if (!skills || typeof skills !== "object" || Array.isArray(skills)) fail();
    const keys = Object.keys(skills).sort();
    const currentKeys = [...CATEGORIES].sort();
    const legacyKeys = [...LEGACY_CATEGORIES].sort();
    const currentFormat = keys.length === currentKeys.length &&
        keys.every((key, index) => key === currentKeys[index]);
    const legacyFormat = keys.length === legacyKeys.length &&
        keys.every((key, index) => key === legacyKeys[index]);
    if (!currentFormat && !legacyFormat) fail();

    const clean = {};
    const expectedQuotas = legacyFormat
        ? { Vocabulary: 4, Grammar: 4 }
        : QUESTION_QUOTAS;
    for (const category of CATEGORIES) {
        const s = skills[category];
        if (!s || typeof s !== "object" || Array.isArray(s) ||
            Object.keys(s).length !== 2 || !Object.hasOwn(s, "correct") ||
            !Object.hasOwn(s, "total") || !Number.isInteger(s.correct) ||
            s.correct < 0 || s.total !== expectedQuotas[category] ||
            s.correct > s.total) fail();
        clean[category] = { correct: s.correct, total: s.total };
    }

    // Les anciens tests incluaient trois questions de compréhension.
    // On les accepte à la lecture, sans les réintroduire dans les nouveaux tests.
    if (legacyFormat) {
        const s = skills.Reading;
        if (!s || typeof s !== "object" || Array.isArray(s) ||
            Object.keys(s).length !== 2 || !Object.hasOwn(s, "correct") ||
            !Object.hasOwn(s, "total") || !Number.isInteger(s.correct) ||
            s.correct < 0 || s.total !== 3 || s.correct > s.total) fail();
        clean.Reading = { correct: s.correct, total: s.total };
    }

    const values = Object.values(clean);
    if (values.reduce((n, s) => n + s.correct, 0) !== score ||
        values.reduce((n, s) => n + s.total, 0) !== maxScore ||
        maxScore !== TEST_QUESTION_COUNT) fail();

    return clean;
}

module.exports = { calculateSkillResults, validateSkillResults };
