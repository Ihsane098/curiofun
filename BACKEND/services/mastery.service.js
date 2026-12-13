"use strict";

// Proposition de regle pedagogique, non branchee aux ecritures SQL.
// Le serveur fournit l'historique complet d'un enfant et d'un objectif actif.
const MASTERY_WINDOW = 5;
const MASTERY_MIN_CORRECT = 4;
const WRITTEN_CATEGORIES = Object.freeze(["Vocabulary","Grammar","Reading"]);
function fail() { throw Object.assign(new Error("Historique de maitrise invalide"),{code:"VALIDATION"}); }
function validId(value) { return Number.isInteger(value) && value>0 && value<=4294967295; }
function normalizeQuestion(text) {
    if(typeof text!=="string" || !text.trim()) fail();
    const key=text.normalize("NFKC").toLowerCase()
        .replace(/[\p{P}\p{S}]+/gu," ").replace(/\s+/g," ").trim();
    if(!key) fail();
    return key;
}

// eligible doit etre decide par le serveur : contenu valide, objectif exact,
// evaluation appropriee, pas de correction deja montree. Jamais un champ client.
// Inclure aussi les premieres tentatives non eligibles pour bloquer les repetitions.
// Le tri par ID de tentative fournit un ordre stable sous le verrou enfant.
function calculateObjectiveMastery({objectiveId,category,attempts}={}) {
    if(typeof objectiveId!=="string" || !/^[A-Za-z0-9_-]{1,64}$/.test(objectiveId) ||
        ![...WRITTEN_CATEGORIES,"Speaking"].includes(category) || !Array.isArray(attempts)) fail();
    const ids=new Set();
    const rows=attempts.map(a=>{
        if(!a || !validId(a.attemptId) || !validId(a.questionId) ||
            a.objectiveId!==objectiveId || typeof a.isCorrect!=="boolean" ||
            typeof a.eligible!=="boolean" || ids.has(a.attemptId)) fail();
        ids.add(a.attemptId);
        return {...a,questionKey:normalizeQuestion(a.question)};
    }).sort((a,b)=>a.attemptId-b.attemptId);
    const seenIds=new Set(),seenQuestions=new Set(),evidence=[];
    for(const a of rows){
        const repeated=seenIds.has(a.questionId)||seenQuestions.has(a.questionKey);
        seenIds.add(a.questionId);seenQuestions.add(a.questionKey);
        if(!repeated && a.eligible && WRITTEN_CATEGORIES.includes(category)) evidence.push(a);
    }
    const recent=evidence.slice(-MASTERY_WINDOW);
    const correctAnswers=evidence.filter(a=>a.isCorrect).length;
    const recentCorrect=recent.filter(a=>a.isCorrect).length;
    return {
        totalAnswers:evidence.length,correctAnswers,
        incorrectAnswers:evidence.length-correctAnswers,
        recentTotal:recent.length,recentCorrect,
        masteryPercentage:recent.length?Math.round(10000*recentCorrect/recent.length)/100:0,
        isMastered:recent.length===MASTERY_WINDOW && recentCorrect>=MASTERY_MIN_CORRECT
    };
}
module.exports={MASTERY_WINDOW,MASTERY_MIN_CORRECT,calculateObjectiveMastery};
