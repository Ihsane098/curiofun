const { generateExercises } = require("./services/exercise.service");

const context = {
    level: "Adventurer",
    worldId: "prairie-soleil",
    schoolYear: 5,
    helperLanguage: "fr",
    objectives: [
        {
            id: "prairie-soleil-adventurer-g1-rev2",
            title: "Comparer deux animaux",
            category: "Grammar",
            description: "Use comparative adjectives to compare animals."
        }
    ],
    weakTopics: [],
    masteredTopics: []
};

const lesson = {
    title: "Comparing Animals",
    level: "Adventurer",
    worldId: "prairie-soleil",
    objectiveIds: ["prairie-soleil-adventurer-g1-rev2"],
    introduction: "Apprenons à comparer les animaux.",
    explanation: "Pour comparer deux animaux, on utilise un adjectif comparatif suivi de than.",
    vocabulary: [
        { en: "bigger", translation: "plus grand" },
        { en: "faster", translation: "plus rapide" }
    ],
    examples: [
        {
            en: "A lion is bigger than a cat.",
            translation: "Un lion est plus grand qu'un chat."
        },
        {
            en: "A rabbit is faster than a turtle.",
            translation: "Un lapin est plus rapide qu'une tortue."
        }
    ],
    summary: "Utilise le comparatif suivi de than."
};

const requestedDifficulty = process.argv[2];
if (requestedDifficulty !== undefined && !["easy", "medium", "hard"].includes(requestedDifficulty)) {
    console.error("Usage: node test-groq-exercises.js [easy|medium|hard]");
    process.exit(2);
}
const difficultyPlan = requestedDifficulty ? { [context.objectives[0].id]: requestedDifficulty } : undefined;

async function test() {
    console.time("Generation");

    try {
        console.log("DIFFICULTY PLAN:", difficultyPlan ?? "automatic");
        const result = await generateExercises(context, lesson, difficultyPlan);

        console.log("SOURCE:", result.source);
        console.log("QUESTIONS:", result.questions.length);
        console.log(JSON.stringify(result, null, 2));
        if (result.source !== "ai") {
            console.warn("Groq smoke test: fallback used, live AI generation not confirmed.");
            process.exitCode = 1;
        }

    } catch (error) {
        console.error("CODE:", error.code);
        console.error("ERREUR:", error.message);
        process.exitCode = 1;
    } finally {
        console.timeEnd("Generation");
    }
}

test();