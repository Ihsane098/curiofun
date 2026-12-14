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

async function test() {
    console.time("Generation");

    try {
        const result = await generateExercises(context, lesson);

        console.log("SOURCE:", result.source);
        console.log("QUESTIONS:", result.questions.length);
        console.log(JSON.stringify(result, null, 2));

    } catch (error) {
        console.error("CODE:", error.code);
        console.error("ERREUR:", error.message);
    } finally {
        console.timeEnd("Generation");
    }
}

test();