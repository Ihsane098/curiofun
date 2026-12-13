"use strict";

const WORLD_IDS = Object.freeze(["prairie-soleil", "cascade-cristal", "sommets-etoiles", "chateau-nuages"]);
const WORLD_THRESHOLD = 80;
function fail(code, message) { throw Object.assign(new Error(message), { code }); }

// Les preuves de maitrise viennent uniquement des donnees SQL.
function calculateWorldMastery(objectives) {
    const required = objectives.filter(o => o.isRequired);
    const mastered = required.filter(o => o.isMastered).length;
    // Progression d'apprentissage = objectifs sur lesquels l'enfant a déjà travaillé.
    // Maîtrise = objectifs validés par les preuves évaluatives admissibles.
    // Les deux mesures restent séparées : une activité formative ne débloque rien.
    const practiced = required.filter(o =>
        o.hasBeenPracticed === true ||
        Number(o.learningAnswers || 0) > 0 ||
        Number(o.practicedQuestions || 0) > 0
    ).length;
    return {
        requiredObjectives: required.length,
        masteredObjectives: mastered,
        practicedObjectives: practiced,
        learningProgress: required.length ? Math.round(10000 * practiced / required.length) / 100 : 0,
        mastery: required.length ? Math.round(10000 * mastered / required.length) / 100 : 0,
        canComplete: required.length > 0 && mastered * 5 >= required.length * 4
    };
}

function summarizeWorlds(rows, objectives) {
    if (rows.length !== WORLD_IDS.length || rows.some((w, i) => w.id !== WORLD_IDS[i])) {
        fail("CATALOGUE_INVALID", "Catalogue des mondes incoherent");
    }
    let previousCompleted = true;
    const worlds = rows.map(row => {
        const completed = row.status === "completed";
        const open = ["unlocked", "in_progress", "completed"].includes(row.status);
        if (!["locked", "unlocked", "in_progress", "completed"].includes(row.status) ||
            open !== previousCompleted) {
            fail("CATALOGUE_INVALID", "Etat des mondes incoherent");
        }
        previousCompleted = previousCompleted && completed;
        const result = calculateWorldMastery(objectives.filter(o => o.worldId === row.id));
        return {
            id: row.id, title: row.title, sortOrder: row.sortOrder,
            status: completed ? "completed" : open ? "unlocked" : "locked",
            mastery: result.mastery, learningProgress: result.learningProgress,
            practicedObjectives: result.practicedObjectives,
            requiredObjectives: result.requiredObjectives,
            masteredObjectives: result.masteredObjectives,
            canComplete: open && !completed && result.canComplete
        };
    });
    return { currentWorldId: worlds.find(w => w.status === "unlocked")?.id ?? null, worlds };
}

function requireWorld(state, worldId) {
    const world = state.worlds.find(w => w.id === worldId);
    if (!world) fail("NOT_FOUND", "Monde inconnu");
    if (world.status === "locked") fail("WORLD_LOCKED", "Monde verrouille");
    return world;
}
function completionDecision(state, worldId) {
    const world = requireWorld(state, worldId);
    if (world.status === "completed") return { alreadyCompleted: true, nextWorldId: null };
    if (!world.canComplete) fail("INSUFFICIENT_MASTERY", "Maitrise de 80 % des objectifs obligatoires requise");
    const next = state.worlds[WORLD_IDS.indexOf(worldId) + 1];
    return { alreadyCompleted: false, nextWorldId: next?.id ?? null };
}
module.exports = { WORLD_IDS, WORLD_THRESHOLD, calculateWorldMastery, summarizeWorlds, requireWorld, completionDecision };
