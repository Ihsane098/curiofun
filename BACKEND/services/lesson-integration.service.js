"use strict";
const {validateObjective,objectiveIdFor}=require("../data/objective-catalog");
const {validateContext}=require("./ai-content-validation.service");
function fail(code,message){throw Object.assign(new Error(message),{code});}
function requireV2(plan){
    // Exiger les six objectifs actifs du monde et du niveau, sans ancien ID.
    try{
        const expected=["v1","v2","g1","g2","r1","s1"].map(s=>objectiveIdFor(plan.worldId,plan.level,s));
        const objectives=plan.objectives;
        if(objectives.length!==6||new Set(objectives.map(o=>o.id)).size!==6||
            expected.some(id=>!objectives.some(o=>o.id===id)))throw Error("Catalogue incomplet");
        for(const o of objectives){
            validateObjective(o,plan.worldId,plan.level);
            if(o.isRequired!==(o.category!=="Speaking"))throw Error("Objectif obligatoire incoherent");
        }
    }catch{
        fail("CATALOGUE_ALIGNMENT_REQUIRED","Installer et verifier la migration 006 avant de generer un contenu");
    }
}
function buildLessonContext(plan){
    requireV2(plan);
    // Un cours travaille au plus trois objectifs ecrits du plan, pas une preuve orale.
    const ranked=plan.objectives.filter(o=>o.isRequired&&!o.isMastered);
    const selection=(ranked.length?ranked:plan.objectives.filter(o=>o.isRequired)).slice(0,3);
    const selected=new Set(selection.map(o=>o.id));
    return validateContext({...plan.context,
        objectives:selection.map(({id,title,category,description})=>({id,title,category,description})),
        weakTopics:plan.context.weakTopics.filter(id=>selected.has(id)),
        masteredTopics:plan.context.masteredTopics.filter(id=>selected.has(id))
    });
}
function validateLessonSnapshot(snapshot,plan,generated){
    requireV2(plan);
    const context=validateContext(snapshot);
    if(context.worldId!==plan.worldId||context.level!==plan.level||
        context.helperLanguage!==plan.context.helperLanguage||context.schoolYear!==plan.context.schoolYear)
        fail("CONTENT_SCOPE_MISMATCH","Contexte pedagogique modifie depuis la generation");
    const active=new Map(plan.objectives.map(o=>[o.id,o]));
    if(context.objectives.length>3||context.objectives.some(o=>{
        const a=active.get(o.id);
        return !a||!a.isRequired||a.title!==o.title||a.category!==o.category||
            a.description!==o.description;
    }))fail("CONTENT_SCOPE_MISMATCH","Objectifs modifies depuis la generation");
    if(!Array.isArray(generated.objectiveIds)||generated.objectiveIds.some(id=>!context.objectives.some(o=>o.id===id)))
        fail("OBJECTIVE_MISMATCH","Cours hors objectifs selectionnes");
    return context;
}
// Injection des dependances pour les tests sans Groq/MySQL.
function createLessonGenerator({getAdaptivePlan,generateLesson,saveGeneratedContent}){
    const running=new Set();
    return async function generateForChild(childId,worldId){
        if(running.has(childId))fail("GENERATION_IN_PROGRESS","Une generation est deja en cours");
        running.add(childId);
        try{
            const plan=await getAdaptivePlan(childId,worldId);
            const context=buildLessonContext(plan);
            // Aucun verrou SQL durant l'appel distant.
            const generated=await generateLesson(context);
            validateLessonSnapshot(context,plan,generated);
            return await saveGeneratedContent(childId,{worldId,level:plan.level,type:"lesson",
                generated,lessonContext:context});
        }finally{running.delete(childId);}
    };
}
module.exports={requireV2,buildLessonContext,validateLessonSnapshot,createLessonGenerator};
