"use strict";
const pool = require("../config/db");
const { id, fail, transaction } = require("./helpers");
const { profileState, validatePreferences } = require("../services/profile.service");
const SELECT = `SELECT c.avatar, c.pet, c.profile_completed, s.english_level AS level
    FROM children c LEFT JOIN child_stats s ON s.child_id = c.id WHERE c.id = ?`;
async function readPreferences(childId) {
    const [[row]] = await pool.execute(SELECT, [id(childId, "childId")]);
    if (!row) fail("NOT_FOUND", "Profil enfant introuvable");
    return profileState(row, row.level);
}
async function savePreferences(childId, input) {
    id(childId, "childId");
    const choices = validatePreferences(input);
    return transaction(async conn => {
        const [[child]] = await conn.execute(
            "SELECT avatar, pet, profile_completed FROM children WHERE id = ? FOR UPDATE", [childId]);
        if (!child) fail("NOT_FOUND", "Profil enfant introuvable");
        const [[stats]] = await conn.execute(
            "SELECT english_level AS level FROM child_stats WHERE child_id = ? FOR UPDATE", [childId]);
        // Le choix de l'avatar et du compagnon fait partie de la personnalisation
        // initiale : il doit être enregistrable avant le test de niveau.
        // Repetition identique sans effet; modification ulterieure des choix autorisee.
        if (child.avatar !== choices.avatar || child.pet !== choices.pet ||
            Number(child.profile_completed) !== 1) {
            await conn.execute(
                "UPDATE children SET avatar = ?, pet = ?, profile_completed = TRUE WHERE id = ?",
                [choices.avatar, choices.pet, childId]);
        }
        return profileState({ ...choices, profile_completed: 1 }, stats.level);
    });
}
module.exports = { readPreferences, savePreferences };
