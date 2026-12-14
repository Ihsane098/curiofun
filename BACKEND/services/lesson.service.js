'use strict';
const ai=require('./ai.service');
const {validateContext,validateLesson,unavailable,promptContext,COMMON_PROMPT,LEVEL_GUIDE}=require('./ai-content-validation.service');
const {fallbackLesson}=require('../data/fallback-lessons');

async function generateLesson(context) {
  const ctx=validateContext(context);
  const system = [
    COMMON_PROMPT,
    LEVEL_GUIDE[ctx.level],
    "Create a mini-lesson covering 1 to 3 supplied objectives.",
    "Include at least one weak objective if any.",
    "Use the world theme as a setting without changing the learning objective.",
    "Write introduction, explanation and summary in the specified helper language.",
    "Keep the title and learning examples in English.",
    "Teach the exact rule needed for the objective, using accurate and natural examples.",
    "For grammar, explain the correct English rule before giving examples.",
    "When relevant, teach be with am, is and are.",
    "For comparatives, teach short adjectives with -er than and longer adjectives with more + adjective + than.",
    "Correct examples: tall becomes taller, big becomes bigger, happy becomes happier, beautiful becomes more beautiful.",
    "Teach only rules relevant to the selected objectives.",
    "Maximum lengths: title 100, introduction 180, explanation 650, summary 220 characters.",
    "For present simple affirmative sentences, distinguish the base verb from third-person singular forms with -s or -es, changing consonant + y to -ies when appropriate. Explain do and does only in their appropriate grammatical contexts.",
    "Avoid misleading rules, unnatural sentences and unnecessary terminology.",
    "Use 2 to 4 vocabulary items and 2 to 3 translated examples.",
    "Keep introduction, explanation and summary short and suitable for children.",
    "Before returning JSON, check grammar, translations and consistency between the rule and examples.",
    "Output exactly {title,level,worldId,objectiveIds,introduction,explanation,vocabulary:[{en,translation}],examples:[{en,translation}],summary}."
  ].join(" ");
  try {
    const user = JSON.stringify(promptContext(ctx));
    const instructions = system +
      ' Introduction, explanation and summary must be entirely in the helper language.' +
      ' Translate vocabulary accurately without changing its grammatical form.' +
      ' Verify English grammar rules and their examples before returning JSON.';

    let correction = '';

    for (let attempt = 0; attempt < 2; attempt++) {
      const raw = await ai.generateAIResponse(
        instructions + correction, user, null, 3000
      );

      try {
        return {...validateLesson(raw,ctx),source:'ai'};
      } catch (error) {
        if (error.code !== 'AI_INVALID_RESPONSE' ||
            attempt === 1) {
          throw error;
        }

        correction =
          ' The previous lesson failed validation.' +
          ' Regenerate the complete lesson.' +
          ' Respect all field lengths, objective IDs,' +
          ' language requirements and JSON structure.';
      }
    }
  } catch {
    const fallback=fallbackLesson(ctx);
    if(fallback) return {...validateLesson(fallback,ctx),source:'fallback'};
    return unavailable();
  }
}
module.exports={generateLesson};
