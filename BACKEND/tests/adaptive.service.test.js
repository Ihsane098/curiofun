"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {buildAdaptivePlan}=require("../services/adaptive.service");
const worldId="prairie-soleil";
const o=(suffix,category,patch={})=>({id:worldId+"-explorer-"+suffix+"-rev2",worldId,title:suffix,description:"Objectif de nature",category,isRequired:true,isMastered:false,mastery:0,totalAnswers:0,correctAnswers:0,incorrectAnswers:0,...patch});
const plan=(objectives,skillResults=null)=>buildAdaptivePlan({worldId,level:"Explorer",objectives,skillResults,schoolYear:5,helperLanguage:"fr"});
test("priorite initiale selon les resultats par categorie",()=>{
    const a=o("v1","Vocabulary"),b=o("g1","Grammar");
    const p=plan([a,b],{Vocabulary:{correct:4,total:4},Grammar:{correct:1,total:4}});
    assert.equal(p.priorityObjectiveIds[0],b.id);
    assert.equal(p.context.weakTopics.length,0);
    assert.equal(p.objectives[0].isMastered,false);
});
test("erreurs observees prioritaires sur estimation initiale",()=>{
    const a=o("v1","Vocabulary",{totalAnswers:3,correctAnswers:1,incorrectAnswers:2}),b=o("g1","Grammar");
    const p=plan([b,a],{Grammar:{correct:0,total:4}});
    assert.equal(p.priorityObjectiveIds[0],a.id);
    assert.deepEqual(p.context.weakTopics,[a.id]);
});
test("objectif obligatoire avant facultatif et revision",()=>{
    const a=o("v1","Vocabulary"),b=o("s1","Speaking",{isRequired:false,totalAnswers:2,correctAnswers:0,incorrectAnswers:2}),c=o("r1","Reading",{isMastered:true});
    const p=plan([c,b,a]);
    assert.deepEqual(p.objectives.map(x=>x.id),[a.id,b.id,c.id]);
    assert.deepEqual(p.context.masteredTopics,[c.id]);
    assert.equal(p.objectives[1].placementRate,null);
});
test("revision quand tous les objectifs sont maitrises",()=>{
    const a=o("g1","Grammar",{isMastered:true});
    assert.deepEqual(plan([a]).priorityObjectiveIds,[a.id]);
});
test("description et identifiants conserves pour le contexte IA",()=>{
    const a=o("r1","Reading");const p=plan([a]);
    assert.deepEqual(p.context.objectives,[{id:a.id,title:a.title,category:a.category,description:a.description}]);
    assert.equal(p.context.cefr,"A1+");
});
test("catalogue absent, doublons et objectifs hors monde refuses",()=>{
    assert.throws(()=>plan([]),{code:"CATALOGUE_INVALID"});
    const a=o("v1","Vocabulary");
    assert.throws(()=>plan([a,a]),{code:"CATALOGUE_INVALID"});
    assert.throws(()=>plan([{...a,worldId:"cascade-cristal"}]),{code:"CATALOGUE_INVALID"});
});
test("incoherence de compteurs refusee",()=>{
    assert.throws(()=>plan([o("v1","Vocabulary",{totalAnswers:2,correctAnswers:1,incorrectAnswers:0})]),{code:"CATALOGUE_INVALID"});
});

test("le plan expose une difficulte par objectif sans modifier le contexte IA existant",()=>{
    const a=o("g1","Grammar",{totalAnswers:5,correctAnswers:1,incorrectAnswers:4,mastery:20});
    const b=o("v1","Vocabulary",{totalAnswers:5,correctAnswers:4,incorrectAnswers:1,mastery:80,isMastered:true});
    const p=plan([a,b]);
    assert.equal(p.difficultyPlan[a.id],"easy");
    assert.equal(p.difficultyPlan[b.id],"hard");
    assert.equal(p.level,"Explorer");
    assert.equal(Object.hasOwn(p.context,"difficultyPlan"),false);
});
