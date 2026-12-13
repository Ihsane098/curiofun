const pool = require("../config/db");
const { id, fail, transaction, requireOwner } = require("./helpers");
const { validateSkillResults } = require("../services/placement-skills.service");

// Les anciennes evaluations ne contenant qu'un niveau restent valides.
async function getPlacementState(childId, parentId) {
    id(childId, "childId");
    id(parentId, "parentId");
    const [[row]] = await pool.execute(
        `SELECT s.english_level AS currentLevel,
                r.id AS resultId, r.english_level AS level, r.cefr,
                r.score, r.max_score AS maxScore, r.strengths,
                r.weaknesses, r.feedback, r.skill_results AS skillResults, r.created_at AS createdAt
         FROM children c
         JOIN child_stats s ON s.child_id = c.id
         LEFT JOIN level_test_results r ON r.child_id = c.id
         WHERE c.id = ? AND c.parent_id = ?
         ORDER BY r.id DESC LIMIT 1`,
        [childId, parentId]
    );
    if (!row) fail("NOT_FOUND", "Profil enfant introuvable");
    if (row.resultId == null) {
        return {
            has_taken_test: row.currentLevel != null,
            level: row.currentLevel,
            reportAvailable: false,
            result: null
        };
    }
    const parseList = value =>
        typeof value === "string" ? JSON.parse(value) : value;
    return {
        has_taken_test: true,
        level: row.currentLevel ?? row.level,
        reportAvailable: true,
        result: {
            level: row.level, cefr: row.cefr,
            score: row.score, maxScore: row.maxScore,
            strengths: parseList(row.strengths),
            weaknesses: parseList(row.weaknesses),
            feedback: row.feedback, skillResults: parseList(row.skillResults ?? null), createdAt: row.createdAt
        }
    };
}

// Le verrou MySQL et la contrainte UNIQUE protegent aussi les appels concurrents.
// L'insertion du rapport et la mise a jour du niveau reussissent ensemble.
async function savePlacementResult({ childId, parentId, evaluation, score, maxScore, skillResults }) {
    const levels = { Starter: "A1", Explorer: "A1+", Adventurer: "A2" };
    if (!evaluation || !Object.hasOwn(levels, evaluation.level) ||
        levels[evaluation.level] !== evaluation.cefr ||
        !Number.isInteger(score) || !Number.isInteger(maxScore) ||
        score < 0 || maxScore < 1 || maxScore > 65535 || score > maxScore ||
        !Array.isArray(evaluation.strengths) ||
        !evaluation.strengths.every(s => typeof s === "string") ||
        !Array.isArray(evaluation.weaknesses) ||
        !evaluation.weaknesses.every(s => typeof s === "string") ||
        typeof evaluation.feedback !== "string" || !evaluation.feedback.trim()) {
        fail("VALIDATION", "Resultat de placement invalide");
    }
    const validatedSkills = validateSkillResults(skillResults, score, maxScore);
    try {
        return await transaction(async conn => {
            await requireOwner(conn, childId, parentId, true);
            const [[stats]] = await conn.execute(
                "SELECT english_level AS level FROM child_stats WHERE child_id = ? FOR UPDATE",
                [childId]
            );
            if (!stats) fail("NOT_FOUND", "Statistiques enfant introuvables");
            const [[existing]] = await conn.execute(
                "SELECT id FROM level_test_results WHERE child_id = ? LIMIT 1 FOR UPDATE",
                [childId]
            );
            if (stats.level != null || existing) {
                fail("ALREADY_COMPLETED", "Test de niveau deja valide");
            }
            await conn.execute(
                `INSERT INTO level_test_results
                 (child_id, english_level, cefr, score, max_score, strengths, weaknesses, feedback, skill_results)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [childId, evaluation.level, evaluation.cefr, score, maxScore,
                 JSON.stringify(evaluation.strengths),
                 JSON.stringify(evaluation.weaknesses), evaluation.feedback, JSON.stringify(validatedSkills)]
            );
            const [updated] = await conn.execute(
                `UPDATE child_stats SET english_level = ?, version = version + 1
                 WHERE child_id = ? AND english_level IS NULL`,
                [evaluation.level, childId]
            );
            if (updated.affectedRows !== 1) {
                fail("ALREADY_COMPLETED", "Test de niveau deja valide");
            }
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            fail("ALREADY_COMPLETED", "Test de niveau deja valide");
        }
        throw error;
    }
}

module.exports = { getPlacementState, savePlacementResult };
