"use strict";
const {submitAnswers}=require("../models/submission.model");
async function submit(req,res){
    const childId=Number(req.user?.id);
    if(!Number.isSafeInteger(childId)||childId<1||childId>4294967295)
        return res.status(401).json({message:"Session enfant invalide"});
    try{return res.status(200).json(await submitAnswers(childId,req.body));}
    catch(error){
        const codes={VALIDATION:400,PLACEMENT_REQUIRED:403,WORLD_LOCKED:403,NOT_FOUND:404,
            CONFLICT:409,CONTENT_SCOPE_MISMATCH:409,OBJECTIVE_MISMATCH:409};
        if(Object.hasOwn(codes,error.code))return res.status(codes[error.code]).json({code:error.code,message:error.message});
        console.error("Submission controller:",error.code||error.name);
        return res.status(500).json({message:"Correction temporairement indisponible"});
    }
}
module.exports={submit};
