"use strict";
const {id,fail,transaction}=require("./helpers");
const {loadAdaptivePlan}=require("./adaptive.model");
const {requireV2}=require("../services/lesson-integration.service");
const {CATEGORIES,recentEvidence}=require("../services/explanation-integration.service");
// Lire aussi les bonnes reponses et les premieres tentatives formatives : l'aide
// est independante de l'eligibilite a la maitrise. Deduplication avant fenetre.
async function readEvidence(conn,childId,worldId,level,objectiveId){
    const [rows]=await conn.execute(
        `SELECT a.id AS attemptId,g.id AS questionId,g.question,g.options,
                a.is_correct AS isCorrect,a.selected_option_id AS selectedOptionId,g.correct_option_id AS correctOptionId
         FROM question_attempts a JOIN generated_questions g ON g.id=a.question_id AND g.child_id=a.child_id
         JOIN generated_contents c ON c.id=g.content_id AND c.child_id=g.child_id
         WHERE a.child_id=? AND g.world_id=? AND g.english_level=? AND g.objective_id=?
               AND c.content_type IN ('exercise','story') ORDER BY a.id`,[childId,worldId,level,objectiveId]);
    return recentEvidence(rows);
}
async function getExplanationInput(childId,worldId,objectiveId){
    id(childId,"childId");
    return transaction(async conn=>{
        const plan=await loadAdaptivePlan(conn,childId,worldId);
        requireV2(plan);
        const objective=plan.objectives.find(o=>o.id===objectiveId&&CATEGORIES.includes(o.category));
        if(!objective)fail("NOT_FOUND","Objectif introuvable");
        const evidence=await readEvidence(conn,childId,worldId,plan.level,objectiveId);
        if(!evidence.eligible)fail("NO_RECENT_ERRORS","Pas assez d'erreurs distinctes recentes");
        const {id,title,category,description}=objective;
        return {context:{worldId,level:plan.level,cefr:plan.cefr,helperLanguage:plan.context.helperLanguage,
            objective:{id,title,category,description},recentErrors:evidence.recentErrors},attemptIds:evidence.attemptIds};
    });
}
module.exports={readEvidence,getExplanationInput};
