const childModel=require("../models/child.model");
const progressModel=require("../models/progress.model");
const lumi=require("../services/lumi.service");

async function withChild(req,res,work) {
    const childId=Number(req.user?.id);
    if (!Number.isSafeInteger(childId)||childId<1||childId>4294967295) {
        return res.status(401).json({message:"Session enfant invalide"});
    }
    try {
        const child=await childModel.findChildById(childId);
        if (!child) return res.status(404).json({message:"Profil enfant introuvable"});
        const stats=await progressModel.getStats(childId,Number(child.parentId));
        if (!stats?.englishLevel) return res.status(403).json({message:"Test de niveau obligatoire",has_taken_test:false});
        return res.status(200).json(await work(child,stats.englishLevel));
    } catch (error) {
        const codes={VALIDATION:400,PLACEMENT_REQUIRED:403,LEVEL_MISMATCH:409,NOT_FOUND:404};
        if (Object.hasOwn(codes,error.code)) return res.status(codes[error.code]).json({message:error.message,code:error.code});
        console.error("Lumi controller:",error.code||error.name);
        return res.status(500).json({message:"Service pedagogique indisponible"});
    }
}
function story(req,res) {
    return withChild(req,res,(child,level)=>lumi.createStory(lumi.validateStoryInput(req.body,child,level)));
}
function practice(req,res) {
    return withChild(req,res,(child,level)=>lumi.guidedPractice(lumi.validatePracticeInput(req.body,child,level)));
}
function topics(req,res) {
    return withChild(req,res,(_child,level)=>({topics:lumi.getTopics(level)}));
}
module.exports={story,practice,topics};
