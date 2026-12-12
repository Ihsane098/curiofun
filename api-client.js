/* CurioFun — client HTTP unique partagé avec le backend */
class ApiError extends Error {
    constructor(message, status = 0, payload = null) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.code = payload?.code || null;
        this.payload = payload;
    }
}

async function apiRequest(path, options = {}) {
    const {
        method = 'GET',
        body,
        auth = true,
        headers = {},
        timeoutMs = APP_CONFIG.requestTimeoutMs
    } = options;

    if (!APP_CONFIG.backendBaseUrl) {
        throw new ApiError('URL du backend non configurée.');
    }

    const requestHeaders = { Accept: 'application/json', ...headers };
    if (body !== undefined) requestHeaders['Content-Type'] = 'application/json';

    if (auth && typeof authState !== 'undefined' && authState.accessToken) {
        requestHeaders.Authorization = 'Bearer ' + authState.accessToken;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch(APP_CONFIG.backendBaseUrl + path, {
            method,
            headers: requestHeaders,
            body: body === undefined ? undefined : JSON.stringify(body),
            signal: controller.signal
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
            if (typeof clearAuthSession === 'function') clearAuthSession();
            throw new ApiError(data.message || 'Session expirée. Reconnecte-toi.', 401, data);
        }

        if (!response.ok) {
            throw new ApiError(
                data.message || data.error || ('Erreur serveur (' + response.status + ').'),
                response.status,
                data
            );
        }
        return data;
    } catch (error) {
        if (error instanceof ApiError) throw error;
        if (error.name === 'AbortError') {
            throw new ApiError('Le serveur met trop de temps à répondre. Tu peux réessayer.', 0);
        }
        if (error instanceof TypeError) {
            throw new ApiError('Impossible de joindre le backend. Vérifie que Node.js fonctionne, que son URL est correcte et que CORS autorise cette adresse.');
        }
        throw new ApiError(error.message || 'Une erreur réseau est survenue.');
    } finally {
        clearTimeout(timeoutId);
    }
}
