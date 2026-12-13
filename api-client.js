/* CurioFun — client HTTP unique partagé avec le backend */
class ApiError extends Error {
    constructor(message, status = 0, payload = null) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.code = payload?.code || null;
        this.payload = payload;
        this.retryAfterMs = payload?.retryAfterMs ?? null;
    }
}

async function apiRequest(path, options = {}) {
    const {
        method = 'GET',
        body,
        auth = true,
        headers = {},
        timeoutMs = APP_CONFIG.requestTimeoutMs,
        signal: externalSignal
    } = options;

    if (!APP_CONFIG.backendBaseUrl) {
        throw new ApiError('URL du backend non configurée. Configure window.CURIOFUN_API_BASE_URL avant le chargement de config.js.');
    }

    const requestHeaders = { Accept: 'application/json', ...headers };
    if (body !== undefined) requestHeaders['Content-Type'] = 'application/json';

    if (auth && typeof authState !== 'undefined' && authState.accessToken) {
        requestHeaders.Authorization = 'Bearer ' + authState.accessToken;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    const requestSignal = externalSignal && typeof AbortSignal.any === 'function'
        ? AbortSignal.any([controller.signal, externalSignal])
        : (externalSignal || controller.signal);

    try {
        const response = await fetch(APP_CONFIG.backendBaseUrl + path, {
            method,
            headers: requestHeaders,
            body: body === undefined ? undefined : JSON.stringify(body),
            signal: requestSignal
        });

        const raw = await response.text();
        let data = {};
        if (raw) {
            try {
                data = JSON.parse(raw);
            } catch (_) {
                data = { message: raw };
            }
        }

        if (response.status === 401 && auth) {
            if (typeof clearAuthSession === 'function') clearAuthSession(authState.role);
            if (typeof switchView === 'function') switchView('view-intro');
            throw new ApiError('Ta session a expiré. Reconnecte-toi pour continuer.', 401, data);
        }

        if (!response.ok) {
            const retryHeader = response.headers.get('Retry-After');
            let retryAfterMs = null;
            if (retryHeader) {
                const seconds = Number(retryHeader);
                if (Number.isFinite(seconds) && seconds >= 0) {
                    retryAfterMs = seconds * 1000;
                } else {
                    const retryDate = Date.parse(retryHeader);
                    if (Number.isFinite(retryDate)) retryAfterMs = Math.max(0, retryDate - Date.now());
                }
            }

            let message = data.message || data.error || ('Erreur serveur (' + response.status + ').');
            if (response.status === 429) {
                const waitSeconds = retryAfterMs === null ? null : Math.ceil(retryAfterMs / 1000);
                message = waitSeconds
                    ? 'Trop de demandes en peu de temps. Réessaie dans environ ' + waitSeconds + ' seconde(s).'
                    : 'Trop de demandes en peu de temps. Patiente un instant avant de réessayer.';
            } else if (response.status === 502 || response.status === 503) {
                message = 'Le service est temporairement indisponible. Tes réponses restent à l’écran : réessaie manuellement dans un instant.';
            }

            throw new ApiError(message, response.status, { ...data, retryAfterMs });
        }
        return data;
    } catch (error) {
        if (error instanceof ApiError) throw error;
        if (error.name === 'AbortError') {
            throw new ApiError('Le serveur met trop de temps à répondre. Tu peux réessayer.', 0);
        }
        if (error instanceof TypeError) {
            const localFrontend = ['localhost', '127.0.0.1'].includes(window.location.hostname);
            const message = localFrontend
                ? 'Backend local inaccessible à ' + APP_CONFIG.backendBaseUrl + '. Démarre l’API depuis le dossier BACKEND avec « npm start ». Si elle tourne déjà, vérifie que CORS autorise l’origine de Live Server.'
                : 'Impossible de joindre le backend distant. Vérifie l’URL publique, le déploiement Railway et l’origine autorisée dans CORS.';
            throw new ApiError(message);
        }
        throw new ApiError(error.message || 'Une erreur réseau est survenue.');
    } finally {
        clearTimeout(timeoutId);
    }
}
