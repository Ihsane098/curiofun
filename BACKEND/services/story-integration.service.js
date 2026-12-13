"use strict";
const {requireV2}=require("./lesson-integration.service");
const {validateStoryInput}=require("./story.service");
const {normalizeGenerated}=require("./content-storage.service");
function fail(code,message){throw Object.assign(new Error(message),{code});}
function buildStoryInput(plan){
    requireV2(plan);
    const reading=plan.objectives.filter(o=>o.category==="Reading"&&o.isRequired);
    if(reading.length!==1)fail("CATALOGUE_ALIGNMENT_REQUIRED","Objectif Reading indisponible");
    const {id,title,category,description}=reading[0];
    const difficulty=plan.difficultyPlan[id];
    if(!["easy","medium","hard"].includes(difficulty))fail("CATALOGUE_ALIGNMENT_REQUIRED","Difficulte indisponible");
    const context={...plan.context,objectives:[{id,title,category,description}],
        weakTopics:plan.context.weakTopics.filter(x=>x===id),masteredTopics:plan.context.masteredTopics.filter(x=>x===id)};
    validateStoryInput(context);
    return {context,difficulty};
}
function validateStorySnapshot(snapshot,plan,generated){
    const current=buildStoryInput(plan);
    const a=snapshot?.context,b=current.context;
    if(!a||a.worldId!==b.worldId||a.level!==b.level||a.helperLanguage!==b.helperLanguage||
        a.schoolYear!==b.schoolYear||a.topic!==b.topic||snapshot.difficulty!==current.difficulty||
        a.objectives?.length!==1||["id","title","category","description"].some(k=>a.objectives[0][k]!==b.objectives[0][k]))
        fail("CONTENT_SCOPE_MISMATCH","Contexte de lecture modifie depuis la generation");
    // Le stockage ne recoit que des questions du seul objectif Reading selectionne.
    const checked=normalizeGenerated({type:"story",generated,plan});
    if(checked.questions.some(q=>q.objectiveId!==b.objectives[0].id))
        fail("OBJECTIVE_MISMATCH","Histoire hors objectif Reading");
    return {objectiveId:b.objectives[0].id,recommendedDifficulty:current.difficulty};
}
function createStoryGenerator({getAdaptivePlan,generateStory,saveGeneratedContent}){
    const running=new Set();
    return async function generateForChild(childId,worldId){
        if(running.has(childId))fail("GENERATION_IN_PROGRESS","Une histoire est deja en cours de generation");
        running.add(childId);
        try{
            const plan=await getAdaptivePlan(childId,worldId);
            const input=buildStoryInput(plan);
            const generated=await generateStory(input.context,input.difficulty);
            validateStorySnapshot(input,plan,generated);
            return await saveGeneratedContent(childId,{worldId,level:plan.level,type:"story",
                generated,assessmentEligible:true,storySnapshot:input});
        }finally{running.delete(childId);}
    };
}
module.exports={buildStoryInput,validateStorySnapshot,createStoryGenerator};
