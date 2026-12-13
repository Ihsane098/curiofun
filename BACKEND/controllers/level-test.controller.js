const questions = require("../data/level-test.questions");
const { evaluateLevel } = require("../services/level-test.service");
const childModel = require("../models/child.model");
const levelModel = require("../models/level-test.model");
const { calculateSkillResults } = require("../services/placement-skills.service");
const { selectPlacementQuestions, TEST_QUESTION_COUNT } = require("../services/placement-question.service");

const evaluationsInProgress = new Set();

function childIdFrom(req) {
    const id = Number(req.user?.id);
    return Number.isSafeInteger(id) && id > 0 && id <= 4294967295 ? id : null;
}

function alreadyCompleted(res) {
    return res.status(409).json({
        message: "Le test de niveau a deja ete valide",
        has_taken_test: true
    });
}

function handleError(res, error) {
    if (error.code === "ALREADY_COMPLETED") return alreadyCompleted(res);
    if (error.code === "NOT_FOUND") {
        return res.status(404).json({ message: "Profil enfant introuvable" });
    }
    console.error("Erreur test de niveau :", error.code || error.name);
    return res.status(500).json({ message: "Impossible de traiter le test de niveau" });
}

async function getQuestions(req, res) {
    const childId = childIdFrom(req);
    if (!childId) return res.status(401).json({ message: "Session enfant invalide" });
    try {
        const child = await childModel.findChildById(childId);
        if (!child) return res.status(404).json({ message: "Profil enfant introuvable" });
        const state = await levelModel.getPlacementState(childId, Number(child.parentId));
        if (state.has_taken_test) return alreadyCompleted(res);
        return res.status(200).json({
            questions: selectPlacementQuestions().map(({ id, category, question, options }) =>
                ({ id, category, question, options }))
        });
    } catch (error) {
        return handleError(res, error);
    }
}

async function evaluateLevelTest(req, res) {
    const childId = childIdFrom(req);
    if (!childId) return res.status(401).json({ message: "Session enfant invalide" });
    if (evaluationsInProgress.has(childId)) {
        return res.status(409).json({ message: "Une evaluation est deja en cours" });
    }
    evaluationsInProgress.add(childId);
    try {
        const child = await childModel.findChildById(childId);
        if (!child) return res.status(404).json({ message: "Profil enfant introuvable" });
        const parentId = Number(child.parentId);
        const state = await levelModel.getPlacementState(childId, parentId);
        if (state.has_taken_test) return alreadyCompleted(res);

        const { answers } = req.body || {};
        if (!Array.isArray(answers) || answers.length !== TEST_QUESTION_COUNT) {
            return res.status(400).json({ message: "Toutes les questions doivent etre completees" });
        }
        const results = [];
        const usedIds = new Set();
        for (const answer of answers) {
            if (!answer || typeof answer !== "object" || Array.isArray(answer)) {
                return res.status(400).json({ message: "Reponse invalide" });
            }
            const q = questions.find(item => item.id === answer.questionId);
            if (!q || usedIds.has(q.id) || !q.options.includes(answer.studentAnswer)) {
                return res.status(400).json({ message: "Question ou reponse invalide" });
            }
            usedIds.add(q.id);
            results.push({
                questionId: q.id,
                category: q.category,
                difficulty: q.difficulty,
                question: q.question,
                studentAnswer: answer.studentAnswer,
                correctAnswer: q.correctAnswer,
                isCorrect: answer.studentAnswer === q.correctAnswer
            });
        }

        const skillResults = calculateSkillResults(results);
        const score = Object.values(skillResults).reduce((n, skill) => n + skill.correct, 0);
        let evaluation;
        try {
            evaluation = await evaluateLevel(results);
        } catch (error) {
            console.error("Erreur evaluation IA :", error.name);
            return res.status(502).json({
                message: "Evaluation IA temporairement indisponible"
            });
        }

        await levelModel.savePlacementResult({
            childId, parentId, evaluation, score, maxScore: TEST_QUESTION_COUNT, skillResults
        });
        return res.status(200).json({
            level: evaluation.level, cefr: evaluation.cefr,
            score, maxScore: TEST_QUESTION_COUNT, skillResults,
            strengths: evaluation.strengths, weaknesses: evaluation.weaknesses,
            feedback: evaluation.feedback, has_taken_test: true
        });
    } catch (error) {
        return handleError(res, error);
    } finally {
        evaluationsInProgress.delete(childId);
    }
}

async function getResult(req, res) {
    const childId = childIdFrom(req);
    if (!childId) return res.status(401).json({ message: "Session enfant invalide" });
    try {
        const child = await childModel.findChildById(childId);
        if (!child) return res.status(404).json({ message: "Profil enfant introuvable" });
        return res.status(200).json(
            await levelModel.getPlacementState(childId, Number(child.parentId))
        );
    } catch (error) {
        return handleError(res, error);
    }
}

module.exports = { getQuestions, evaluateLevelTest, getResult };
