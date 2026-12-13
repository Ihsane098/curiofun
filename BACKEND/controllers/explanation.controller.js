"use strict";
const {getExplanationInput}=require("../models/explanation.model");
const {generateExplanation}=require("../services/explanation.service");
const {createExplanationHandler}=require("../services/explanation-integration.service");
const {WORLD_IDS}=require("../services/world.service");
const handler=createExplanationHandler({getExplanationInput,generateExplanation});
function child(req){const n=Number(req.user?.id);return Number.isInteger(n)&&n>0&&n<=4294967295?n:null;}
function sendError(res,e){
    const codes={VALIDATION:400,INVALID_INPUT:400,NOT_FOUND:404,PLACEMENT_REQUIRED:403,WORLD_LOCKED:403,
        NO_RECENT_ERRORS:409,CATALOGUE_ALIGNMENT_REQUIRED:409,GENERATION_IN_PROGRESS:409,CONTENT_SCOPE_MISMATCH:409,
        NO_EXPLANATION_FALLBACK:503,INVALID_AI_OUTPUT:502,PERSONAL_DATA_NOT_ALLOWED:422,INVALID_ERRORS:422};
    const code=codes[e.code]||500;
    if(code>=500)console.error("Explanation controller:",e.code||e.name);
    return res.status(code).json({code:codes[e.code]?e.code:"EXPLANATION_UNAVAILABLE",
        message:code>=500?"Explication temporairement indisponible":e.message});
}
async function explanation(req,res){
    const childId=child(req),b=req.body;
    if(!childId)return res.status(401).json({message:"Session enfant invalide"});
    if(!b||typeof b!=="object"||Array.isArray(b)||Object.keys(b).length!==2||
        !Object.hasOwn(b,"worldId")||!Object.hasOwn(b,"objectiveId")||!WORLD_IDS.includes(b.worldId)||
        typeof b.objectiveId!=="string"||!(/^[A-Za-z0-9_-]{1,64}$/).test(b.objectiveId))
        return res.status(400).json({message:"Monde ou objectif invalide"});
    try{return res.json(await handler.request(childId,b.worldId,b.objectiveId));}
    catch(e){return sendError(res,e);}
}
function checkExplanation(req,res){
    const childId=child(req),b=req.body;
    if(!childId)return res.status(401).json({message:"Session enfant invalide"});
    if(!b||typeof b!=="object"||Array.isArray(b)||Object.keys(b).length!==2||
        !Object.hasOwn(b,"explanationId")||!Object.hasOwn(b,"selectedOptionId")||
        typeof b.explanationId!=="string"||!(/^[a-f0-9-]{36}$/i).test(b.explanationId)||!["A","B","C"].includes(b.selectedOptionId))
        return res.status(400).json({message:"Reponse invalide"});
    try{return res.json(handler.check(childId,b.explanationId,b.selectedOptionId));}
    catch(e){return sendError(res,e);}
}
module.exports={explanation,checkExplanation};
