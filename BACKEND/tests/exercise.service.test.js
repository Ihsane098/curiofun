'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const ai=require('../services/ai.service');
const {generateLesson}=require('../services/lesson.service');
const {generateExercises,toPublicExercises}=require('../services/exercise.service');
const {fallbackLesson}=require('../data/fallback-lessons');
const {fallbackExercises}=require('../data/fallback-exercises');
const ctx={level:'Explorer',cefr:'A1+',worldId:'prairie-soleil',topic:'Animals and nature',schoolYear:5,helperLanguage:'fr',
  objectives:[{id:'prairie-soleil-explorer-v1-rev2',title:'Nommer les animaux et leurs habitats',category:'Vocabulary'},{id:'prairie-soleil-explorer-g1-rev2',title:'Décrire les habitudes au présent simple',category:'Grammar'}],weakTopics:['prairie-soleil-explorer-g1-rev2'],masteredTopics:['prairie-soleil-explorer-v1-rev2']};
const lesson=fallbackLesson(ctx);
const raw=()=>fallbackExercises(ctx,lesson);
const differentLesson={...lesson,title:'Other animal lesson'};

test('Cinq QCM lies au cours et aux objectifs ; projection publique sans correction',async t=>{
  const mock=t.mock.method(ai,'generateAIResponse',async(system,user)=>{const data=JSON.parse(user);assert.deepEqual(data.lesson,lesson);assert.deepEqual(data.context.weakTopics,['prairie-soleil-explorer-g1-rev2']);assert.match(system,/exactly five/);return raw();});
  const out=await generateExercises(ctx,lesson);assert.equal(out.source,'ai');assert.equal(out.questions.length,5);assert.equal(mock.mock.callCount(),1);
  const pub=toPublicExercises(out);assert.equal(pub.questions.length,5);for(const q of pub.questions){assert.equal(Object.hasOwn(q,'correctOptionId'),false);assert.equal(Object.hasOwn(q,'explanation'),false);assert.equal(q.options.length,3);}assert.equal(out.questions[0].correctOptionId,'B');
});
test('Cours incompatible ou contexte invalide : aucun appel',async t=>{
  const mock=t.mock.method(ai,'generateAIResponse',async()=>raw());
  for(const bad of [{...lesson,level:'Starter'},{...lesson,worldId:'cascade-cristal'},{...lesson,objectiveIds:['invented']},null]) await assert.rejects(generateExercises(ctx,bad),{code:'VALIDATION'});
  await assert.rejects(generateExercises({...ctx,level:'Invalid'},lesson),{code:'VALIDATION'});assert.equal(mock.mock.callCount(),0);
});
const corruptions={
  'nombre de questions incorrect':r=>r.questions.pop(),
  'ID de question duplique':r=>r.questions[1].id=r.questions[0].id,
  'enonce duplique':r=>r.questions[1].question=r.questions[0].question,
  'deux options seulement':r=>r.questions[0].options.pop(),
  'ID option duplique':r=>r.questions[0].options[1].id='A',
  'label option duplique':r=>r.questions[0].options[1].label='EAT',
  'correction inexistante':r=>r.questions[0].correctOptionId='D',
  'objectif invente':r=>r.questions[0].objectiveId='invented',
  'objectif autorise mais hors cours':r=>{r.questions[0].objectiveId='prairie-soleil-explorer-v1-rev2';r.questions[0].category='Vocabulary';},
  'categorie incoherente':r=>r.questions[0].category='Reading',
  'difficulte invalide':r=>r.questions[0].difficulty='Impossible',
  'texte trop long':r=>r.questions[0].question='x'.repeat(201),
  'monde incompatible':r=>r.worldId='cascade-cristal',
  'niveau incompatible':r=>r.level='Starter',
  'HTML':r=>r.questions[0].explanation='<b>answer</b>'
};
for(const [name,mutate] of Object.entries(corruptions)) test(`Rejet : ${name}`,async t=>{
  const invalid=raw();mutate(invalid);t.mock.method(ai,'generateAIResponse',async()=>invalid);
  await assert.rejects(generateExercises(ctx,differentLesson),{code:'AI_CONTENT_UNAVAILABLE'});
});
test('Tous les objectifs du cours doivent etre evalues',async t=>{
  t.mock.method(ai,'generateAIResponse',async()=>raw());await assert.rejects(generateExercises(ctx,{...lesson,objectiveIds:['prairie-soleil-explorer-g1-rev2','prairie-soleil-explorer-v1-rev2']}),{code:'AI_CONTENT_UNAVAILABLE'});
});
test('JSON invalide : secours uniquement si cours identique',async t=>{
  t.mock.method(ai,'generateAIResponse',async()=>'{invalid');
  assert.equal((await generateExercises(ctx,lesson)).source,'fallback');await assert.rejects(generateExercises(ctx,differentLesson),{code:'AI_CONTENT_UNAVAILABLE'});
});
test('Groq indisponible : cours et exercices de secours coherents',async t=>{
  t.mock.method(ai,'generateAIResponse',async()=>{throw Error('offline');});
  const generated=await generateLesson(ctx);const exercises=await generateExercises(ctx,generated);assert.equal(generated.source,'fallback');assert.equal(exercises.source,'fallback');assert.equal(exercises.questions.length,5);
  for(const q of exercises.questions) assert.equal(q.objectiveId,'prairie-soleil-explorer-g1-rev2');
});


