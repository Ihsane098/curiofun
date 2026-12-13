/* CurioFun — authentification réelle parent / enfant */
const authState = {
    isAuthenticated: false,
    userId: null,
    role: null,
    username: '',
    accessToken: '',
    parent: null,
    child: null,
    hasTakenTest: false,
    sessions: { parent: null, child: null }
};

function getAuthSessionSnapshot() {
    return {
        isAuthenticated: authState.isAuthenticated,
        userId: authState.userId,
        role: authState.role,
        username: authState.username,
        accessToken: authState.accessToken,
        parent: authState.parent,
        child: authState.child,
        hasTakenTest: authState.hasTakenTest
    };
}

function applyAuthSessionSnapshot(snapshot) {
    if (!snapshot || !snapshot.accessToken || !snapshot.role) return false;
    Object.assign(authState, snapshot, { isAuthenticated: true });
    return true;
}

function switchAuthRole(role) {
    if (!['parent', 'child'].includes(role)) return false;
    if (authState.isAuthenticated && authState.role) {
        authState.sessions[authState.role] = getAuthSessionSnapshot();
    }
    const target = authState.sessions[role];
    if (!applyAuthSessionSnapshot(target)) return false;
    saveAuthSession();
    return true;
}

function loadAuthSession() {
    try {
        const saved = JSON.parse(sessionStorage.getItem(APP_CONFIG.storageKeys.auth) || 'null');
        if (!saved) return;
        if (saved.sessions && typeof saved.sessions === 'object') {
            authState.sessions = {
                parent: saved.sessions.parent || null,
                child: saved.sessions.child || null
            };
            const activeRole = saved.activeRole || saved.role;
            applyAuthSessionSnapshot(authState.sessions[activeRole]);
        } else if (saved.accessToken && saved.role) {
            // Migration transparente de l'ancien format mono-session.
            Object.assign(authState, saved, { isAuthenticated: true });
            authState.sessions[saved.role] = getAuthSessionSnapshot();
        }
    } catch (_) {
        sessionStorage.removeItem(APP_CONFIG.storageKeys.auth);
    }
}

function saveAuthSession() {
    if (authState.isAuthenticated && authState.role) {
        authState.sessions[authState.role] = getAuthSessionSnapshot();
    }
    sessionStorage.setItem(APP_CONFIG.storageKeys.auth, JSON.stringify({
        activeRole: authState.role,
        sessions: authState.sessions
    }));
}

function clearAuthSession(role = null) {
    if (role === null) {
        authState.sessions = { parent: null, child: null };
        Object.assign(authState, {
            isAuthenticated: false, userId: null, role: null, username: '',
            accessToken: '', parent: null, child: null, hasTakenTest: false
        });
        sessionStorage.removeItem(APP_CONFIG.storageKeys.auth);
        return;
    }

    if (['parent', 'child'].includes(role)) authState.sessions[role] = null;
    if (authState.role === role) {
        const fallbackRole = role === 'parent' ? 'child' : 'parent';
        if (!applyAuthSessionSnapshot(authState.sessions[fallbackRole])) {
            Object.assign(authState, {
                isAuthenticated: false, userId: null, role: null, username: '',
                accessToken: '', parent: null, child: null, hasTakenTest: false
            });
        }
    }
    if (authState.isAuthenticated) saveAuthSession();
    else sessionStorage.removeItem(APP_CONFIG.storageKeys.auth);
}

function setAccessSession(data, role) {
    if (authState.isAuthenticated && authState.role) {
        authState.sessions[authState.role] = getAuthSessionSnapshot();
    }
    if (!data || typeof data.accessToken !== 'string' || !data.accessToken) {
        throw new Error('Le serveur n’a pas retourné accessToken. Connexion refusée.');
    }
    authState.accessToken = data.accessToken;
    authState.role = role;
    authState.isAuthenticated = true;
    if (role === 'parent') {
        authState.parent = data.parent || data;
        authState.userId = authState.parent.id || null;
        authState.username = authState.parent.name || '';
    } else {
        authState.child = data.child || data;
        authState.userId = authState.child.id || null;
        authState.username = authState.child.nickname || '';
        authState.hasTakenTest = Boolean(authState.child.has_taken_test);
    }
    saveAuthSession();
    return authState;
}

async function registerParent({ name, email, password }) {
    const data = await apiRequest(APP_CONFIG.endpoints.register, {
        method: 'POST', auth: false, body: { name, email, password }
    });
    setAccessSession(data, 'parent');
    return data;
}

async function loginParent({ email, password }) {
    const data = await apiRequest(APP_CONFIG.endpoints.login, {
        method: 'POST', auth: false, body: { email, password }
    });
    setAccessSession(data, 'parent');
    return data;
}

async function getParentProfile() {
    return apiRequest(APP_CONFIG.endpoints.parentProfile);
}

async function updateParentProfile(name) {
    return apiRequest(APP_CONFIG.endpoints.parentProfile, { method: 'PATCH', body: { name } });
}

async function changeParentPassword(currentPassword, newPassword) {
    return apiRequest(APP_CONFIG.endpoints.parentPassword, {
        method: 'PATCH', body: { currentPassword, newPassword }
    });
}

async function getChildren() {
    const data = await apiRequest(APP_CONFIG.endpoints.children);
    return Array.isArray(data.children) ? data.children : [];
}

async function createChildProfile({ nickname, pin, schoolYear, avatar = 'lumi', helperLanguage = 'fr' }) {
    if (!/^\d{4,8}$/.test(String(pin))) throw new Error('Le PIN doit contenir entre 4 et 8 chiffres.');
    if (![5, 6].includes(Number(schoolYear))) throw new Error('Choisis la 5e ou la 6e année primaire.');
    return apiRequest(APP_CONFIG.endpoints.children, {
        method: 'POST',
        body: { nickname: String(nickname).trim(), pin: String(pin), schoolYear: Number(schoolYear), avatar, helperLanguage }
    });
}

async function loginChild(nickname, pin) {
    if (!/^\d{4,8}$/.test(String(pin))) throw new Error('Le PIN doit contenir entre 4 et 8 chiffres.');
    const data = await apiRequest(APP_CONFIG.endpoints.childLogin, {
        method: 'POST', auth: false, body: { nickname: String(nickname).trim(), pin: String(pin) }
    });
    setAccessSession(data, 'child');
    return data;
}

async function openChildSession(childId) {
    const data = await apiRequest(APP_CONFIG.endpoints.childSession(childId), { method: 'POST' });
    setAccessSession(data, 'child');
    return data;
}

async function updateChildProfile(childId, changes) {
    return apiRequest(APP_CONFIG.endpoints.child(childId), { method: 'PATCH', body: changes });
}

async function updateChildPin(childId, newPin) {
    if (!/^\d{4,8}$/.test(String(newPin))) throw new Error('Le PIN doit contenir entre 4 et 8 chiffres.');
    return apiRequest(APP_CONFIG.endpoints.childPin(childId), { method: 'PATCH', body: { newPin: String(newPin) } });
}

/* Compatibilité avec les anciens boutons : aucun mode local de secours. */
async function loginUser(username, password = '') {
    if (authState.role === 'parent') return loginParent({ email: username, password });
    return loginChild(username, password);
}

function logoutUser() {
    clearAuthSession();
    showBanner('Déconnecté 👋', '🔐');
    if (typeof switchView === 'function') switchView('view-intro');
}
