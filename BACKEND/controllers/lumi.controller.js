"use strict";

function createLumiController(deps = {}) {
    // Lazy imports keep the controller independently testable without a live DB.
    const children = deps.childModel || require("../models/child.model");
    const progress = deps.progressModel || require("../models/progress.model");
    const worlds = deps.worldModel || require("../models/world.model");
    const service = deps.lumi || require("../services/lumi.service");

    async function withChild(req, res, work) {
        const childId = Number(req.user?.id);
        if (!Number.isSafeInteger(childId) || childId < 1 || childId > 4294967295) {
            return res.status(401).json({ message: "Session enfant invalide" });
        }
        try {
            const child = await children.findChildById(childId);
            if (!child) return res.status(404).json({ message: "Profil enfant introuvable" });
            const stats = await progress.getStats(childId, Number(child.parentId));
            if (!stats?.englishLevel) {
                return res.status(403).json({
                    message: "Test de niveau obligatoire",
                    has_taken_test: false
                });
            }
            return res.status(200).json(await work(child, stats.englishLevel, childId));
        } catch (error) {
            const codes = {
                VALIDATION: 400,
                PLACEMENT_REQUIRED: 403,
                LEVEL_MISMATCH: 409,
                NOT_FOUND: 404,
                WORLD_LOCKED: 403,
                INVALID_WORLD: 400,
                OBJECTIVE_NOT_AVAILABLE: 409,
                CATALOGUE_INVALID: 409
            };
            if (Object.hasOwn(codes, error.code)) {
                return res.status(codes[error.code]).json({
                    message: error.message,
                    code: error.code
                });
            }
            console.error("Lumi controller:", error.code || error.name);
            return res.status(500).json({ message: "Service pédagogique indisponible" });
        }
    }

    async function topics(req, res) {
        return withChild(req, res, async (_child, level, childId) => {
            const state = await worlds.listWorlds(childId);
            const openWorldIds = new Set(
                (state?.worlds || [])
                    .filter(world => world.status !== "locked")
                    .map(world => world.id)
            );
            const available = [];
            for (const topic of service.getTopics(level)) {
                if (!openWorldIds.has(topic.worldId)) continue;
                const current = await worlds.getWorldProgress(childId, topic.worldId);
                const speakingObjectiveExists = (current.objectives || []).some(objective =>
                    objective.id === topic.speakingObjectiveId && objective.category === "Speaking"
                );
                if (speakingObjectiveExists) available.push(topic);
            }
            return { topics: available };
        });
    }

    async function practice(req, res) {
        return withChild(req, res, async (child, level, childId) => {
            const context = service.validatePracticeInput(req.body, child, level);
            // Revalider l'accès au monde côté serveur : le client ne peut pas
            // pratiquer un monde verrouillé en modifiant simplement sa requête.
            const current = await worlds.getWorldProgress(childId, context.worldId);
            const speakingObjectiveExists = (current.objectives || []).some(objective =>
                objective.id === context.speakingObjectiveId && objective.category === "Speaking"
            );
            if (!speakingObjectiveExists) {
                throw Object.assign(new Error("Objectif oral indisponible pour ce monde et ce niveau"), {
                    code: "OBJECTIVE_NOT_AVAILABLE"
                });
            }
            // L'activité est formative : aucun score, XP, maîtrise ou déblocage
            // n'est attribué par cette route.
            return service.guidedPractice(context);
        });
    }

    return { topics, practice };
}

async function topics(req, res) {
    return createLumiController().topics(req, res);
}
async function practice(req, res) {
    return createLumiController().practice(req, res);
}

module.exports = { topics, practice, createLumiController };
