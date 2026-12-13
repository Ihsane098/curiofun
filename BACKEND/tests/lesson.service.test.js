'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const ai=require('../services/ai.service');
const {generateLesson}=require('../services/lesson.service');

function context(level='Explorer',extra={}) {
  return {level,cefr:{Starter:'A1',Explorer:'A1+',Adventurer:'A2'}[level],worldId:'prairie-soleil',topic:'Animals and nature',schoolYear:5,helperLanguage:'fr',
    objectives:[{id:'animal-vocabulary',title:'Learn animal names',category:'Vocabulary'},{id:'present-simple',title:'Describe animals using the present simple',category:'Grammar'}],
    weakTopics:['present-simple'],masteredTopics:['animal-vocabulary'],...extra};
}
function result(ctx,extra={}) {
  const variations={Starter:['This is a rabbit.','Voici un lapin.'],Explorer:['A rabbit eats carrots.','Un lapin mange des carottes.'],Adventurer:['A rabbit eats plants because it is a herbivore.','Un lapin mange des plantes car il est herbivore.']};
  const [en,translation]=variations[ctx.level];
  return {title:'Animal habits',level:ctx.level,worldId:ctx.worldId,objectiveIds:[ctx.weakTopics[0]??ctx.objectives[0].id],introduction:'Explore the forest!',explanation:'Observe la phrase.',
    vocabulary:[{en:'rabbit',translation:'lapin'},{en:'bird',translation:'oiseau'}],examples:[{en,translation},{en:'Birds fly.',translation:'Les oiseaux volent.'}],summary:'Observe le sujet.',...extra};
}
for(const level of ['Starter','Explorer','Adventurer']) test(`Cours ${level}: contexte, CEFR, consignes et resultat simule`,async t=>{
  const ctx=context(level);
  const mock=t.mock.method(ai,'generateAIResponse',async(system,user)=>{
    const data=JSON.parse(user); assert.equal(data.level,level);assert.equal(data.cefr,ctx.cefr);assert.match(system,new RegExp(ctx.cefr.replace('+','\\+')));assert.equal(data.worldTheme,'Animals and nature');
    assert.equal(data.helperLanguageName,'French');assert.deepEqual(data.weakTopics,ctx.weakTopics);assert.deepEqual(data.masteredTopics,ctx.masteredTopics);return result(ctx);
  });
  const out=await generateLesson(ctx);assert.equal(out.source,'ai');assert.equal(out.level,level);assert.equal(out.examples[0].en,result(ctx).examples[0].en);assert.equal(mock.mock.callCount(),1);
});
test('Les quatre mondes et les quatre langues sont reconnus',async t=>{
  t.mock.method(ai,'generateAIResponse',async(_,user)=>{const ctx=JSON.parse(user);return result(ctx);});
  for(const [worldId,helperLanguage] of [['prairie-soleil','fr'],['cascade-cristal','ar'],['sommets-etoiles','es'],['chateau-nuages','en']]) {
    const out=await generateLesson(context('Explorer',{worldId,helperLanguage}));assert.equal(out.worldId,worldId);assert.equal(out.source,'ai');
  }
});
test('Contexte invalide ou prive : aucun appel IA',async t=>{
  const mock=t.mock.method(ai,'generateAIResponse',async()=>{throw Error('not called');});
  for(const ctx of [context('Explorer',{level:'Expert'}),context('Explorer',{cefr:'A2'}),context('Explorer',{worldId:'unknown'}),context('Explorer',{helperLanguage:'xx'}),context('Explorer',{weakTopics:['unknown']}),context('Explorer',{pin:'1234'}),context('Explorer',{objectives:[{id:'x',title:'x',category:'Vocabulary',name:'private'}]})]) await assert.rejects(generateLesson(ctx),{code:'VALIDATION'});
  assert.equal(mock.mock.callCount(),0);
});
test('Objectif faible prioritaire, rejet de la reponse hors objectif ou sans objectif faible',async t=>{
  const ctx=context('Starter');
  for(const ids of [['invented'],['animal-vocabulary']]) {
    const mock=t.mock.method(ai,'generateAIResponse',async()=>result(ctx,{objectiveIds:ids}));
    await assert.rejects(generateLesson(ctx),{code:'AI_CONTENT_UNAVAILABLE'});mock.mock.restore();
  }
});
test('JSON texte valide accepte; champs inattendus non retournes',async t=>{
  const ctx=context();t.mock.method(ai,'generateAIResponse',async()=>JSON.stringify(result(ctx,{source:'fallback',untrusted:'ignore'})));
  const out=await generateLesson(ctx);assert.equal(out.source,'ai');assert.equal(Object.hasOwn(out,'untrusted'),false);
});
test('JSON incorrect, niveau/monde different, texte trop long ou HTML : erreur controlee',async t=>{
  const ctx=context('Adventurer');
  for(const raw of ['{broken',result(ctx,{level:'Starter'}),result(ctx,{worldId:'cascade-cristal'}),result(ctx,{explanation:'x'.repeat(651)}),result(ctx,{title:'<script>'}),result(ctx,{title:'Contact a@b.com'})]) {
    const mock=t.mock.method(ai,'generateAIResponse',async()=>raw);
    await assert.rejects(generateLesson(ctx),{code:'AI_CONTENT_UNAVAILABLE'});mock.mock.restore();
  }
});
test('Groq indisponible : secours adapte et erreur si indisponible',async t=>{
  t.mock.method(ai,'generateAIResponse',async()=>{throw Object.assign(Error('private detail'),{name:'TimeoutError'});});
  const objective={id:'prairie-soleil-explorer-g1-rev2',title:'Décrire les habitudes au présent simple',category:'Grammar'};
  const lesson=await generateLesson(context('Explorer',{objectives:[objective],weakTopics:[objective.id],masteredTopics:[]}));assert.equal(lesson.source,'fallback');assert.deepEqual(lesson.objectiveIds,[objective.id]);
  for(const ctx of [context('Starter'),context('Explorer',{helperLanguage:'ar'}),context('Explorer',{worldId:'cascade-cristal'}),context('Explorer',{weakTopics:['animal-vocabulary'],masteredTopics:[]})]) await assert.rejects(generateLesson(ctx),{code:'AI_CONTENT_UNAVAILABLE',message:'Contenu pedagogique temporairement indisponible'});
});
test('Secours : refus des identifiants generiques, anciens ou du titre incoherent',async t=>{
  t.mock.method(ai,'generateAIResponse',async()=>{throw Error('offline');});
  for(const objective of [
    {id:'present-simple',title:'Describe animals using the present simple',category:'Grammar'},
    {id:'prairie-soleil-explorer-g1',title:'Structures : les routines',category:'Grammar'},
    {id:'prairie-soleil-explorer-g1-rev2',title:'Structures : les routines',category:'Grammar'}
  ]) await assert.rejects(generateLesson(context('Explorer',{objectives:[objective],weakTopics:[objective.id],masteredTopics:[]})),{code:'AI_CONTENT_UNAVAILABLE'});
});


test('Retry : cours invalide puis valide', async t => {
  const ctx = context('Starter');
  let calls = 0;

  t.mock.method(ai, 'generateAIResponse', async system => {
    calls++;

    if (calls === 1) {
      return result(ctx, {explanation: 'x'.repeat(651)});
    }

    assert.match(system, /failed validation/);
    return result(ctx);
  });

  const out = await generateLesson(ctx);
  assert.equal(out.source, 'ai');
  assert.equal(calls, 2);
});

test('Retry : deux cours invalides maximum', async t => {
  const ctx = context('Starter');

  const mock = t.mock.method(
    ai, 'generateAIResponse',
    async () => '{invalid'
  );

  await assert.rejects(
    generateLesson(ctx),
    {code:'AI_CONTENT_UNAVAILABLE'}
  );

  assert.equal(mock.mock.callCount(), 2);
});
