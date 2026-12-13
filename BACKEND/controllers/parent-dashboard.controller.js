"use strict";
const {getParentDashboard}=require("../models/parent-dashboard.model");
function positiveId(value){
    if(!/^[1-9][0-9]*$/.test(String(value)))return null;
    const n=Number(value);return Number.isSafeInteger(n)&&n<=4294967295?n:null;
}
async function dashboard(req,res){
    const parentId=positiveId(req.user?.id),childId=positiveId(req.params.id);
    if(!parentId)return res.status(401).json({message:"Session parent invalide"});
    if(!childId)return res.status(400).json({message:"Identifiant enfant invalide"});
    try{
        res.set("Cache-Control","no-store");
        return res.json(await getParentDashboard(parentId,childId));
    }catch(e){
        if(e.code==="NOT_FOUND")return res.status(404).json({message:"Profil enfant introuvable"});
        if(["CATALOGUE_ALIGNMENT_REQUIRED","CATALOGUE_INVALID"].includes(e.code))
            return res.status(409).json({code:e.code,message:"Catalogue pedagogique indisponible"});
        console.error("Parent dashboard:",e.code||e.name);
        return res.status(500).json({message:"Tableau de bord temporairement indisponible"});
    }
}
module.exports={dashboard};
