"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {validateSubmission,gradeAnswers,checkReplay,summarize}=require("../services/submission.service");
const questions=[1,2,3].map(id=>({id,objectiveId:"reading-rev2",options:JSON.stringify([{id:"A",text:"Yes"},{id:"B",text:"No"},{id:"C",text:"Maybe"}]),correctOptionId:"B",explanation:"Read the text"}));
const body={contentId:9,attemptKey:"trial-1",answers:[{questionId:1,selectedOptionId:"B"},{questionId:2,selectedOptionId:"A"},{questionId:3,selectedOptionId:"B"}]};
const grades=()=>gradeAnswers(validateSubmission(body).answers,questions);
test("score calcule avec le corrige SQL",()=>{
    const s=summarize(grades());
    assert.equal(s.correct,2);assert.equal(s.total,3);assert.equal(s.score,66.67);
    assert.equal(s.answers[1].isCorrect,false);assert.equal(s.answers[1].correctOptionId,"B");
});
test("refus des donnees client supplementaires",()=>{
    for(const patch of [{score:100},{childId:2},{isCorrect:true}])
        assert.throws(()=>validateSubmission({...body,...patch}),{code:"VALIDATION"});
    assert.throws(()=>validateSubmission({...body,answers:[{...body.answers[0],isCorrect:true}]}),{code:"VALIDATION"});
});
test("refus question dupliquee et cle invalide",()=>{
    assert.throws(()=>validateSubmission({...body,answers:[body.answers[0],body.answers[0]]}),{code:"VALIDATION"});
    assert.throws(()=>validateSubmission({...body,attemptKey:"../bad"}),{code:"VALIDATION"});
});
test("refus soumission partielle, question et option inconnues",()=>{
    assert.throws(()=>gradeAnswers(body.answers.slice(1),questions),{code:"VALIDATION"});
    assert.throws(()=>gradeAnswers([{questionId:10,selectedOptionId:"A"},...body.answers.slice(1)],questions),{code:"VALIDATION"});
    assert.throws(()=>gradeAnswers([{questionId:1,selectedOptionId:"Z"},...body.answers.slice(1)],questions),{code:"VALIDATION"});
});
test("rejeu identique et nouvelle tentative",()=>{
    const g=grades(),p=g.map(a=>({...a,contentId:9}));
    assert.equal(checkReplay([],g,9),false);assert.equal(checkReplay(p,g,9),true);
});
test("cle reutilisee pour un autre choix, contenu ou lot partiel",()=>{
    const g=grades(),p=g.map(a=>({...a,contentId:9}));
    assert.throws(()=>checkReplay([{...p[0],selectedOptionId:"A"},...p.slice(1)],g,9),{code:"CONFLICT"});
    assert.throws(()=>checkReplay(p,g,10),{code:"CONFLICT"});
    assert.throws(()=>checkReplay(p.slice(1),g,9),{code:"CONFLICT"});
});
