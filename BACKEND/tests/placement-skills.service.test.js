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
    Vocabulary: { correct: 4, total: 4 },
    Grammar: { correct: 4, total: 4 },
    Reading: { correct: 3, total: 3 }
};

test("le jeu de questions comporte 11 questions et garde la repartition 4/4/3", () => {
    assert.equal(selected.length, TEST_QUESTION_COUNT);
    assert.equal(new Set(selected.map(q => q.id)).size, TEST_QUESTION_COUNT);
    assert.deepEqual(
        selected.reduce((counts, q) => ({ ...counts, [q.category]: (counts[q.category] || 0) + 1 }), {}),
        { Vocabulary: 4, Grammar: 4, Reading: 3 }
    );
    assert.ok(selected.every(q => questions.some(item => item.id === q.id)));
});

test("11 bonnes reponses : totaux reels 4,4,3", () => {
    assert.deepEqual(calculateSkillResults(answers()), perfect);
});

test("reponses mixtes et faux indicateur isCorrect", () => {
    const a = answers();
    a[0].studentAnswer = selected[0].options.find(option => option !== selected[0].correctAnswer);
    a[0].isCorrect = true;
    a[4].studentAnswer = selected[4].options.find(option => option !== selected[4].correctAnswer);
    a[9].studentAnswer = selected[9].options.find(option => option !== selected[9].correctAnswer);
    assert.deepEqual(calculateSkillResults(a), {
        Vocabulary: { correct: 3, total: 4 },
        Grammar: { correct: 3, total: 4 },
        Reading: { correct: 2, total: 3 }
    });
});

test("zero bonne reponse", () => {
    const a = selected.map(q => ({
        questionId: q.id,
        category: q.category,
        studentAnswer: q.options.find(option => option !== q.correctAnswer)
    }));
    assert.deepEqual(calculateSkillResults(a), {
        Vocabulary: { correct: 0, total: 4 },
        Grammar: { correct: 0, total: 4 },
        Reading: { correct: 0, total: 3 }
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

test("validation des totaux avant ecriture SQL", () => {
    assert.deepEqual(validateSkillResults(perfect, 11, 11), perfect);
    assert.throws(() => validateSkillResults(perfect, 10, 11), { code: "VALIDATION" });
    assert.throws(() => validateSkillResults(perfect, 11, 12), { code: "VALIDATION" });
    assert.throws(() => validateSkillResults({ ...perfect, Speaking: { correct: 0, total: 0 } }, 11, 11), { code: "VALIDATION" });
    assert.throws(() => validateSkillResults({ ...perfect, Vocabulary: { correct: 5, total: 4 } }, 12, 11), { code: "VALIDATION" });
    assert.throws(() => validateSkillResults(null, 11, 11), { code: "VALIDATION" });
});
