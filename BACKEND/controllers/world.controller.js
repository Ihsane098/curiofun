"use strict";
const model = require("../models/world.model");
const { WORLD_IDS } = require("../services/world.service");

async function handle(req, res, work, needsWorld = false) {
    const childId = Number(req.user?.id);
    if (!Number.isSafeInteger(childId) || childId < 1 || childId > 4294967295) {
        return res.status(401).json({ message: "Session enfant invalide" });
    }
    if (needsWorld && !WORLD_IDS.includes(req.params.id)) {
        return res.status(404).json({ message: "Monde inconnu" });
    }
    try { return res.status(200).json(await work(childId, req.params.id)); }
    catch (error) {
        const status = { PLACEMENT_REQUIRED:403, WORLD_LOCKED:403, NOT_FOUND:404,
            INSUFFICIENT_MASTERY:409, CONFLICT:409, VALIDATION:400 };
        if (Object.hasOwn(status, error.code)) {
            return res.status(status[error.code]).json({ code:error.code, message:error.message });
        }
        console.error("World controller:", error.code || error.name);
        return res.status(500).json({ message:"Progression temporairement indisponible" });
    }
}
const list = (req,res) => handle(req,res,model.listWorlds);
const progress = (req,res) => handle(req,res,model.getWorldProgress,true);
function complete(req,res) {
    if (req.body != null && (typeof req.body !== "object" || Array.isArray(req.body) || Object.keys(req.body).length)) {
        return res.status(400).json({ message:"Aucun score ni objectif client accepte" });
    }
    return handle(req,res,model.completeWorld,true);
}
module.exports = { list, progress, complete };
