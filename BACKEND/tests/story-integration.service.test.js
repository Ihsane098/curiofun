"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {buildStoryInput,validateStorySnapshot,createStoryGenerator}=require("../services/story-integration.service");
const {objectiveIdFor}=require("../data/objective-catalog");
const {toPublicContent,normalizeGenerated}=require("../services/content-storage.service");
function fixture(){
    const worldId="prairie-soleil",level="Explorer";
    const objectives=[["g1","Grammar"],["v1","Vocabulary"],["r1","Reading"],["g2","Grammar"],["v2","Vocabulary"],["s1","Speaking"]].map(([suffix,category])=>({
        id:objectiveIdFor(worldId,level,suffix),title:"Objective "+suffix,description:"Learn "+suffix,category,isRequired:category!=="Speaking",isMastered:false
    }));
    const context={worldId,level,cefr:"A1+",topic:"Animals and nature",schoolYear:5,helperLanguage:"fr",
        objectives:objectives.map(({id,title,description,category})=>({id,title,description,category})),
        weakTopics:[objectives[0].id,objectives[2].id],masteredTopics:[]};
    const plan={worldId,level,objectives,context,difficultyPlan:Object.fromEntries(objectives.map(o=>[o.id,"easy"]))};
    const r=objectives[2].id;
    const generated={worldId,level,title:"A forest story",source:"ai",emoji:"🦊",
        english:"A little fox walks through the forest. It sees a bird in a tree. The bird sings and the fox listens. Then the fox goes home to rest with its family.",
        words:[{en:"fox",translation:"renard"},{en:"bird",translation:"oiseau"},{en:"tree",translation:"arbre"}],
        objectiveIds:[r],questions:[1,2,3].map(i=>({id:"q"+i,objectiveId:r,question:"Question "+i,options:[{id:"A",label:"One"},{id:"B",label:"Two"},{id:"C",label:"Three"}],correctOptionId:"B",explanation:"Read the story"}))};
    return {plan,generated,r};
}
test("seul Reading, difficultes filtrees et niveau inchange",()=>{
    const {plan,r}=fixture(),input=buildStoryInput(plan);
    assert.deepEqual(input.context.objectives.map(o=>o.id),[r]);
    assert.deepEqual(input.context.weakTopics,[r]);assert.equal(input.difficulty,"easy");
    assert.equal(input.context.level,"Explorer");
});
test("ancien catalogue refuse",()=>{
    const {plan}=fixture();plan.objectives[2].id=plan.objectives[2].id.replace("-rev2","");
    assert.throws(()=>buildStoryInput(plan),{code:"CATALOGUE_ALIGNMENT_REQUIRED"});
});
test("snapshot verifie, changement de difficulte refuse",()=>{
    const {plan,generated,r}=fixture(),input=buildStoryInput(plan);
    assert.deepEqual(validateStorySnapshot(input,plan,generated),{objectiveId:r,recommendedDifficulty:"easy"});
    plan.difficultyPlan[r]="hard";
    assert.throws(()=>validateStorySnapshot(input,plan,generated),{code:"CONTENT_SCOPE_MISMATCH"});
});
test("refus de question hors Reading",()=>{
    const {plan,generated}=fixture(),input=buildStoryInput(plan);
    generated.questions[0].objectiveId=plan.objectives[0].id;
    assert.throws(()=>validateStorySnapshot(input,plan,generated),{code:"OBJECTIVE_MISMATCH"});
});
test("projection publique retire toutes les corrections",()=>{
    const {plan,generated}=fixture();
    const clean=normalizeGenerated({type:"story",generated,plan});
    const output=toPublicContent({id:20,worldId:plan.worldId,level:plan.level,contentType:"story",title:clean.title,source:clean.source,content:{...clean.body,storyContext:{private:true}}},clean.questions.map((q,i)=>({...q,id:i+10})),new Set(plan.objectives.map(o=>o.id)));
    assert.equal(output.questions.length,3);
    assert.equal(output.questions.every(q=>!Object.hasOwn(q,"correctOptionId")&&!Object.hasOwn(q,"explanation")),true);
    assert.equal(Object.hasOwn(output,"storyContext"),false);
});
test("lecture plan, appel IA, demande evaluation au stockage",async()=>{
    const {plan,generated}=fixture(),calls=[];
    const run=createStoryGenerator({getAdaptivePlan:async()=>{calls.push("plan");return plan;},
        generateStory:async(ctx,d)=>{calls.push("ai");assert.equal(ctx.objectives.length,1);assert.equal(d,"easy");return generated;},
        saveGeneratedContent:async(id,record)=>{calls.push("save");assert.equal(id,8);assert.equal(record.assessmentEligible,true);return {contentId:20};}});
    assert.deepEqual(await run(8,plan.worldId),{contentId:20});assert.deepEqual(calls,["plan","ai","save"]);
});
test("monde verrouille : aucun appel IA et verrou libere",async()=>{
    let calls=0;
    const run=createStoryGenerator({getAdaptivePlan:async()=>{throw Object.assign(Error("locked"),{code:"WORLD_LOCKED"});},
        generateStory:async()=>{calls++;},saveGeneratedContent:async()=>{}});
    await assert.rejects(run(8,"cascade-cristal"),{code:"WORLD_LOCKED"});
    await assert.rejects(run(8,"cascade-cristal"),{code:"WORLD_LOCKED"});
    assert.equal(calls,0);
});
