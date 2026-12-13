"use strict";
const TYPES = ["lesson","exercise","story"];
const DIFFICULTIES = ["easy","medium","hard"];
const fail = (message="Contenu pedagogique invalide",code="INVALID_CONTENT") => {throw Object.assign(new Error(message),{code});};
function obj(value){if(!value || typeof value!=="object" || Array.isArray(value))fail();return value;}
function text(value,max){
    if(typeof value!=="string" || !value.trim() || value.trim().length>max ||
        /[<>]|https?:\/\/|www\./i.test(value))fail();
    return value.trim();
}
function slug(value){if(typeof value!=="string"||!/^[A-Za-z0-9_-]{1,64}$/.test(value))fail();return value;}
function list(value,min,max){if(!Array.isArray(value)||value.length<min||value.length>max)fail();return value;}
function unique(values){if(new Set(values).size!==values.length)fail();return values;}
function pairs(value,min,max){return list(value,min,max).map(p=>{obj(p);return {en:text(p.en,220),translation:text(p.translation,280)};});}
function objectiveIds(value,allowed,min=1,max=8){
    const ids=unique(list(value,min,max).map(slug));
    if(ids.some(id=>!allowed.has(id)))fail("Objectif hors catalogue actif","OBJECTIVE_MISMATCH");
    return ids;
}
// JSON public : liste blanche explicite, aucun champ brut du generateur.
function projectBody(type,data,allowed){
    obj(data);
    const ids=objectiveIds(data.objectiveIds,allowed,1,type==="lesson"?3:8);
    if(type==="lesson")return {objectiveIds:ids,introduction:text(data.introduction,180),
        explanation:text(data.explanation,650),vocabulary:pairs(data.vocabulary,2,6),
        examples:pairs(data.examples,2,4),summary:text(data.summary,220)};
    if(type==="story")return {objectiveIds:ids,emoji:text(data.emoji,24),
        english:text(data.english,2500),words:pairs(data.words,3,6)};
    if(type==="exercise")return {objectiveIds:ids};
    fail();
}
function normalizeOptions(value){
    const options=list(value,3,3).map(o=>{
        obj(o);return {id:slug(o.id),text:text(o.label??o.text,160)};
    });
    unique(options.map(o=>o.id));
    unique(options.map(o=>o.text.normalize("NFKC").toLowerCase().replace(/\s+/g," ")));
    return options;
}
function normalizeGenerated({type,generated,plan,parentObjectiveIds=null}){
    obj(generated);obj(plan);
    if(!TYPES.includes(type)||generated.worldId!==plan.worldId||generated.level!==plan.level||
        !["ai","fallback"].includes(generated.source))fail("Contenu hors monde ou niveau","CONTENT_SCOPE_MISMATCH");
    const allowed=new Map(plan.objectives.map(o=>[o.id,o]));
    let questions=[];
    if(type!=="lesson"){
        const count=type==="exercise"?5:3;
        const raw=list(generated.questions,count,count);
        unique(raw.map(q=>slug(obj(q).id)));
        const parent=type==="exercise"?new Set(objectiveIds(parentObjectiveIds,allowed,1,3)):null;
        questions=raw.map((q,i)=>{
            const id=slug(q.objectiveId),o=allowed.get(id);
            if(!o || (parent&&!parent.has(id)) || (q.category!==undefined&&q.category!==o.category))
                fail("Question hors objectif autorise","OBJECTIVE_MISMATCH");
            // Les histoires sont des activites de comprehension ecrite.
            if(type==="story"&&o.category!=="Reading")fail("Une histoire evalue Reading","OBJECTIVE_MISMATCH");
            const options=normalizeOptions(q.options);
            const correctOptionId=slug(q.correctOptionId);
            if(!options.some(x=>x.id===correctOptionId))fail("Correction absente des choix");
            // Les histoires ne fournissent pas de difficulte : valeur recommandee,
            // non une mesure de la complexite effective.
            const difficulty=type==="story" ? plan.difficultyPlan?.[id] : String(q.difficulty??"").toLowerCase();
            if(!DIFFICULTIES.includes(difficulty))fail("Difficulte invalide");
            return {objectiveId:id,question:text(q.question,500),options,correctOptionId,
                explanation:text(q.explanation,500),difficulty,sortOrder:i+1};
        });
        unique(questions.map(q=>q.question.normalize("NFKC").toLowerCase().replace(/[\p{P}\p{S}]+/gu," ").replace(/\s+/g," ").trim()));
        if(parent&&[...parent].some(id=>!questions.some(q=>q.objectiveId===id)))fail("Objectif du cours non evalue");
    }
    const derived=type==="lesson"?generated.objectiveIds:[...new Set(questions.map(q=>q.objectiveId))];
    if(type!=="lesson"&&generated.objectiveIds!==undefined){
        const provided=objectiveIds(generated.objectiveIds,allowed);
        if(provided.length!==derived.length||provided.some(id=>!derived.includes(id)))fail("Objectifs annonces incoherents");
    }
    return {title:text(generated.title,160),source:generated.source,
        body:projectBody(type,{...generated,objectiveIds:derived},allowed),questions};
}
function decode(value){return typeof value==="string"?JSON.parse(value):value;}
function toPublicContent(row,questions,allowed){
    if(!TYPES.includes(row.contentType))fail();
    const data=projectBody(row.contentType,decode(row.content),allowed);
    const publicQuestions=questions.map(q=>{
        const objectiveId=slug(q.objectiveId);
        if(!data.objectiveIds.includes(objectiveId)||!allowed.has(objectiveId))
            fail("Objectif inactif ou hors contenu","OBJECTIVE_MISMATCH");
        return {id:Number(q.id),objectiveId,question:text(q.question,500),
            options:normalizeOptions(decode(q.options)).map(o=>({id:o.id,label:o.text})),difficulty:q.difficulty};
    });
    return {contentId:Number(row.id),worldId:row.worldId,level:row.level,type:row.contentType,
        parentContentId:row.parentContentId==null?null:Number(row.parentContentId),
        title:text(row.title,160),source:row.source,...data,questions:publicQuestions};
}
module.exports={normalizeGenerated,toPublicContent,decode};
