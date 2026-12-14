"use strict";

// Live smoke test of the actual services, without HTTP server, MySQL,
// real child accounts, audio recordings or personal information.
const assert = require("node:assert/strict");
const {setTimeout: sleep} = require("node:timers/promises");
const {evaluateLevel} = require("./services/level-test.service");
const {selectPlacementQuestions, TEST_QUESTION_COUNT} = require("./services/placement-question.service");
const {generateLesson} = require("./services/lesson.service");
const {generateExercises} = require("./services/exercise.service");
const {generateStory, validateStoryInput} = require("./services/story.service");
const {generateExplanation, validateExplanationInput} = require("./services/explanation.service");
const {guidedPractice, validatePracticeInput} = require("./services/lumi.service");
const {validateContext, validateLesson} = require("./services/ai-content-validation.service");

const common = {level:"Explorer",cefr:"A1+",worldId:"prairie-soleil",
    schoolYear:5,helperLanguage:"fr",topic:"Animals and nature"};
const grammar = {
    id:"prairie-soleil-explorer-g1-rev2",
    title:"Décrire les habitudes au présent simple",
    category:"Grammar",
    description:"Choisir la base verbale ou la troisième personne en -s/-es/-ies : rabbits eat, a rabbit eats, a bird flies."
};
const vocabulary = {
    id:"prairie-soleil-explorer-v1-rev2",
    title:"Nommer les animaux et leurs habitats",
    category:"Vocabulary",
    description:"Associer des animaux familiers à forest, pond, farm, ocean ou nest dans des phrases."
};
const reading = {
    id:"prairie-soleil-explorer-r1-rev2",
    title:"Lire un texte sur un habitat",
    category:"Reading",
    description:"Identifier le lieu, la nourriture et les habitudes dans un texte de quatre à six phrases."
};
const context = objective => ({...common,objectives:[objective],weakTopics:[objective.id],masteredTopics:[]});
const grammarContext=context(grammar), vocabContext=context(vocabulary), storyContext=context(reading);
// Standalone lessons: a failure in live lesson generation cannot mask the
// independent exercise checks.
const grammarLesson={
    title:"Animal habits",level:common.level,worldId:common.worldId,objectiveIds:[grammar.id],
    introduction:"Découvrons les habitudes des animaux.",
    explanation:"Avec un sujet pluriel, utilise la base du verbe. Au présent simple, ajoute -s, -es ou -ies avec he, she, it ou un animal singulier.",
    vocabulary:[{en:"eat",translation:"manger"},{en:"fly",translation:"voler"},{en:"live",translation:"vivre"}],
    examples:[{en:"Rabbits eat grass.",translation:"Les lapins mangent de l'herbe."},{en:"A rabbit eats grass.",translation:"Un lapin mange de l'herbe."},{en:"A bird flies.",translation:"Un oiseau vole."}],
    summary:"Observe le sujet avant de choisir la forme du verbe."
};
const vocabLesson={
    title:"Animals and habitats",level:common.level,worldId:common.worldId,objectiveIds:[vocabulary.id],
    introduction:"Associe les animaux à leur habitat.",
    explanation:"Forest signifie forêt, pond signifie mare et farm signifie ferme. Ocean signifie océan.",
    vocabulary:[{en:"forest",translation:"forêt"},{en:"pond",translation:"mare"},{en:"farm",translation:"ferme"},{en:"ocean",translation:"océan"}],
    examples:[{en:"A fox lives in a forest.",translation:"Un renard vit dans une forêt."},{en:"A frog lives near a pond.",translation:"Une grenouille vit près d'une mare."},{en:"A dolphin lives in the ocean.",translation:"Un dauphin vit dans l'océan."}],
    summary:"Associe un animal familier à un habitat."
};
const explanationContext={...common,objective:grammar,recentErrors:[
    {question:"A rabbit ___ grass.",studentAnswer:"eat",correctAnswer:"eats"},
    {question:"A bird ___ in the sky.",studentAnswer:"fly",correctAnswer:"flies"}
]};
const oralCorrect=()=>validatePracticeInput({
    topic:"animals and nature",currentPrompt:"Name one animal that lives in the forest.",
    transcript:"A fox.",attempt:1
},{helperLanguage:"fr"},"Starter");
const oralWrong=()=>validatePracticeInput({
    topic:"animals and nature",currentPrompt:"What do birds use to build their nests?",
    transcript:"In the tree",attempt:3
},{helperLanguage:"fr"},"Starter");
function placementAnswers(){
    // Deterministic selection; same real question bank and quota as the app.
    return selectPlacementQuestions(()=>0).map((q,i)=>{
        const studentAnswer=i%3===0?q.options.find(o=>o!==q.correctAnswer):q.correctAnswer;
        return {questionId:q.id,category:q.category,difficulty:q.difficulty,question:q.question,
            studentAnswer,correctAnswer:q.correctAnswer,isCorrect:studentAnswer===q.correctAnswer};
    });
}
function checkQuestions(result,n,objectiveId,difficulty){
    assert.equal(result.questions.length,n,"Nombre de questions incorrect");
    const stems=new Set();
    for(const q of result.questions){
        assert.equal(q.objectiveId,objectiveId,"Objectif incorrect");
        assert.equal(q.options.length,3,"Nombre de choix incorrect");
        assert.equal(new Set(q.options.map(o=>o.id)).size,3,"Identifiants dupliqués");
        assert.equal(new Set(q.options.map(o=>o.label.trim().toLowerCase())).size,3,"Choix dupliqués");
        assert.ok(q.options.some(o=>o.id===q.correctOptionId),"Correction absente");
        assert.ok(typeof q.explanation==="string"&&q.explanation.trim(),"Explication absente");
        const stem=q.question.trim().toLowerCase();
        assert.ok(!stems.has(stem),"Question dupliquée");
        stems.add(stem);
        if(difficulty&&result.source==="ai")assert.equal(q.difficulty.toLowerCase(),difficulty,"Difficulté hors plan");
    }
}
function checkScoped(result,ctx){
    assert.equal(result.worldId,ctx.worldId,"Monde incorrect");
    assert.equal(result.level,ctx.level,"Niveau incorrect");
}
const scenarios=[
    {id:"placement",name:"Test de niveau",prepare:()=>{
        const a=placementAnswers();
        assert.equal(a.length,TEST_QUESTION_COUNT);
        assert.equal(a.filter(x=>x.category==="Vocabulary").length,5);
        assert.equal(a.filter(x=>x.category==="Grammar").length,6);
        return a;
    },run:evaluateLevel,check:r=>{
        assert.equal(r.cefr,{Starter:"A1",Explorer:"A1+",Adventurer:"A2"}[r.level]);
        assert.ok(Array.isArray(r.strengths)&&Array.isArray(r.weaknesses)&&r.feedback);
    },isPlacement:true},
    {id:"lesson",name:"Cours",prepare:()=>grammarContext,run:generateLesson,check:r=>{
        checkScoped(r,grammarContext);
        assert.deepEqual(r.objectiveIds,[grammar.id]);
        assert.ok(r.explanation&&r.examples.length>=2);
    }},
    {id:"grammar",name:"Exercices de grammaire",prepare:()=>{
        validateLesson(grammarLesson,validateContext(grammarContext));
        return grammarLesson;
    },run:l=>generateExercises(grammarContext,l,{[grammar.id]:"medium"}),check:r=>{
        checkScoped(r,grammarContext);checkQuestions(r,5,grammar.id,"medium");
    }},
    {id:"vocabulary",name:"Exercices de vocabulaire",prepare:()=>{
        validateLesson(vocabLesson,validateContext(vocabContext));
        return vocabLesson;
    },run:l=>generateExercises(vocabContext,l,{[vocabulary.id]:"medium"}),check:r=>{
        checkScoped(r,vocabContext);checkQuestions(r,5,vocabulary.id,"medium");
    }},
    {id:"story",name:"Histoire",prepare:()=>{validateStoryInput(storyContext);return storyContext;},
        run:c=>generateStory(c,"medium"),check:r=>{
        checkScoped(r,storyContext);checkQuestions(r,3,reading.id);
        assert.ok(r.english&&r.words.length>=3);
    }},
    {id:"explanation",name:"Explication personnalisée",prepare:()=>{
        validateExplanationInput(explanationContext);return explanationContext;
    },run:generateExplanation,check:r=>{
        assert.equal(r.objectiveId,grammar.id);
        assert.ok(r.explanation&&r.rule&&r.practiceQuestion);
        assert.ok(r.practiceQuestion.options.some(o=>o.id===r.practiceQuestion.correctOptionId));
    }},
    {id:"oral-correct",name:"Lumi : réponse correcte",prepare:oralCorrect,run:guidedPractice,check:r=>{
        assert.equal(r.pronunciationAssessed,false);
        if(r.source==="ai"){
            assert.equal(r.answerStatus,"correct","Réponse correcte rejetée");
            assert.equal(r.canContinue,true);
            assert.notEqual(r.nextQuestion,"Name one animal that lives in the forest.");
        }
    }},
    {id:"oral-wrong",name:"Lumi : troisième réponse incorrecte",prepare:oralWrong,run:guidedPractice,check:r=>{
        assert.equal(r.pronunciationAssessed,false);
        if(r.source==="ai"){
            assert.ok(["incorrect","off_topic"].includes(r.answerStatus),"Réponse hors sujet acceptée");
            assert.equal(r.feedbackType,"reveal");
            assert.equal(r.canContinue,true);
            assert.ok(r.correctAnswer&&r.explanation);
            assert.equal(r.nextQuestion,"What is your favourite animal?");
        }
    }}
];
function parseArgs(args){
    let dry=false,details=false,only=null;
    for(const arg of args){
        if(arg==="--dry-run")dry=true;
        else if(arg==="--details")details=true;
        else if(arg.startsWith("--only="))only=arg.slice(7).split(",");
        else throw Error("Option inconnue");
    }
    if(only&&(!only.length||only.some(id=>!scenarios.some(s=>s.id===id))))throw Error("Identifiant de scénario inconnu");
    return {dry,details,selected:scenarios.filter(s=>!only||only.includes(s.id))};
}
function summary(r){
    const out={};
    for(const k of ["source","title","level","cefr","objectiveIds","objectiveId","feedback","strengths","weaknesses","rule","answerStatus","feedbackType","explanation","correctAnswer","correctedSentence","nextQuestion","canContinue"])if(r[k]!==undefined)out[k]=r[k];
    if(r.english)out.english=r.english;
    if(r.examples)out.examples=r.examples;
    if(r.questions)out.questions=r.questions.map(q=>({
        question:q.question,difficulty:q.difficulty,options:q.options.map(o=>o.label),
        correct:q.options.find(o=>o.id===q.correctOptionId)?.label,explanation:q.explanation
    }));
    if(r.practiceQuestion)out.practiceQuestion=r.practiceQuestion;
    return out;
}
async function main(){
    const {dry,details,selected}=parseArgs(process.argv.slice(2));
    // Validate fixtures before spending tokens. This path also runs in CI.
    validateContext(grammarContext);validateContext(vocabContext);
    const prepared=selected.map(s=>({s,input:s.prepare()}));
    if(dry){
        console.log("DRY RUN OK : "+prepared.length+" scénarios préparés, aucun appel Groq, aucune base de données.");
        return;
    }
    if(!process.env.API_KEY||!process.env.AI_MODEL){
        console.error("Configuration manquante : API_KEY ou AI_MODEL. Vérifie le fichier BACKEND/.env sans partager son contenu.");
        process.exitCode=2;return;
    }
    console.log("CurioFun — non-régression IA réelle | "+selected.length+" scénarios, données fictives");
    // Allowlist a model identifier, never print the key or arbitrary env data.
    if(/^[a-zA-Z0-9._\/-]{1,100}$/.test(process.env.AI_MODEL))console.log("Modèle :",process.env.AI_MODEL);
    console.log("Pause de 20 secondes entre scénarios pour limiter les 429.");
    const results=[];
    for(let i=0;i<prepared.length;i++){
        const {s,input}=prepared[i];
        if(i)await sleep(20000);
        console.log("\n--- "+(i+1)+"/"+prepared.length+" : "+s.name+" ---");
        const start=Date.now();
        let status="FAIL";
        try{
            const value=await s.run(input);
            s.check(value);
            if(s.isPlacement||value.source==="ai")status="PASS";
            else if(value.source==="fallback")status="FALLBACK";
            else throw Error("Source inconnue");
            console.log(JSON.stringify(details?value:summary(value),null,2));
        }catch(error){
            // No provider body, stack, credentials, or arbitrary error message.
            const code=error?.code||error?.status||error?.name||"Error";
            console.error("Échec :",/^[A-Za-z0-9_.-]{1,80}$/.test(String(code))?code:"ERROR");
        }
        const seconds=((Date.now()-start)/1000).toFixed(2);
        results.push({scenario:s.id,status,seconds});
        console.log(status+" ("+seconds+" s)");
    }
    console.log("\n=== BILAN ===");
    console.table(results);
    const passes=results.filter(x=>x.status==="PASS").length;
    const fallback=results.filter(x=>x.status==="FALLBACK").length;
    console.log("IA validée : "+passes+"/"+results.length+" | Secours : "+fallback+" | Échecs : "+(results.length-passes-fallback));
    console.log("PASS confirme le service et ses contrôles sur cet essai, pas une certification pédagogique complète.");
    console.log("Aucun test MySQL, authentification, HTTP, micro, STT ou TTS effectué.");
    if(passes!==results.length)process.exitCode=1;
}
main().catch(()=>{
    console.error("Initialisation invalide. Options : --dry-run, --details, --only=placement,lesson,grammar,vocabulary,story,explanation,oral-correct,oral-wrong");
    process.exitCode=2;
});
