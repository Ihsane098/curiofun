"use strict";
// Editorial examples for this particular mission. Groq chooses the questions,
// but cannot invent animal facts or the explanations of these grammar forms.
const {COMPARATIVE_ID}=require("../services/exercise-quality.service");
const EXAMPLES=Object.freeze([
  ["A whale is ___ than a dolphin. (big)","big","bigger","double"],
  ["An adult elephant is ___ than a mouse. (big)","big","bigger","double"],
  ["A cheetah is ___ than a tortoise. (fast)","fast","faster","er"],
  ["A cheetah is ___ than a snail. (fast)","fast","faster","er"],
  ["A giraffe is ___ than a zebra. (tall)","tall","taller","er"],
  ["A giraffe is ___ than a rabbit. (tall)","tall","taller","er"],
  ["An elephant is ___ than a rabbit. (heavy)","heavy","heavier","y"],
  ["An adult elephant is ___ than a cat. (heavy)","heavy","heavier","y"],
  ["A mouse is ___ than an elephant. (small)","small","smaller","er"],
  ["A rabbit is ___ than a giraffe. (short)","short","shorter","er"],
  ["A giraffe's neck is ___ than a rabbit's neck. (long)","long","longer","er"],
  ["A snail is ___ than a cheetah. (slow)","slow","slower","er"],
  ["For a rabbit, a hunting fox is ___ than another rabbit. (dangerous)","dangerous","more dangerous","more"],
  ["For a mouse, a hunting owl is ___ than a grasshopper. (dangerous)","dangerous","more dangerous","more"]
].map(row=>Object.freeze(row)));
const normalize=s=>s.normalize("NFC").toLowerCase().replace(/\s+/gu," ").trim().replace(/[.!?]$/u,"");
const byStem=new Map(EXAMPLES.map(row=>[normalize(row[0]),row]));
function explanation([,base,comparative,rule],language){
  const templates={
    fr:{
      double:`Double la dernière consonne de ${base}, puis ajoute -er : ${comparative} than.`,
      er:`Ajoute -er à ${base} pour comparer : ${comparative} than.`,
      y:`Remplace y par i et ajoute -er : ${comparative} than.`,
      more:`Avec ${base}, utilise more devant l’adjectif : ${comparative} than.`
    },
    en:{
      double:`Double the final consonant of ${base} and add -er: ${comparative} than.`,
      er:`Add -er to ${base} to compare: ${comparative} than.`,
      y:`Change y to i and add -er: ${comparative} than.`,
      more:`Use more before ${base}: ${comparative} than.`
    },
    es:{
      double:`Duplica la última consonante de ${base} y añade -er: ${comparative} than.`,
      er:`Añade -er a ${base} para comparar: ${comparative} than.`,
      y:`Cambia y por i y añade -er: ${comparative} than.`,
      more:`Usa more delante de ${base}: ${comparative} than.`
    },
    ar:{
      double:`ضاعف الحرف الساكن الأخير في ${base} ثم أضف -er: ${comparative} than.`,
      er:`أضف -er إلى ${base} للمقارنة: ${comparative} than.`,
      y:`غيّر y إلى i ثم أضف -er: ${comparative} than.`,
      more:`استعمل more قبل الصفة ${base}: ${comparative} than.`
    }
  };
  return templates[language][rule];
}
function trustedComparativeContent(exercises,language){
  return {...exercises,questions:exercises.questions.map(q=>{
    if(q.objectiveId!==COMPARATIVE_ID)return q;
    const entry=byStem.get(normalize(q.question));
    if(!entry)throw Object.assign(new Error("comparatif : exemple hors liste editoriale"),{code:"AI_INVALID_RESPONSE"});
    return {...q,question:entry[0],explanation:explanation(entry,language)};
  })};
}
const COMPARATIVE_STEMS=Object.freeze(EXAMPLES.map(row=>row[0]));
module.exports={COMPARATIVE_STEMS,trustedComparativeContent};
