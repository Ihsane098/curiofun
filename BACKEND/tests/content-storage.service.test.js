"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {normalizeGenerated,toPublicContent}=require("../services/content-storage.service");
const worldId="prairie-soleil",level="Explorer",g="prairie-soleil-explorer-g1-rev2",r="prairie-soleil-explorer-r1-rev2";
const plan={worldId,level,objectives:[{id:g,category:"Grammar"},{id:r,category:"Reading"}],difficultyPlan:{[g]:"hard",[r]:"medium"}};
const common={worldId,level,title:"Animals",source:"ai"};
const pair={en:"fox",translation:"renard"};
const lesson={...common,objectiveIds:[g],introduction:"Learn",explanation:"Use present simple",vocabulary:[pair,{en:"bird",translation:"oiseau"}],examples:[pair,pair],summary:"Review"};
const question=(i,objectiveId=g)=>({id:"q"+i,objectiveId,category:objectiveId===g?"Grammar":"Reading",question:"Question "+i,options:[{id:"A",label:"One"},{id:"B",label:"Two"},{id:"C",label:"Three"}],correctOptionId:"B",explanation:"Because",difficulty:"Hard"});
const exercise={...common,questions:Array.from({length:5},(_,i)=>question(i+1))};
const story={...common,emoji:"🦊",english:"A fox lives in a forest.",words:[pair,pair,pair],objectiveIds:[r],questions:[1,2,3].map(i=>question(i,r))};
const norm=(type,generated,parentObjectiveIds=null)=>normalizeGenerated({type,generated,plan,parentObjectiveIds});
test("cours : projection explicite et exclusion des champs inconnus",()=>{
    const x=norm("lesson",{...lesson,correctOptionId:"A",secret:"secret"});
    assert.equal(x.questions.length,0);assert.deepEqual(x.body.objectiveIds,[g]);
    assert.equal(Object.hasOwn(x.body,"secret"),false);assert.equal(Object.hasOwn(x.body,"correctOptionId"),false);
});
test("exercice : cinq questions et options SQL text",()=>{
    const x=norm("exercise",exercise,[g]);assert.equal(x.questions.length,5);
    assert.equal(x.questions[0].difficulty,"hard");assert.equal(x.questions[0].correctOptionId,"B");
    assert.deepEqual(x.questions[0].options[0],{id:"A",text:"One"});
    assert.deepEqual(x.body,{objectiveIds:[g]});
});
test("histoire : Reading et difficulte recommandee",()=>{
    const x=norm("story",story);assert.equal(x.questions.length,3);
    assert.equal(x.questions[0].difficulty,"medium");
    assert.throws(()=>norm("story",{...story,questions:[1,2,3].map(i=>question(i))}),{code:"OBJECTIVE_MISMATCH"});
});
test("refus monde et niveau different",()=>{
    assert.throws(()=>norm("lesson",{...lesson,level:"Starter"}),{code:"CONTENT_SCOPE_MISMATCH"});
    assert.throws(()=>norm("lesson",{...lesson,worldId:"cascade-cristal"}),{code:"CONTENT_SCOPE_MISMATCH"});
});
test("objectif inactif, hors cours ou categorie erronee",()=>{
    assert.throws(()=>norm("lesson",{...lesson,objectiveIds:[g.replace("-rev2","")]}),{code:"OBJECTIVE_MISMATCH"});
    assert.throws(()=>norm("exercise",exercise,[r]),{code:"OBJECTIVE_MISMATCH"});
    assert.throws(()=>norm("exercise",{...exercise,questions:exercise.questions.map(q=>({...q,category:"Reading"}))},[g]),{code:"OBJECTIVE_MISMATCH"});
});
test("refus correction invalide, choix identiques et questions dupliquees",()=>{
    const alter=patch=>({...exercise,questions:[{...exercise.questions[0],...patch},...exercise.questions.slice(1)]});
    assert.throws(()=>norm("exercise",alter({correctOptionId:"Z"}),[g]),{code:"INVALID_CONTENT"});
    assert.throws(()=>norm("exercise",alter({options:[{id:"A",label:"One"},{id:"B",label:" one "},{id:"C",label:"Three"}]}),[g]),{code:"INVALID_CONTENT"});
    assert.throws(()=>norm("exercise",alter({question:"Question 2!"}),[g]),{code:"INVALID_CONTENT"});
});
test("projection publique : IDs SQL et aucune correction",()=>{
    const x=norm("exercise",exercise,[g]);
    const p=toPublicContent({id:7,worldId,level,contentType:"exercise",parentContentId:1,title:x.title,content:JSON.stringify({...x.body,correctOptionId:"A"}),source:x.source},
        x.questions.map((q,i)=>({...q,id:20+i,options:JSON.stringify(q.options)})),new Set([g,r]));
    assert.equal(p.contentId,7);assert.equal(p.questions[0].id,20);
    assert.deepEqual(p.questions[0].options[0],{id:"A",label:"One"});
    assert.equal(Object.hasOwn(p,"correctOptionId"),false);
    assert.equal(p.questions.every(q=>!Object.hasOwn(q,"correctOptionId")&&!Object.hasOwn(q,"explanation")),true);
});
test("contenu historique inactif refuse pour reprise",()=>{
    assert.throws(()=>toPublicContent({id:7,worldId,level,contentType:"lesson",title:"Old",source:"ai",content:lesson},[],new Set([r])),{code:"OBJECTIVE_MISMATCH"});
});
