"use strict";
const { WORLD_IDS } = require("./world.service");
const { LEVELS } = require("./profile.service");
const { recommendDifficulty } = require("./difficulty.service");
const CEFR = Object.freeze({Starter:"A1",Explorer:"A1+",Adventurer:"A2"});
const THEMES = Object.freeze({
    "prairie-soleil":"Animals and nature",
    "cascade-cristal":"Colors and weather",
    "sommets-etoiles":"Expressions and emotions",
    "chateau-nuages":"Vocabulary and revision"
});
const CATEGORIES = ["Vocabulary","Grammar","Reading","Speaking"];
function fail(code,message) { throw Object.assign(new Error(message),{code}); }

// Le placement est une indication par categorie, jamais une preuve de maitrise.
function placementRate(skills, category) {
    const s=skills?.[category];
    return s && Number.isInteger(s.correct) && Number.isInteger(s.total) &&
        s.total>0 && s.correct>=0 && s.correct<=s.total ? s.correct/s.total : null;
}
function classify(o) {
    if (o.isMastered) return "mastered";
    if (!o.totalAnswers) return "not_started";
    return o.incorrectAnswers>0 ? "needs_practice" : "in_progress";
}
function buildAdaptivePlan({worldId,level,objectives,skillResults=null,schoolYear,helperLanguage}) {
    if (!WORLD_IDS.includes(worldId)) fail("NOT_FOUND","Monde inconnu");
    if (!LEVELS.includes(level)) fail("PLACEMENT_REQUIRED","Test de niveau obligatoire");
    if (!Array.isArray(objectives) || !objectives.length ||
        objectives.some(o=>o.worldId!==worldId || !CATEGORIES.includes(o.category) ||
            typeof o.description!=="string" || typeof o.title!=="string" ||
            typeof o.id!=="string" || !Number.isInteger(o.totalAnswers) ||
            !Number.isInteger(o.correctAnswers) || !Number.isInteger(o.incorrectAnswers) ||
            Math.min(o.totalAnswers,o.correctAnswers,o.incorrectAnswers)<0 ||
            o.totalAnswers!==o.correctAnswers+o.incorrectAnswers) ||
        new Set(objectives.map(o=>o.id)).size!==objectives.length) {
        fail("CATALOGUE_INVALID","Objectifs pedagogiques indisponibles");
    }
    const ranked=objectives.map(o=>({
        id:o.id,title:o.title,category:o.category,description:o.description,
        isRequired:o.isRequired,isMastered:o.isMastered,mastery:o.mastery,
        totalAnswers:o.totalAnswers,correctAnswers:o.correctAnswers,incorrectAnswers:o.incorrectAnswers,
        status:classify(o),placementRate:placementRate(skillResults,o.category)
    })).map(o=>({ ...o, ...recommendDifficulty({level, category:o.category,
        placementRate:o.placementRate,totalAnswers:o.totalAnswers,mastery:o.mastery,isMastered:o.isMastered})
    })).sort((a,b)=>{
        // D'abord les objectifs obligatoires non maitrises, puis facultatifs, puis revision.
        const tier=o=>o.isMastered?2:o.isRequired?0:1;
        if(tier(a)!==tier(b))return tier(a)-tier(b);
        // Une difficulte observee prime sur une estimation initiale.
        const observed=o=>o.status==="needs_practice"?0:o.status==="not_started"?1:2;
        if(observed(a)!==observed(b))return observed(a)-observed(b);
        if(a.status==="needs_practice" && b.status==="needs_practice"){
            const diff=a.correctAnswers/a.totalAnswers-b.correctAnswers/b.totalAnswers;
            if(diff)return diff;
        }
        const diff=(a.placementRate??1)-(b.placementRate??1);
        return diff || a.id.localeCompare(b.id);
    });
    const priorityObjectiveIds=ranked.filter(o=>!o.isMastered).slice(0,3).map(o=>o.id);
    if(!priorityObjectiveIds.length)priorityObjectiveIds.push(...ranked.slice(0,3).map(o=>o.id));
    // Seulement les erreurs observees, pas les objectifs inconnus ni la parole non testee.
    const weakTopics=ranked.filter(o=>o.status==="needs_practice").map(o=>o.id);
    const masteredTopics=ranked.filter(o=>o.isMastered).map(o=>o.id);
    const context={
        level,cefr:CEFR[level],worldId,topic:THEMES[worldId],
        ...(schoolYear===5||schoolYear===6?{schoolYear}:{}),
        helperLanguage,
        objectives:ranked.map(({id,title,category,description})=>({id,title,category,description})),
        weakTopics,masteredTopics
    };
    const difficultyPlan=Object.fromEntries(ranked.map(o=>[o.id,o.difficulty]));
    return {worldId,level,cefr:CEFR[level],priorityObjectiveIds,objectives:ranked,difficultyPlan,context};
}
module.exports={buildAdaptivePlan,placementRate,THEMES};