test('Retry : options dupliquees puis corrigees', async t => {
  let calls = 0;

  t.mock.method(ai, 'generateAIResponse', async (system, user) => {
    calls++;

    const data = structuredClone(raw());

    if (calls === 1) {
      data.questions[0].options[1].label =
        data.questions[0].options[0].label;

      return data;
    }

    assert.match(system, /Duplicate option labels/);

    const targets = JSON.parse(user).targets;

    assert.equal(targets.length, 1);
    assert.equal(targets[0].id, data.questions[0].id);

    return {
      questions: [data.questions[0]]
    };
  });

  const out = await generateExercises(ctx, lesson);

  assert.equal(out.source, 'ai');
  assert.equal(out.questions.length, 5);
  assert.equal(calls, 2);
});

test('Retry : panne API sans deuxieme appel', async t => {
  const mock = t.mock.method(
    ai, 'generateAIResponse',
    async () => { throw new Error('offline'); }
  );

  const out = await generateExercises(ctx, lesson);

  assert.equal(out.source, 'fallback');
  assert.equal(mock.mock.callCount(), 1);
});


test('Retry cible : deux questions corrigees et trois conservees', async t => {
  const expected = structuredClone(raw());
  let calls = 0;

  t.mock.method(ai, 'generateAIResponse', async (system, user) => {
    calls++;

    const data = structuredClone(expected);

    if (calls === 1) {
      for (const i of [0, 3]) {
        data.questions[i].options[1].label =
          data.questions[i].options[0].label;
      }

      return data;
    }

    const targets = JSON.parse(user).targets;

    assert.equal(targets.length, 2);

    return {
      questions: [
        data.questions[0],
        data.questions[3]
      ]
    };
  });

  const out = await generateExercises(ctx, lesson);

  assert.equal(out.source, 'ai');
  assert.equal(calls, 2);
  assert.deepEqual(out.questions.map(q=>({...q,options:[...q.options].sort((a,b)=>a.id.localeCompare(b.id))})), expected.questions);
});


test('Retry cible : enonces dupliques', async t => {
  const expected = structuredClone(raw());
  let calls = 0;

  t.mock.method(ai, 'generateAIResponse', async (system, user) => {
    calls++;

    const data = structuredClone(expected);

    if (calls === 1) {
      data.questions[1].question =
        data.questions[0].question;

      return data;
    }

    const payload = JSON.parse(user);

    assert.equal(payload.targets.length, 1);

    assert.equal(
      payload.targets[0].id,
      expected.questions[1].id
    );

    assert.equal(payload.reservedQuestions.length, 4);

    assert.ok(
      payload.reservedQuestions.includes(
        expected.questions[0].question
      )
    );

    assert.match(system, /reservedQuestions/);

    return {
      questions: [expected.questions[1]]
    };
  });

  const out = await generateExercises(ctx, lesson);

  assert.equal(out.source, 'ai');
  assert.equal(calls, 2);
  assert.deepEqual(out.questions.map(q=>({...q,options:[...q.options].sort((a,b)=>a.id.localeCompare(b.id))})), expected.questions);
});

test('Retry cible : doublon persistant refuse', async t => {
  const expected = structuredClone(raw());
  let calls = 0;

  t.mock.method(ai, 'generateAIResponse', async () => {
    calls++;

    const data = structuredClone(expected);

    data.questions[1].question =
      data.questions[0].question;

    if (calls === 1) {
      return data;
    }

    return {
      questions: [data.questions[1]]
    };
  });

  await assert.rejects(
    generateExercises(ctx, differentLesson),
    {code:'AI_CONTENT_UNAVAILABLE'}
  );

  assert.equal(calls, 2);
});


