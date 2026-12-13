"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {recentEvidence,createExplanationHandler}=require("../services/explanation-integration.service");
function row(i,correct=false,patch={}){
    return {attemptId:i,questionId:i,question:"Question "+i,options:JSON.stringify([{id:"A",text:"Wrong"},{id:"B",text:"Right"},{id:"C",text:"Other"}]),
        selectedOptionId:correct?"B":"A",correctOptionId:"B",isCorrect:correct?1:0,...patch};
}
test("deux erreurs distinctes parmi cinq, format SQL text",()=>{
    const e=recentEvidence([row(1),row(2),row(3,true),row(4,true),row(5,true)]);
    assert.equal(e.eligible,true);assert.equal(e.errorCount,2);assert.equal(e.recentErrors[0].studentAnswer,"Wrong");
    assert.equal(recentEvidence([row(1),row(2,true)]).eligible,false);
});
test("les erreurs anciennes et les repetitions ne declenchent pas une aide",()=>{
    const e=recentEvidence([row(1),row(2),row(3,true),row(4,true),row(5,true),row(6,true),row(7,true)]);
    assert.equal(e.errorCount,0);assert.equal(e.eligible,false);
    assert.equal(recentEvidence([row(1),row(2,false,{questionId:1}),row(3,false,{question:"Question 1!"})]).eligible,false);
});
test("les premiers essais corrects ne deviennent pas erreurs a la revision",()=>{
    assert.equal(recentEvidence([row(1,true),row(2,false,{questionId:1}),row(3)]).eligible,false);
});
test("options historiques label accepte, correction absente ignoree",()=>{
    const options=[{id:"A",label:"a"},{id:"B",label:"b"},{id:"C",label:"c"}];
    const e=recentEvidence([row(1,false,{options}),row(2,false,{options}),row(3,false,{options:"broken"})]);
    assert.equal(e.errorCount,2);assert.equal(e.recentErrors[0].correctAnswer,"b");
});
function fixture(){
    let clock=1,calls=0,version=1;
    const input=()=>({context:{worldId:"prairie-soleil",level:"Explorer",helperLanguage:"fr",objective:{id:"obj"},recentErrors:[{question:"Q",studentAnswer:"A",correctAnswer:"B"}]},attemptIds:[version]});
    const h=createExplanationHandler({getExplanationInput:async()=>input(),generateExplanation:async()=>{calls++;return {objectiveId:"obj",title:"Rule",source:"ai",encouragement:"Try",identifiedDifficulty:"Rule",explanation:"Rule",rule:"Rule",examples:[{en:"A",translation:"B"}],tip:"Tip",practiceQuestion:{question:"Q",options:[{id:"A",label:"No"},{id:"B",label:"Yes"},{id:"C",label:"Maybe"}],correctOptionId:"B",explanation:"Because"}}},
        now:()=>clock,makeId:()=>"id-"+calls});
    return {h,calls:()=>calls,advance:()=>clock+=31*60*1000,change:()=>version++};
}
test("reutilisation, nouvelle erreur, expiration et isolation enfant",async()=>{
    const f=fixture(),a=await f.h.request(1,"prairie-soleil","obj");
    assert.equal(Object.hasOwn(a.practiceQuestion,"correctOptionId"),false);
    assert.equal(Object.hasOwn(a.practiceQuestion,"explanation"),false);
    assert.equal((await f.h.request(1,"prairie-soleil","obj")).reused,true);assert.equal(f.calls(),1);
    assert.equal(f.h.check(1,a.explanationId,"B").isCorrect,true);
    assert.throws(()=>f.h.check(2,a.explanationId,"B"),{code:"NOT_FOUND"});
    f.change();const b=await f.h.request(1,"prairie-soleil","obj");assert.equal(b.reused,false);assert.equal(f.calls(),2);
    assert.throws(()=>f.h.check(1,a.explanationId,"A"),{code:"NOT_FOUND"});
    f.advance();assert.throws(()=>f.h.check(1,b.explanationId,"A"),{code:"NOT_FOUND"});
    await f.h.request(1,"prairie-soleil","obj");assert.equal(f.calls(),3);
});
test("seuil non atteint : aucun appel IA",async()=>{
    let calls=0;const h=createExplanationHandler({getExplanationInput:async()=>{throw Object.assign(Error("few"),{code:"NO_RECENT_ERRORS"});},generateExplanation:async()=>{calls++;}});
    await assert.rejects(h.request(1,"prairie-soleil","obj"),{code:"NO_RECENT_ERRORS"});
    await assert.rejects(h.request(1,"prairie-soleil","obj"),{code:"NO_RECENT_ERRORS"});assert.equal(calls,0);
});
test("contexte change pendant Groq : refus et liberation du verrou",async()=>{
    let count=0;
    const h=createExplanationHandler({getExplanationInput:async()=>({context:{},attemptIds:[++count]}),generateExplanation:async()=>({objectiveId:"obj"})});
    await assert.rejects(h.request(1,"prairie-soleil","obj"),{code:"CONTENT_SCOPE_MISMATCH"});
    await assert.rejects(h.request(1,"prairie-soleil","obj"),{code:"CONTENT_SCOPE_MISMATCH"});
});
