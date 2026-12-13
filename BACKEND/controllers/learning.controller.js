const pool = require("../config/db");
const childModel = require("../models/child.model");
const progressModel = require("../models/progress.model");
const rewardModel = require("../models/reward.model");
const levelModel = require("../models/level-test.model");

function positiveId(value) {
    if (!/^[1-9][0-9]*$/.test(String(value))) return null;
    const n = Number(value);
    return Number.isSafeInteger(n) && n <= 4294967295 ? n : null;
}

function handleError(res, error) {
    if (error.code === "NOT_FOUND") {
        return res.status(404).json({ message: "Profil enfant introuvable" });
    }
    console.error("Erreur apprentissage :", error.code || error.name);
    return res.status(500).json({ message: "Impossible de charger les donnees" });
}

async function readDashboard(child) {
    const childId = Number(child.id);
    const parentId = Number(child.parentId);
    const [stats, progress, rewards, placement] = await Promise.all([
        progressModel.getStats(childId, parentId),
        progressModel.getProgress(childId, parentId),
        rewardModel.listRewards(childId, parentId),
        levelModel.getPlacementState(childId, parentId)
    ]);
    return { child, stats, progress, rewards, placement };
}

// Catalogue existant en base : aucun score ni resultat n'est fourni par le client.
async function getCatalog(req, res) {
    const childId = positiveId(req.user?.id);
    if (!childId) return res.status(401).json({ message: "Session enfant invalide" });
    try {
        const child = await childModel.findChildById(childId);
        if (!child) return res.status(404).json({ message: "Profil enfant introuvable" });
        const placement = await levelModel.getPlacementState(childId, Number(child.parentId));
        if (!placement.has_taken_test) {
            return res.status(403).json({ message: "Le test de niveau est obligatoire", has_taken_test: false });
        }
        const [[worlds], activities] = await Promise.all([
            pool.execute("SELECT id, title, sort_order AS sortOrder FROM worlds WHERE active = TRUE ORDER BY sort_order, id"),
            progressModel.listActivities()
        ]);
        return res.status(200).json({
            worlds, activities: activities.filter(item => item.kind !== "placement")
        });
    } catch (error) {
        return handleError(res, error);
    }
}

async function getMyProgress(req, res) {
    const childId = positiveId(req.user?.id);
    if (!childId) return res.status(401).json({ message: "Session enfant invalide" });
    try {
        const child = await childModel.findChildById(childId);
        if (!child) return res.status(404).json({ message: "Profil enfant introuvable" });
        return res.status(200).json(await readDashboard(child));
    } catch (error) {
        return handleError(res, error);
    }
}

// Un parent peut consulter uniquement les donnees d'un enfant lui appartenant.
async function getChildProgress(req, res) {
    const parentId = positiveId(req.user?.id);
    const childId = positiveId(req.params.id);
    if (!parentId) return res.status(401).json({ message: "Session parent invalide" });
    if (!childId) return res.status(400).json({ message: "Identifiant enfant invalide" });
    try {
        const child = await childModel.findChildByIdAndParent(childId, parentId);
        if (!child) return res.status(404).json({ message: "Profil enfant introuvable" });
        return res.status(200).json(await readDashboard(child));
    } catch (error) {
        return handleError(res, error);
    }
}

module.exports = { getCatalog, getMyProgress, getChildProgress };
