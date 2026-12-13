require("dotenv").config();

const API_URL = "https://api.groq.com/openai/v1/chat/completions";

function safeProviderCode(payload) {
    const code = payload?.error?.code || payload?.error?.type;
    return typeof code === "string" && /^[a-zA-Z0-9_.-]{1,80}$/.test(code)
        ? code
        : "provider_error";
}

async function readProviderError(response) {
    try {
        return safeProviderCode(await response.json());
    } catch {
        return "provider_error";
    }
}

async function sendCompletion(systemPrompt, userPrompt, jsonMode = true) {
    const body = {
        model: process.env.AI_MODEL,
        messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
        ],
        temperature: 0.2,
        // Leave enough room for five exercises and short explanations.
        max_completion_tokens: 2400
    };

    if (jsonMode) body.response_format = { type: "json_object" };

    return fetch(API_URL, {
        method: "POST",
        headers: {
            "Authorization": \`Bearer \${process.env.API_KEY}\`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30000)
    });
}

async function generateAIResponse(systemPrompt, userPrompt) {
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
        response = await sendCompletion(systemPrompt, userPrompt, true);
    } catch (error) {
        // Never log prompts, credentials, or provider request headers.
        console.error("[Groq] Request failed:", error?.name || "NetworkError");
        throw error;
    }

    if (!response.ok) {
        const providerCode = await readProviderError(response);

        // Some model responses fail Groq's JSON-mode validation. Retry once
        // without response_format; all CurioFun prompts already require JSON,
        // and the application performs its own strict validation after parsing.
        if (response.status === 400 && providerCode === "json_validate_failed") {
            console.warn("[Groq] JSON-mode validation failed; retrying in prompt-guided JSON mode");
            try {
                response = await sendCompletion(systemPrompt, userPrompt, false);
            } catch (error) {
                console.error("[Groq] JSON fallback request failed:", error?.name || "NetworkError");
                throw error;
            }
        } else {
            console.error(\`[Groq] HTTP \${response.status} (\${providerCode})\`);
            const error = new Error(\`Erreur API Groq : \${response.status}\`);
            error.status = response.status;
            error.providerCode = providerCode;
            throw error;
        }
    }

    if (!response.ok) {
        const providerCode = await readProviderError(response);
        console.error(\`[Groq] HTTP \${response.status} after JSON fallback (\${providerCode})\`);
        const error = new Error(\`Erreur API Groq : \${response.status}\`);
        error.status = response.status;
        error.providerCode = providerCode;
        throw error;
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
        console.error("[Groq] Provider returned empty content");
        throw new Error("Reponse IA vide");
    }

    try {
        return JSON.parse(content);
    } catch (error) {
        console.error("[Groq] Provider returned invalid JSON");
        throw error;
    }
}

module.exports = { generateAIResponse };
