"use strict";
const AVATARS = Object.freeze(Array.from({ length: 7 }, (_, i) => "avatar-" + (i + 1) + ".webp"));
const PETS = Object.freeze(["Pip", "Sparky"]);
const LEVELS = Object.freeze(["Starter", "Explorer", "Adventurer"]);
function fail(code, message) { throw Object.assign(new Error(message), { code }); }
function profileState(child, level) {
    const has_taken_test = LEVELS.includes(level);
    const profile_completed = Number(child.profile_completed) === 1 &&
        AVATARS.includes(child.avatar) && PETS.includes(child.pet);
    return {
        avatar: child.avatar,
        pet: child.pet ?? null,
        englishLevel: has_taken_test ? level : null,
        has_taken_test,
        profile_completed,
        nextStep: !has_taken_test ? "placement" : !profile_completed ? "personalization" : "learning"
    };
}
// Les deux choix sont explicites ; aucun fichier ou chemin externe accepte.
function validatePreferences(body) {
    if (!body || typeof body !== "object" || Array.isArray(body) ||
        Object.keys(body).length !== 2 || !Object.hasOwn(body, "avatar") ||
        !Object.hasOwn(body, "pet") || !AVATARS.includes(body.avatar) ||
        !PETS.includes(body.pet)) {
        fail("VALIDATION", "Choisir un avatar autorise et Pip ou Sparky");
    }
    return { avatar: body.avatar, pet: body.pet };
}
module.exports = { AVATARS, PETS, LEVELS, profileState, validatePreferences };
