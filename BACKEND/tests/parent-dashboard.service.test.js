"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {buildDashboard}=require("../services/parent-dashboard.service");
const {WORLD_IDS}=require("../services/world.service");
const {objectiveIdFor}=require("../data/objective-catalog");
function fixture(){
    const level="Explorer",worlds=WORLD_IDS.map((id,i)=>({id,title:"World "+i,sortOrder:i+1,status:i===0?"unlocked":"locked"}));
    const objectives=WORLD_IDS.flatMap(worldId=>[["v1","Vocabulary"],["v2","Vocabulary"],["g1","Grammar"],["g2","Grammar"],["r1","Reading"],["s1","Speaking"]].map(([suffix,category])=>({
        id:objectiveIdFor(worldId,level,suffix),worldId,title:suffix,category,isRequired:category!=="Speaking",isMastered:false,
        totalAnswers:0,correctAnswers:0,incorrectAnswers:0,mastery:0
    })));
    return {child:{id:1,nickname:"Example",schoolYear:5,avatar:"avatar-1.webp",helperLanguage:"fr",pinHash:"never return",parentId:9},
        stats:{englishLevel:level,lumiLevel:1,stars:0,xp:0,gems:0,streak:0},placement:null,worlds,objectives,history:[],rewards:[],today:"2026-12-12",lastActivityAt:null};
}
test("avant placement : pas de progression inventee",()=>{
    const f=fixture();f.stats.englishLevel=null;f.objectives=[];
    const d=buildDashboard(f);
    assert.equal(d.placement.has_taken_test,false);assert.equal(d.summary.progression,null);
    assert.equal(d.currentWorldId,null);assert.equal(d.worlds.every(w=>w.status==="locked"),true);
    assert.equal(d.skills.every(s=>s.successRate===null),true);
});
test("nouvel enfant place, 20 objectifs obligatoires, sans echec fictif",()=>{
    const f=fixture();f.worlds.forEach(w=>w.status=null);
    const d=buildDashboard(f);
    assert.equal(d.summary.requiredObjectives,20);assert.equal(d.summary.progression,0);
    assert.equal(d.currentWorldId,WORLD_IDS[0]);assert.equal(d.summary.successRate,null);
    assert.equal(d.improvements.length,0);assert.equal(d.skills.find(s=>s.category==="Speaking").status,"not_evaluated");
});
test("progression globale, taux pondere et forces distinctes",()=>{
    const f=fixture();
    Object.assign(f.objectives[0],{isMastered:true,totalAnswers:5,correctAnswers:4,incorrectAnswers:1,mastery:80});
    Object.assign(f.objectives[2],{totalAnswers:10,correctAnswers:5,incorrectAnswers:5,mastery:40});
    const d=buildDashboard(f);
    assert.equal(d.summary.progression,5);assert.equal(d.summary.totalAnswers,15);assert.equal(d.summary.successRate,60);
    assert.equal(d.worlds[0].mastery,20);assert.equal(d.strengths.length,1);assert.equal(d.improvements.length,1);
    assert.equal(d.improvements[0].objectiveId,f.objectives[2].id);
});
test("historique journalier : premieres tentatives, doublons anciens et formatifs",()=>{
    const f=fixture(),objectiveId=f.objectives[0].id;
    const row=(i,date,patch={})=>({attemptId:i,questionId:i,objectiveId,question:"Question "+i,date,isCorrect:1,type:"exercise",source:"ai",metadata:{assessmentEligible:true,objectiveIds:[objectiveId]},...patch});
    f.history=[row(1,"2026-12-01"),row(2,"2026-12-11",{question:"Question 1!"}),
        row(3,"2026-12-11",{metadata:{assessmentEligible:false,objectiveIds:[objectiveId]}}),
        row(4,"2026-12-12",{questionId:3,question:"Question 3"}),row(5,"2026-12-12"),row(6,"2026-12-12",{isCorrect:0})];
    const d=buildDashboard(f);
    assert.equal(d.dailyResults.length,7);assert.equal(d.dailyResults[0].date,"2026-12-06");
    assert.equal(d.dailyResults[5].successRate,null);assert.equal(d.dailyResults[6].totalAnswers,2);
    assert.equal(d.dailyResults[6].successRate,50);
});
test("catalogue incomplet ou ancien refuse",()=>{
    const f=fixture();f.objectives.pop();assert.throws(()=>buildDashboard(f),{code:"CATALOGUE_ALIGNMENT_REQUIRED"});
    const g=fixture();g.objectives[0].id=g.objectives[0].id.replace("-rev2","");assert.throws(()=>buildDashboard(g),{code:"CATALOGUE_ALIGNMENT_REQUIRED"});
});
test("monde termine reste termine et champs secrets exclus",()=>{
    const f=fixture();f.worlds[0].status="completed";f.worlds[1].status="unlocked";
    f.rewards=[{id:"badge",title:"Badge",kind:"badge",awardedAt:"2026-12-10",secret:"no"}];
    const d=buildDashboard(f);
    assert.equal(d.summary.worldsCompleted,1);assert.equal(d.currentWorldId,WORLD_IDS[1]);
    assert.equal(Object.hasOwn(d.child,"pinHash"),false);assert.equal(Object.hasOwn(d.child,"parentId"),false);
    assert.equal(Object.hasOwn(d.rewards[0],"secret"),false);
});
