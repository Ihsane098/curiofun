"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const questions=require("../data/level-test.questions");
const {calculateSkillResults,validateSkillResults}=require("../services/placement-skills.service");
const answers=()=>questions.map(q=>({questionId:q.id,category:q.category,studentAnswer:q.correctAnswer}));
const perfect={Vocabulary:{correct:4,total:4},Grammar:{correct:4,total:4},Reading:{correct:3,total:3}};
test("11 bonnes reponses : totaux reels 4,4,3",()=>assert.deepEqual(calculateSkillResults(answers()),perfect));
test("reponses mixtes et faux indicateur isCorrect",()=>{
    const a=answers();
    a[0].studentAnswer="Cat";a[0].isCorrect=true;
    a[4].studentAnswer="is";a[9].studentAnswer="On foot";
    assert.deepEqual(calculateSkillResults(a),{Vocabulary:{correct:3,total:4},Grammar:{correct:3,total:4},Reading:{correct:2,total:3}});
});
test("zero bonne reponse",()=>{
    const a=questions.map(q=>({questionId:q.id,category:q.category,studentAnswer:q.options.find(o=>o!==q.correctAnswer)}));
    assert.deepEqual(calculateSkillResults(a),{Vocabulary:{correct:0,total:4},Grammar:{correct:0,total:4},Reading:{correct:0,total:3}});
});
test("refus des questions dupliquees, manquantes ou categorie inventee",()=>{
    const a=answers();a[1]=a[0];
    assert.throws(()=>calculateSkillResults(a),{code:"VALIDATION"});
    assert.throws(()=>calculateSkillResults(answers().slice(1)),{code:"VALIDATION"});
    const b=answers();b[0].category="Speaking";
    assert.throws(()=>calculateSkillResults(b),{code:"VALIDATION"});
});
test("validation des totaux avant ecriture SQL",()=>{
    assert.deepEqual(validateSkillResults(perfect,11,11),perfect);
    assert.throws(()=>validateSkillResults(perfect,10,11),{code:"VALIDATION"});
    assert.throws(()=>validateSkillResults(perfect,11,12),{code:"VALIDATION"});
    assert.throws(()=>validateSkillResults({...perfect,Speaking:{correct:0,total:0}},11,11),{code:"VALIDATION"});
    assert.throws(()=>validateSkillResults({...perfect,Vocabulary:{correct:5,total:4}},12,11),{code:"VALIDATION"});
    assert.throws(()=>validateSkillResults(null,11,11),{code:"VALIDATION"});
});
