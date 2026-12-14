"use strict";

const string = { type: "string" };

function object(properties) {
    return {
        type: "object",
        properties,
        required: Object.keys(properties),
        additionalProperties: false
    };
}

function array(items) {
    return {
        type: "array",
        items
    };
}

const optionSchema = object({
    id: {
        type: "string",
        enum: ["A", "B", "C"]
    },
    label: string
});

const questionSchema = object({
    id: string,
    objectiveId: string,
    category: {
        type: "string",
        enum: ["Vocabulary", "Grammar", "Reading", "Speaking"]
    },
    difficulty: {
        type: "string",
        enum: ["Easy", "Medium", "Hard"]
    },
    question: string,
    options: array(optionSchema),
    correctOptionId: {
        type: "string",
        enum: ["A", "B", "C"]
    },
    explanation: string
});

const exercisesSchema = object({
    title: string,
    level: string,
    worldId: string,
    questions: array(questionSchema)
});

const repairSchema = object({
    questions: array(questionSchema)
});

// Constrain the JSON schema whenever every requested question has the same
// difficulty. Mixed plans still require objective-by-objective validation.
function withDifficulty(schema, difficulties) {
    const values = [...new Set(difficulties ?? [])];
    if (values.length !== 1) return schema;
    if (!["Easy", "Medium", "Hard"].includes(values[0])) {
        throw new Error("Difficulte schema invalide");
    }
    const copy = structuredClone(schema);
    copy.properties.questions.items.properties.difficulty.enum = values;
    return copy;
}

module.exports = {
    exercisesSchema,
    repairSchema,
    withDifficulty
};