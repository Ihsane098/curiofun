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

module.exports = {
    exercisesSchema,
    repairSchema
};