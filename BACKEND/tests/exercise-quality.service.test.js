"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {COMPARATIVE_ID,validateExerciseQuality,balanceOptions}=require("../services/exercise-quality.service");
const {comparativeLesson,comparativeExercises}=require("../data/fallback-comparatives");
const {validateContext,validateLesson,validateExercises}=require("../services/ai-content-validation.service");
const {generateExercises}=require("../services/exercise.service");
const {createExerciseGenerator}=require("../services/exercise-integration.service");
const ai=require("../services/ai.service");
const ctx=validateContext({level:"Adventurer",worldId:"prairie-soleil",helperLanguage:"fr",
  objectives:[{id:COMPARATIVE_ID,title:"Comparer deux animaux",category:"Grammar"}],weakTopics:[COMPARATIVE_ID]});
const lesson=validateLesson(comparativeLesson(ctx),ctx);
const raw=()=>comparativeExercises(ctx,lesson);
test("Comparatifs : secours valide, cible et format corrects",()=>{
  assert.equal(raw().formativeOnly,true);
  assert.equal(validateExerciseQuality(validateExercises(raw(),ctx,lesson)).questions.length,5);
  assert.equal(comparativeExercises({...ctx,helperLanguage:"en"},lesson),null);
  assert.equal(comparativeExercises(ctx,{...lesson,objectiveIds:[COMPARATIVE_ID,"another"]}),null);
});
test("Comparatifs : rejet du distracteur ambigu, de l'adjectif manquant et de la mauvaise correction",()=>{
  for(const mutate of [
    q=>{q.options[0].label="faster";},
    q=>{q.question="A whale is ___ than a dolphin.";},
    q=>{q.correctOptionId="A";}
  ]){
    const data=raw();mutate(data.questions[0]);
    assert.throws(()=>validateExerciseQuality(data),{code:"AI_INVALID_RESPONSE"});
  }
});
test("Question qui revele une phrase correcte rejetee",()=>{
  const data=raw();const q=data.questions[0];
  q.objectiveId="other";q.question="Choose: A whale is bigger than a dolphin.";
  q.options[1].label="A whale is bigger than a dolphin.";
  assert.throws(()=>validateExerciseQuality(data),{code:"AI_INVALID_RESPONSE"});
});
test("Positions equilibrees sans modifier les identifiants ni les corrections",()=>{
  const input=raw(),output=balanceOptions(input,()=>0);
  const positions=output.questions.map(q=>q.options.findIndex(o=>o.id===q.correctOptionId));
  assert.equal(new Set(positions).size,3);
  for(let i=0;i<5;i++){
    const before=input.questions[i],after=output.questions[i];
    assert.equal(before.correctOptionId,after.correctOptionId);
    assert.deepEqual([...after.options].sort((a,b)=>a.id.localeCompare(b.id)),before.options);
  }
});
test("Panne Groq : exercices comparatifs de secours, sans preuve de maitrise",async t=>{
  t.mock.method(ai,"generateAIResponse",async()=>{throw new Error("offline");});
  const result=await generateExercises(ctx,lesson,{[COMPARATIVE_ID]:"hard"});
  assert.equal(result.source,"fallback");assert.equal(result.formativeOnly,true);
  const run=createExerciseGenerator({getExerciseInput:async()=>({context:ctx,lesson,difficultyPlan:{[COMPARATIVE_ID]:"hard"}}),
    generateExercises:async()=>result,saveGeneratedContent:async(_,record)=>{assert.equal(record.assessmentEligible,false);return {contentId:1};}});
  assert.deepEqual(await run(1,ctx.worldId,1),{contentId:1});
});
