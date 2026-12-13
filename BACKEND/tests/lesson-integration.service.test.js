"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {buildLessonContext,validateLessonSnapshot,createLessonGenerator}=require("../services/lesson-integration.service");
const {objectiveIdFor}=require("../data/objective-catalog");
function fixture(){
    const worldId="prairie-soleil",level="Explorer";
    const objectives=[["g1","Grammar"],["v1","Vocabulary"],["r1","Reading"],["g2","Grammar"],["v2","Vocabulary"],["s1","Speaking"]].map(([suffix,category])=>({
        id:objectiveIdFor(worldId,level,suffix),title:"Objective "+suffix,description:"Learn "+suffix,category,isRequired:category!=="Speaking",isMastered:false
    }));
    const context={worldId,level,cefr:"A1+",topic:"Animals and nature",schoolYear:5,helperLanguage:"fr",
        objectives:objectives.map(({id,title,description,category})=>({id,title,description,category})),
        weakTopics:[objectives[0].id,objectives[5].id],masteredTopics:[]};
    return {worldId,level,objectives,context};
}
test("selection serveur des trois premiers objectifs obligatoires",()=>{
    const p=fixture(),c=buildLessonContext(p);
    assert.deepEqual(c.objectives.map(o=>o.id),p.objectives.slice(0,3).map(o=>o.id));
    assert.deepEqual(c.weakTopics,[p.objectives[0].id]);assert.equal(c.objectives.some(o=>o.category==="Speaking"),false);
});

test("un cours cible exactement un objectif ecrit du monde", () => {
    const p=fixture();
    const target=p.objectives.find(o=>o.category==="Grammar" && o.isRequired);
    const context=buildLessonContext(p,target.id);
    assert.deepEqual(context.objectives.map(o=>o.id),[target.id]);
    assert.ok(context.weakTopics.every(id=>id===target.id));
    assert.ok(context.masteredTopics.every(id=>id===target.id));
});
test("objectif inconnu ou oral ne peut pas etre genere comme cours ecrit", () => {
    const p=fixture();
    assert.throws(()=>buildLessonContext(p,"other-world-objective"),{code:"OBJECTIVE_MISMATCH"});
    const speaking=p.objectives.find(o=>o.category==="Speaking");
    assert.throws(()=>buildLessonContext(p,speaking.id),{code:"OBJECTIVE_NOT_LEARNABLE"});
});
test("la generation transmet l'objectif cible au contexte sauvegarde", async () => {
    const p=fixture();
    const target=p.objectives.find(o=>o.category==="Reading");
    let generatedContext;
    const run=createLessonGenerator({
        getAdaptivePlan:async()=>p,
        generateLesson:async ctx=>{generatedContext=ctx;return {objectiveIds:[target.id]};},
        saveGeneratedContent:async(_id,record)=>({objectiveIds:record.generated.objectiveIds,context:record.lessonContext})
    });
    const result=await run(8,p.worldId,target.id);
    assert.deepEqual(generatedContext.objectives.map(o=>o.id),[target.id]);
    assert.deepEqual(result.objectiveIds,[target.id]);
});
test("catalogue 005, mixte ou incomplet refuse",()=>{
    const p=fixture();p.objectives[0].id=p.objectives[0].id.replace("-rev2","");
    assert.throws(()=>buildLessonContext(p),{code:"CATALOGUE_ALIGNMENT_REQUIRED"});
    const p2=fixture();p2.objectives.pop();assert.throws(()=>buildLessonContext(p2),{code:"CATALOGUE_ALIGNMENT_REQUIRED"});
});
test("revision si les objectifs obligatoires sont maitrises",()=>{
    const p=fixture();p.objectives.forEach(o=>o.isMastered=true);
    p.context.weakTopics=[];p.context.masteredTopics=p.objectives.map(o=>o.id);
    assert.equal(buildLessonContext(p).masteredTopics.length,3);
});
test("instantane invalide si objectif ou langue change",()=>{
    const p=fixture(),c=buildLessonContext(p),g={objectiveIds:[p.objectives[0].id]};
    assert.deepEqual(validateLessonSnapshot(c,p,g),c);
    assert.throws(()=>validateLessonSnapshot(c,p,{objectiveIds:[p.objectives[4].id]}),{code:"OBJECTIVE_MISMATCH"});
    p.context.helperLanguage="ar";assert.throws(()=>validateLessonSnapshot(c,p,g),{code:"CONTENT_SCOPE_MISMATCH"});
});
test("ordre generation puis sauvegarde, contexte prive sans identite",async()=>{
    const p=fixture(),calls=[];
    const run=createLessonGenerator({
        async getAdaptivePlan(id,w){calls.push("plan");assert.equal(id,8);assert.equal(w,p.worldId);return p;},
        async generateLesson(ctx){calls.push("ai");assert.equal(Object.hasOwn(ctx,"childId"),false);return {objectiveIds:[ctx.objectives[0].id]};},
        async saveGeneratedContent(id,record){calls.push("save");assert.equal(id,8);assert.equal(record.lessonContext.objectives.length,3);return {contentId:10};}
    });
    assert.deepEqual(await run(8,p.worldId),{contentId:10});assert.deepEqual(calls,["plan","ai","save"]);
});
test("aucun appel IA si V2 absent, verrou libere en cas erreur",async()=>{
    const p=fixture();let calls=0;let invalid=true;
    const run=createLessonGenerator({getAdaptivePlan:async()=>invalid?{...p,objectives:[]}:p,
        generateLesson:async()=>{calls++;throw Error("offline");},saveGeneratedContent:async()=>{throw Error("unexpected save");}});
    await assert.rejects(run(8,p.worldId),{code:"CATALOGUE_ALIGNMENT_REQUIRED"});assert.equal(calls,0);
    invalid=false;await assert.rejects(run(8,p.worldId),/offline/);await assert.rejects(run(8,p.worldId),/offline/);assert.equal(calls,2);
});
test("une seule generation simultanee par enfant",async()=>{
    const p=fixture();let release;const hold=new Promise(r=>release=r);
    const run=createLessonGenerator({getAdaptivePlan:async()=>{await hold;return p;},
        generateLesson:async ctx=>({objectiveIds:[ctx.objectives[0].id]}),saveGeneratedContent:async()=>({contentId:1})});
    const first=run(8,p.worldId);
    try{await assert.rejects(run(8,p.worldId),{code:"GENERATION_IN_PROGRESS"});}
    finally{release();await first;}
});
