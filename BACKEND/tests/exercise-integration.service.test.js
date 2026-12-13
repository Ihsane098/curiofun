"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {buildExerciseInput,createExerciseGenerator}=require("../services/exercise-integration.service");
const {objectiveIdFor}=require("../data/objective-catalog");
const {generateExercises}=require("../services/exercise.service");
const ai=require("../services/ai.service");
function fixture(){
    const worldId="prairie-soleil",level="Explorer";
    const objectives=[["g1","Grammar"],["v1","Vocabulary"],["r1","Reading"],["g2","Grammar"],["v2","Vocabulary"],["s1","Speaking"]].map(([suffix,category])=>({
        id:objectiveIdFor(worldId,level,suffix),title:"Objective "+suffix,description:"Learn "+suffix,category,isRequired:category!=="Speaking",isMastered:false
    }));
    const context={worldId,level,cefr:"A1+",topic:"Animals and nature",schoolYear:5,helperLanguage:"fr",
        objectives:objectives.slice(0,3).map(({id,title,description,category})=>({id,title,description,category})),
        weakTopics:[objectives[0].id],masteredTopics:[]};
    const row={id:10,title:"Animal habits",level,worldId,contentType:"lesson"};
    const metadata={lessonContext:context,objectiveIds:[objectives[0].id],introduction:"Learn",explanation:"Present simple",
        vocabulary:[{en:"fox",translation:"renard"},{en:"bird",translation:"oiseau"}],
        examples:[{en:"Foxes run.",translation:"Les renards courent."},{en:"Birds fly.",translation:"Les oiseaux volent."}],summary:"Review",secret:"private"};
    const plan={worldId,level,objectives,context:{...context},difficultyPlan:Object.fromEntries(objectives.map(o=>[o.id,"easy"]))};
    return {row,metadata,plan};
}
test("instantane conserve, difficulte actuelle, champs prives exclus",()=>{
    const f=fixture(),input=buildExerciseInput(f);
    assert.deepEqual(input.context,f.metadata.lessonContext);
    assert.deepEqual(input.difficultyPlan,{[f.metadata.objectiveIds[0]]:"easy"});
    assert.equal(Object.hasOwn(input.lesson,"secret"),false);
    assert.equal(Object.hasOwn(input.lesson,"lessonContext"),false);
});
test("refus ancien cours, type incorrect, contexte obsolete",()=>{
    const f=fixture();
    assert.throws(()=>buildExerciseInput({...f,metadata:{...f.metadata,lessonContext:null}}),{code:"LESSON_CONTEXT_REQUIRED"});
    assert.throws(()=>buildExerciseInput({...f,row:{...f.row,contentType:"story"}}),{code:"VALIDATION"});
    f.plan.context.helperLanguage="es";
    assert.throws(()=>buildExerciseInput(f),{code:"CONTENT_SCOPE_MISMATCH"});
});
test("lecture puis appel IA puis demande evaluation au stockage",async()=>{
    const f=fixture(),input=buildExerciseInput(f),calls=[];
    const run=createExerciseGenerator({getExerciseInput:async()=>{calls.push("read");return input;},
        generateExercises:async(ctx,lesson,d)=>{calls.push("ai");assert.deepEqual(d,input.difficultyPlan);return {source:"ai"};},
        saveGeneratedContent:async(id,record)=>{calls.push("save");assert.equal(record.assessmentEligible,true);assert.equal(record.parentContentId,10);return {contentId:11};}});
    assert.deepEqual(await run(8,f.row.worldId,10),{contentId:11});assert.deepEqual(calls,["read","ai","save"]);
});
test("echec lecture : pas de Groq, verrou libere",async()=>{
    let calls=0;
    const run=createExerciseGenerator({getExerciseInput:async()=>{throw Object.assign(Error("missing"),{code:"NOT_FOUND"});},
        generateExercises:async()=>{calls++;},saveGeneratedContent:async()=>{}});
    await assert.rejects(run(8,"prairie-soleil",10),{code:"NOT_FOUND"});
    await assert.rejects(run(8,"prairie-soleil",10),{code:"NOT_FOUND"});assert.equal(calls,0);
});
test("prompt transmet le plan, rejet de la difficulte non conforme",async t=>{
    const input=buildExerciseInput(fixture());let mismatch=false;
    const mock=t.mock.method(ai,"generateAIResponse",async(system,user)=>{
        assert.deepEqual(JSON.parse(user).difficultyPlan,input.difficultyPlan);
        assert.match(system,/Follow difficultyPlan/);
        return {title:"Practice",level:input.context.level,worldId:input.context.worldId,questions:Array.from({length:5},(_,i)=>({
            id:"q"+i,objectiveId:input.lesson.objectiveIds[0],category:"Grammar",difficulty:mismatch?"Hard":"Easy",
            question:"Question "+i,options:[{id:"A",label:"One"},{id:"B",label:"Two"},{id:"C",label:"Three"}],
            correctOptionId:"B",explanation:"Rule"
        }))};
    });
    const out=await generateExercises(input.context,input.lesson,input.difficultyPlan);
    assert.equal(out.questions.length,5);assert.equal(out.questions[0].difficulty,"Easy");
    mismatch=true;await assert.rejects(generateExercises(input.context,input.lesson,input.difficultyPlan),{code:"AI_CONTENT_UNAVAILABLE"});
    // Une generation valide + deux tentatives invalides.
    assert.equal(mock.mock.callCount(),3);

    // Un plan invalide ne doit declencher aucun appel IA.
    await assert.rejects(generateExercises(input.context,input.lesson,{}),{code:"VALIDATION"});
    assert.equal(mock.mock.callCount(),3);
});
