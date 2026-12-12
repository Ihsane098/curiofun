/* =====================================================================
   AUTHENTIFICATION & SESSION UTILISATEUR (ENFANT / PARENT)
===================================================================== */

const authState = {
    isAuthenticated: false,
    userId: null,
    role: 'child',
    username: 'Lina',
    token: '',
    helperLanguage: 'fr'
};

function loadAuthSession() {
    try {
        const raw = localStorage.getItem(APP_CONFIG.storageKeys.auth);
        if (!raw) return;

        const saved = JSON.parse(raw);
        if (saved && saved.username && saved.token) {
            Object.assign(authState, saved);
            authState.isAuthenticated = true;
        }
    } catch (error) {
        console.warn('Session CurioFun invalide : elle a été ignorée.');
        localStorage.removeItem(APP_CONFIG.storageKeys.auth);
    }
}

function saveAuthSession() {
    try {
        localStorage.setItem(
            APP_CONFIG.storageKeys.auth,
            JSON.stringify(authState)
        );
    } catch (error) {
        console.warn('Impossible de sauvegarder la session CurioFun.');
    }
}

function selectUserRole(role) {
    if (!['parent', 'child'].includes(role)) return;

    authState.role = role;
    if (typeof appState !== 'undefined') appState.role = role;

    if (typeof showBanner === 'function') {
        showBanner(
            role === 'parent' ? 'Profil Parent 👨‍👩‍👧' : 'Profil Enfant 🧒',
            '✨'
        );
    }
}

async function loginUser(nicknameInput, pinInput = '') {
    const nickname = String(nicknameInput || '').trim();
    const pin = String(pinInput || '').trim();

    if (authState.role !== 'child') {
        throw new Error('Sélectionne le profil Explorer pour te connecter avec un pseudonyme et un PIN.');
    }

    if (!nickname) {
        throw new Error('Entre le pseudonyme de ton profil enfant.');
    }

    if (!/^\\d{4,8}$/.test(pin)) {
        throw new Error('Le code PIN doit contenir entre 4 et 8 chiffres.');
    }

    const response = await fetch(
        `${APP_CONFIG.backendBaseUrl}${APP_CONFIG.endpoints.childLogin}`,
        {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ nickname, pin }),
            signal: AbortSignal.timeout(15000)
        }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.accessToken || !data.child) {
        throw new Error(data.message || 'Connexion enfant impossible.');
    }

    authState.isAuthenticated = true;
    authState.userId = data.child.id;
    authState.role = 'child';
    authState.username = data.child.nickname;
    authState.token = data.accessToken;
    authState.helperLanguage = data.child.helperLanguage || 'fr';

    if (typeof appState !== 'undefined') {
        appState.username = authState.username;
        appState.role = 'child';
        if (data.child.englishLevel) appState.level = data.child.englishLevel;
    }

    saveAuthSession();
    return authState;
}

async function loginParentUser(emailInput, passwordInput) {
    const email = String(emailInput || '').trim().toLowerCase();
    const password = String(passwordInput || '');

    if (!email || !password) {
        throw new Error('Entre ton adresse e-mail et ton mot de passe.');
    }

    const response = await fetch(
        `${APP_CONFIG.backendBaseUrl}${APP_CONFIG.endpoints.parentLogin}`,
        {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password }),
            signal: AbortSignal.timeout(15000)
        }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.accessToken || !data.parent) {
        throw new Error(data.message || 'Connexion parent impossible.');
    }

    authState.isAuthenticated = true;
    authState.userId = data.parent.id;
    authState.role = 'parent';
    authState.username = data.parent.name;
    authState.token = data.accessToken;

    saveAuthSession();
    return authState;
}

async function registerParentUser(nameInput, emailInput, passwordInput) {
    const name = String(nameInput || '').trim();
    const email = String(emailInput || '').trim().toLowerCase();
    const password = String(passwordInput || '');

    if (!name || !email || password.length < 8) {
        throw new Error('Entre le nom, une adresse e-mail valide et un mot de passe de 8 caractères minimum.');
    }

    const response = await fetch(
        `${APP_CONFIG.backendBaseUrl}${APP_CONFIG.endpoints.parentRegister}`,
        {
            method: 'POST',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password }),
            signal: AbortSignal.timeout(15000)
        }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.accessToken || !data.parent) {
        throw new Error(data.message || 'Création du compte parent impossible.');
    }

    authState.isAuthenticated = true;
    authState.userId = data.parent.id;
    authState.role = 'parent';
    authState.username = data.parent.name;
    authState.token = data.accessToken;
    saveAuthSession();
    return authState;
}

async function createChildProfileForParent(payload) {
    if (authState.role !== 'parent' || !authState.token) {
        throw new Error('Connecte-toi d’abord avec le compte parent.');
    }

    const response = await fetch(
        `${APP_CONFIG.backendBaseUrl}${APP_CONFIG.endpoints.children}`,
        {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authState.token}`
            },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(15000)
        }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.child) {
        throw new Error(data.message || 'Création du profil enfant impossible.');
    }

    return data.child;
}

function logoutUser() {
    authState.isAuthenticated = false;
    authState.userId = null;
    authState.token = '';
    authState.username = '';
    try {
        localStorage.removeItem(APP_CONFIG.storageKeys.auth);
    } catch (error) {}

    if (typeof showBanner === 'function') {
        showBanner('Déconnecté 👋', '🔐');
    }
    if (typeof switchView === 'function') switchView('view-intro');
}
