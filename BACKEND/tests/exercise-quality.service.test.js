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

test("Comparatifs : ne jamais accepter une autre forme comparative comme distracteur",()=>{
  for(const [base,comparative,superlative,alternative] of [
    ["big","bigger","biggest","more big"],
    ["quiet","quieter","quietest","more quiet"],
    ["fast","faster","fastest","more fast"],
    ["friendly","friendlier","friendliest","more friendly"]
  ]){
    const data=raw(),q=data.questions[0];
    q.question="Animal A is ___ than animal B. ("+base+")";
    q.options=[{id:"A",label:alternative},{id:"B",label:comparative},{id:"C",label:superlative}];
    q.correctOptionId="B";
    assert.throws(()=>validateExerciseQuality(data),{code:"AI_INVALID_RESPONSE"});
  }
});
test("Comparatifs : accepte les distracteurs base et superlatif, y compris more dangerous",()=>{
  const data=raw();
  assert.doesNotThrow(()=>validateExerciseQuality(data));
  const q=data.questions[0];
  q.question="The lion is ___ than the rabbit. (dangerous)";
  q.options=[{id:"A",label:"dangerous"},{id:"B",label:"more dangerous"},{id:"C",label:"most dangerous"}];
  q.correctOptionId="B";
  assert.doesNotThrow(()=>validateExerciseQuality(data));
});

test("Comparatifs : refus du fait animal errone et correction editoriale des explications",()=>{
  const {trustedComparativeContent}=require("../data/comparative-content");
  const data=raw();
  data.questions[0].question="A tiger is ___ than a cheetah. (fast)";
  assert.throws(()=>trustedComparativeContent(data,"fr"),{code:"AI_INVALID_RESPONSE"});
  const valid=raw();
  valid.questions[4].explanation="Pour les adjectifs courts, on écrit more.";
  for(const language of ["fr","en","ar","es"]){
    const corrected=trustedComparativeContent(valid,language);
    assert.match(corrected.questions[4].explanation,/more dangerous than/);
    assert.notEqual(corrected.questions[4].explanation,valid.questions[4].explanation);
    assert.deepEqual(corrected.questions[4].options,valid.questions[4].options);
  }
  assert.match(trustedComparativeContent(valid,"fr").questions[0].explanation,/Double/);
});
test("Comparatifs : generation IA conserve la source et utilise les explications editoriales",async t=>{
  const data=raw();
  data.questions[4].explanation="Pour les adjectifs courts, on écrit more.";
  t.mock.method(ai,"generateAIResponse",async()=>data);
  const result=await generateExercises(ctx,lesson,{[COMPARATIVE_ID]:"medium"});
  assert.equal(result.source,"ai");
  assert.match(result.questions[4].explanation,/Avec dangerous, utilise more/);
});
