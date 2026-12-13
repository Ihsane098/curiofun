"use strict";
const {id,fail,transaction,requireOwner}=require("./helpers");
const {buildDashboard}=require("../services/parent-dashboard.service");
const {decode}=require("../services/content-storage.service");
async function getParentDashboard(parentId,childId){
    id(parentId,"parentId");id(childId,"childId");
    return transaction(async conn=>{
        // Verifier le proprietaire AVANT toute lecture des resultats.
        // Verrou commun aux ecritures pedagogiques, aucune mutation SQL ici.
        await requireOwner(conn,childId,parentId,true);
        const [[child]]=await conn.execute(
            `SELECT id,nickname,school_year AS schoolYear,avatar,pet,helper_language AS helperLanguage,
                    profile_completed AS profileCompleted FROM children WHERE id=? AND parent_id=?`,[childId,parentId]);
        const [[stats]]=await conn.execute(
            `SELECT english_level AS englishLevel,lumi_level AS lumiLevel,stars,xp,gems,streak
             FROM child_stats WHERE child_id=?`,[childId]);
        if(!child||!stats)fail("NOT_FOUND","Profil enfant introuvable");
        const [[clock]]=await conn.execute("SELECT DATE_FORMAT(CURRENT_DATE(),'%Y-%m-%d') AS today");
        const [worlds]=await conn.execute(
            `SELECT w.id,w.title,w.sort_order AS sortOrder,p.status
             FROM worlds w LEFT JOIN child_world_progress p ON p.world_id=w.id AND p.child_id=?
             WHERE w.active=TRUE ORDER BY w.sort_order,w.id`,[childId]);
        const [[report]]=await conn.execute(
            `SELECT english_level AS level,cefr,score,max_score AS maxScore,skill_results AS skillResults,created_at AS createdAt
             FROM level_test_results WHERE child_id=? ORDER BY id DESC LIMIT 1`,[childId]);
        const placement=report?{...report,skillResults:decode(report.skillResults??null)}:null;
        const [rewards]=await conn.execute(
            `SELECT r.id,r.title,r.kind,cr.awarded_at AS awardedAt FROM child_rewards cr
             JOIN rewards r ON r.id=cr.reward_id WHERE cr.child_id=? ORDER BY cr.awarded_at DESC,r.id`,[childId]);
        const [[last]]=await conn.execute("SELECT MAX(answered_at) AS lastActivityAt FROM question_attempts WHERE child_id=?",[childId]);
        let objectives=[],history=[];
        if(stats.englishLevel!==null){
            const [raw]=await conn.execute(
                `SELECT o.id,o.world_id AS worldId,o.title,o.category,o.is_required AS isRequired,
                        COALESCE(p.total_answers,0) AS totalAnswers,COALESCE(p.correct_answers,0) AS correctAnswers,
                        COALESCE(p.incorrect_answers,0) AS incorrectAnswers,COALESCE(p.is_mastered,0) AS isMastered,
                        COALESCE(p.mastery_percentage,0) AS mastery
                 FROM world_objectives o JOIN worlds w ON w.id=o.world_id AND w.active=TRUE
                 LEFT JOIN child_objective_progress p ON p.objective_id=o.id AND p.child_id=?
                 WHERE o.active=TRUE AND o.english_level=? ORDER BY w.sort_order,o.id`,[childId,stats.englishLevel]);
            objectives=raw.map(o=>({...o,isRequired:Number(o.isRequired)===1,isMastered:Number(o.isMastered)===1,
                totalAnswers:Number(o.totalAnswers),correctAnswers:Number(o.correctAnswers),incorrectAnswers:Number(o.incorrectAnswers),mastery:Number(o.mastery)}));
            // Lire tout l'historique pertinent : un doublon plus ancien que sept jours
            // ne doit pas etre comptabilise comme une nouvelle evaluation cette semaine.
            const [rows]=await conn.execute(
                `SELECT a.id AS attemptId,g.id AS questionId,g.objective_id AS objectiveId,g.question,
                        a.is_correct AS isCorrect,DATE_FORMAT(a.answered_at,'%Y-%m-%d') AS date,
                        c.content_type AS type,c.source,c.content AS metadata
                 FROM question_attempts a JOIN generated_questions g ON g.id=a.question_id AND g.child_id=a.child_id
                 JOIN generated_contents c ON c.id=g.content_id AND c.child_id=g.child_id
                 JOIN world_objectives o ON o.id=g.objective_id AND o.active=TRUE
                 JOIN worlds w ON w.id=g.world_id AND w.active=TRUE
                 WHERE a.child_id=? AND g.english_level=? ORDER BY a.id`,[childId,stats.englishLevel]);
            history=rows.map(r=>({...r,metadata:decode(r.metadata)}));
        }
        return buildDashboard({child,stats,placement,worlds,objectives,history,rewards,today:clock.today,lastActivityAt:last.lastActivityAt});
    });
}
module.exports={getParentDashboard};
