"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {aiAssessmentEnabled,decideAssessment,isAssessmentEvidence}=require("../services/assessment.service");
const {calculateObjectiveMastery}=require("../services/mastery.service");
const {calculateWorldMastery,completionDecision}=require("../services/world.service");
const id="prairie-soleil-explorer-g1-rev2",reading="prairie-soleil-explorer-r1-rev2";
function fixture(type="exercise",source="ai",category="Grammar",objectiveId=id){
    return {requested:true,type,validatedIntegration:true,allowAI:true,
        clean:{source,questions:Array.from({length:type==="story"?3:5},()=>({objectiveId}))},
        plan:{objectives:[{id:objectiveId,category,isRequired:true}]}};
}
test("activation explicite, desactivation par defaut",()=>{
    assert.equal(aiAssessmentEnabled({}),false);
    assert.equal(aiAssessmentEnabled({AI_ASSESSMENT_ENABLED:"true"}),true);
    for(const v of ["1","TRUE","false",true])assert.equal(aiAssessmentEnabled({AI_ASSESSMENT_ENABLED:v}),false);
});
test("IA conditionnee a opt-in; secours editorial admissible",()=>{
    assert.equal(decideAssessment(fixture()),true);
    assert.equal(decideAssessment({...fixture(),allowAI:false}),false);
    assert.equal(decideAssessment({...fixture("exercise","fallback"),allowAI:false}),true);
    assert.equal(decideAssessment(fixture("exercise","unknown")),false);
});
test("pas de preuve sans demande interne et contexte revalide",()=>{
    assert.equal(decideAssessment({...fixture(),requested:false}),false);
    assert.equal(decideAssessment({...fixture(),validatedIntegration:false}),false);
    assert.equal(decideAssessment({...fixture(),type:"lesson"}),false);
    assert.equal(decideAssessment({...fixture(),type:"explanation"}),false);
});
test("objectif actif rev2, obligatoire, questions completes",()=>{
    const f=fixture();f.clean.questions[0].objectiveId="unknown";
    assert.equal(decideAssessment(f),false);
    const g=fixture();g.plan.objectives[0].isRequired=false;
    assert.equal(decideAssessment(g),false);
    assert.equal(decideAssessment(fixture("exercise","ai","Grammar","old")),false);
    const h=fixture();h.clean.questions.pop();assert.equal(decideAssessment(h),false);
});
test("Reading seulement pour une histoire; jamais de preuve Speaking QCM",()=>{
    assert.equal(decideAssessment(fixture("story","ai","Reading",reading)),true);
    assert.equal(decideAssessment(fixture("story","ai","Grammar",id)),false);
    assert.equal(decideAssessment(fixture("exercise","ai","Speaking","s-rev2")),false);
});
test("flag historique exact et objectif annonce obligatoires",()=>{
    const a={type:"exercise",source:"ai",metadata:{assessmentEligible:true,objectiveIds:[id]},category:"Grammar",objectiveId:id};
    assert.equal(isAssessmentEvidence(a),true);
    assert.equal(isAssessmentEvidence({...a,metadata:{objectiveIds:[id]}}),false);
    assert.equal(isAssessmentEvidence({...a,metadata:{assessmentEligible:1,objectiveIds:[id]}}),false);
    assert.equal(isAssessmentEvidence({...a,metadata:{assessmentEligible:true,objectiveIds:[]}}),false);
    assert.equal(isAssessmentEvidence({...a,source:"unknown"}),false);
    assert.equal(isAssessmentEvidence({...a,category:"Speaking"}),false);
    assert.equal(isAssessmentEvidence({...a,type:"story"}),false);
});
test("admission puis calcul de maitrise : quatre sur cinq et perte ulterieure",()=>{
    const metadata={assessmentEligible:decideAssessment(fixture()),objectiveIds:[id]};
    const eligible=isAssessmentEvidence({type:"exercise",source:"ai",metadata,category:"Grammar",objectiveId:id});
    const rows=[true,true,false,true,true].map((isCorrect,i)=>({attemptId:i+1,questionId:i+1,objectiveId:id,question:"Question "+i,isCorrect,eligible}));
    const calc=attempts=>calculateObjectiveMastery({objectiveId:id,category:"Grammar",attempts});
    assert.equal(calc(rows.slice(0,4)).isMastered,false);
    assert.equal(calc(rows).isMastered,true);assert.equal(calc(rows).masteryPercentage,80);
    assert.equal(calc([...rows,{...rows[0],attemptId:6,isCorrect:false}]).isMastered,true);
    assert.equal(calc([...rows,{...rows[0],attemptId:6,questionId:6,question:"New question",isCorrect:false}]).isMastered,false);
});
test("quatre objectifs sur cinq et monde complete reste complete",()=>{
    const objectives=[true,true,true,true,false].map(isMastered=>({isRequired:true,isMastered}));
    objectives.push({isRequired:false,isMastered:false});
    const w=calculateWorldMastery(objectives);
    assert.equal(w.mastery,80);assert.equal(w.canComplete,true);
    objectives[0].isMastered=false;assert.equal(calculateWorldMastery(objectives).canComplete,false);
    const decision=completionDecision({worlds:[{id:"prairie-soleil",status:"completed",canComplete:false}]},"prairie-soleil");
    assert.equal(decision.alreadyCompleted,true);
});
