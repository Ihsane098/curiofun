"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const questions = require("../data/level-test.questions");
const { selectPlacementQuestions, TEST_QUESTION_COUNT } = require("../services/placement-question.service");
const { calculateSkillResults, validateSkillResults } = require("../services/placement-skills.service");

const selected = selectPlacementQuestions(() => 0);
const answers = () => selected.map(q => ({
    questionId: q.id,
    category: q.category,
    studentAnswer: q.correctAnswer
}));
const perfect = {
    Vocabulary: { correct: 5, total: 5 },
    Grammar: { correct: 6, total: 6 }
};

test("le test comporte 11 questions courtes : 5 de vocabulaire et 6 de conjugaison", () => {
    assert.equal(selected.length, TEST_QUESTION_COUNT);
    assert.equal(new Set(selected.map(q => q.id)).size, TEST_QUESTION_COUNT);
    assert.deepEqual(
        selected.reduce((counts, q) => ({ ...counts, [q.category]: (counts[q.category] || 0) + 1 }), {}),
        { Vocabulary: 5, Grammar: 6 }
    );
    assert.ok(selected.every(q => questions.some(item => item.id === q.id)));
    assert.ok(selected.every(q => q.question.length <= 90));
});

test("11 bonnes reponses : totaux reels 5 et 6", () => {
    assert.deepEqual(calculateSkillResults(answers()), perfect);
});

test("reponses mixtes : calcul par categorie depuis le corrige serveur", () => {
    const a = answers();
    const vocabulary = selected.findIndex(q => q.category === "Vocabulary");
    const grammar = selected.findIndex(q => q.category === "Grammar");
    a[vocabulary].studentAnswer = selected[vocabulary].options.find(option => option !== selected[vocabulary].correctAnswer);
    a[vocabulary].isCorrect = true;
    a[grammar].studentAnswer = selected[grammar].options.find(option => option !== selected[grammar].correctAnswer);
    assert.deepEqual(calculateSkillResults(a), {
        Vocabulary: { correct: 4, total: 5 },
        Grammar: { correct: 5, total: 6 }
    });
});

test("zero bonne reponse", () => {
    const a = selected.map(q => ({
        questionId: q.id,
        category: q.category,
        studentAnswer: q.options.find(option => option !== q.correctAnswer)
    }));
    assert.deepEqual(calculateSkillResults(a), {
        Vocabulary: { correct: 0, total: 5 },
        Grammar: { correct: 0, total: 6 }
    });
});

test("refus des questions dupliquees, manquantes ou categorie inventee", () => {
    const duplicate = answers();
    duplicate[1] = duplicate[0];
    assert.throws(() => calculateSkillResults(duplicate), { code: "VALIDATION" });
    assert.throws(() => calculateSkillResults(answers().slice(1)), { code: "VALIDATION" });
    const wrongCategory = answers();
    wrongCategory[0].category = "Speaking";
    assert.throws(() => calculateSkillResults(wrongCategory), { code: "VALIDATION" });
});

test("validation des totaux avant ecriture SQL et compatibilite des resultats historiques", () => {
    assert.deepEqual(validateSkillResults(perfect, 11, 11), perfect);
    assert.throws(() => validateSkillResults(perfect, 10, 11), { code: "VALIDATION" });
    assert.throws(() => validateSkillResults(perfect, 11, 12), { code: "VALIDATION" });

    const historical = {
        Vocabulary: { correct: 4, total: 4 },
        Grammar: { correct: 4, total: 4 },
        Reading: { correct: 3, total: 3 }
    };
    assert.deepEqual(validateSkillResults(historical, 11, 11), historical);
    assert.throws(() => validateSkillResults({ ...perfect, Speaking: { correct: 0, total: 0 } }, 11, 11), { code: "VALIDATION" });
    assert.throws(() => validateSkillResults({ ...perfect, Vocabulary: { correct: 6, total: 5 } }, 12, 11), { code: "VALIDATION" });
    assert.throws(() => validateSkillResults(null, 11, 11), { code: "VALIDATION" });
});
