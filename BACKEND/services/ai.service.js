"use strict";

require("dotenv").config();

const API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_TIMEOUT_MS = 30000;

async function generateAIResponse(systemPrompt, userPrompt, options = {}) {
    if (!process.env.API_KEY) throw new Error("Cle API manquante");
    if (!process.env.AI_MODEL) throw new Error("Modele IA manquant");

    const callerSignal = options?.signal;
    const controller = new AbortController();
    const abortFromCaller = () => {
        controller.abort(callerSignal.reason || Object.assign(
            new Error("Client disconnected"),
            { name: "AbortError" }
        ));
    };

    if (callerSignal?.aborted) {
        abortFromCaller();
    } else if (callerSignal) {
        callerSignal.addEventListener("abort", abortFromCaller, { once: true });
    }

    const timeout = setTimeout(() => {
        controller.abort(Object.assign(
            new Error("Delai maximum Groq depasse"),
            { name: "TimeoutError", code: "AI_TIMEOUT" }
        ));
    }, GROQ_TIMEOUT_MS);

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                Authorization: "Bearer " + process.env.API_KEY,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: process.env.AI_MODEL,
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt }
                ],
                temperature: 0.2,
                reasoning_effort: "low",
                include_reasoning: false,
                max_completion_tokens: 1500,
                response_format: { type: "json_object" }
            }),
            signal: controller.signal
        });

        if (!response.ok) {
            const error = new Error("Erreur API Groq : " + response.status);
            error.status = response.status;
            throw error;
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;
        if (!content) throw new Error("Reponse IA vide");
        return JSON.parse(content);
    } finally {
        clearTimeout(timeout);
        if (callerSignal) callerSignal.removeEventListener("abort", abortFromCaller);
    }
}

module.exports = { generateAIResponse, GROQ_TIMEOUT_MS };
