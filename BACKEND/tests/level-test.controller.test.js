const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const questions = require("../data/level-test.questions");
const questionSetService = require("../services/placement-question.service");
const placementSkills = require("../services/placement-skills.service");
const { TEST_QUESTION_COUNT, selectPlacementQuestions } = questionSetService;
const source = fs.readFileSync(path.join(__dirname, "../controllers/level-test.controller.js"), "utf8");

function fixture({ completed = false, aiFailure = false, hold = null } = {}) {
    let calls = 0, saved = null;
    const selectedQuestions = selectPlacementQuestions(() => 0);
    const evaluation = {
        level: "Explorer", cefr: "A1+",
        strengths: ["Vocabulary"], weaknesses: ["Grammar"], feedback: "Continue !"
    };
    const deps = {
        "../data/level-test.questions": questions,
        "../services/placement-question.service": questionSetService,
        "../services/placement-skills.service": placementSkills,
        "../services/level-test.service": {
            async evaluateLevel(results) {
                calls++;
                assert.equal(results.length, TEST_QUESTION_COUNT);
                if (hold) await hold;
                if (aiFailure) throw new Error("AI offline");
                return evaluation;
            }
        },
        "../models/child.model": { async findChildById(id) { return { id, parentId: 7 }; } },
        "../models/level-test.model": {
            async getPlacementState() { return { has_taken_test: completed }; },
            async savePlacementResult(data) { saved = data; completed = true; }
        }
    };
    const mod = { exports: {} };
    vm.runInNewContext(source, {
        module: mod,
        require: name => deps[name],
        console: { error() {} }
    });
    const req = {
        user: { id: "1", role: "child" },
        body: {
            answers: selectedQuestions.map(q => ({
                questionId: q.id,
                studentAnswer: q.correctAnswer
            }))
        }
    };
    function response() {
        return {
            code: 0,
            body: null,
            status(code) { this.code = code; return this; },
            json(body) { this.body = body; return this; }
        };
    }
    return {
        controller: mod.exports, req, response, calls: () => calls,
        saved: () => saved, selectedQuestions
    };
}

test("correction serveur, scores 4/4/3 et refus du second test", async () => {
    const f = fixture();
    const res = f.response();
    await f.controller.evaluateLevelTest(f.req, res);
    assert.equal(res.code, 200);
    assert.equal(res.body.score, TEST_QUESTION_COUNT);
    assert.equal(res.body.maxScore, TEST_QUESTION_COUNT);
    assert.equal(f.saved().parentId, 7);
    assert.deepEqual(res.body.skillResults, {
        Vocabulary: { correct: 4, total: 4 },
        Grammar: { correct: 4, total: 4 },
        Reading: { correct: 3, total: 3 }
    });
    assert.deepEqual(f.saved().skillResults, res.body.skillResults);
    const retry = f.response();
    await f.controller.evaluateLevelTest(f.req, retry);
    assert.equal(retry.code, 409);
    assert.equal(f.calls(), 1);
});

test("un niveau historique bloque une nouvelle evaluation", async () => {
    const f = fixture({ completed: true });
    const res = f.response();
    await f.controller.evaluateLevelTest(f.req, res);
    assert.equal(res.code, 409);
    assert.equal(f.calls(), 0);
});

test("les questions publiques varient et ne contiennent pas les corrections", async () => {
    const f = fixture();
    const first = f.response();
    const second = f.response();
    await f.controller.getQuestions(f.req, first);
    await f.controller.getQuestions(f.req, second);

    for (const res of [first, second]) {
        assert.equal(res.code, 200);
        assert.equal(res.body.questions.length, TEST_QUESTION_COUNT);
        assert.ok(res.body.questions.every(q => !Object.hasOwn(q, "correctAnswer")));
        assert.equal(new Set(res.body.questions.map(q => q.id)).size, TEST_QUESTION_COUNT);
    }
    // La banque est assez large pour produire plusieurs versions du test.
    const setA = first.body.questions.map(q => q.id).sort().join(",");
    const setB = second.body.questions.map(q => q.id).sort().join(",");
    assert.notEqual(setA, setB);
});

test("une soumission incomplete ne consomme pas l'IA", async () => {
    const f = fixture();
    f.req.body.answers.pop();
    const res = f.response();
    await f.controller.evaluateLevelTest(f.req, res);
    assert.equal(res.code, 400);
    assert.equal(f.calls(), 0);
});

test("une evaluation refuse les questions dupliquees ou hors banque", async () => {
    const f = fixture();
    f.req.body.answers[1] = f.req.body.answers[0];
    const res = f.response();
    await f.controller.evaluateLevelTest(f.req, res);
    assert.equal(res.code, 400);
    assert.equal(f.calls(), 0);
});

test("une erreur IA ne valide pas le placement et libere le verrou", async () => {
    const f = fixture({ aiFailure: true });
    const res = f.response();
    await f.controller.evaluateLevelTest(f.req, res);
    assert.equal(res.code, 502);
    assert.equal(f.saved(), null);
    const retry = f.response();
    await f.controller.evaluateLevelTest(f.req, retry);
    assert.equal(retry.code, 502);
    assert.equal(f.calls(), 2);
});

test("une evaluation concurrente est refusee", async () => {
    let release;
    const hold = new Promise(resolve => { release = resolve; });
    const f = fixture({ hold });
    const first = f.response();
    const pending = f.controller.evaluateLevelTest(f.req, first);
    const second = f.response();
    try {
        await f.controller.evaluateLevelTest(f.req, second);
        assert.equal(second.code, 409);
    } finally {
        release();
        await pending;
    }
    assert.equal(first.code, 200);
    assert.equal(f.calls(), 1);
});

test("les scores fournis par le client ne changent pas la correction", async () => {
    const f = fixture();
    const wrongOption = f.selectedQuestions[0].options.find(option => option !== f.selectedQuestions[0].correctAnswer);
    f.req.body.answers[0].studentAnswer = wrongOption;
    f.req.body.answers[0].isCorrect = true;
    f.req.body.skillResults = { Vocabulary: { correct: 4, total: 4 } };
    f.req.body.score = TEST_QUESTION_COUNT;
    const res = f.response();
    await f.controller.evaluateLevelTest(f.req, res);
    assert.equal(res.code, 200);
    assert.equal(res.body.score, TEST_QUESTION_COUNT - 1);
    assert.equal(res.body.skillResults.Vocabulary.correct, 3);
    assert.equal(f.saved().skillResults.Vocabulary.correct, 3);
    assert.equal(f.calls(), 1);
});
