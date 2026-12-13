"use strict";
const {id,fail,transaction}=require("./helpers");
const {loadAdaptivePlan}=require("./adaptive.model");
const {decideAssessment}=require("../services/assessment.service");
const {buildExerciseInput}=require("../services/exercise-integration.service");
const {validateStorySnapshot}=require("../services/story-integration.service");
const {validateLessonSnapshot}=require("../services/lesson-integration.service");
const {normalizeGenerated,toPublicContent,decode}=require("../services/content-storage.service");
const CONTENT_FIELDS="id, world_id AS worldId, english_level AS level, content_type AS contentType, parent_content_id AS parentContentId, title, content, source";
async function findOwned(conn,childId,contentId){
    const [[row]]=await conn.execute(
        "SELECT "+CONTENT_FIELDS+" FROM generated_contents WHERE id=? AND child_id=?",
        [id(contentId,"contentId"),childId]);
    if(!row)fail("NOT_FOUND","Contenu introuvable");
    return row;
}
function assertScope(row,plan){
    if(row.worldId!==plan.worldId||row.level!==plan.level)fail("CONTENT_SCOPE_MISMATCH","Contenu hors monde ou niveau actuel");
}
async function readPublic(conn,childId,row,plan){
    assertScope(row,plan);
    const [questions]=await conn.execute(
        `SELECT id,objective_id AS objectiveId,question,options,difficulty
         FROM generated_questions WHERE content_id=? AND child_id=? ORDER BY sort_order`,[row.id,childId]);
    return {...toPublicContent(row,questions,new Set(plan.objectives.map(o=>o.id))),
        assessmentEligible:decode(row.content)?.assessmentEligible===true};
}
// Appel interne seulement, apres generation et validation IA (hors transaction).
// Recontrole le niveau, le monde et les objectifs sous verrou enfant.
async function saveGeneratedContent(childId,{worldId,level,type,parentContentId=null,generated,assessmentEligible=false,lessonContext=null,exerciseDifficultyPlan=null,storySnapshot=null}){
    id(childId,"childId");
    if(typeof assessmentEligible!=="boolean" || (assessmentEligible && type==="lesson"))
        fail("VALIDATION","Eligibilite pedagogique invalide");
    if(!["lesson","exercise","story"].includes(type))fail("VALIDATION","Type de contenu invalide");
    if(lessonContext!==null&&type!=="lesson")fail("VALIDATION","Instantane reserve au cours");
    if(exerciseDifficultyPlan!==null&&type!=="exercise")fail("VALIDATION","Plan reserve aux exercices");
    if(storySnapshot!==null&&type!=="story")fail("VALIDATION","Instantane reserve aux histoires");
    if(type==="exercise")id(parentContentId,"parentContentId");
    else if(parentContentId!==null)fail("VALIDATION","Ce contenu ne peut pas avoir de cours parent");
    return transaction(async conn=>{
        const plan=await loadAdaptivePlan(conn,childId,worldId);
        if(level!==plan.level)fail("CONTENT_SCOPE_MISMATCH","Niveau modifie depuis la generation");
        let parentObjectiveIds=null;
        if(type==="exercise"){
            const parent=await findOwned(conn,childId,parentContentId);
            assertScope(parent,plan);
            if(parent.contentType!=="lesson")fail("VALIDATION","Le contenu parent doit etre un cours");
            const metadata=decode(parent.content);
            parentObjectiveIds=metadata.objectiveIds;
            if(exerciseDifficultyPlan!==null){
                const input=buildExerciseInput({row:parent,metadata,plan});
                if(Object.keys(exerciseDifficultyPlan).length!==parentObjectiveIds.length||parentObjectiveIds.some(id=>exerciseDifficultyPlan[id]!==input.difficultyPlan[id]))
                    fail("CONTENT_SCOPE_MISMATCH","Plan de difficulte modifie depuis la generation");
                if(generated.source==="ai"&&(!Array.isArray(generated.questions)||generated.questions.some(q=>String(q.difficulty).toLowerCase()!==exerciseDifficultyPlan[q.objectiveId])))
                    fail("INVALID_CONTENT","Difficulte generee hors plan");
            }
        }
        const clean=normalizeGenerated({type,generated,plan,parentObjectiveIds});
        const snapshot=lessonContext===null?null:validateLessonSnapshot(lessonContext,plan,generated);
        const storyContext=storySnapshot===null?null:validateStorySnapshot(storySnapshot,plan,generated);
        // La demande de l'adaptateur ne suffit pas : le contexte doit avoir ete
        // revalide dans cette transaction et le contenu doit respecter la politique.
        const admitted=decideAssessment({requested:assessmentEligible,type,clean,plan,
            validatedIntegration:type==="exercise"?exerciseDifficultyPlan!==null:type==="story"?storyContext!==null:false});
        const [saved]=await conn.execute(
            `INSERT INTO generated_contents(child_id,world_id,parent_content_id,english_level,content_type,title,content,source)
             VALUES (?,?,?,?,?,?,?,?)`,
            [childId,worldId,parentContentId,level,type,clean.title,JSON.stringify({...clean.body,assessmentEligible:admitted,...(snapshot?{lessonContext:snapshot}:{}),...(exerciseDifficultyPlan?{exerciseDifficultyPlan}:{}),...(storyContext?{storyContext}:{})}),clean.source]);
        for(const q of clean.questions){
            await conn.execute(
                `INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
                [saved.insertId,q.objectiveId,childId,worldId,level,q.question,JSON.stringify(q.options),q.correctOptionId,q.explanation,q.difficulty,q.sortOrder]);
        }
        const row=await findOwned(conn,childId,saved.insertId);
        return readPublic(conn,childId,row,plan);
    });
}
async function getContent(childId,contentId){
    id(childId,"childId");id(contentId,"contentId");
    return transaction(async conn=>{
        // Verrou enfant avant toute lecture de contenu.
        const [[child]]=await conn.execute("SELECT id FROM children WHERE id=? FOR UPDATE",[childId]);
        if(!child)fail("NOT_FOUND","Profil enfant introuvable");
        const row=await findOwned(conn,childId,contentId);
        const plan=await loadAdaptivePlan(conn,childId,row.worldId);
        return readPublic(conn,childId,row,plan);
    });
}
async function getExerciseInput(childId,worldId,lessonId){
    id(childId,"childId");id(lessonId,"lessonId");
    return transaction(async conn=>{
        const plan=await loadAdaptivePlan(conn,childId,worldId);
        const row=await findOwned(conn,childId,lessonId);
        assertScope(row,plan);
        return buildExerciseInput({row,metadata:decode(row.content),plan});
    });
}
module.exports={saveGeneratedContent,getContent,getExerciseInput};
