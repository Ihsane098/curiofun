"use strict";
const {validateLessonSnapshot}=require("./lesson-integration.service");
const {validateLesson}=require("./ai-content-validation.service");
function fail(code,message){throw Object.assign(new Error(message),{code});}
function buildExerciseInput({row,metadata,plan}){
    if(row.contentType!=="lesson")fail("VALIDATION","Le contenu doit etre un cours");
    if(!metadata?.lessonContext)fail("LESSON_CONTEXT_REQUIRED","Generer un nouveau cours compatible");
    const candidate={title:row.title,level:row.level,worldId:row.worldId,objectiveIds:metadata.objectiveIds,
        introduction:metadata.introduction,explanation:metadata.explanation,vocabulary:metadata.vocabulary,
        examples:metadata.examples,summary:metadata.summary};
    const context=validateLessonSnapshot(metadata.lessonContext,plan,candidate);
    const lesson=validateLesson(candidate,context,"VALIDATION");
    const difficultyPlan=Object.fromEntries(lesson.objectiveIds.map(id=>[id,plan.difficultyPlan[id]]));
    if(Object.values(difficultyPlan).some(d=>!["easy","medium","hard"].includes(d)))
        fail("CATALOGUE_ALIGNMENT_REQUIRED","Difficulte indisponible");
    return {context,lesson,difficultyPlan};
}
function createExerciseGenerator({getExerciseInput,generateExercises,saveGeneratedContent}){
    const running=new Set();
    return async function generateForChild(childId,worldId,lessonId){
        if(running.has(childId))fail("GENERATION_IN_PROGRESS","Une generation d'exercices est deja en cours");
        running.add(childId);
        try{
            const {context,lesson,difficultyPlan}=await getExerciseInput(childId,worldId,lessonId);
            const generated=await generateExercises(context,lesson,difficultyPlan);
            return await saveGeneratedContent(childId,{worldId,level:context.level,type:"exercise",
                parentContentId:lessonId,generated,assessmentEligible:generated.formativeOnly!==true,exerciseDifficultyPlan:difficultyPlan});
        }finally{running.delete(childId);}
    };
}
module.exports={buildExerciseInput,createExerciseGenerator};
