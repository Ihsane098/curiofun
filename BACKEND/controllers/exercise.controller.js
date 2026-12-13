"use strict";
const {getExerciseInput,saveGeneratedContent}=require("../models/content.model");
const {generateExercises}=require("../services/exercise.service");
const {createExerciseGenerator}=require("../services/exercise-integration.service");
const {WORLD_IDS}=require("../services/world.service");
const run=createExerciseGenerator({getExerciseInput,generateExercises,saveGeneratedContent});
async function exercises(req,res){
    const childId=Number(req.user?.id),body=req.body;
    if(!Number.isSafeInteger(childId)||childId<1||childId>4294967295)return res.status(401).json({message:"Session enfant invalide"});
    if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==2||
        !Object.hasOwn(body,"worldId")||!Object.hasOwn(body,"lessonId")||!WORLD_IDS.includes(body.worldId)||
        !Number.isInteger(body.lessonId)||body.lessonId<1||body.lessonId>4294967295)
        return res.status(400).json({message:"Monde ou cours invalide"});
    try{return res.status(201).json(await run(childId,body.worldId,body.lessonId));}
    catch(error){
        const codes={VALIDATION:400,NOT_FOUND:404,PLACEMENT_REQUIRED:403,WORLD_LOCKED:403,
            CATALOGUE_ALIGNMENT_REQUIRED:409,GENERATION_IN_PROGRESS:409,CONTENT_SCOPE_MISMATCH:409,
            OBJECTIVE_MISMATCH:409,LESSON_CONTEXT_REQUIRED:409,AI_CONTENT_UNAVAILABLE:503,INVALID_CONTENT:502};
        if(Object.hasOwn(codes,error.code))return res.status(codes[error.code]).json({code:error.code,message:error.message});
        console.error("Exercise controller:",error.code||error.name);
        return res.status(500).json({message:"Exercices temporairement indisponibles"});
    }
}
module.exports={exercises};
