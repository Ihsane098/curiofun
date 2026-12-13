"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {calculateObjectiveMastery}=require("../services/mastery.service");
const objectiveId="prairie-soleil-explorer-g1-rev2";
const stems=["A rabbit eats carrots.","Birds fly high.","Foxes live in forests.","Fish swim in water.","Owls hunt at night.","A bear sleeps in winter.","Ducks swim in ponds."];
const a=(i,isCorrect=true,patch={})=>({attemptId:i,questionId:i,objectiveId,question:stems[i-1]??"Question "+i,isCorrect,eligible:true,...patch});
const calc=(attempts,category="Grammar")=>calculateObjectiveMastery({objectiveId,category,attempts});
test("cinq questions, quatre bonnes reponses : objectif maitrise",()=>{
    const r=calc([a(1),a(2),a(3,false),a(4),a(5)]);
    assert.equal(r.isMastered,true);assert.equal(r.masteryPercentage,80);
    assert.equal(r.totalAnswers,5);assert.equal(r.correctAnswers,4);
});
test("trois bonnes reponses sur cinq : non maitrise",()=>{
    const r=calc([a(1),a(2),a(3),a(4,false),a(5,false)]);
    assert.equal(r.isMastered,false);assert.equal(r.masteryPercentage,60);
});
test("quatre bonnes reponses ne suffisent pas sans cinq questions distinctes",()=>{
    const r=calc([a(1),a(2),a(3),a(4)]);
    assert.equal(r.masteryPercentage,100);assert.equal(r.isMastered,false);
});
test("les premieres tentatives seulement, meme si le nouvel essai est correct",()=>{
    const r=calc([a(1,false),a(2),a(3),a(4),a(5,true,{questionId:1,question:stems[0]})]);
    assert.equal(r.totalAnswers,4);assert.equal(r.correctAnswers,3);assert.equal(r.isMastered,false);
});
test("une question regeneree a l'identique ne cree pas de preuve supplementaire",()=>{
    const r=calc([a(1),a(2),a(3),a(4),a(5,true,{question:" A RABBIT eats carrots! "})]);
    assert.equal(r.totalAnswers,4);assert.equal(r.isMastered,false);
});
test("une question formative exposee ne compte pas ensuite comme nouvelle evaluation",()=>{
    const r=calc([a(1,true,{eligible:false}),a(2),a(3),a(4),a(5,true,{question:stems[0]})]);
    assert.equal(r.totalAnswers,3);assert.equal(r.isMastered,false);
});
test("fenetre glissante : amelioration puis perte de maitrise sans reinitialiser historique",()=>{
    const history=[a(1,false),a(2,false),a(3),a(4),a(5),a(6)];
    const r=calc(history.slice().reverse());
    assert.equal(r.isMastered,true);assert.equal(r.recentCorrect,4);
    assert.equal(r.totalAnswers,6);assert.equal(r.correctAnswers,4);
    const later=calc([...history,a(7,false),a(8,false)]);
    assert.equal(later.isMastered,false);assert.equal(later.recentCorrect,3);
});
test("aucune preuve orale tiree des QCM",()=>{
    const r=calc([a(1),a(2),a(3),a(4),a(5)],"Speaking");
    assert.equal(r.isMastered,false);assert.equal(r.totalAnswers,0);
});
test("historique vide sans maitrise",()=>{
    const r=calc([]);assert.equal(r.masteryPercentage,0);assert.equal(r.isMastered,false);
});
test("refus des tentatives dupliquees, hors objectif ou de types invalides",()=>{
    assert.throws(()=>calc([a(1),a(1)]),{code:"VALIDATION"});
    assert.throws(()=>calc([a(1,true,{objectiveId:"other"})]),{code:"VALIDATION"});
    assert.throws(()=>calc([a(1,true,{isCorrect:"false"})]),{code:"VALIDATION"});
    assert.throws(()=>calc([a(1,true,{eligible:1})]),{code:"VALIDATION"});
});
