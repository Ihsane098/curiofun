"use strict";
const {COMPARATIVE_ID}=require("../services/exercise-quality.service");
function matches(ctx){
  return ctx.worldId==="prairie-soleil"&&ctx.level==="Adventurer"&&ctx.helperLanguage==="fr"&&
    ctx.objectives.some(o=>o.id===COMPARATIVE_ID&&o.category==="Grammar"&&o.title==="Comparer deux animaux");
}
function comparativeLesson(ctx){
  if(!matches(ctx)||(ctx.weakTopics.length&&!ctx.weakTopics.includes(COMPARATIVE_ID)))return null;
  return {title:"Comparing animals",level:ctx.level,worldId:ctx.worldId,objectiveIds:[COMPARATIVE_ID],
    introduction:"Compare la taille, la vitesse et la force des animaux.",
    explanation:"Pour comparer, utilise un adjectif comparatif suivi de than. Pour un adjectif court, ajoute -er : fast devient faster. Big devient bigger (on double le g). Pour un adjectif long, utilise more : more dangerous.",
    vocabulary:[{en:"bigger",translation:"plus grand"},{en:"faster",translation:"plus rapide"},{en:"more dangerous",translation:"plus dangereux"}],
    examples:[{en:"A whale is bigger than a dolphin.",translation:"Une baleine est plus grande qu'un dauphin."},{en:"A cheetah is faster than a tortoise.",translation:"Un guépard est plus rapide qu'une tortue."}],
    summary:"Adjectif court + -er, ou more + adjectif long, puis than."};
}
function comparativeExercises(ctx,lesson){
  if(!matches(ctx)||lesson.objectiveIds.length!==1||lesson.objectiveIds[0]!==COMPARATIVE_ID)return null;
  const items=[
    ["A whale is ___ than a dolphin. (big)",["big","bigger","biggest"],"B","On double le g puis on ajoute -er : bigger."],
    ["A cheetah is ___ than a tortoise. (fast)",["fastest","fast","faster"],"C","Fast devient faster devant than."],
    ["A giraffe is ___ than a zebra. (tall)",["taller","tall","tallest"],"A","Tall devient taller pour comparer."],
    ["An elephant is ___ than a rabbit. (heavy)",["heavy","heaviest","heavier"],"C","On remplace y par i avant -er : heavier."],
    ["For a rabbit, a hunting fox is ___ than another rabbit. (dangerous)",["dangerous","more dangerous","most dangerous"],"B","Pour dangerous, utilise more dangerous."]
  ];
  return {title:"Practise comparing animals",level:ctx.level,worldId:ctx.worldId,formativeOnly:true,
    questions:items.map(([question,labels,correctOptionId,explanation],i)=>({
      id:"q"+(i+1),objectiveId:COMPARATIVE_ID,category:"Grammar",difficulty:"Medium",question,
      options:labels.map((label,j)=>({id:"ABC"[j],label})),correctOptionId,explanation
    }))};
}
module.exports={comparativeLesson,comparativeExercises};
