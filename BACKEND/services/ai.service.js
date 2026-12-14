
"use strict";

require("dotenv").config();

const API_URL =
    "https://api.groq.com/openai/v1/chat/completions";

// Recuperation securisee du code d'erreur Groq
function safeProviderCode(payload) {
    const code = payload?.error?.code || payload?.error?.type;

    return typeof code === "string" &&
        /^[a-zA-Z0-9_.-]{1,80}$/.test(code)
        ? code
        : "provider_error";
}

// Envoi d'une requete unique a Groq
async function generateAIResponseOnce(
    systemPrompt,
    userPrompt,
    schema = null,
    maxTokens = 1500,
    jsonMode = true
) {
    if (!Number.isSafeInteger(maxTokens) || maxTokens < 1 || maxTokens > 4000) {
        throw new Error('Plafond de tokens invalide');
    }
    if (!process.env.API_KEY) {
        console.error("[Groq] API key is missing");
        throw new Error("Cle API manquante");
    }

    if (!process.env.AI_MODEL) {
        console.error("[Groq] Model is missing");
        throw new Error("Modele IA manquant");
    }

    let response;

    try {
        response = await fetch(API_URL, {
            method: "POST",

            headers: {
                "Authorization": `Bearer ${process.env.API_KEY}`,
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                model: process.env.AI_MODEL,

                messages: [
                    {
                        role: "system",
                        content: systemPrompt
                    },
                    {
                        role: "user",
                        content: userPrompt
                    }
                ],

                temperature: 0.2,

                reasoning_effort: "low",

                max_completion_tokens: maxTokens,

                response_format: schema
                    ? {
                        type: "json_schema",
                        json_schema: {
                            name: "curiofun_content",
                            strict: true,
                            schema: schema
                        }
                    }
                    : jsonMode ? {
                        type: "json_object"
                    } : undefined
            }),

            signal: AbortSignal.timeout(30000)
        });

    } catch (error) {
        console.error(
            "[Groq] Request failed:",
            error?.name || "NetworkError"
        );

        throw error;
    }

    // Gestion des erreurs HTTP
    if (!response.ok) {
        let providerCode = "provider_error";

        try {
            providerCode = safeProviderCode(
                await response.json()
            );
        } catch {
            // Le statut HTTP reste disponible.
        }

        console.error(
            `[Groq] HTTP ${response.status} (${providerCode})`
        );

        const error = new Error(
            `Erreur API Groq : ${response.status}`
        );

        error.status = response.status;
        error.providerCode = providerCode;
        error.retryAfter = response.headers.get("retry-after");

        throw error;
    }

    const data = await response.json();

    // Suivi de la consommation des tokens
    console.log("[Groq] Usage:", {
        input_tokens: data.usage?.prompt_tokens,
        output_tokens: data.usage?.completion_tokens,
        total_tokens: data.usage?.total_tokens,
        finish_reason: data.choices?.[0]?.finish_reason,
        remaining_tokens: response.headers.get(
            "x-ratelimit-remaining-tokens"
        )
    });

    if (data.choices?.[0]?.finish_reason === 'length') {
        throw Object.assign(new Error('Reponse IA tronquee'), { code: 'AI_TRUNCATED_RESPONSE' });
    }
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
        console.error(
            "[Groq] Provider returned empty content"
        );

        throw Object.assign(new Error("Reponse IA vide"), { code: 'AI_INVALID_JSON' });
    }

    try {
        return JSON.parse(content);

    } catch (error) {
        console.error(
            "[Groq] Provider returned invalid JSON"
        );

        throw Object.assign(new Error('JSON IA invalide'), { code: 'AI_INVALID_JSON' });
    }
}

// Gestion des nouvelles tentatives automatiques
async function generateAIResponse(
    systemPrompt,
    userPrompt,
    schema = null,
    maxTokens = 1500
) {
    try {
        return await generateAIResponseOnce(
            systemPrompt,
            userPrompt,
            schema,
            maxTokens
        );

    } catch (error) {
        let delay = 0;

        // Erreur de validation JSON
        if (
            (error.status === 400 &&
            error.providerCode === "json_validate_failed") ||
            ['AI_INVALID_JSON', 'AI_TRUNCATED_RESPONSE'].includes(error.code)
        ) {
            delay = 500;

        // Limitation temporaire de Groq
        } else if (error.status === 429) {

            if (!error.retryAfter) {
                throw error;
            }

            const seconds = /^\d+(?:\.\d+)?$/.test(error.retryAfter.trim())
                ? Number(error.retryAfter) : NaN;

            delay = Number.isFinite(seconds)
                ? seconds * 1000
                : Date.parse(error.retryAfter) - Date.now();

            if (!Number.isFinite(delay) || delay > 3000) {
                throw error;
            }

            delay = Math.max(500, delay);

        } else {
            throw error;
        }

        console.warn("[Groq] Retry:", {
            status: error.status,
            delay_ms: delay
        });

        await new Promise(
            resolve => setTimeout(resolve, delay)
        );

        // Une seule nouvelle tentative
        return generateAIResponseOnce(
            systemPrompt,
            userPrompt,
            schema,
            maxTokens,
            !(error.status === 400 && error.providerCode === "json_validate_failed" && !schema)
        );
    }
}

module.exports = {
    generateAIResponse
};
