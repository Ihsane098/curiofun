"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { AVATARS, profileState, validatePreferences } = require("../services/profile.service");
test("les sept avatars existants et deux animaux sont autorises", () => {
    for (const avatar of AVATARS) for (const pet of ["Pip", "Sparky"])
        assert.deepEqual(validatePreferences({ avatar, pet }), { avatar, pet });
});
test("refuse avatar arbitraire, animal invalide, champs injectes ou manquants", () => {
    for (const body of [
        {avatar:"../secret",pet:"Pip"}, {avatar:"lumi",pet:"Pip"},
        {avatar:"avatar-1.webp",pet:"Dragon"}, {avatar:"avatar-1.webp"},
        {avatar:"avatar-1.webp",pet:"Pip",childId:2}, {avatar:"avatar-1.webp",pet:"Pip",profile_completed:true},
        null, []
    ]) assert.throws(()=>validatePreferences(body), {code:"VALIDATION"});
});
test("placement obligatoire avant finalisation", () => {
    assert.equal(profileState({avatar:"lumi",pet:null,profile_completed:0},null).nextStep,"placement");
});
test("profil incomplet apres le placement", () => {
    assert.equal(profileState({avatar:"avatar-1.webp",pet:null,profile_completed:0},"Starter").nextStep,"personalization");
});
test("profil finalise et acces a l'apprentissage", () => {
    const state=profileState({avatar:"avatar-2.webp",pet:"Pip",profile_completed:1},"Explorer");
    assert.equal(state.profile_completed,true);
    assert.equal(state.nextStep,"learning");
});
test("un flag seul ou un niveau inconnu ne permet pas de sauter les etapes", () => {
    assert.equal(profileState({avatar:"lumi",pet:"Pip",profile_completed:1},"Explorer").nextStep,"personalization");
    assert.equal(profileState({avatar:"avatar-1.webp",pet:"Pip",profile_completed:1},"invalid").nextStep,"placement");
});
