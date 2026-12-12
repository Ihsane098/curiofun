/* =====================================================================
   CURIOFUN API CLIENT
   Le navigateur communique uniquement avec le backend CurioFun.
   La clé Groq reste exclusivement dans BACKEND/.env.
===================================================================== */

function getCurioFunApiBaseUrl() {
    const configuredUrl =
        (typeof window !== 'undefined' && window.CURIOFUN_API_BASE_URL)
            ? window.CURIOFUN_API_BASE_URL
            : APP_CONFIG.backendBaseUrl;

    return String(configuredUrl || '').replace(/\/$/, '');
}

async function curioFunApiRequest(endpoint, options = {}) {
    if (!endpoint || typeof endpoint !== 'string') {
        throw new Error('Adresse API CurioFun manquante.');
    }

    const baseUrl = getCurioFunApiBaseUrl();
    if (!baseUrl) {
        throw new Error('Backend CurioFun non configuré.');
    }

    const headers = {
        Accept: 'application/json',
        ...(options.body !== undefined
            ? { 'Content-Type': 'application/json' }
            : {}),
        ...(options.headers || {})
    };

    // Ajouter le JWT de l'enfant lorsque la session existe.
    if (typeof authState !== 'undefined' && authState.token) {
        headers.Authorization = `Bearer ${authState.token}`;
    }

    let response;
    try {
        const requestOptions = {
            method: options.method || 'POST',
            headers,
            ...(options.body !== undefined
                ? { body: JSON.stringify(options.body) }
                : {})
        };
        if (options.signal) {
            requestOptions.signal = options.signal;
        } else if (typeof AbortSignal !== 'undefined' &&
                   typeof AbortSignal.timeout === 'function') {
            requestOptions.signal = AbortSignal.timeout(options.timeoutMs || 30000);
        }
        response = await fetch(`${baseUrl}${endpoint}`, requestOptions);
    } catch (error) {
        if (error.name === 'TimeoutError') {
            throw new Error('Le backend CurioFun met trop de temps à répondre.');
        }
        throw new Error('Impossible de contacter le backend CurioFun. Vérifie que le serveur est démarré.');
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const message = data.message || `Erreur serveur HTTP ${response.status}`;
        const apiError = new Error(message);
        apiError.status = response.status;
        throw apiError;
    }

    return data;
}

function requireChildLumiSession() {
    if (typeof authState === 'undefined' ||
        authState.role !== 'child' ||
        !authState.isAuthenticated ||
        !authState.token) {
        throw new Error('Une session enfant valide est nécessaire pour utiliser Lumi.');
    }
}

async function getLumiTopics() {
    requireChildLumiSession();
    return curioFunApiRequest(APP_CONFIG.endpoints.lumiTopics, {
        method: 'GET'
    });
}

async function generateLumiStory(payload) {
    requireChildLumiSession();
    return curioFunApiRequest(APP_CONFIG.endpoints.lumiStory, {
        method: 'POST',
        body: payload
    });
}

async function practiceWithLumi(payload, signal) {
    requireChildLumiSession();
    return curioFunApiRequest(APP_CONFIG.endpoints.lumiPractice, {
        method: 'POST',
        body: payload,
        signal
    });
}

async function getPlacementTestQuestions() {
    return curioFunApiRequest(APP_CONFIG.endpoints.levelTestQuestions, {
        method: 'GET'
    });
}

async function evaluatePlacementTest(answers) {
    return curioFunApiRequest(APP_CONFIG.endpoints.levelTestEvaluate, {
        method: 'POST',
        body: { answers }
    });
}

/*
 * Compatibilité temporaire pour les anciens mini-jeux.
 * On ne transmet plus de prompt arbitraire depuis le navigateur à un modèle.
 * Les mini-jeux non encore migrés utilisent explicitement leurs données de secours.
 */
async function callAIModelJSON(prompt, responseSchema, fallbackValue) {
    return fallbackValue;
}
