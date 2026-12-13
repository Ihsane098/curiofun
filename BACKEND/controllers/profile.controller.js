"use strict";
const model = require("../models/profile.model");
async function handle(req, res, work) {
    const childId = Number(req.user?.id);
    if (!Number.isSafeInteger(childId) || childId < 1 || childId > 4294967295)
        return res.status(401).json({ message: "Session enfant invalide" });
    try { return res.status(200).json(await work(childId)); }
    catch (error) {
        const codes = { VALIDATION: 400, PLACEMENT_REQUIRED: 403, NOT_FOUND: 404 };
        if (Object.hasOwn(codes, error.code))
            return res.status(codes[error.code]).json({ code:error.code, message:error.message });
        console.error("Profile controller:", error.code || error.name);
        return res.status(500).json({ message:"Profil temporairement indisponible" });
    }
}
const getPreferences = (req,res) => handle(req,res,model.readPreferences);
const savePreferences = (req,res) => handle(req,res,id => model.savePreferences(id,req.body));
module.exports = { getPreferences, savePreferences };
