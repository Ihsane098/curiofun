"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { WORLD_IDS, calculateWorldMastery, summarizeWorlds, completionDecision, requireWorld } = require("../services/world.service");
const objectives = n => Array.from({length:5}, (_,i) => ({
    worldId: WORLD_IDS[0], isRequired:true, isMastered:i<n
}));
const rows = (statuses = ["unlocked","locked","locked","locked"]) =>
    WORLD_IDS.map((id,i) => ({id,title:id,sortOrder:i+1,status:statuses[i]}));
test("80% exact et objectifs facultatifs exclus", () => {
    assert.equal(calculateWorldMastery(objectives(4)).canComplete,true);
    assert.equal(calculateWorldMastery(objectives(3)).canComplete,false);
    assert.equal(calculateWorldMastery([...objectives(4),{isRequired:false,isMastered:false}]).mastery,80);
});
test("le resume du monde expose apprentissage et maitrise separement", () => {
    const worked = objectives(0).map((o, i) => ({
        ...o, hasBeenPracticed: i < 2, practicedQuestions: i < 2 ? 3 : 0
    }));
    const world = summarizeWorlds(rows(), worked).worlds[0];
    assert.equal(world.learningProgress, 40);
    assert.equal(world.mastery, 0);
    assert.equal(world.practicedObjectives, 2);
});
test("un monde vide ne peut pas etre termine", () => {
    assert.equal(calculateWorldMastery([]).canComplete,false);
    assert.equal(calculateWorldMastery([{isRequired:false,isMastered:true}]).canComplete,false);
});
test("seul le premier monde est initialement accessible", () => {
    const state=summarizeWorlds(rows(),[]);
    assert.equal(state.currentWorldId,WORLD_IDS[0]);
    assert.throws(()=>requireWorld(state,WORLD_IDS[1]),{code:"WORLD_LOCKED"});
});
test("une maitrise insuffisante interdit la completion", () => {
    assert.throws(()=>completionDecision(summarizeWorlds(rows(),objectives(3)),WORLD_IDS[0]),{code:"INSUFFICIENT_MASTERY"});
});
test("la completion autorise uniquement le monde suivant", () => {
    assert.equal(completionDecision(summarizeWorlds(rows(),objectives(4)),WORLD_IDS[0]).nextWorldId,WORLD_IDS[1]);
});
test("monde termine reste accessible et completion idempotente", () => {
    const state=summarizeWorlds(rows(["completed","unlocked","locked","locked"]),objectives(4));
    assert.equal(requireWorld(state,WORLD_IDS[0]).status,"completed");
    assert.equal(completionDecision(state,WORLD_IDS[0]).alreadyCompleted,true);
    assert.equal(state.currentWorldId,WORLD_IDS[1]);
});
test("les etats incoherents sont refuses", () => {
    assert.throws(()=>summarizeWorlds(rows(["unlocked","unlocked","locked","locked"]),[]),{code:"CATALOGUE_INVALID"});
});


test("la progression d'apprentissage augmente avec les activités formatives sans augmenter la maîtrise", () => {
    const worked = objectives(0).map((o, i) => ({
        ...o,
        hasBeenPracticed: i < 2,
        learningAnswers: i < 2 ? 5 : 0,
        practicedQuestions: i < 2 ? 5 : 0
    }));
    const result = calculateWorldMastery(worked);
    assert.equal(result.learningProgress, 40);
    assert.equal(result.practicedObjectives, 2);
    assert.equal(result.mastery, 0);
    assert.equal(result.canComplete, false);
});

test("les objectifs facultatifs ne gonflent pas la progression d'apprentissage", () => {
    const required = objectives(0).map((o, i) => ({
        ...o, hasBeenPracticed: i === 0
    }));
    required.push({ isRequired: false, isMastered: false, hasBeenPracticed: true });
    const result = calculateWorldMastery(required);
    assert.equal(result.learningProgress, 20);
    assert.equal(result.practicedObjectives, 1);
});
