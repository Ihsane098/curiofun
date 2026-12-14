'use strict';
const {isDeepStrictEqual}=require('node:util');
const {fallbackLesson}=require('./fallback-lessons');
const {comparativeExercises}=require('./fallback-comparatives');
function fallbackExercises(ctx,lesson) {
  const comparative=comparativeExercises(ctx,lesson);
  if(comparative)return comparative;
  const expected=fallbackLesson(ctx);
  // Ne jamais proposer ce QCM pour un cours IA different.
  if(!expected||!isDeepStrictEqual(expected,lesson)) return null;
  const items=[
    ['A rabbit usually ___ carrots.',['eat','eats','eating'],'B','A rabbit est singulier : eats.'],
    ['Birds ___ in the sky.',['flies','flying','fly'],'C','Birds est pluriel : fly.'],
    ['A bird ___ in the sky.',['flies','fly','flying'],'A','Avec a bird, fly devient flies.'],
    ['Rabbits ___ in a forest.',['lives','live','living'],'B','Rabbits est pluriel : live.'],
    ['Which sentence is correct?',['They eats carrots.','They eating carrots.','They eat carrots.'],'C','Avec they, utilise la base eat.']
  ];
  return {title:'Practise animal habits',level:ctx.level,worldId:ctx.worldId,questions:items.map(([question,labels,correctOptionId,explanation],i)=>({
    id:`q${i+1}`,objectiveId:lesson.objectiveIds[0],category:'Grammar',difficulty:i<2?'Easy':'Medium',question,
    options:labels.map((label,j)=>({id:'ABC'[j],label})),correctOptionId,explanation}))};
}
module.exports={fallbackExercises};
