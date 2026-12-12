"use strict";
const {WORLD_IDS,summarizeWorlds}=require("./world.service");
const {objectiveIdFor}=require("../data/objective-catalog");
const {isAssessmentEvidence}=require("./assessment.service");
const LEVELS={Starter:"A1",Explorer:"A1+",Adventurer:"A2"};
const CATEGORIES=["Vocabulary","Grammar","Reading","Speaking"];
const SUFFIXES={v1:"Vocabulary",v2:"Vocabulary",g1:"Grammar",g2:"Grammar",r1:"Reading",s1:"Speaking"};
const pct=(n,d)=>d?Math.round(n/d*10000)/100:null;
function fail(){throw Object.assign(new Error("Catalogue pedagogique indisponible"),{code:"CATALOGUE_ALIGNMENT_REQUIRED"});}
function verifyCatalogue(worlds,objectives,level){
    if(worlds.length!==WORLD_IDS.length||worlds.some((w,i)=>w.id!==WORLD_IDS[i]))fail();
    if(level===null)return;
    const expected=new Map(WORLD_IDS.flatMap(worldId=>Object.entries(SUFFIXES).map(([s,category])=>[objectiveIdFor(worldId,level,s),{worldId,category}])));
    if(objectives.length!==expected.size||new Set(objectives.map(o=>o.id)).size!==expected.size||
        objectives.some(o=>{const e=expected.get(o.id);return !e||e.worldId!==o.worldId||e.category!==o.category||o.isRequired!==(o.category!=="Speaking");}))fail();
}
function counts(items){
    const total=items.reduce((s,o)=>s+o.totalAnswers,0),correct=items.reduce((s,o)=>s+o.correctAnswers,0);
    return {totalAnswers:total,correctAnswers:correct,successRate:pct(correct,total)};
}
function dayRange(today){
    const end=new Date(today+"T00:00:00Z");
    if(!Number.isFinite(end.getTime()))throw Error("Date SQL invalide");
    return Array.from({length:7},(_,i)=>new Date(end.getTime()-(6-i)*86400000).toISOString().slice(0,10));
}
function normalizeQuestion(s){return s.normalize("NFKC").toLowerCase().replace(/[\p{P}\p{S}]+/gu," ").replace(/\s+/g," ").trim();}
function dailyResults(history,objectives,today){
    const days=new Map(dayRange(today).map(date=>[date,{date,totalAnswers:0,correctAnswers:0}]));
    const active=new Map(objectives.map(o=>[o.id,o])),seen=new Map();
    // Meme principe que mastery.service : premiere tentative par ID ou enonce,
    // y compris les tentatives formatives qui empechent un recompte ulterieur.
    for(const r of [...history].sort((a,b)=>Number(a.attemptId)-Number(b.attemptId))){
        const o=active.get(r.objectiveId);
        if(!o||typeof r.question!=="string")continue;
        if(!seen.has(o.id))seen.set(o.id,{ids:new Set(),stems:new Set()});
        const state=seen.get(o.id),id=Number(r.questionId),stem=normalizeQuestion(r.question);
        const repeated=state.ids.has(id)||state.stems.has(stem);
        state.ids.add(id);state.stems.add(stem);
        if(repeated||!stem||!isAssessmentEvidence({type:r.type,source:r.source,metadata:r.metadata,category:o.category,objectiveId:o.id}))continue;
        const d=days.get(r.date);
        if(d){d.totalAnswers++;if(Number(r.isCorrect)===1)d.correctAnswers++;}
    }
    return [...days.values()].map(d=>({...d,successRate:pct(d.correctAnswers,d.totalAnswers)}));
}
function buildDashboard({child,stats,placement,worlds,objectives,history,rewards,today,lastActivityAt}){
    const level=stats.englishLevel??null;
    if(level!==null&&!Object.hasOwn(LEVELS,level))fail();
    verifyCatalogue(worlds,objectives,level);
    // Aucun INSERT : avant placement tous les mondes sont affiches verrouilles.
    // Apres placement, la premiere ouverture est virtuelle si aucune ligne n'existe.
    const state=level===null?{currentWorldId:null,worlds:worlds.map(w=>({id:w.id,title:w.title,sortOrder:w.sortOrder,status:"locked",mastery:null,requiredObjectives:null,masteredObjectives:null,canComplete:false}))}:
        summarizeWorlds(worlds.map((w,i)=>({...w,status:w.status??(i===0?"unlocked":"locked")})),objectives);
    const required=objectives.filter(o=>o.isRequired),mastered=required.filter(o=>o.isMastered);
    const written=objectives.filter(o=>o.category!=="Speaking");
    const brief=o=>({objectiveId:o.id,worldId:o.worldId,title:o.title,category:o.category,mastery:o.mastery,totalAnswers:o.totalAnswers});
    const skills=CATEGORIES.map(category=>{
        const items=objectives.filter(o=>o.category===category),c=counts(items);
        return {category,...c,requiredObjectives:items.filter(o=>o.isRequired).length,masteredObjectives:items.filter(o=>o.isMastered).length,
            status:c.totalAnswers?"evaluated":"not_evaluated"};
    });
    const safeChild={id:Number(child.id),nickname:child.nickname,schoolYear:Number(child.schoolYear),avatar:child.avatar,pet:child.pet??null,
        helperLanguage:child.helperLanguage,profileCompleted:Number(child.profileCompleted)===1};
    const safeStats={lumiLevel:stats.lumiLevel,stars:stats.stars,xp:stats.xp,gems:stats.gems,streak:stats.streak};
    return {child:safeChild,placement:{has_taken_test:level!==null,level,cefr:level===null?null:LEVELS[level],result:placement??null},
        summary:{progression:pct(mastered.length,required.length),masteredObjectives:mastered.length,requiredObjectives:required.length,
            worldsCompleted:state.worlds.filter(w=>w.status==="completed").length,totalWorlds:state.worlds.length,...counts(written),lastActivityAt:lastActivityAt??null},
        currentWorldId:state.currentWorldId,worlds:state.worlds.map(w=>({...w,objectives:objectives.filter(o=>o.worldId===w.id).map(o=>({...brief(o),isRequired:o.isRequired,isMastered:o.isMastered,correctAnswers:o.correctAnswers,incorrectAnswers:o.incorrectAnswers}))})),
        skills,strengths:written.filter(o=>o.isMastered&&o.totalAnswers>=5).map(brief),
        improvements:written.filter(o=>!o.isMastered&&o.incorrectAnswers>0).sort((a,b)=>a.mastery-b.mastery||a.id.localeCompare(b.id)).map(brief),
        dailyResults:dailyResults(history,objectives,today),rewards:rewards.map(r=>({id:r.id,title:r.title,kind:r.kind,awardedAt:r.awardedAt})),stats:safeStats};
}
module.exports={buildDashboard,dailyResults};
