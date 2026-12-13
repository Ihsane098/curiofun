"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {recommendDifficulty}=require("../services/difficulty.service");
const r=(patch={})=>recommendDifficulty({level:"Explorer",category:"Grammar",...patch});
test("niveau initial sans preuve : Starter easy, Explorer et Adventurer medium",()=>{
    assert.equal(r({level:"Starter"}).difficulty,"easy");
    assert.equal(r().difficulty,"medium");
    assert.equal(r({level:"Adventurer"}).difficulty,"medium");
});
test("placement faible : soutien initial, pas de maitrise inventee",()=>{
    assert.equal(r({placementRate:0.25}).difficulty,"easy");
    assert.equal(r({placementRate:1}).difficulty,"medium");
});
test("une seule reponse ne suffit pas pour augmenter la difficulte",()=>{
    assert.equal(r({totalAnswers:1,mastery:100,level:"Starter"}).difficulty,"easy");
});
test("difficultes recentes prioritaires sur placement",()=>{
    assert.equal(r({placementRate:1,totalAnswers:5,mastery:40}).difficulty,"easy");
    assert.equal(r({level:"Adventurer",totalAnswers:2,mastery:0}).difficulty,"easy");
});
test("Starter progresse vers medium avant maitrise",()=>{
    assert.equal(r({level:"Starter",totalAnswers:3,mastery:100}).difficulty,"medium");
});
test("hard uniquement avec cinq preuves et maitrise confirmee",()=>{
    assert.equal(r({totalAnswers:4,mastery:100,isMastered:true}).difficulty,"medium");
    assert.equal(r({totalAnswers:5,mastery:80,isMastered:false}).difficulty,"medium");
    assert.equal(r({totalAnswers:5,mastery:80,isMastered:true}).difficulty,"hard");
    assert.equal(r({totalAnswers:5,mastery:60,isMastered:false}).difficulty,"medium");
});
test("Speaking ne repose pas sur les QCM ou placement ecrit",()=>{
    assert.equal(r({category:"Speaking",totalAnswers:10,mastery:100,isMastered:true,placementRate:0}).difficulty,"medium");
});
test("entrees invalides refusees",()=>{
    for(const patch of [{mastery:101},{totalAnswers:-1},{placementRate:2},{isMastered:1},{level:"B2"}])
        assert.throws(()=>r(patch),{code:"VALIDATION"});
});
