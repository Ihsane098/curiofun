"use strict";
const WRITTEN=new Set(["Vocabulary","Grammar","Reading"]);
// Opt-in explicite pour le prototype. Une valeur absente ou mal orthographiee
// n'autorise jamais un contenu IA a contribuer a la maitrise.
function aiAssessmentEnabled(env=process.env){return env.AI_ASSESSMENT_ENABLED==="true";}
function allowedCategory(type,category){
    return type==="story"?category==="Reading":type==="exercise"&&WRITTEN.has(category);
}
// Appel interne APRES normalizeGenerated et revalidation du contexte sous verrou.
// requested n'est pas le flag final : seul ce service decide de son admission.
function decideAssessment({requested,type,clean,plan,validatedIntegration,allowAI=aiAssessmentEnabled()}={}){
    if(requested!==true||validatedIntegration!==true||!["exercise","story"].includes(type))return false;
    if(!clean||!Array.isArray(clean.questions)||clean.questions.length!==(type==="exercise"?5:3))return false;
    if(clean.source!=="fallback"&&(clean.source!=="ai"||allowAI!==true))return false;
    const active=new Map((plan?.objectives??[]).map(o=>[o.id,o]));
    return clean.questions.every(q=>{
        const o=active.get(q.objectiveId);
        return !!o&&o.id.endsWith("-rev2")&&o.isRequired===true&&allowedCategory(type,o.category);
    });
}
// Le flag persiste est immuable pour les tentatives historiques. Changer la
// configuration ne requalifie ni ne supprime les preuves des contenus anterieurs.
function isAssessmentEvidence({type,source,metadata,category,objectiveId}={}){
    return ["ai","fallback"].includes(source)&&metadata?.assessmentEligible===true&&
        typeof objectiveId==="string"&&objectiveId.endsWith("-rev2")&&
        Array.isArray(metadata.objectiveIds)&&metadata.objectiveIds.includes(objectiveId)&&allowedCategory(type,category);
}
module.exports={aiAssessmentEnabled,decideAssessment,isAssessmentEvidence};
