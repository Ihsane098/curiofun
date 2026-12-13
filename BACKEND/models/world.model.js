"use strict";
const { id, fail, transaction } = require("./helpers");
const { WORLD_IDS, summarizeWorlds, requireWorld, completionDecision } = require("../services/world.service");
const {awardWorldCompletionReward}=require("../services/reward.service");
const LEVELS = new Set(["Starter", "Explorer", "Adventurer"]);

// Le verrou enfant est commun aux autres ecritures pedagogiques.
// Initialisation idempotente apres placement pour les nouveaux enfants.
async function loadState(conn, childId) {
    id(childId, "childId");
    const [[child]] = await conn.execute("SELECT id, school_year AS schoolYear, helper_language AS helperLanguage FROM children WHERE id = ? FOR UPDATE", [childId]);
    if (!child) fail("NOT_FOUND", "Profil enfant introuvable");
    const [[stats]] = await conn.execute(
        "SELECT english_level AS level FROM child_stats WHERE child_id = ? FOR UPDATE", [childId]);
    if (!stats?.level) fail("PLACEMENT_REQUIRED", "Le test de niveau est obligatoire");
    if (!LEVELS.has(stats.level)) fail("PLACEMENT_REQUIRED", "Niveau pedagogique invalide");
    const [catalogue] = await conn.execute(
        "SELECT id, title, sort_order AS sortOrder FROM worlds WHERE active = TRUE ORDER BY sort_order, id");
    if (catalogue.length !== WORLD_IDS.length || catalogue.some((w,i) => w.id !== WORLD_IDS[i])) {
        fail("CATALOGUE_INVALID", "Catalogue des mondes incoherent");
    }
    await conn.execute(
        `INSERT INTO child_world_progress(child_id, world_id, status, unlocked_at)
         SELECT ?, w.id, IF(w.id = ?, 'unlocked', 'locked'),
                IF(w.id = ?, CURRENT_TIMESTAMP, NULL)
         FROM worlds w WHERE w.active = TRUE
         ON DUPLICATE KEY UPDATE child_id = child_world_progress.child_id`,
        [childId, WORLD_IDS[0], WORLD_IDS[0]]);
    const [rows] = await conn.execute(
        `SELECT w.id, w.title, w.sort_order AS sortOrder, p.status
         FROM worlds w JOIN child_world_progress p ON p.world_id = w.id
         WHERE w.active = TRUE AND p.child_id = ? ORDER BY w.sort_order, w.id`,
        [childId]);
    const [raw] = await conn.execute(
        `SELECT o.id, o.world_id AS worldId, o.title, o.category, o.description, o.is_required AS isRequired,
                COALESCE(p.total_answers, 0) AS totalAnswers,
                COALESCE(p.correct_answers, 0) AS correctAnswers,
                COALESCE(p.incorrect_answers, 0) AS incorrectAnswers,
                COALESCE(p.is_mastered, 0) AS isMastered,
                COALESCE(p.mastery_percentage, 0) AS mastery
         FROM world_objectives o JOIN worlds w ON w.id = o.world_id AND w.active = TRUE
         LEFT JOIN child_objective_progress p ON p.objective_id = o.id AND p.child_id = ?
         WHERE o.active = TRUE AND o.english_level = ? ORDER BY w.sort_order, o.id`,
        [childId, stats.level]);
    // Les réponses formatives comptent dans l'effort d'apprentissage, mais pas
    // dans la maîtrise. On compte les questions distinctes déjà travaillées.
    const [learningRows] = await conn.execute(
        `SELECT g.objective_id AS objectiveId,
                COUNT(DISTINCT g.id) AS practicedQuestions,
                COUNT(a.id) AS learningAnswers
         FROM question_attempts a
         JOIN generated_questions g ON g.id = a.question_id AND g.child_id = a.child_id
         WHERE a.child_id = ? AND g.english_level = ?
         GROUP BY g.objective_id`,
        [childId, stats.level]
    );
    const learningByObjective = new Map(learningRows.map(row => [
        row.objectiveId,
        { practicedQuestions: Number(row.practicedQuestions), learningAnswers: Number(row.learningAnswers) }
    ]));
    const objectives = raw.map(o => {
        const learning = learningByObjective.get(o.id) || { practicedQuestions: 0, learningAnswers: 0 };
        return {
            ...o,
            isRequired: Number(o.isRequired) === 1,
            isMastered: Number(o.isMastered) === 1,
            mastery: Number(o.mastery),
            totalAnswers: Number(o.totalAnswers),
            correctAnswers: Number(o.correctAnswers),
            incorrectAnswers: Number(o.incorrectAnswers),
            practicedQuestions: learning.practicedQuestions,
            learningAnswers: learning.learningAnswers,
            hasBeenPracticed: learning.practicedQuestions > 0
        };
    });
    return { state: summarizeWorlds(rows, objectives), objectives, level: stats.level, child };
}
async function listWorlds(childId) {
    return transaction(async conn => (await loadState(conn, childId)).state);
}
async function getWorldProgress(childId, worldId) {
    return transaction(async conn => {
        const { state, objectives } = await loadState(conn, childId);
        return { world: requireWorld(state, worldId), objectives: objectives.filter(o => o.worldId === worldId) };
    });
}
async function completeWorld(childId, worldId) {
    return transaction(async conn => {
        const { state } = await loadState(conn, childId);
        const decision = completionDecision(state, worldId);
        if (decision.alreadyCompleted) return { ...state, ...decision };
        const world = requireWorld(state, worldId);
        const [updated] = await conn.execute(
            `UPDATE child_world_progress SET status = 'completed', mastery_percentage = ?,
                    completed_at = CURRENT_TIMESTAMP
             WHERE child_id = ? AND world_id = ? AND status IN ('unlocked','in_progress')`,
            [world.mastery, childId, worldId]);
        if (updated.affectedRows !== 1) fail("CONFLICT", "Progression modifiee");
        if (decision.nextWorldId) {
            const [next] = await conn.execute(
                `UPDATE child_world_progress SET status = 'unlocked', unlocked_at = CURRENT_TIMESTAMP
                 WHERE child_id = ? AND world_id = ? AND status = 'locked'`,
                [childId, decision.nextWorldId]);
            if (next.affectedRows !== 1) fail("CONFLICT", "Progression modifiee");
        }
        const badge=await awardWorldCompletionReward(conn,childId,worldId,world.title);
        return { ...(await loadState(conn, childId)).state, ...decision,
            rewards:badge?[badge]:[] };
    });
}
// Interne : a appeler dans une transaction avec le meme verrou enfant.
module.exports = { listWorlds, getWorldProgress, completeWorld, loadState };
