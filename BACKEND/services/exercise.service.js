'use strict';
const ai = require('./ai.service');
const { exercisesSchema, repairSchema, withDifficulty } = require('./ai-schemas');
const { validateContext, validateLesson, validateExercises, unavailable, promptContext, COMMON_PROMPT, LEVEL_GUIDE } = require('./ai-content-validation.service');
const { fallbackExercises } = require('../data/fallback-exercises');
const {validateExerciseQuality,balanceOptions,COMPARATIVE_ID}=require('./exercise-quality.service');
const {COMPARATIVE_STEMS,trustedComparativeContent}=require('../data/comparative-content');

const difficultyLabel = value => value.charAt(0).toUpperCase() + value.slice(1);

function duplicateRepairPlan(raw, ctx, lesson, difficultyPlan) {
  let data = raw;

  if (typeof raw === 'string') {
    if (raw.length > 30000) return null;
    try {
      data = JSON.parse(raw);
    } catch {
      return null;
    }
  }

  if (!data || !Array.isArray(data.questions) ||
    data.questions.length !== 5) {
    return null;
  }

  const targets = [];
  const ids = new Set();

  for (const q of data.questions) {
    if (!q || typeof q.id !== 'string' ||
      !/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(q.id) ||
      ids.has(q.id)) {
      return null;
    }

    ids.add(q.id);

    const objective = ctx.objectives.find(
      o => o.id === q.objectiveId
    );

    if (!objective ||
      !lesson.objectiveIds.includes(q.objectiveId) ||
      q.category !== objective.category ||
      !['Easy', 'Medium', 'Hard'].includes(q.difficulty)) {
      return null;
    }

    if (!Array.isArray(q.options) ||
      q.options.length !== 3 ||
      q.options.some(o => !o || typeof o.label !== 'string')) {
      return null;
    }

    const labels = q.options.map(o =>
      o.label.normalize('NFKC')
        .toLowerCase()
        .replace(/\s+/gu, ' ')
        .trim()
    );

    const expectedDifficulty = difficultyPlan
      ? difficultyLabel(difficultyPlan[q.objectiveId])
      : q.difficulty;
    // Structural validation may fail on duplicate options before the global
    // difficulty check runs. Do not keep any off-plan questions in the set.
    if (new Set(labels).size !== 3 || q.difficulty !== expectedDifficulty) {
      targets.push({
        id: q.id,
        objectiveId: q.objectiveId,
        category: q.category,
        difficulty: expectedDifficulty
      });
    }
  }

  const targetIds = new Set(targets.map(q => q.id));
  const reservedQuestions = [];
  const seenQuestions = new Set();

  for (const q of data.questions) {
    if (targetIds.has(q.id)) continue;

    if (typeof q.question !== 'string' ||
      q.question.length > 200) {
      return null;
    }

    const normalized = q.question
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\p{P}\p{S}]+/gu, ' ')
      .replace(/\s+/gu, ' ')
      .trim();

    if (!normalized || seenQuestions.has(normalized)) {
      targets.push({
        id: q.id,
        objectiveId: q.objectiveId,
        category: q.category,
        difficulty: q.difficulty
      });

      targetIds.add(q.id);
    } else {
      seenQuestions.add(normalized);
      reservedQuestions.push(q.question);
    }
  }

  return targets.length
    ? { data, targets, reservedQuestions }
    : null;
}

function mergeRepairedQuestions(plan, response) {
  const data = typeof response === 'string'
    ? JSON.parse(response)
    : response;

  if (!data || !Array.isArray(data.questions) ||
    data.questions.length !== plan.targets.length) {
    throw new Error('Nombre de corrections incorrect');
  }

  const replacements = new Map();

  for (const q of data.questions) {
    const target = q && plan.targets.find(x => x.id === q.id);

    if (!target || replacements.has(q.id) ||
      q.objectiveId !== target.objectiveId ||
      q.category !== target.category ||
      q.difficulty !== target.difficulty) {
      throw new Error('Correction incompatible');
    }

    replacements.set(q.id, q);
  }

  return {
    ...plan.data,
    questions: plan.data.questions.map(
      q => replacements.get(q.id) || q
    )
  };
}

