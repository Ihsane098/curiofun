"use strict";
const {decode}=require("./content-storage.service");
function fail(code,message){throw Object.assign(new Error(message),{code});}
function validId(n){return Number.isInteger(n)&&n>0&&n<=4294967295;}
function slug(n){return typeof n==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(n);}
function validateSubmission(body){
    if(!body||typeof body!=="object"||Array.isArray(body)||
        Object.keys(body).length!==3||!Object.hasOwn(body,"contentId")||
        !Object.hasOwn(body,"attemptKey")||!Object.hasOwn(body,"answers")||
        !validId(body.contentId)||!slug(body.attemptKey)||
        !Array.isArray(body.answers)||body.answers.length<1||body.answers.length>5)
        fail("VALIDATION","Soumission invalide");
    const seen=new Set();
    const answers=body.answers.map(a=>{
        if(!a||typeof a!=="object"||Array.isArray(a)||Object.keys(a).length!==2||
            !Object.hasOwn(a,"questionId")||!Object.hasOwn(a,"selectedOptionId")||
            !validId(a.questionId)||!slug(a.selectedOptionId)||seen.has(a.questionId))
            fail("VALIDATION","Reponse invalide ou dupliquee");
        seen.add(a.questionId);
        return {questionId:a.questionId,selectedOptionId:a.selectedOptionId};
    });
    return {contentId:body.contentId,attemptKey:body.attemptKey,answers};
}
function gradeAnswers(answers,questions){
    if(answers.length!==questions.length||!questions.length)fail("VALIDATION","Repondre a toutes les questions");
    const selected=new Map(answers.map(a=>[a.questionId,a.selectedOptionId]));
    return questions.map(q=>{
        const questionId=Number(q.id),choice=selected.get(questionId);
        const options=decode(q.options);
        if(!Array.isArray(options)||!options.some(o=>o.id===q.correctOptionId))
            fail("INVALID_CONTENT","Corrige indisponible");
        if(!choice||!options.some(o=>o.id===choice))fail("VALIDATION","Question ou choix invalide");
        return {questionId,objectiveId:q.objectiveId,selectedOptionId:choice,
            correctOptionId:q.correctOptionId,isCorrect:choice===q.correctOptionId,explanation:q.explanation};
    });
}
function checkReplay(previous,graded,contentId){
    if(!previous.length)return false;
    const old=new Map(previous.map(p=>[Number(p.questionId),p]));
    if(previous.length!==graded.length||graded.some(g=>{
        const p=old.get(g.questionId);
        return !p||Number(p.contentId)!==contentId||p.selectedOptionId!==g.selectedOptionId||
            Number(p.isCorrect)!==Number(g.isCorrect);
    }))fail("CONFLICT","Cle de tentative deja utilisee avec d'autres reponses");
    return true;
}
function summarize(graded){
    const correct=graded.filter(g=>g.isCorrect).length;
    return {correct,total:graded.length,score:Math.round(correct*10000/graded.length)/100,answers:graded};
}
module.exports={validateSubmission,gradeAnswers,checkReplay,summarize};
