"use strict";
const {randomInt}=require("node:crypto");
const COMPARATIVE_ID="prairie-soleil-adventurer-g1-rev2";
const forms={
  big:"bigger",small:"smaller",fast:"faster",slow:"slower",tall:"taller",
  short:"shorter",long:"longer",heavy:"heavier",light:"lighter",strong:"stronger",
  weak:"weaker",young:"younger",old:"older",happy:"happier",easy:"easier",
  dangerous:"more dangerous",beautiful:"more beautiful",interesting:"more interesting",
  good:"better",bad:"worse",large:"larger",quiet:"quieter",loud:"louder",
  quick:"quicker",high:"higher",low:"lower",thin:"thinner",fat:"fatter",
  brave:"braver",friendly:"friendlier",smart:"smarter",cold:"colder",hot:"hotter"
};
const key=s=>s.normalize("NFKC").toLowerCase().replace(/[\p{P}\p{S}]+/gu," ").replace(/\s+/g," ").trim();
function fail(message){throw Object.assign(new Error(message),{code:"AI_INVALID_RESPONSE"});}
function validateExerciseQuality(exercises){
  for(const q of exercises.questions){
    const correct=q.options.find(o=>o.id===q.correctOptionId);
    const answer=key(correct.label),stem=key(q.question);
    // Reject a complete answer sentence copied into its own question.
    if(answer.split(" ").length>=4 && (" "+stem+" ").includes(" "+answer+" "))
      fail("question : reponse revelee");
    if(q.objectiveId!==COMPARATIVE_ID)continue;
    const match=q.question.match(/\(([a-z]+)\)\s*[.!?]?\s*$/i);
    const base=match?.[1].toLowerCase();
    if(!base||!Object.hasOwn(forms,base)||!/_+\s+than\b/i.test(q.question))
      fail("comparatif : adjectif de base ou phrase a trou manquant");
    const expected=forms[base], correctLabel=correct.label.trim().toLowerCase();
    if(correctLabel!==expected)fail("comparatif : correction invalide");
    // Other choices must be grammatical distractors based on the same adjective.
    const superlative=expected.startsWith("more ")? "most "+base :
      base==="good"?"best":base==="bad"?"worst":expected.replace(/er$/,"est");
    const distractors=new Set([base,superlative,"more "+base,"most "+base,
      "more "+expected,expected+" than",base+"er",base+"est"]);
    if(q.options.some(o=>o.id!==q.correctOptionId&&
      (!distractors.has(o.label.trim().toLowerCase())||o.label.trim().toLowerCase()===expected)))
      fail("comparatif : distracteur ambigu");
  }
  return exercises;
}
function shuffled(items,random=randomInt){
  const copy=[...items];
  for(let i=copy.length-1;i>0;i--){const j=random(i+1);[copy[i],copy[j]]=[copy[j],copy[i]];}
  return copy;
}
// Only reorder options; stable IDs keep the persisted answer and grading consistent.
// For five questions every position is used at least once.
function balanceOptions(exercises,random=randomInt){
  const positions=shuffled(exercises.questions.map((_,i)=>i%3),random);
  return {...exercises,questions:exercises.questions.map((q,i)=>{
    const correct=q.options.find(o=>o.id===q.correctOptionId);
    const options=shuffled(q.options.filter(o=>o.id!==q.correctOptionId),random);
    options.splice(positions[i],0,correct);
    return {...q,options};
  })};
}
module.exports={COMPARATIVE_ID,validateExerciseQuality,balanceOptions};
