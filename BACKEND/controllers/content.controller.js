"use strict";
const {getContent}=require("../models/content.model");
async function readContent(req,res){
    const childId=Number(req.user?.id),contentId=Number(req.params.contentId);
    if(!Number.isSafeInteger(childId)||childId<1||childId>4294967295)return res.status(401).json({message:"Session enfant invalide"});
    if(!/^[1-9][0-9]*$/.test(req.params.contentId)||!Number.isSafeInteger(contentId)||contentId>4294967295)
        return res.status(400).json({message:"Identifiant de contenu invalide"});
    try{return res.status(200).json(await getContent(childId,contentId));}
    catch(error){
        const codes={VALIDATION:400,NOT_FOUND:404,PLACEMENT_REQUIRED:403,WORLD_LOCKED:403,CONTENT_SCOPE_MISMATCH:409,OBJECTIVE_MISMATCH:409};
        if(Object.hasOwn(codes,error.code))return res.status(codes[error.code]).json({code:error.code,message:error.message});
        console.error("Content controller:",error.code||error.name);
        return res.status(500).json({message:"Contenu temporairement indisponible"});
    }
}
module.exports={readContent};
