"use strict";
const {transaction}=require("./helpers");
const {loadState}=require("./world.model");
const {requireWorld}=require("../services/world.service");
const {buildAdaptivePlan}=require("../services/adaptive.service");
async function loadAdaptivePlan(conn,childId,worldId) {
    const {state,objectives,level,child}=await loadState(conn,childId);
    requireWorld(state,worldId);
    const [[placement]]=await conn.execute(
        "SELECT skill_results AS skillResults FROM level_test_results WHERE child_id = ?",[childId]);
    const raw=placement?.skillResults??null;
    const skillResults=typeof raw==="string"?JSON.parse(raw):raw;
    return buildAdaptivePlan({worldId,level,objectives:objectives.filter(o=>o.worldId===worldId),
        skillResults,schoolYear:Number(child.schoolYear),helperLanguage:child.helperLanguage});
}
async function getAdaptivePlan(childId,worldId) {
    return transaction(conn=>loadAdaptivePlan(conn,childId,worldId));
}
module.exports={loadAdaptivePlan,getAdaptivePlan};
