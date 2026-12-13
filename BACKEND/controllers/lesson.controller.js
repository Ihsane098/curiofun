"use strict";
const {getAdaptivePlan}=require("../models/adaptive.model");
const {saveGeneratedContent}=require("../models/content.model");
const {generateLesson}=require("../services/lesson.service");
const {createLessonGenerator}=require("../services/lesson-integration.service");
const {WORLD_IDS}=require("../services/world.service");
const generateForChild=createLessonGenerator({getAdaptivePlan,saveGeneratedContent,generateLesson});
async function lesson(req,res){
    const childId=Number(req.user?.id),body=req.body;
    if(!Number.isSafeInteger(childId)||childId<1||childId>4294967295)
        return res.status(401).json({message:"Session enfant invalide"});
    if(!body||typeof body!=="object"||Array.isArray(body)||
        !Object.hasOwn(body,"worldId")||!WORLD_IDS.includes(body.worldId)||
        Object.keys(body).some(key=>!["worldId","objectiveId"].includes(key))||
        (Object.hasOwn(body,"objectiveId")&&
            (typeof body.objectiveId!=="string"||!body.objectiveId.trim()||body.objectiveId.length>100)))
        return res.status(400).json({message:"Monde ou mission invalide"});
    try{return res.status(201).json(await generateForChild(childId,body.worldId,body.objectiveId??null));}
    catch(error){
        const codes={VALIDATION:400,NOT_FOUND:404,PLACEMENT_REQUIRED:403,WORLD_LOCKED:403,
            CATALOGUE_ALIGNMENT_REQUIRED:409,GENERATION_IN_PROGRESS:409,CONTENT_SCOPE_MISMATCH:409,
            OBJECTIVE_MISMATCH:409,OBJECTIVE_NOT_LEARNABLE:400,AI_CONTENT_UNAVAILABLE:503,INVALID_CONTENT:502};
        if(Object.hasOwn(codes,error.code))
            return res.status(codes[error.code]).json({code:error.code,message:error.message});
        console.error("Lesson controller:",error.code||error.name);
        return res.status(500).json({message:"Cours temporairement indisponible"});
    }
}
module.exports={lesson};