test('DifficultyPlan : transmission et respect du plan', async t => {
  const plan = Object.fromEntries(
    lesson.objectiveIds.map(id => [id, 'medium'])
  );

  const mock = t.mock.method(
    ai, 'generateAIResponse',
    async (system, user) => {
      assert.deepEqual(JSON.parse(user).difficultyPlan, plan);

      const data = structuredClone(raw());

      for (const q of data.questions) {
        q.difficulty = 'Medium';
      }

      return data;
    }
  );

  const out = await generateExercises(ctx, lesson, plan);

  assert.equal(out.source, 'ai');
  assert.ok(out.questions.every(q => q.difficulty === 'Medium'));
  assert.equal(mock.mock.callCount(), 1);
});

test('DifficultyPlan : plan invalide sans appel IA', async t => {
  const mock = t.mock.method(
    ai, 'generateAIResponse',
    async () => raw()
  );

  for (const plan of [null, [], {}, {unknown:'hard'}]) {
    await assert.rejects(
      generateExercises(ctx, lesson, plan),
      {code:'VALIDATION'}
    );
  }

  assert.equal(mock.mock.callCount(), 0);
});

test('DifficultyPlan : difficulte incorrecte puis corrigee', async t => {
  const plan = Object.fromEntries(
    lesson.objectiveIds.map(id => [id, 'hard'])
  );

  let calls = 0;

  t.mock.method(ai, 'generateAIResponse', async (system, user) => {
    calls++;

    assert.deepEqual(JSON.parse(user).difficultyPlan, plan);

    const data = structuredClone(raw());

    for (const q of data.questions) {
      q.difficulty = calls === 1 ? 'Easy' : 'Hard';
    }

    return data;
  });

  const out = await generateExercises(ctx, lesson, plan);

  assert.equal(out.source, 'ai');
  assert.equal(calls, 2);
  assert.ok(out.questions.every(q => q.difficulty === 'Hard'));
});

test('DifficultyPlan : conservation pendant la correction ciblee', async t => {
  const plan = Object.fromEntries(
    lesson.objectiveIds.map(id => [id, 'medium'])
  );

  let calls = 0;

  t.mock.method(ai, 'generateAIResponse', async (system, user) => {
    calls++;

    const payload = JSON.parse(user);

    assert.deepEqual(payload.difficultyPlan, plan);

    const data = structuredClone(raw());

    for (const q of data.questions) {
      q.difficulty = 'Medium';
    }

    if (calls === 1) {
      data.questions[0].options[1].label =
        data.questions[0].options[0].label;

      return data;
    }

    assert.equal(payload.targets.length, 1);

    return {questions:[data.questions[0]]};
  });

  const out = await generateExercises(ctx, lesson, plan);

  assert.equal(out.source, 'ai');
  assert.equal(calls, 2);
  assert.ok(out.questions.every(q => q.difficulty === 'Medium'));
});


test('DifficultyPlan : corrige ensemble doublon et question hors plan', async t => {
  const plan = Object.fromEntries(lesson.objectiveIds.map(id => [id, 'medium']));
  let calls = 0;
  t.mock.method(ai, 'generateAIResponse', async (system, user, schema) => {
    calls++;
    assert.deepEqual(schema.properties.questions.items.properties.difficulty.enum, ['Medium']);
    const data = structuredClone(raw());
    for (const q of data.questions) q.difficulty = 'Medium';
    if (calls === 1) {
      data.questions[0].options[1].label = data.questions[0].options[0].label;
      data.questions[0].difficulty = 'Easy';
      data.questions[2].difficulty = 'Hard';
      return data;
    }
    const payload = JSON.parse(user);
    assert.deepEqual(payload.targets.map(q => q.id), [data.questions[0].id, data.questions[2].id]);
    assert.ok(payload.targets.every(q => q.difficulty === 'Medium'));
    assert.equal(payload.reservedQuestions.length, 3);
    return {questions:[data.questions[0], data.questions[2]]};
  });
  const result = await generateExercises(ctx, lesson, plan);
  assert.equal(result.source, 'ai');
  assert.equal(calls, 2);
  assert.ok(result.questions.every(q => q.difficulty === 'Medium'));
});

test('Schema de difficulte isole : pas de mutation du schema partage', () => {
  const {exercisesSchema, repairSchema, withDifficulty} = require('../services/ai-schemas');
  assert.deepEqual(withDifficulty(exercisesSchema, ['Medium', 'Medium']).properties.questions.items.properties.difficulty.enum, ['Medium']);
  assert.deepEqual(withDifficulty(repairSchema, ['Hard']).properties.questions.items.properties.difficulty.enum, ['Hard']);
  assert.deepEqual(withDifficulty(exercisesSchema, ['Easy', 'Hard']).properties.questions.items.properties.difficulty.enum, ['Easy', 'Medium', 'Hard']);
  assert.deepEqual(exercisesSchema.properties.questions.items.properties.difficulty.enum, ['Easy', 'Medium', 'Hard']);
});
