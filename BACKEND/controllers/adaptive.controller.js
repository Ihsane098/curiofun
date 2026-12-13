"use strict";
const {getAdaptivePlan}=require("../models/adaptive.model");
const {WORLD_IDS}=require("../services/world.service");
async function getPlan(req,res){
    const childId=Number(req.user?.id);
    if(!Number.isSafeInteger(childId)||childId<1||childId>4294967295)
        return res.status(401).json({message:"Session enfant invalide"});
    if(!WORLD_IDS.includes(req.params.worldId))
        return res.status(404).json({message:"Monde inconnu"});
    try{
        const {context,...publicPlan}=await getAdaptivePlan(childId,req.params.worldId);
        return res.status(200).json(publicPlan);
    }catch(error){
        const codes={VALIDATION:400,PLACEMENT_REQUIRED:403,WORLD_LOCKED:403,NOT_FOUND:404};
        if(Object.hasOwn(codes,error.code))return res.status(codes[error.code]).json({code:error.code,message:error.message});
        console.error("Adaptive controller:",error.code||error.name);
        return res.status(500).json({message:"Plan pedagogique indisponible"});
    }
}
module.exports={getPlan};
