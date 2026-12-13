"use strict";
const {randomUUID}=require("node:crypto");
const {decode}=require("./content-storage.service");
const WINDOW=5,MIN_ERRORS=2,TTL_MS=30*60*1000,MAX_CACHE=200;
const CATEGORIES=["Grammar","Vocabulary","Reading"];
function fail(code,message){throw Object.assign(new Error(message),{code});}
function questionKey(s){return s.normalize("NFKC").toLowerCase().replace(/[\p{P}\p{S}]+/gu," ").replace(/\s+/g," ").trim();}
function recentEvidence(rows){
    const ids=new Set(),stems=new Set(),first=[];
    for(const r of [...rows].sort((a,b)=>Number(a.attemptId)-Number(b.attemptId))){
        if(typeof r.question!=="string"||!r.question.trim())continue;
        const id=Number(r.questionId),key=questionKey(r.question);
        const duplicate=ids.has(id)||stems.has(key);
        ids.add(id);stems.add(key);
        if(!duplicate)first.push(r);
    }
    const window=first.slice(-WINDOW);
    const errors=[];
    for(const r of window){
        if(Number(r.isCorrect)!==0)continue;
        try{
            const options=decode(r.options);
            if(!Array.isArray(options))continue;
            const chosen=options.find(o=>o.id===r.selectedOptionId),correct=options.find(o=>o.id===r.correctOptionId);
            const studentAnswer=chosen?.text??chosen?.label,correctAnswer=correct?.text??correct?.label;
            if(typeof studentAnswer!=="string"||typeof correctAnswer!=="string"||chosen.id===correct.id)continue;
            errors.push({question:r.question,studentAnswer,correctAnswer});
        }catch{/* une ligne corrompue ne constitue pas une preuve exploitable */}
    }
    return {eligible:errors.length>=MIN_ERRORS,distinctQuestions:window.length,errorCount:errors.length,
        recentErrors:errors,attemptIds:window.map(r=>Number(r.attemptId))};
}
function publicExplanation(entry){
    const r=entry.result,q=r.practiceQuestion;
    return {explanationId:entry.id,objectiveId:r.objectiveId,title:r.title,source:r.source,
        encouragement:r.encouragement,identifiedDifficulty:r.identifiedDifficulty,explanation:r.explanation,
        rule:r.rule,examples:r.examples.map(e=>({en:e.en,translation:e.translation})),tip:r.tip,
        practiceQuestion:{question:q.question,options:q.options.map(o=>({id:o.id,label:o.label}))}};
}
// Cache provisoire en memoire, limite et a duree de vie courte. Aucun stockage SQL
// d'explication avant accord sur une migration. Le navigateur ne choisit jamais le contexte.
function createExplanationHandler({getExplanationInput,generateExplanation,now=Date.now,makeId=randomUUID}){
    const cache=new Map(),running=new Set();
    function cleanup(){
        for(const [key,e] of cache)if(e.expires<=now())cache.delete(key);
    }
    function fingerprint(input){return JSON.stringify([input.context,input.attemptIds]);}
    async function request(childId,worldId,objectiveId){
        cleanup();
        const key=JSON.stringify([childId,worldId,objectiveId]);
        if(running.has(childId))fail("GENERATION_IN_PROGRESS","Une explication est deja en cours");
        running.add(childId);
        try{
            const input=await getExplanationInput(childId,worldId,objectiveId);
            const signature=fingerprint(input),existing=cache.get(key);
            if(existing&&existing.signature===signature&&existing.expires>now())return {...publicExplanation(existing),reused:true};
            const result=await generateExplanation(input.context);
            const current=await getExplanationInput(childId,worldId,objectiveId);
            if(fingerprint(current)!==signature)fail("CONTENT_SCOPE_MISMATCH","Les erreurs recentes ont change");
            if(result.objectiveId!==objectiveId||!result.practiceQuestion||
                !result.practiceQuestion.options?.some(o=>o.id===result.practiceQuestion.correctOptionId))
                fail("INVALID_AI_OUTPUT","Explication invalide");
            cleanup();
            if(!cache.has(key)&&cache.size>=MAX_CACHE)cache.delete(cache.keys().next().value);
            const entry={id:makeId(),childId,worldId,objectiveId,signature,result,expires:now()+TTL_MS};
            cache.set(key,entry);
            return {...publicExplanation(entry),reused:false};
        }finally{running.delete(childId);}
    }
    function check(childId,explanationId,selectedOptionId){
        cleanup();
        const e=[...cache.values()].find(x=>x.childId===childId&&x.id===explanationId);
        if(!e)fail("NOT_FOUND","Explication expiree ou introuvable");
        const q=e.result.practiceQuestion;
        if(!q.options.some(o=>o.id===selectedOptionId))fail("VALIDATION","Choix invalide");
        return {explanationId,selectedOptionId,isCorrect:selectedOptionId===q.correctOptionId,
            correctOptionId:q.correctOptionId,explanation:q.explanation,formative:true};
    }
    return {request,check};
}
module.exports={WINDOW,MIN_ERRORS,CATEGORIES,recentEvidence,createExplanationHandler};
