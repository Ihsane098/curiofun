"use strict";
const {id,fail,transaction}=require("./helpers");
const {loadState}=require("./world.model");
const {requireWorld,calculateWorldMastery}=require("../services/world.service");
const {calculateObjectiveMastery}=require("../services/mastery.service");
const {isAssessmentEvidence}=require("../services/assessment.service");
const {readEvidence}=require("./explanation.model");
const {CATEGORIES}=require("../services/explanation-integration.service");
const {decode}=require("../services/content-storage.service");
const {awardActivityRewards}=require("../services/reward.service");
const {validateSubmission,gradeAnswers,checkReplay,summarize}=require("../services/submission.service");

async function submitAnswers(childId,body){
    id(childId,"childId");
    const submission=validateSubmission(body);
    return transaction(async conn=>{
        // loadState verrouille d'abord l'enfant et ses statistiques.
        const {state,objectives,level}=await loadState(conn,childId);
        const [[content]]=await conn.execute(
            `SELECT id,world_id AS worldId,english_level AS level,content_type AS type,content
             FROM generated_contents WHERE id=? AND child_id=?`,[submission.contentId,childId]);
        if(!content)fail("NOT_FOUND","Contenu introuvable");
        if(content.level!==level)fail("CONTENT_SCOPE_MISMATCH","Contenu hors niveau actuel");
        if(!["exercise","story"].includes(content.type))fail("VALIDATION","Ce contenu ne contient pas de quiz");
        requireWorld(state,content.worldId);
        const scoped=objectives.filter(o=>o.worldId===content.worldId);
        const active=new Map(scoped.map(o=>[o.id,o]));
        const [questions]=await conn.execute(
            `SELECT id,objective_id AS objectiveId,question,options,correct_option_id AS correctOptionId,explanation
             FROM generated_questions WHERE content_id=? AND child_id=? AND world_id=? AND english_level=? ORDER BY sort_order`,
            [content.id,childId,content.worldId,level]);
        const expectedCount=content.type==="exercise"?5:3;
        const meta=decode(content.content);
        if(questions.length!==expectedCount||!Array.isArray(meta?.objectiveIds)||
            questions.some(q=>!active.has(q.objectiveId)||!meta.objectiveIds.includes(q.objectiveId))||
            meta.objectiveIds.some(o=>!active.has(o)))
            fail("OBJECTIVE_MISMATCH","Contenu inactif ou incomplet");
        const graded=gradeAnswers(submission.answers,questions);
        // La cle est unique par enfant dans le contrat de cette API.
        const [previous]=await conn.execute(
            `SELECT a.question_id AS questionId,g.content_id AS contentId,
                    a.selected_option_id AS selectedOptionId,a.is_correct AS isCorrect
             FROM question_attempts a JOIN generated_questions g ON g.id=a.question_id AND g.child_id=a.child_id
             WHERE a.child_id=? AND a.attempt_key=?`,[childId,submission.attemptKey]);
        const replay=checkReplay(previous,graded,submission.contentId);
        if(!replay){
            for(const g of graded)await conn.execute(
                `INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct)
                 VALUES (?,?,?,?,?)`,[childId,g.questionId,submission.attemptKey,g.selectedOptionId,g.isCorrect?1:0]);
        }
        const touched=[...new Set(graded.map(g=>g.objectiveId))];
        const progress=[];
        if(!replay){
            for(const objectiveId of touched){
                const objective=active.get(objectiveId);
                const [history]=await conn.execute(
                    `SELECT a.id AS attemptId,g.id AS questionId,g.objective_id AS objectiveId,
                            g.question,a.is_correct AS isCorrect,c.content AS metadata,c.content_type AS type,c.source AS source
                     FROM question_attempts a
                     JOIN generated_questions g ON g.id=a.question_id AND g.child_id=a.child_id
                     JOIN generated_contents c ON c.id=g.content_id AND c.child_id=g.child_id
                     WHERE a.child_id=? AND g.objective_id=? AND g.world_id=? AND g.english_level=?
                     ORDER BY a.id`,[childId,objectiveId,content.worldId,level]);
                // Le flag est fixe a la creation par le backend, jamais par le navigateur ou l'IA.
                // Les anciennes lignes sans flag sont formatives, y compris leurs repetitions.
                const attempts=history.map(a=>({
                    attemptId:Number(a.attemptId),questionId:Number(a.questionId),objectiveId:a.objectiveId,
                    question:a.question,isCorrect:Number(a.isCorrect)===1,
                    eligible:isAssessmentEvidence({type:a.type,source:a.source,metadata:decode(a.metadata),category:objective.category,objectiveId})
                }));
                const m=calculateObjectiveMastery({objectiveId,category:objective.category,attempts});
                const learningAnswers = history.length;
                const practicedQuestions = new Set(history.map(a => Number(a.questionId))).size;
                await conn.execute(
                    `INSERT INTO child_objective_progress(child_id,objective_id,total_answers,correct_answers,incorrect_answers,mastery_percentage,is_mastered)
                     VALUES (?,?,?,?,?,?,?) AS new_progress
                     ON DUPLICATE KEY UPDATE total_answers=new_progress.total_answers,
                        correct_answers=new_progress.correct_answers,incorrect_answers=new_progress.incorrect_answers,
                        mastery_percentage=new_progress.mastery_percentage,is_mastered=new_progress.is_mastered`,
                    [childId,objectiveId,m.totalAnswers,m.correctAnswers,m.incorrectAnswers,m.masteryPercentage,m.isMastered?1:0]);
                Object.assign(objective,{
                    totalAnswers:m.totalAnswers,
                    correctAnswers:m.correctAnswers,
                    incorrectAnswers:m.incorrectAnswers,
                    mastery:m.masteryPercentage,
                    isMastered:m.isMastered,
                    learningAnswers,
                    practicedQuestions,
                    hasBeenPracticed:practicedQuestions > 0
                });
            }
            const wm=calculateWorldMastery(scoped);
            await conn.execute(
                `UPDATE child_world_progress SET mastery_percentage=?,
                   status=IF(status='unlocked','in_progress',status)
                 WHERE child_id=? AND world_id=? AND status IN ('unlocked','in_progress','completed')`,
                [wm.mastery,childId,content.worldId]);
        }
        for(const objectiveId of touched){
            const o=active.get(objectiveId);
            progress.push({objectiveId,totalAnswers:o.totalAnswers,correctAnswers:o.correctAnswers,
                incorrectAnswers:o.incorrectAnswers,mastery:o.mastery,isMastered:o.isMastered,
                learningAnswers:o.learningAnswers||0,practicedQuestions:o.practicedQuestions||0});
        }
        const helpSuggestions=[];
        for(const objectiveId of touched){
            const o=active.get(objectiveId);
            if(!CATEGORIES.includes(o.category)||!objectiveId.endsWith("-rev2"))continue;
            const evidence=await readEvidence(conn,childId,content.worldId,level,objectiveId);
            if(evidence.eligible)helpSuggestions.push({worldId:content.worldId,objectiveId,title:o.title,
                recentErrorCount:evidence.errorCount,recentQuestionCount:evidence.distinctQuestions});
        }
        const world=calculateWorldMastery(scoped);
        const scoreSummary=summarize(graded);
        // Une cle d'idempotence rejouee ne rapporte jamais de XP ou d'etoiles.
        const rewards=replay
            ? {xpEarned:0,starsEarned:0,badges:[],alreadyAwarded:true}
            : {...await awardActivityRewards(conn,childId,{correct:scoreSummary.correct,total:scoreSummary.total}),alreadyAwarded:false};
        return {contentId:submission.contentId,attemptKey:submission.attemptKey,replay,
            ...scoreSummary,assessmentEligible:meta.assessmentEligible===true,objectiveProgress:progress,helpSuggestions,rewards,
            world:{worldId:content.worldId,mastery:world.mastery,learningProgress:world.learningProgress,
                practicedObjectives:world.practicedObjectives,
                masteredObjectives:world.masteredObjectives,requiredObjectives:world.requiredObjectives,
                canComplete:requireWorld(state,content.worldId).status!=="completed"&&world.canComplete}};
    });
}
module.exports={submitAnswers};