async function generateExercises(context, lesson, difficultyPlan) {
  const ctx = validateContext(context);
  const checked = validateLesson(lesson, ctx, 'VALIDATION');

  let target;

  if (difficultyPlan !== undefined) {
    if (
      !difficultyPlan ||
      typeof difficultyPlan !== 'object' ||
      Array.isArray(difficultyPlan) ||
      Object.keys(difficultyPlan).length !== checked.objectiveIds.length ||
      checked.objectiveIds.some(id =>
        !Object.hasOwn(difficultyPlan, id) ||
        !['easy', 'medium', 'hard'].includes(difficultyPlan[id])
      )
    ) {
      throw Object.assign(
        new Error('Plan de difficulte invalide'),
        { code: 'VALIDATION' }
      );
    }

    target = Object.fromEntries(
      checked.objectiveIds.map(id => [id, difficultyPlan[id]])
    );
  }
  const system = [
    COMMON_PROMPT,
    LEVEL_GUIDE[ctx.level],
    "Generate exactly five distinct multiple-choice questions based on the supplied lesson.",
    "Cover every lesson objective and reinforce weak objectives when possible.",
    "Use new examples that test the same knowledge instead of copying lesson sentences verbatim.",
    "Write clear and complete English questions with one unambiguous task.",
    "Never reveal the correct answer in the question.",
    "Use explicit instructions for sentence completion or sentence selection.",
    "Each question must contain exactly three distinct options with IDs A, B, C and exactly one correct answer.",
    "Use plausible but clearly incorrect distractors.",
    "For grammar questions, test the target grammatical rule rather than general knowledge.",
    "For comparative adjectives, provide the base adjective explicitly in the question.",
    "For comparative formation exercises, all three options must use different grammatical forms of the same adjective.",
    "Never use different valid adjectives as distractors in comparative formation exercises.",
    "Never use subjective or scientifically uncertain comparisons.",
    "Verify that exactly one option is grammatically and contextually correct.",
    "Never include the correct answer directly in the question.",
    "Distribute correct answers across A, B and C.",
    "Use accurate English grammar rules in explanations written in the helper language.",
    "For negation with do or does, use auxiliary + not + base verb.",
    "For comparatives, use -er than or more + adjective + than as appropriate.",
    "Apply these rules only when relevant.",
    "Do not propagate grammatical mistakes from the lesson.",
    "Use plain text and compact explanations, preferably under 120 characters.",
    "Write each explanation entirely in the helper language, except English words or examples being taught.",
    "Explain why the correct answer is correct. Never confuse grammatical persons or pronouns.",
    "Difficulty must reflect actual cognitive complexity within the learner CEFR level.",
    "Easy: direct recognition or recall.",
    "Medium: application in a new sentence or context.",
    "Hard: contextual reasoning or a more complex application of the same objective.",
    "Do not label a simple recall question Hard merely to vary difficulty.",
    "Do not claim to assess pronunciation or speaking performance from a QCM.",
    "Keep questions, options and explanations compact to fit the token budget.",
    "Before returning JSON, verify every correctOptionId and its explanation.",
    "Output exactly {title,level,worldId,questions:[{id,objectiveId,category,difficulty,question,options:[{id,label}],correctOptionId,explanation}]}."
  ].join(" ");
  try {
    const user = JSON.stringify({
      context: promptContext(ctx),
      lesson: checked,
      ...(target ? { difficultyPlan: target } : {})
    });

    const comparativeInstructions = checked.objectiveIds.includes(COMPARATIVE_ID)
      ? ' For objective '+COMPARATIVE_ID+', use a sentence with ___ than and the base adjective in parentheses at the very end, e.g. A whale is ___ than a dolphin. (big). Use exactly the base adjective, its comparative and its superlative as the three options. For big: big, bigger, biggest. For dangerous: dangerous, more dangerous, most dangerous. Never use more + short adjective as a distractor. Use measurable comparisons such as big, fast, tall, heavy, long, or dangerous in a specific factual context. Avoid subjective comparisons such as friendly, smart, beautiful, brave. Do not claim that an answer is wrong if it is another accepted comparative. Explanations must not refer to option letters. Select distinct question stems EXACTLY from this editorial list, without changing the text or adjective: '+JSON.stringify(COMPARATIVE_STEMS)+'. Do not invent animal comparisons. The server supplies the definitive grammar explanation.'
      : '';
    const instructions = system + comparativeInstructions +
      (target
        ? ' Follow difficultyPlan for every question. easy=Easy, medium=Medium, hard=Hard. Difficulty is relative to the CEFR and objective.'
        : '') +
      ' Check each option by inserting it into the question.' +
      ' Exactly one option must be grammatically and semantically correct.' +
      ' All three option labels must be different.' +
      ' Avoid ambiguous questions and subjective comparisons.' +
      ' Every question must have a unique complete question stem.' +
      ' Never repeat generic stems such as Which sentence is correct.' +
      ' For grammar, prefer distinct sentences with one blank.' +
      ' Keep the same subject and context across the three options.' +
      ' Prefer filling the target grammar form rather than choosing an arbitrary noun.' +
      ' Ensure every explanation matches the actual answer and grammar rule.';

    let correction = '';
    let repairPlan = null;

    for (let attempt = 0; attempt < 2; attempt++) {
      let raw;

      if (repairPlan) {
        const repairPrompt = [
          COMMON_PROMPT,
          LEVEL_GUIDE[ctx.level],
          'The previous exercise set failed validation.',
          'Duplicate option labels or duplicate question stems were detected.',
          'The reservedQuestions field contains questions already retained.',
          'Never repeat or paraphrase a reserved question.',
          'Every replacement must have a distinct complete question stem.',
          'Replacements must also be distinct from each other.',
          'Avoid generic repeated stems.',
          'Use different subjects and concrete situations.',
          'Generate replacements ONLY for the supplied targets.',
          'Return exactly the requested number of questions.',
          'Preserve each target id, objectiveId and category.',
          'Generate a question at the exact difficulty requested by each target. The target difficulty is authoritative, not the previous question difficulty. Respect difficultyPlan when provided.',
          'Use a new question with one unambiguous correct answer.',
          'For grammar, prefer a sentence with one blank.',
          'Provide three different options with IDs A, B and C.',
          'Check that both distractors are incorrect.',
          'Explain the answer in the helper language.',
          'Return only JSON: {questions:[{id,objectiveId,category,difficulty,question,options:[{id,label}],correctOptionId,explanation}]}'
        ].join(' ') + comparativeInstructions;

        const repaired = await ai.generateAIResponse(
          repairPrompt,
          JSON.stringify({
            context: promptContext(ctx),
            lesson: checked,
            targets: repairPlan.targets,
            reservedQuestions: repairPlan.reservedQuestions,
            ...(target ? { difficultyPlan: target } : {})
          }),
          withDifficulty(repairSchema, repairPlan.targets.map(q => q.difficulty)),
          4000
        );

        raw = mergeRepairedQuestions(repairPlan, repaired);
      } else {
        raw = await ai.generateAIResponse(
          instructions + correction,
          user,
          withDifficulty(exercisesSchema, target ? Object.values(target).map(difficultyLabel) : []),
          4000
        );
      }

      try {
        const validated = trustedComparativeContent(validateExerciseQuality(validateExercises(raw, ctx, checked)), ctx.helperLanguage);

        if (target && validated.questions.some(
          q => q.difficulty.toLowerCase() !== target[q.objectiveId]
        )) {
          throw Object.assign(
            new Error('Difficulte hors plan'),
            { code: 'AI_INVALID_RESPONSE' }
          );
        }

        return {
          ...balanceOptions(validated),
          source: 'ai'
        };
      } catch (error) {
        if (error.code === 'AI_INVALID_RESPONSE') {
          console.warn("[Exercises] Validation:", {
            attempt: attempt + 1,
            reason: error.message
          });
        }

        if (error.code !== 'AI_INVALID_RESPONSE' ||
          attempt === 1) {
          throw error;
        }

        correction =
          ' The previous exercise set failed validation: ' + error.message + '.' +
          ' Regenerate all five questions.' +
          ' Check unique IDs, distinct options,' +
          ' correct answers, objective IDs and field lengths.';

        if (
          error.message === 'options.label : doublon' ||
          error.message === 'questions.question : doublon'
        ) {
          repairPlan = duplicateRepairPlan(raw, ctx, checked, target);

          correction +=
            ' Duplicate option labels were detected.' +
            ' Every question must have three different options.' +
            ' Regenerate every off-plan question at the requested difficulty.';
        }
      }
    }
  } catch (error) {
    console.error("[Exercises] Generation failed:", error?.status || error?.code || error?.name || "unknown_error");
    const fallback = fallbackExercises(ctx, checked);
    if (fallback) return { ...balanceOptions(trustedComparativeContent(validateExerciseQuality(validateExercises(fallback, ctx, checked)), ctx.helperLanguage)), source: 'fallback', ...(fallback.formativeOnly ? {formativeOnly:true} : {}) };
    return unavailable();
  }
}
// Retour public facultatif : le backend doit conserver la version integrale cote serveur.
function toPublicExercises(exercises) {
  return {
    title: exercises.title, level: exercises.level, worldId: exercises.worldId, source: exercises.source,
    questions: exercises.questions.map(q => ({
      id: q.id, objectiveId: q.objectiveId, category: q.category, difficulty: q.difficulty, question: q.question,
      options: q.options.map(o => ({ id: o.id, label: o.label }))
    }))
  };
}
module.exports = { generateExercises, toPublicExercises };
