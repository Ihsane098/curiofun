/* =====================================================================
   LOGIQUE PRINCIPALE CURIOFUN • ENGLISHQUEST
===================================================================== */

function getTodayDateKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function getYesterdayDateKey() {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const y = yesterday.getFullYear();
    const m = String(yesterday.getMonth() + 1).padStart(2, '0');
    const d = String(yesterday.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

const appState = {
    role: 'child', username: 'Explorer', avatar: '👧🏽', pet: '🐉 Sparky',
    streak: 0, stars: 0, coins: 0, level: 'Starter', cefr: 'A1',
    recommendedStartWorldId: 1, weakTopics: [], unlockedWorldIds: [1],
    completedWorldIds: [], activeWorldId: 1, currentStoryQuestion: null,
    currentWorldQuestions: [], currentWorldQuestionIndex: 0,
    worlds: [], currentLesson: null, currentExerciseSet: null, currentObjectiveId: null,
    attemptKey: null, currentStory: null, currentPlacementResult: null,
    parentChildren: [], selectedParentChildId: null
};

// Les anciens identifiants sont conservés pour les profils déjà enregistrés.
const AVATAR_CHARACTERS = [
    {
        "emoji": "👧🏽",
        "name": "Maya",
        "vibe": "Curieuse • Aventurière",
        "image": "avatar-3.webp"
    },
    {
        "emoji": "👦🏻",
        "name": "Léo",
        "vibe": "Blond • Énergique",
        "image": "avatar-1.webp"
    },
    {
        "emoji": "👧🏻",
        "name": "Chloé",
        "vibe": "Créative • Rêveuse",
        "image": "avatar-2.webp"
    },
    {
        "emoji": "👦🏾",
        "name": "Adam",
        "vibe": "Bouclé • Courageux",
        "image": "avatar-4.webp"
    },
    {
        "emoji": "🧒🏼",
        "name": "Sam",
        "vibe": "Malin • Joueur",
        "image": "avatar-6.webp"
    },
    {
        "emoji": "👧🏾",
        "name": "Noor",
        "vibe": "Souriante • Exploratrice",
        "image": "avatar-7.webp"
    },
    {
        "emoji": "👧🏼",
        "name": "Zoé",
        "vibe": "Joyeuse • Astucieuse",
        "image": "avatar-5.webp"
    }
];

function resolveAvatar(value) {
    const legacy = value === '🧒🏽' ? '🧒🏼' : value;
    return AVATAR_CHARACTERS.find(char => char.emoji === legacy || char.image === legacy || char.image.replace('.webp', '') === legacy) || AVATAR_CHARACTERS[0];
}

function avatarImage(value, size) {
    const character = resolveAvatar(value);
    return `<img class="character-image character-image--${size}" src="./assets/avatars/${character.image}" alt="" decoding="async">`;
}


const mapWorldsConfig = [
    {
        id: 1,
        key: 'prairie-soleil',
        badge: '1',
        title: 'Forêt Verte',
        icon: '🌲',
        btnClass: 'btn-emerald',
        targetView: 'view-world-hub',
        theme: 'forest',
        topic: 'Animaux • nature • magie',
        summary: 'Rencontre les animaux !',
        imageUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1400&q=85',
        imagePosition: 'center 52%'
    },
    {
        id: 2,
        key: 'cascade-cristal',
        badge: '2',
        title: 'Cascade Bleue',
        icon: '💧',
        btnClass: 'btn-blue',
        targetView: 'view-world-hub',
        theme: 'waterfall',
        topic: 'couleurs et météo',
        summary: 'Couleurs & météo',
        imageUrl: 'https://images.unsplash.com/photo-1761420723548-63998866767c?auto=format&fit=crop&w=1400&q=85',
        imagePosition: 'center 55%'
    },
    {
        id: 3,
        key: 'sommets-etoiles',
        badge: '3',
        title: 'Sommets Étoilés',
        icon: '🌙',
        btnClass: 'btn-pink',
        targetView: 'view-world-hub',
        theme: 'mountains',
        topic: 'expressions orales et émotions',
        summary: 'Émotions & oral',
        imageUrl: 'https://images.unsplash.com/photo-1719165104360-f7e637a1785a?auto=format&fit=crop&w=1400&q=85',
        imagePosition: 'center 48%'
    },
    {
        id: 4,
        key: 'chateau-nuages',
        badge: '4',
        title: 'Château Soleil',
        icon: '👑',
        btnClass: 'btn-gold',
        targetView: 'view-world-hub',
        theme: 'castle',
        topic: 'vocabulaire complet et mini-jeux',
        summary: 'Révisions & jeux',
        imageUrl: 'https://images.unsplash.com/photo-1763572302728-076ff726a568?auto=format&fit=crop&w=1400&q=85',
        imagePosition: 'center 54%'
    }
];

async function syncProgress() {
    if (!authState.isAuthenticated || authState.role !== 'child') return null;
    try {
        const data = await learningApi.getProgress();
        applyServerDashboard(data);
        updateTopBar();
        renderWorldCards();
        renderInteractiveAdventureMap();
        return data;
    } catch (error) {
        showBanner(error.message, '⚠️');
        return null;
    }
}

function loadProgress() {
    // La progression officielle n'est jamais chargée depuis localStorage.
}

function applyServerDashboard(data = {}) {
    const stats = data.stats || {};
    appState.level = stats.englishLevel || authState.child?.englishLevel || appState.level;
    appState.streak = Number(stats.streak || 0);
    appState.stars = Number(stats.stars || 0);
    appState.coins = Number(stats.gems || 0);
    const rows = Array.isArray(data.progress) ? data.progress : [];
    appState.completedWorldIds = mapWorldsConfig
        .filter(world => rows.some(row => row.worldId === world.key && row.status === 'completed'))
        .map(world => world.id);
    if (Array.isArray(data.rewards)) appState.rewards = data.rewards;
}

function updateDailyStreakOnInteraction() {
    // Le streak est calculé et persisté par le backend, jamais par le navigateur.
    updateTopBar();
}


function updateTopBar() {
    const avatarEl = document.getElementById('top-avatar-display');
    const nameEl = document.getElementById('top-user-name');
    const streakEl = document.getElementById('top-streak');
    const starsEl = document.getElementById('top-stars');
    const coinsEl = document.getElementById('top-coins');
    if (avatarEl) avatarEl.innerHTML = avatarImage(appState.avatar, 'top');
    if (nameEl) nameEl.textContent = appState.username;
    if (streakEl) streakEl.textContent = String(appState.streak || 0);
    if (starsEl) starsEl.textContent = String(appState.stars || 0);
    if (coinsEl) coinsEl.textContent = String(appState.coins || 0);
}


function renderRoleAuthFields(role) {
    const isParent = role === 'parent';
    const nameInput = document.getElementById('input-player-name');
    const emailInput = document.getElementById('input-player-email');
    const passInput = document.getElementById('input-player-pass');
    const pinInput = document.getElementById('input-player-pin');
    const registerLink = document.querySelector('button[onclick="showParentRegistration()"]');
    const extra = document.getElementById('auth-extra');

    // Un seul formulaire est visible à la fois : parent (email/mot de passe)
    // ou enfant (pseudo/PIN). Cela évite de mélanger les deux parcours.
    if (nameInput) {
        nameInput.style.display = isParent ? 'none' : '';
        nameInput.required = !isParent;
        nameInput.placeholder = 'Pseudo de l’enfant';
        nameInput.autocomplete = 'username';
    }
    if (emailInput) {
        emailInput.style.display = isParent ? '' : 'none';
        emailInput.required = isParent;
        emailInput.placeholder = 'Adresse e-mail du parent';
        emailInput.autocomplete = 'email';
    }
    if (passInput) {
        passInput.style.display = isParent ? '' : 'none';
        passInput.required = isParent;
        passInput.placeholder = 'Mot de passe parent';
        passInput.autocomplete = 'current-password';
    }
    if (pinInput) {
        pinInput.style.display = isParent ? 'none' : '';
        pinInput.required = !isParent;
        pinInput.placeholder = 'PIN enfant (4 à 8 chiffres)';
        pinInput.autocomplete = 'off';
    }
    if (registerLink) registerLink.style.display = isParent ? '' : 'none';
    if (extra) extra.innerHTML = '';

    const submit = document.querySelector('#view-intro > div > button.cta-primary');
    if (submit) submit.textContent = isParent ? 'Se connecter comme parent 🔐' : 'Débuter l’aventure 🚀';
}

function selectUserRole(role) {
    // Le rôle choisi dans l'écran de connexion est une intention UI.
    // Ne jamais modifier le rôle du jeton déjà actif avant une authentification réussie :
    // setAccessSession doit pouvoir sauvegarder l'ancienne session sous son vrai rôle.
    appState.role = role;
    renderRoleAuthFields(role);
    document.getElementById('btn-role-parent')?.classList.toggle('tile-selected', role === 'parent');
    document.getElementById('btn-role-child')?.classList.toggle('tile-selected', role === 'child');
    updateDailyStreakOnInteraction(false);
    showBanner(role === 'parent' ? 'Espace Parent : connecte-toi ou crée un compte.' : 'Espace Enfant : entre ton pseudo et ton PIN.', '✨');
}

function showParentRegistration() {
    // Le rôle actif ne change qu'après le retour réussi de registerParent().
    appState.role = 'parent';
    renderRoleAuthFields('parent');
    const box = document.getElementById('auth-extra');
    if (!box) return;

    box.innerHTML = `
        <div class="mt-4 p-5 rounded-2xl border-2 border-sky-200 bg-white/90 shadow-sm text-left">
            <div class="flex items-center justify-between gap-2 mb-3">
                <h3 class="font-game text-2xl text-sky-900">✨ Créer un compte parent</h3>
                <button type="button" class="text-sky-700 font-bold underline text-sm" onclick="document.getElementById('auth-extra').innerHTML = ''">Fermer</button>
            </div>
            <label for="register-parent-name" class="block text-sm font-bold text-slate-700 mb-1">Nom complet</label>
            <input id="register-parent-name" type="text" maxlength="80" autocomplete="name" placeholder="Votre nom"
                class="w-full p-3 rounded-xl border-2 border-sky-200 mb-3 text-slate-900">
            <label for="register-parent-email" class="block text-sm font-bold text-slate-700 mb-1">Adresse e-mail</label>
            <input id="register-parent-email" type="email" autocomplete="email" placeholder="exemple@email.com"
                class="w-full p-3 rounded-xl border-2 border-sky-200 mb-3 text-slate-900">
            <label for="register-parent-password" class="block text-sm font-bold text-slate-700 mb-1">Mot de passe</label>
            <input id="register-parent-password" type="password" minlength="8" autocomplete="new-password" placeholder="8 caractères minimum"
                class="w-full p-3 rounded-xl border-2 border-sky-200 mb-3 text-slate-900">
            <label for="register-parent-confirm" class="block text-sm font-bold text-slate-700 mb-1">Confirmer le mot de passe</label>
            <input id="register-parent-confirm" type="password" minlength="8" autocomplete="new-password" placeholder="Répéter le mot de passe"
                class="w-full p-3 rounded-xl border-2 border-sky-200 mb-4 text-slate-900">
            <p id="register-parent-feedback" class="text-sm font-bold text-rose-600 mb-3" role="alert"></p>
            <button type="button" onclick="submitParentRegistration()" class="cta-primary w-full p-3 rounded-xl font-game text-lg">
                Créer mon compte 🚀
            </button>
        </div>`;
}

async function submitParentRegistration() {
    const name = document.getElementById('register-parent-name')?.value.trim() || '';
    const email = document.getElementById('register-parent-email')?.value.trim() || '';
    const password = document.getElementById('register-parent-password')?.value || '';
    const confirmation = document.getElementById('register-parent-confirm')?.value || '';
    const feedback = document.getElementById('register-parent-feedback');

    const showError = message => {
        if (feedback) feedback.textContent = message;
        else showBanner(message, '⚠️');
    };

    if (!name || !email || !password || !confirmation) return showError('Remplis tous les champs.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError('Saisis une adresse e-mail valide.');
    if (password.length < 8) return showError('Le mot de passe doit contenir au moins 8 caractères.');
    if (new TextEncoder().encode(password).length > 72) return showError('Le mot de passe est trop long.');
    if (password !== confirmation) return showError('Les deux mots de passe ne correspondent pas.');

    const submitButton = document.querySelector('#auth-extra button.cta-primary');
    if (submitButton) { submitButton.disabled = true; submitButton.textContent = 'Création en cours…'; }

    try {
        await registerParent({ name, email, password });
        showBanner('Compte parent créé avec succès ! 🎉', '✅');
        const box = document.getElementById('auth-extra');
        if (box) box.innerHTML = '<div class="mt-4 p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-200 text-emerald-900"><strong>Bienvenue sur CurioFun !</strong><p class="text-sm mt-1">Ton compte parent est prêt. Crée maintenant le profil de ton enfant.</p></div>';
        showParentChildCreation();
    } catch (error) {
        showError(error.message || 'La création du compte a échoué.');
        if (submitButton) { submitButton.disabled = false; submitButton.textContent = 'Créer mon compte 🚀'; }
    }
}

async function startAdventureFlow() {
    const selectedRole = appState.role === 'parent' ? 'parent' : 'child';
    const nickname = document.getElementById('input-player-name')?.value.trim() || '';
    const pin = document.getElementById('input-player-pin')?.value.trim() || '';
    try {
        // Utiliser le rôle sélectionné dans l'interface, pas celui de l'ancienne session.
        if (selectedRole === 'parent') {
            const email = document.getElementById('input-player-email')?.value.trim() || nickname;
            const password = document.getElementById('input-player-pass')?.value || pin;
            if (!email || !password) throw new Error('Saisis ton email et ton mot de passe.');
            await loginParent({ email, password });
            const children = await getChildren();
            if (!children.length) {
                showParentChildCreation();
                return;
            }
            await showParentDashboard(children);
            return;
        }
        if (!nickname || !pin) throw new Error('Saisis ton pseudo et ton PIN.');
        const session = await loginChild(nickname, pin);
        await continueChildJourney(session);
    } catch (error) {
        showBanner(error.message, '⚠️');
    }
}

async function continueChildJourney(sessionData = {}) {
    const child = sessionData.child || authState.child || {};
    appState.username = child.nickname || authState.username || 'Explorer';
    appState.level = child.englishLevel || 'Starter';
    authState.hasTakenTest = Boolean(child.has_taken_test);

    let preferences = null;
    try {
        preferences = await learningApi.getPreferences();
    } catch (error) {
        if (error.status !== 404) showBanner(error.message, '⚠️');
    }

    appState.avatar = preferences?.avatar || child.avatar || '👧🏽';
    appState.pet = preferences?.pet || 'Sparky';
    updateTopBar();

    const nextStep = preferences?.nextStep || sessionData.nextStep;
    const profileCompleted = preferences?.profile_completed === true;

    // Le choix de l'avatar doit toujours précéder le premier test de niveau.
    // Le backend peut renvoyer nextStep="placement" même si le profil est incomplet :
    // on vérifie donc profile_completed avant de lancer le test.
    if (!profileCompleted || nextStep === 'personalization') {
        renderCharacterAvatars();
        switchView('view-avatar');
        return;
    }
    if (nextStep === 'placement' || !authState.hasTakenTest) {
        await loadPlacementQuestions();
        switchView('view-placement');
        return;
    }
    if (nextStep === 'learning' || authState.hasTakenTest) {
        await loadExistingPlacementResult();
        await refreshWorldsFromServer();
        switchView('view-map');
        return;
    }

    switchView('view-avatar');
}

function showChildPicker(children) {
    return showParentDashboard(children);
}

async function openParentDashboard() {
    if (authState.role !== 'parent' && typeof switchAuthRole === 'function') {
        switchAuthRole('parent');
    }
    if (!authState.isAuthenticated || authState.role !== 'parent') {
        showBanner('Connecte-toi avec ton compte parent pour accéder au suivi.', '🔐');
        return;
    }
    try {
        const children = await getChildren();
        await showParentDashboard(children);
    } catch (error) {
        showBanner(error.message || 'Impossible de charger les profils enfants.', '⚠️');
    }
}

async function showParentDashboard(children = null) {
    if (!authState.isAuthenticated || authState.role !== 'parent') {
        showBanner('Cette page est réservée au compte parent.', '🔐');
        return;
    }
    try {
        appState.parentChildren = Array.isArray(children) ? children : await getChildren();
        switchView('view-parent-dashboard');
        const select = document.getElementById('parent-dashboard-child-select');
        if (!appState.parentChildren.length) {
            const panel = document.getElementById('parent-dashboard-content');
            if (select) select.innerHTML = '<option value="">Aucun profil enfant</option>';
            if (panel) panel.innerHTML = '<div class="rounded-2xl bg-sky-50 border-2 border-sky-200 p-6 text-center"><div class="text-4xl mb-2">🧒</div><h3 class="font-game text-2xl text-sky-900">Créons le premier profil !</h3><p class="text-slate-600 mt-2 mb-4">Ajoute un profil enfant pour commencer à suivre ses progrès.</p><button type="button" class="cta-primary px-5 py-3 rounded-xl font-bold" onclick="createChildFromDashboard()">Créer un profil enfant</button></div>';
            return;
        }
        const options = appState.parentChildren.map(child =>
            '<option value="' + Number(child.id) + '">' + escapeHtml(child.nickname) + ' — ' + Number(child.schoolYear || 0) + 'e année</option>'
        ).join('');
        if (select) {
            select.innerHTML = options;
            const preferred = appState.parentChildren.some(child => String(child.id) === String(appState.selectedParentChildId))
                ? String(appState.selectedParentChildId) : String(appState.parentChildren[0].id);
            select.value = preferred;
            appState.selectedParentChildId = preferred;
        }
        await loadParentDashboard(appState.selectedParentChildId);
    } catch (error) {
        showBanner(error.message || 'Impossible de charger le tableau de bord parent.', '⚠️');
    }
}

async function createChildFromDashboard() {
    switchView('view-intro');
    showParentChildCreation();
}

async function loadParentDashboard(childId) {
    if (!authState.isAuthenticated || authState.role !== 'parent') {
        showBanner('Reconnecte-toi avec ton compte parent.', '🔐');
        return;
    }
    const id = Number(childId);
    if (!Number.isInteger(id) || id <= 0) return;
    appState.selectedParentChildId = String(id);
    const panel = document.getElementById('parent-dashboard-content');
    if (panel) panel.innerHTML = '<div class="text-center p-8 text-sky-800 font-bold">✨ Lumi rassemble les progrès…</div>';
    try {
        const data = await learningApi.getParentDashboard(id);
        renderParentDashboard(data);
    } catch (error) {
        if (panel) {
            const message = error.status === 401
                ? 'La session parent a expiré. Reconnecte-toi pour consulter ce tableau de bord.'
                : error.status === 403
                    ? 'Cette information est accessible uniquement avec le compte parent associé.'
                    : error.status === 404
                        ? 'Ce profil enfant est introuvable.'
                        : error.message || 'Le tableau de bord est momentanément indisponible.';
            panel.innerHTML = '<div class="rounded-2xl bg-rose-50 border-2 border-rose-200 p-5 text-rose-800">' + escapeHtml(message) + '</div>';
        }
    }
}

function dashboardMetric(label, value, detail = '') {
    return '<article class="rounded-2xl border-2 border-sky-100 bg-white p-4 shadow-sm"><p class="text-xs uppercase tracking-wide font-extrabold text-slate-500">' + escapeHtml(label) + '</p><p class="font-game text-3xl text-sky-900 mt-1">' + escapeHtml(value) + '</p>' + (detail ? '<p class="text-xs text-slate-500 mt-1">' + escapeHtml(detail) + '</p>' : '') + '</article>';
}

function dashboardProgressBar(value) {
    const safe = Number.isFinite(Number(value)) ? Math.max(0, Math.min(100, Number(value))) : 0;
    return '<div class="h-2.5 rounded-full bg-slate-100 overflow-hidden"><div class="h-full rounded-full bg-gradient-to-r from-sky-400 to-teal-400" style="width:' + safe + '%"></div></div>';
}

function renderParentDashboard(data = {}) {
    const panel = document.getElementById('parent-dashboard-content');
    if (!panel) return;
    const child = data.child || {};
    const summary = data.summary || {};
    const placement = data.placement || {};
    const skills = Array.isArray(data.skills) ? data.skills : [];
    const worlds = Array.isArray(data.worlds) ? data.worlds : [];
    const strengths = Array.isArray(data.strengths) ? data.strengths : [];
    const improvements = Array.isArray(data.improvements) ? data.improvements : [];
    const daily = Array.isArray(data.dailyResults) ? data.dailyResults : [];
    const stats = data.stats || {};
    const pct = value => value === null || value === undefined ? '—' : Math.round(Number(value)) + '%';
    const objectiveCard = (item, positive) =>
        '<div class="rounded-xl p-3 ' + (positive ? 'bg-emerald-50 border border-emerald-100' : 'bg-amber-50 border border-amber-100') + '"><div class="font-bold text-slate-800">' + escapeHtml(item.title || item.objectiveId || 'Objectif') + '</div><p class="text-xs text-slate-500 mt-1">' + escapeHtml(item.category || '') + ' · ' + escapeHtml(item.worldId || '') + '</p><div class="mt-2">' + dashboardProgressBar(item.mastery) + '</div><p class="text-xs font-bold text-slate-600 mt-1">Maîtrise : ' + pct(item.mastery) + ' · ' + Number(item.totalAnswers || 0) + ' réponses</p></div>';
    const skillCards = skills.map(skill =>
        '<div class="rounded-xl bg-white border border-sky-100 p-3"><div class="flex justify-between gap-2"><strong class="text-slate-800">' + escapeHtml(skill.category) + '</strong><span class="font-bold text-sky-800">' + pct(skill.successRate) + '</span></div><p class="text-xs text-slate-500 mt-1">' + (skill.status === 'not_evaluated' ? 'Pas encore évalué' : Number(skill.correctAnswers || 0) + ' bonnes réponses sur ' + Number(skill.totalAnswers || 0)) + '</p><p class="text-xs text-slate-500">' + Number(skill.masteredObjectives || 0) + '/' + Number(skill.requiredObjectives || 0) + ' objectifs maîtrisés</p></div>'
    ).join('');
    const worldCards = worlds.map(world => {
        const mastery = world.mastery;
        const objectiveRows = (Array.isArray(world.objectives) ? world.objectives : []).map(obj =>
            '<div class="flex justify-between gap-3 text-xs py-1 border-t border-slate-100"><span class="text-slate-700">' + escapeHtml(obj.title || obj.objectiveId) + '</span><span class="font-bold whitespace-nowrap">' + pct(obj.mastery) + (obj.isMastered ? ' ✓' : '') + '</span></div>'
        ).join('');
        return '<article class="rounded-2xl bg-white border-2 border-sky-100 p-4"><div class="flex items-start justify-between gap-3"><div><h4 class="font-game text-lg text-sky-900">' + escapeHtml(world.title) + '</h4><p class="text-xs text-slate-500">' + (world.status === 'completed' ? 'Terminé' : world.status === 'unlocked' ? 'Accessible' : 'Verrouillé') + '</p></div><strong class="text-sky-800">' + pct(mastery) + '</strong></div><div class="my-3">' + dashboardProgressBar(mastery) + '</div><p class="text-xs text-slate-600 mb-2">' + Number(world.masteredObjectives || 0) + '/' + Number(world.requiredObjectives || 0) + ' objectifs obligatoires maîtrisés</p>' + objectiveRows + '</article>';
    }).join('');
    const dailySorted = daily.slice().sort((a,b) => String(a.date).localeCompare(String(b.date)));
    const dailyMax = Math.max(1, ...dailySorted.map(item => Number(item.totalAnswers || 0)));
    const dailyBars = dailySorted.map(item => {
        const date = new Date(String(item.date) + 'T12:00:00');
        const label = Number.isNaN(date.getTime()) ? String(item.date || '') : date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
        const height = Math.max(4, Math.round(Number(item.totalAnswers || 0) / dailyMax * 100));
        return '<div class="flex-1 min-w-0 text-center"><div class="h-24 flex items-end justify-center"><div title="' + Number(item.totalAnswers || 0) + ' réponses" class="w-full max-w-8 rounded-t-lg bg-sky-400" style="height:' + height + '%"></div></div><p class="text-[10px] text-slate-500 mt-2">' + escapeHtml(label) + '</p><p class="text-[10px] font-bold text-slate-700">' + pct(item.successRate) + '</p></div>';
    }).join('');
    const lastActivity = summary.lastActivityAt ? new Date(summary.lastActivityAt).toLocaleString('fr-FR') : 'Aucune activité enregistrée';
    panel.innerHTML =
        '<div class="space-y-6">' +
        '<div class="flex flex-wrap items-center gap-4"><div class="w-16 h-16 rounded-2xl bg-sky-100 flex items-center justify-center text-3xl">🧒</div><div><h2 class="font-game text-2xl text-sky-950">' + escapeHtml(child.nickname || 'Profil enfant') + '</h2><p class="text-sm text-slate-600">' + Number(child.schoolYear || 0) + 'e année primaire · ' + escapeHtml(placement.level || 'Niveau non évalué') + ' (' + escapeHtml(placement.cefr || '—') + ')</p><p class="text-xs text-slate-500">' + escapeHtml(lastActivity) + '</p></div></div>' +
        '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">' +
        dashboardMetric('Progression globale', pct(summary.progression), Number(summary.masteredObjectives || 0) + '/' + Number(summary.requiredObjectives || 0) + ' objectifs obligatoires') +
        dashboardMetric('Taux de réussite', pct(summary.successRate), 'Sur les premières réponses évaluées') +
        dashboardMetric('Mondes terminés', Number(summary.worldsCompleted || 0) + '/' + Number(summary.totalWorlds || 0)) +
        dashboardMetric('Réponses', Number(summary.correctAnswers || 0) + '/' + Number(summary.totalAnswers || 0), 'Bonnes réponses / total') +
        '</div>' +
        '<section><h3 class="font-game text-xl text-sky-950 mb-3">📚 Compétences</h3><div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">' + (skillCards || '<p class="text-sm text-slate-500">Aucune donnée de compétence disponible.</p>') + '</div></section>' +
        '<div class="grid md:grid-cols-2 gap-4"><section class="rounded-2xl bg-white border-2 border-emerald-100 p-4"><h3 class="font-game text-xl text-emerald-800 mb-3">🌟 Points forts</h3><div class="space-y-2">' + (strengths.length ? strengths.map(item => objectiveCard(item, true)).join('') : '<p class="text-sm text-slate-500">Pas encore de point fort identifié.</p>') + '</div></section><section class="rounded-2xl bg-white border-2 border-amber-100 p-4"><h3 class="font-game text-xl text-amber-800 mb-3">🧭 À renforcer</h3><div class="space-y-2">' + (improvements.length ? improvements.map(item => objectiveCard(item, false)).join('') : '<p class="text-sm text-slate-500">Aucune difficulté identifiée pour le moment.</p>') + '</div></section></div>' +
        '<section><h3 class="font-game text-xl text-sky-950 mb-3">🗺️ Progression dans les mondes</h3><div class="grid md:grid-cols-2 gap-3">' + (worldCards || '<p class="text-sm text-slate-500">Les données des mondes apparaîtront après le test de niveau.</p>') + '</div></section>' +
        '<section class="rounded-2xl bg-white border-2 border-sky-100 p-4"><h3 class="font-game text-xl text-sky-950 mb-2">📅 Activité des sept derniers jours</h3><p class="text-xs text-slate-500 mb-3">Barres : nombre de réponses · pourcentage : taux de réussite quotidien</p><div class="flex gap-2 items-end">' + (dailyBars || '<p class="text-sm text-slate-500">Aucune activité sur cette période.</p>') + '</div></section>' +
        '<section class="rounded-2xl bg-sky-50 border border-sky-100 p-4"><h3 class="font-game text-lg text-sky-950 mb-2">✨ Statistiques du profil</h3><div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm"><div><strong>' + Number(stats.lumiLevel || 0) + '</strong><p class="text-slate-500">Niveau Lumi</p></div><div><strong>' + Number(stats.stars || 0) + '</strong><p class="text-slate-500">Étoiles</p></div><div><strong>' + Number(stats.xp || 0) + '</strong><p class="text-slate-500">XP</p></div><div><strong>' + Number(stats.gems || 0) + '</strong><p class="text-slate-500">Gemmes</p></div></div></section>' +
        '</div>';
}

function showParentChildCreation() {
    const box = document.getElementById('auth-extra');
    if (!box) return;
    box.innerHTML = '<h3 class="font-game text-xl mb-3">Créer un profil enfant</h3>' +
        '<input id="new-child-nickname" class="w-full p-3 rounded-xl border mb-2" placeholder="Pseudo enfant">' +
        '<input id="new-child-pin" class="w-full p-3 rounded-xl border mb-2" inputmode="numeric" maxlength="8" placeholder="PIN (4 à 8 chiffres)">' +
        '<select id="new-child-year" class="w-full p-3 rounded-xl border mb-3"><option value="5">5e année primaire</option><option value="6">6e année primaire</option></select>' +
        '<button class="cta-primary w-full p-3 rounded-xl" onclick="createChildFromForm()">Créer le profil</button>';
}

async function createChildFromForm() {
    try {
        const result = await createChildProfile({
            nickname: document.getElementById('new-child-nickname').value,
            pin: document.getElementById('new-child-pin').value,
            schoolYear: Number(document.getElementById('new-child-year').value),
            avatar: 'lumi', helperLanguage: 'fr'
        });
        const children = await getChildren();
        await showParentDashboard(children);
    } catch (error) { showBanner(error.message, '⚠️'); }
}

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    })[char]);
}


function renderCharacterAvatars() {
    const container = document.getElementById('avatar-characters-grid');
    if (!container) return;

    const colors = ['btn-orange', 'btn-emerald', 'btn-gold', 'btn-pink'];

    container.innerHTML = AVATAR_CHARACTERS.map((char, idx) => {
        const isSelected = resolveAvatar(appState.avatar).emoji === char.emoji;
        const activeRing = isSelected ? 'ring-4 ring-white scale-[1.03]' : 'opacity-95 hover:opacity-100';

        return `
            <button type="button"
                onclick="setAvatar('${char.emoji}', '${char.name}', '${char.vibe.replace(/'/g, "\\'")}')"
                aria-label="Avatar ${idx + 1}" aria-pressed="${isSelected}" class="btn-3d ${colors[idx % colors.length]} ${activeRing} p-3.5 flex flex-col items-center transition-all">
                <div class="character-portrait">${avatarImage(char.emoji, 'card')}</div>
                <span class="mt-2 text-xl font-black" aria-hidden="true">${isSelected ? '✓' : ' '}</span>
            </button>
        `;
    }).join('');
}

function setAvatar(emoji, name, vibe = '') {
    appState.avatar = emoji;
    updateTopBar();
    renderCharacterAvatars();
    renderInteractiveAdventureMap();
    showBanner('Avatar choisi ! ' + (name || ''), '🌟');
}

function setPet(petText) {
    // Choix temporaire en mémoire : la préférence officielle sera enregistrée
    // avec l'avatar après le test de niveau via PATCH /api/learning/preferences.
    appState.pet = petText;
    showBanner(petText, '🐾');
}

async function saveAvatarAndContinue() {
    if (!authState.isAuthenticated || authState.role !== 'child') {
        showBanner('Connecte-toi avec ton profil enfant.', '🔐');
        return;
    }
    const button = document.querySelector('#view-avatar button[onclick="saveAvatarAndContinue()"]');
    if (button) { button.disabled = true; button.textContent = 'Enregistrement de ton personnage…'; }
    try {
        const avatarRecord = resolveAvatar(appState.avatar);
        await learningApi.updatePreferences({
            avatar: avatarRecord.image,
            pet: appState.pet === 'Pip' ? 'Pip' : 'Sparky'
        });
        authState.child = {
            ...(authState.child || {}),
            avatar: avatarRecord.image,
            pet: appState.pet === 'Pip' ? 'Pip' : 'Sparky'
        };
        saveAuthSession();
        if (authState.hasTakenTest) {
            await continueChildJourney({ child: authState.child });
            return;
        }
        await loadPlacementQuestions();
        switchView('view-placement');
    } catch (error) {
        showBanner(error.message || 'Impossible d’enregistrer ton avatar. Réessaie.', '⚠️');
    } finally {
        if (button) { button.disabled = false; button.textContent = 'Passer le Test de Niveau IA 🎯 ➡️'; }
    }
}


function renderInteractiveAdventureMap() {
    const mapBox = document.getElementById('avatar-adventure-map');
    if (!mapBox) return;
    const nodesHtml = mapWorldsConfig.map((world, index) => {
        const serverWorld = (appState.worlds || []).find(item => item.id === world.key);
        const status = serverWorld?.status || 'locked';
        const isUnlocked = ['unlocked', 'in_progress', 'completed'].includes(status);
        const isCompleted = status === 'completed';
        return '<button type="button" ' + (isUnlocked ? 'onclick="openWorld(' + world.id + ')"' : 'disabled') +
            ' class="relative z-10 flex flex-col items-center p-3 rounded-2xl border-2 text-center ' +
            (isUnlocked ? 'bg-emerald-900/90 border-amber-300' : 'bg-slate-900/80 border-slate-600 opacity-75') + '">' +
            '<span class="mb-1 text-[11px] font-bold text-emerald-200">Étape ' + (index + 1) + '</span>' +
            '<div class="text-3xl mb-1">' + (isUnlocked ? world.icon : '🔒') + '</div>' +
            '<div class="font-game text-sm text-white">' + world.title + '</div>' +
            '<div class="text-[11px] text-amber-200 mt-1">' + (isCompleted ? '⭐ Terminé' : isUnlocked ? '▶ Accessible' : '🔒 Verrouillé') + '</div></button>';
    }).join('');
    mapBox.innerHTML = '<div class="relative rounded-2xl bg-gradient-to-r from-emerald-900 via-teal-900 to-amber-900/70 p-3 border border-amber-300/40">' +
        '<div class="grid grid-cols-2 sm:grid-cols-4 gap-3">' + nodesHtml + '</div></div>';
}


let PLACEMENT_TEST_QUESTIONS = [];
let PLACEMENT_CURRENT_INDEX = 0;
let PLACEMENT_ANSWERS = new Map();

async function loadPlacementQuestions() {
    const container = document.getElementById('placement-test-box');
    if (container) container.textContent = 'Lumi prépare ton test de niveau…';
    try {
        const data = await learningApi.getPlacementQuestions();
        const questions = Array.isArray(data) ? data : (data.questions || []);
        PLACEMENT_TEST_QUESTIONS = questions.map((q,index) => ({
            id: q.id ?? q.questionId ?? String(index + 1),
            prompt: q.prompt || q.question || q.text || '',
            choices: (q.options || q.choices || []).map(option => typeof option === 'string' ? option : (option.label || option.text || option.value || option.id)),
            topic: q.topic || '',
            category: q.category || q.topic || ''
        }));
        PLACEMENT_CURRENT_INDEX = 0;
        PLACEMENT_ANSWERS = new Map();
        if (!PLACEMENT_TEST_QUESTIONS.length) throw new Error('Le serveur n’a renvoyé aucune question.');
        renderPlacementTest();
    } catch (error) {
        if (container) container.textContent = error.message;
        showBanner(error.message, '⚠️');
    }
}

async function loadExistingPlacementResult() {
    try {
        const data = await learningApi.getPlacementResult();
        const result = data.result || data;
        appState.currentPlacementResult = result;
        appState.level = result.level || appState.level;
        appState.cefr = result.cefr || appState.cefr;
        appState.weakTopics = Array.isArray(result.weaknesses) ? result.weaknesses : [];
        return result;
    } catch (error) {
        showBanner(error.message, '⚠️');
        return null;
    }
}

function renderPlacementTest() {
    const container = document.getElementById('placement-test-box');
    if (!container || !PLACEMENT_TEST_QUESTIONS.length) return;

    const index = Math.max(0, Math.min(PLACEMENT_CURRENT_INDEX, PLACEMENT_TEST_QUESTIONS.length - 1));
    PLACEMENT_CURRENT_INDEX = index;
    const item = PLACEMENT_TEST_QUESTIONS[index];
    const selected = PLACEMENT_ANSWERS.get(String(item.id)) || '';
    const total = PLACEMENT_TEST_QUESTIONS.length;
    const progress = Math.round(((index + 1) / total) * 100);
    const isLast = index === total - 1;
    const category = String(item.category || '').toLowerCase();
    const categoryLabel = category.includes('gram') ? 'Verbes' : 'Mots';
    const categoryIcon = category.includes('gram') ? '✏️' : '🧩';

    container.innerHTML =
        '<div class="placement-game-card">' +
            '<div class="placement-game-top">' +
                '<span class="placement-counter">Question ' + (index + 1) + ' / ' + total + '</span>' +
                '<span class="placement-category">' + categoryIcon + ' ' + categoryLabel + '</span>' +
            '</div>' +
            '<div class="placement-progress-track" aria-label="Progression du test"><span style="width:' + progress + '%"></span></div>' +
            '<h3 class="placement-question">' + escapeHtml(item.prompt) + '</h3>' +
            '<div class="placement-choices">' +
                item.choices.map((choice, choiceIndex) =>
                    '<button type="button" class="placement-choice ' + (selected === choice ? 'is-selected' : '') +
                    '" data-placement-choice="' + escapeHtml(choice) + '" aria-pressed="' + (selected === choice) + '">' +
                    '<span class="placement-choice-letter">' + String.fromCharCode(65 + choiceIndex) + '</span>' +
                    '<span>' + escapeHtml(choice) + '</span>' +
                    (selected === choice ? '<span class="placement-choice-check">✓</span>' : '') +
                    '</button>'
                ).join('') +
            '</div>' +
            '<div class="placement-navigation">' +
                (index > 0 ? '<button type="button" class="placement-back" onclick="movePlacementQuestion(-1)">← Retour</button>' : '<span></span>') +
                (isLast
                    ? '<button type="button" class="placement-next placement-submit" onclick="submitPlacementTest()" ' + (selected ? '' : 'disabled') + '>Voir mon niveau ⭐</button>'
                    : '<button type="button" class="placement-next" onclick="movePlacementQuestion(1)" ' + (selected ? '' : 'disabled') + '>Continuer →</button>') +
            '</div>' +
            '<p id="placement-feedback" class="placement-feedback" aria-live="polite"></p>' +
        '</div>';

    container.querySelectorAll('[data-placement-choice]').forEach(button => {
        button.addEventListener('click', () => selectPlacementAnswer(button.dataset.placementChoice));
    });
}

function selectPlacementAnswer(answer) {
    const question = PLACEMENT_TEST_QUESTIONS[PLACEMENT_CURRENT_INDEX];
    if (!question || !question.choices.includes(answer)) return;
    PLACEMENT_ANSWERS.set(String(question.id), answer);
    renderPlacementTest();
}

function movePlacementQuestion(step) {
    const next = PLACEMENT_CURRENT_INDEX + step;
    if (next < 0 || next >= PLACEMENT_TEST_QUESTIONS.length) return;
    const current = PLACEMENT_TEST_QUESTIONS[PLACEMENT_CURRENT_INDEX];
    if (step > 0 && !PLACEMENT_ANSWERS.has(String(current.id))) return;
    PLACEMENT_CURRENT_INDEX = next;
    renderPlacementTest();
}

function renderPlacementResultPage(result) {
    const container = document.getElementById('placement-result-summary');
    if (!container) return;
    const level = String(result?.level || appState.level || 'Starter');
    const cefr = String(result?.cefr || appState.cefr || 'A1');
    const feedback = String(result?.feedback || 'L’aventure peut commencer !');
    container.innerHTML =
        '<div class="mx-auto max-w-md rounded-3xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 via-white to-sky-50 p-5 shadow-lg">' +
            '<div class="text-sm font-black uppercase tracking-wide text-sky-700">Ton niveau</div>' +
            '<div class="mt-2 font-game text-4xl font-bold text-slate-900">' + escapeHtml(level) + '</div>' +
            '<div class="mt-1 inline-flex rounded-full bg-sky-100 px-4 py-1 text-lg font-black text-sky-800">' + escapeHtml(cefr) + '</div>' +
            '<p class="mt-4 text-sm font-bold text-slate-600">' + escapeHtml(feedback) + '</p>' +
        '</div>';
}

// Choisit le niveau et le monde de départ / déblocage à partir de l'analyse IA
async function submitPlacementTest() {
    const submitButton = document.querySelector('#placement-test-box button[onclick="submitPlacementTest()"]');
    if (submitButton) { submitButton.disabled = true; submitButton.textContent = 'Lumi analyse tes réponses…'; }
    try {
        const answers = PLACEMENT_TEST_QUESTIONS.map(q => ({
            questionId: q.id,
            studentAnswer: PLACEMENT_ANSWERS.get(String(q.id)) || ''
        }));
        if (answers.length !== PLACEMENT_TEST_QUESTIONS.length || answers.some(answer => !answer.studentAnswer)) {
            throw new Error('Réponds à toutes les questions avant de valider.');
        }
        if (!answers.length || answers.some(answer => !answer.questionId)) {
            throw new Error('Le serveur a renvoyé un test incomplet. Recharge les questions.');
        }
        const response = await learningApi.evaluatePlacement(answers);
        const result = response.result || response;
        appState.currentPlacementResult = result;
        appState.level = result.level || appState.level;
        appState.cefr = result.cefr || appState.cefr;
        appState.weakTopics = Array.isArray(result.weaknesses) ? result.weaknesses : [];
        authState.hasTakenTest = Boolean(result.has_taken_test ?? true);
        const feedback = document.getElementById('placement-feedback');
        if (feedback) feedback.textContent = (result.feedback || 'Ton niveau est enregistré !') + ' Tu commenceras dans la Forêt Verte.';
        const avatarRecord = resolveAvatar(appState.avatar);
        await learningApi.updatePreferences({
            avatar: avatarRecord.image,
            pet: appState.pet === 'Pip' ? 'Pip' : 'Sparky'
        });
        authState.child = { ...(authState.child || {}), avatar: avatarRecord.image, has_taken_test: true };
        authState.hasTakenTest = true;
        saveAuthSession();
        const savedResult = await loadExistingPlacementResult();
        try { await refreshWorldsFromServer(); } catch (worldError) { /* Le résultat du test reste affichable. */ }
        renderPlacementResultPage(savedResult || result);
        showBanner('Test terminé ! Bravo ! 🎉', '🎯');
        switchView('view-placement-result');
    } catch (error) {
        if (error.status === 409) {
            try {
                const saved = await learningApi.getPlacementResult();
                const savedResult = saved.result || saved;
                const alreadyCompleted = saved.has_taken_test === true ||
                    savedResult.has_taken_test === true || Boolean(savedResult.level);
                if (alreadyCompleted) {
                    authState.hasTakenTest = true;
                    authState.child = { ...(authState.child || {}), has_taken_test: true };
                    appState.currentPlacementResult = savedResult;
                    appState.level = savedResult.level || appState.level;
                    appState.cefr = savedResult.cefr || appState.cefr;
                    renderPlacementResultPage(savedResult);
                    switchView('view-placement-result');
                    showBanner('Ton résultat est prêt ! 🎉', '🎯');
                    return;
                }
            } catch (readError) {
                showBanner(readError.message || 'Impossible de récupérer ton résultat précédent.', '⚠️');
                return;
            }
        }
        showBanner(error.message, '⚠️');
    } finally {
        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = '✨ Analyser mon Niveau avec Lumi';
        }
    }
}
async function enterAdventureAfterPlacement() {
    if (!authState.isAuthenticated || authState.role !== 'child') {
        showBanner('Connecte-toi avec ton profil enfant.', '🔐');
        return;
    }
    if (!authState.hasTakenTest) {
        showBanner('Termine d’abord ton test de niveau avec Lumi.', '🎯');
        return;
    }
    await refreshWorldsFromServer();
    switchView('view-map');
}

function worldIllustration(worldId) {
    const scenes = {
        1: '<svg viewBox="0 0 640 270" role="img" aria-label="La forêt vivante"><defs><linearGradient id="forestSky" x2="0" y2="1"><stop stop-color="#b8efff"/><stop offset="1" stop-color="#efffd1"/></linearGradient><linearGradient id="forestHill" x2="0" y2="1"><stop stop-color="#8ee08b"/><stop offset="1" stop-color="#32a66b"/></linearGradient></defs><rect width="640" height="270" rx="26" fill="url(#forestSky)"/><circle cx="520" cy="58" r="31" fill="#ffe58a"/><path d="M0 190Q130 112 270 187T640 165V270H0Z" fill="#a7e58c"/><path d="M0 220Q140 160 290 220T640 200V270H0Z" fill="url(#forestHill)"/><g fill="#237c54"><path d="M34 202 90 65l56 137zM132 210 190 42l58 168zM420 207 480 52l60 155zM510 205 565 83l55 122z"/></g><g stroke="#9a623b" stroke-width="16" stroke-linecap="round"><path d="M90 130v92M190 115v112M480 125v90M565 145v75"/></g><path d="M258 223q30-50 65 0t66 0" fill="none" stroke="#f8e5a5" stroke-width="16" stroke-linecap="round"/><g fill="#ff9ec5"><circle cx="320" cy="100" r="13"/><circle cx="343" cy="91" r="13"/><circle cx="332" cy="114" r="13"/></g><g fill="#fff" opacity=".9"><ellipse cx="120" cy="47" rx="38" ry="13"/><ellipse cx="148" cy="43" rx="25" ry="16"/><ellipse cx="380" cy="54" rx="38" ry="12"/></g><g fill="#f7c85d"><circle cx="270" cy="72" r="5"/><circle cx="405" cy="130" r="5"/><circle cx="590" cy="110" r="5"/></g></svg>',
        2: '<svg viewBox="0 0 640 270" role="img" aria-label="La cascade des cristaux"><defs><linearGradient id="waterSky" x2="0" y2="1"><stop stop-color="#a9e7ff"/><stop offset="1" stop-color="#e7f9ff"/></linearGradient><linearGradient id="waterfall" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs><rect width="640" height="270" rx="26" fill="url(#waterSky)"/><circle cx="520" cy="52" r="28" fill="#fff0a6"/><path d="M0 190 120 48 235 190 350 38 470 190 570 70 640 170V270H0Z" fill="#8acbe9"/><path d="M120 48 160 95 120 85 82 95zM350 38 394 91 350 80 309 91z" fill="#fff"/><path d="M278 76q-25 48 0 77t0 65M310 76q-25 48 0 77t0 65M342 76q-25 48 0 77t0 65" fill="none" stroke="url(#waterfall)" stroke-width="18" stroke-linecap="round"/><path d="M0 215q85-25 170 0t170 0 170 0 130 0v55H0Z" fill="#22b8dc"/><g fill="#e0fbff" stroke="#4caed4" stroke-width="3"><path d="m78 180 22-28 22 28-22 28z"/><path d="m500 180 18-24 18 24-18 24z"/><path d="m430 90 14-20 14 20-14 20z"/></g><g fill="#fff"><circle cx="230" cy="218" r="5"/><circle cx="380" cy="235" r="4"/><circle cx="560" cy="208" r="5"/></g></svg>',
        3: '<svg viewBox="0 0 640 270" role="img" aria-label="Observatoire des étoiles"><defs><linearGradient id="starSky" x2="0" y2="1"><stop stop-color="#28245f"/><stop offset="1" stop-color="#8169c8"/></linearGradient></defs><rect width="640" height="270" rx="26" fill="url(#starSky)"/><circle cx="500" cy="66" r="34" fill="#ffe8a4"/><circle cx="515" cy="56" r="34" fill="#4d438b"/><path d="M0 230 120 78 230 230 350 95 470 230 570 110 640 210V270H0Z" fill="#403b83"/><path d="m120 78 34 48-34-12-34 12zM350 95l33 44-33-10-32 10zM570 110l26 35-26-8-25 8z" fill="#f4f3ff"/><g fill="#fff4bd"><path d="m90 35 6 14 14 6-14 6-6 14-6-14-14-6 14-6z"/><path d="m275 48 5 11 11 5-11 5-5 11-5-11-11-5 11-5z"/><path d="m420 25 4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/><circle cx="190" cy="35" r="4"/><circle cx="590" cy="45" r="4"/></g><path d="M250 218v-52h140v52M270 166v-30h25v30M345 166v-30h25v30" fill="#f2c879" stroke="#694c9a" stroke-width="5"/><path d="M310 166q35-70 70 0" fill="#c7b5ff" stroke="#694c9a" stroke-width="5"/></svg>',
        4: '<svg viewBox="0 0 640 270" role="img" aria-label="Le palais des découvertes"><defs><linearGradient id="sunSky" x2="0" y2="1"><stop stop-color="#ffdb8c"/><stop offset="1" stop-color="#fff2d1"/></linearGradient></defs><rect width="640" height="270" rx="26" fill="url(#sunSky)"/><circle cx="520" cy="55" r="34" fill="#ffad54"/><g fill="#fff" opacity=".8"><ellipse cx="110" cy="80" rx="55" ry="17"/><ellipse cx="148" cy="76" rx="34" ry="22"/><ellipse cx="420" cy="92" rx="50" ry="15"/></g><path d="M0 220q90-35 180 0t180 0 180 0 100 0v50H0Z" fill="#ffe8a5"/><path d="M190 220V104h260v116M220 104V60h42v44M378 104V60h42v44M280 220v-75q40-65 80 0v75" fill="#f6a84d" stroke="#bd6c35" stroke-width="8"/><path d="M208 60h66l-33-42zM366 60h66l-33-42zM290 104h60l-30-38z" fill="#dc6b53"/><g fill="#f8d879"><rect x="215" y="126" width="24" height="30" rx="12"/><rect x="400" y="126" width="24" height="30" rx="12"/><circle cx="320" cy="110" r="9"/></g><path d="M0 244q90-28 180 0t180 0 180 0 100 0" fill="none" stroke="#f4c96b" stroke-width="7"/></svg>'
    };
    const sceneId = Object.prototype.hasOwnProperty.call(scenes, worldId) ? Number(worldId) : 1;
    return '<div class="world-scene-art world-scene-art--' + sceneId + '">' + scenes[sceneId] + '</div>';
}

function activitySceneIllustration(kind, worldId) {
    const worldPalettes = {
        1:{sky:'#e6f8d9',ground:'#75c987',accent:'#28784c',spark:'#ffd66b'},
        2:{sky:'#dff7ff',ground:'#75d5e8',accent:'#168bb5',spark:'#fff0a6'},
        3:{sky:'#e9e4ff',ground:'#7e73c8',accent:'#57489c',spark:'#ffe9a1'},
        4:{sky:'#fff0d2',ground:'#f2bd70',accent:'#b76a3e',spark:'#fff2a1'}
    };
    const scene = worldPalettes[worldId] || worldPalettes[1];
    const palettes = { learn:['#dbeafe','#6366f1'], practice:['#dcfce7','#16a34a'], story:['#ffedd5','#ea580c'], speaking:['#f3e8ff','#9333ea'], games:['#fef3c7','#d97706'] };
    const p = palettes[kind] || palettes.learn;
    const motifs = {
        learn:'<path d="M88 65q30-20 60 0v70q-30-20-60 0zM148 65q30-20 60 0v70q-30-20-60 0z" fill="#fff" stroke="#64748b" stroke-width="5"/><path d="M100 82h35M100 96h35M160 82h35M160 96h35" stroke="#93c5fd" stroke-width="5" stroke-linecap="round"/>',
        practice:'<path d="M70 142 125 58l55 84z" fill="#86efac" stroke="#15803d" stroke-width="5"/><path d="M180 142 225 75l45 67z" fill="#bbf7d0" stroke="#15803d" stroke-width="5"/><circle cx="125" cy="57" r="14" fill="#fde68a"/><path d="m120 58 8 8 16-20" fill="none" stroke="#166534" stroke-width="6" stroke-linecap="round"/>',
        story:'<path d="M105 60q38-20 76 0v88q-38-20-76 0zM181 60q38-20 76 0v88q-38-20-76 0z" fill="#fff7ed" stroke="#c2410c" stroke-width="5"/><path d="M125 85h34M125 102h34M202 85h34M202 102h34" stroke="#fdba74" stroke-width="5" stroke-linecap="round"/><path d="M150 43q-20-30 5-33t25 22" fill="none" stroke="#f59e0b" stroke-width="7"/>',
        speaking:'<circle cx="170" cy="92" r="53" fill="#fff" stroke="#a78bfa" stroke-width="6"/><rect x="154" y="48" width="32" height="70" rx="16" fill="#c4b5fd" stroke="#7c3aed" stroke-width="5"/><path d="M135 95q0 48 35 48t35-48M170 143v20M150 163h40" fill="none" stroke="#7c3aed" stroke-width="7" stroke-linecap="round"/>',
        games:'<rect x="105" y="58" width="130" height="100" rx="18" fill="#fff" stroke="#d97706" stroke-width="6"/><path d="M145 88h50M170 63v50" stroke="#f59e0b" stroke-width="10" stroke-linecap="round"/><circle cx="130" cy="135" r="9" fill="#fb7185"/><circle cx="210" cy="135" r="9" fill="#60a5fa"/>'
    };
    return '<svg viewBox="0 0 340 190" aria-hidden="true"><defs><linearGradient id="activitySky'+worldId+kind+'" x2="0" y2="1"><stop stop-color="'+scene.sky+'"/><stop offset="1" stop-color="'+p[0]+'"/></linearGradient></defs><rect width="340" height="190" rx="22" fill="url(#activitySky'+worldId+kind+')"/><circle cx="275" cy="38" r="18" fill="'+scene.spark+'" opacity=".9"/><path d="M0 150q70-35 140 0t200 0v40H0Z" fill="'+scene.ground+'" opacity=".7"/><path d="M0 155q80-24 155 0t185-3" fill="none" stroke="'+scene.accent+'" stroke-width="4" opacity=".25"/>'+motifs[kind]+'</svg>';
}

function courseSceneIllustration(category, worldId, index) {
    const key = String(category || '').toLowerCase();
    const kind = key.includes('speak') || key.includes('oral') ? 'speaking' : key.includes('read') || key.includes('story') ? 'story' : key.includes('gram') || key.includes('practice') ? 'practice' : key.includes('listen') ? 'speaking' : 'learn';
    const badges = ['✦','★','●','◆'];
    return '<div class="course-card__art course-card__art--world-'+worldId+'">'+activitySceneIllustration(kind, worldId)+'<span class="course-card__scene-badge">'+badges[index % badges.length]+'</span></div>';
}

function renderWorldCards() {
    const grid = document.getElementById('world-cards-grid');
    if (!grid) return;
    const levelBanner = document.getElementById('map-level-banner');
    if (levelBanner) levelBanner.textContent = 'Niveau : ' + (appState.level || 'Starter') + ' (' + (appState.cefr || 'A1') + ') • progression synchronisée';
    grid.innerHTML = mapWorldsConfig.map((world, index) => {
        const serverWorld = (appState.worlds || []).find(item => item.id === world.key);
        const status = serverWorld?.status || 'locked';
        const unlocked = ['unlocked', 'in_progress', 'completed'].includes(status);
        const completed = status === 'completed';
        const mastery = Math.max(0, Math.min(100, Number(serverWorld?.mastery || 0)));
        return '<article class="world-card rounded-3xl border-4 p-3 sm:p-4 shadow-xl text-center ' + (unlocked ? 'is-unlocked' : 'is-locked') + '">' +
            '<div class="world-card__top"><span class="world-card__state">' + (completed ? '⭐' : unlocked ? '✨' : '🔒') + '</span></div>' +
            '<div class="world-illustration ' + (unlocked ? '' : 'world-illustration--locked') + '">' + worldIllustration(world.id) + (!unlocked ? '<span class="world-lock-overlay">🔒</span>' : '') + '</div>' +
            '<h3 class="font-game font-bold text-2xl mt-3">' + world.title + '</h3>' +
            '<p class="world-card__topic">' + world.topic + '</p>' +
            '<div class="world-card__progress"><div class="flex justify-between text-xs font-bold mb-1"><span>Étoiles de maîtrise</span><span>' + mastery + '%</span></div><div class="mastery-track"><div class="mastery-fill" style="width:' + mastery + '%"></div></div></div>' +
            '<p class="world-card__status">' + (completed ? 'Monde terminé' : unlocked ? 'Prêt à explorer' : 'À découvrir') + '</p>' +
            (unlocked ? '<button class="w-full btn-3d ' + world.btnClass + ' py-3 mt-3" onclick="openWorld(' + world.id + ')">Partir à l’aventure →</button>' : '<button class="w-full mt-3 py-3 rounded-xl bg-slate-500/20 font-bold" disabled>Monde verrouillé 🔒</button>') +
            '</article>';
    }).join('');
}

async function refreshWorldsFromServer() {
    if (!authState.isAuthenticated || authState.role !== 'child') return;
    try {
        const data = await learningApi.getWorlds();
        appState.worlds = Array.isArray(data.worlds) ? data.worlds : [];
        const current = appState.worlds.find(world => world.id === data.currentWorldId);
        if (current && !gamesView) appState.activeWorldId = mapWorldsConfig.find(world => world.key === current.id)?.id || 1;
        renderWorldCards(); renderInteractiveAdventureMap();
    } catch (error) { showBanner(error.message, '⚠️'); }
}

async function openWorld(worldId) {
    if (!authState.isAuthenticated || authState.role !== 'child') return showBanner('Connecte-toi avec ton profil enfant.', '🔐');
    if (!authState.hasTakenTest) return showBanner('Le test de niveau est obligatoire.', '🎯');
    const world = mapWorldsConfig.find(item => item.id === worldId);
    if (!world) return;
    const state = (appState.worlds || []).find(item => item.id === world.key);
    if (!state || !['unlocked', 'in_progress', 'completed'].includes(state.status)) {
        return showBanner('Ce monde est verrouillé par ta progression.', '🔒');
    }
    appState.activeWorldId = worldId;
    document.body.setAttribute('data-world', world.key);
    renderWorldHub(world);
    switchView('view-world-hub');
    await refreshCurrentWorldProgress(world);
}

function renderWorldHub(world) {
    const visual = document.getElementById('hub-world-visual');
    if (visual) visual.innerHTML = worldIllustration(world.id);
    const title = document.getElementById('hub-world-title');
    const description = document.getElementById('hub-world-description');
    const kicker = document.getElementById('hub-world-kicker');
    const progress = document.getElementById('hub-world-progress');
    if (title) title.textContent = world.icon + ' ' + world.title;
    if (world.id === 1) {
        if (description) description.textContent = 'Des animaux, des surprises et des jeux t’attendent !';
        if (kicker) kicker.textContent = '🌿 Bienvenue dans la forêt magique';
    } else {
        if (description) description.textContent = world.summary + ' • À toi de jouer !';
        if (kicker) kicker.textContent = 'Monde ' + world.badge + ' • ' + world.topic;
    }
    if (progress) progress.textContent = 'Chargement de ta progression…';
    document.getElementById('hub-courses-grid')?.replaceChildren();
    const activityGrid = document.getElementById('hub-activity-grid');
    if (activityGrid) activityGrid.innerHTML = renderActivitySceneCards();
    const lumi = document.getElementById('hub-lumi-card');
    if (lumi) lumi.innerHTML = '<div class="hub-lumi-guide">'+lumiMascotSvg('happy')+'<div><strong>Lumi</strong><p>On explore ce monde ensemble !</p></div><span class="hub-lumi-spark">✦</span></div>';
    setLumiMessage('Je connais un secret dans ce monde… trouvons-le !', 'curious');
}

function renderActivitySceneCards() {
    const activities = [
        {id:'learn',title:'Learn',hint:'Découvrir',art:'learn'},
        {id:'practice',title:'Practice',hint:'S’entraîner',art:'practice'},
        {id:'story',title:'Stories',hint:'Écouter',art:'story'},
        {id:'speaking',title:'Speaking',hint:'Parler avec Lumi',art:'speaking'},
        {id:'games',title:'Mini-games',hint:'Jouer',art:'games'}
    ];
    return activities.map(item => '<button type="button" class="activity-scene-card activity-scene-card--'+item.art+'" onclick="openWorldActivity(\''+item.id+'\')">'+
        '<span class="activity-scene-card__art">'+activitySceneIllustration(item.art, appState.activeWorldId)+'</span>'+
        '<span class="activity-scene-card__title">'+item.title+'</span><span class="activity-scene-card__hint">'+item.hint+'</span><span class="activity-scene-card__arrow">↗</span></button>').join('');
}

function objectiveCourseIcon(objective) {
    const category = String(objective.category || objective.type || '').toLowerCase();
    if (category.includes('vocab')) return '🧩';
    if (category.includes('gram')) return '✏️';
    if (category.includes('read')) return '📖';
    if (category.includes('speak') || category.includes('oral')) return '🎤';
    if (category.includes('listen')) return '🎧';
    return '🌟';
}

function renderObjectiveCourseCards(objectives, priorityIds, world) {
    const grid = document.getElementById('hub-courses-grid');
    if (!grid) return;
    if (!objectives.length) {
        grid.innerHTML = '<div class="course-empty-state">Lumi prépare les missions de ce monde. Réessaie dans quelques instants.</div>';
        return;
    }
    grid.innerHTML = objectives.map((item, index) => {
        const title = item.title || item.name || ('Mission ' + (index + 1));
        const practicedQuestions = Math.max(0, Number(item.practicedQuestions || 0));
        const mastered = item.isMastered === true;
        const status = mastered ? 'Maîtrisé' : (practicedQuestions > 0 ? 'En cours' : 'À découvrir');
        const description = item.description || item.reason || item.category || 'Une mission pour développer ton anglais.';
        return '<article class="mission-sign">' +
            '<button type="button" class="mission-arrow mission-arrow--' + (index % 3) + '" data-world-id="' + escapeHtml(world.key) + '" data-objective-id="' + escapeHtml(item.id) + '" data-objective-category="' + escapeHtml(item.category || '') + '" data-course-title="' + escapeHtml(title) + '" onclick="openObjectiveCourseFromCard(this)">' +
            '<span class="mission-arrow__icon" aria-hidden="true">' + objectiveCourseIcon(item) + '</span>' +
            '<span class="mission-arrow__main"><span class="mission-arrow__title">' + escapeHtml(title) + '</span>' +
            '<span class="mission-arrow__hint">' + (['Observe','Explore','Discover','Try it'][index % 4]) + ' avec Lumi</span>' +
            '<span class="mission-arrow__progress"><span>' + status + '</span><span class="mission-arrow__dot" aria-hidden="true">•</span><strong>' + practicedQuestions + ' question(s)</strong></span>' +
            (priorityIds.has(item.id) ? '<span class="mission-arrow__priority">✦ Lumi te conseille cette mission</span>' : '') + '</span>' +
            '<span class="mission-arrow__side"><span class="mission-arrow__tag">' + (mastered ? '⭐ Maîtrisé' : item.isRequired ? 'Mission clé' : 'Bonus') + '</span>' +
            '<span class="mission-arrow__play">Jouer cette mission <span aria-hidden="true">→</span></span></span>' +
            '</button></article>';
    }).join('');
}

async function openObjectiveCourseFromCard(button) {
    const worldId = button?.dataset?.worldId;
    const objectiveId = button?.dataset?.objectiveId;
    const category = button?.dataset?.objectiveCategory || '';
    const title = button?.dataset?.courseTitle || 'Ta mission';
    const world = mapWorldsConfig.find(item => item.key === worldId);
    if (!world || !objectiveId) return showBanner('Cette mission est momentanément indisponible.', '⚠️');
    appState.currentObjectiveId = objectiveId;

    // La mission orale utilise l'activité microphone de Lumi, pas un cours écrit.
    if (category === 'Speaking') {
        prepareOralPromptForWorld(world);
        switchView('view-oral');
        showBanner('Mission orale : écoute Lumi puis réponds en anglais !', '🎤');
        return;
    }

    const titleElement = document.getElementById('lesson-course-title');
    const panel = document.getElementById('lesson-content');
    if (titleElement) titleElement.textContent = title;
    if (panel) panel.innerHTML = '<div class="course-loading"><span>🐉</span><p>Lumi prépare ton cours personnalisé…</p></div>';
    switchView('view-lesson');

    const storageKey = getSavedContentKey('lesson-objective-' + objectiveId, worldId);
    try {
        let lesson = null;
        const savedContentId = sessionStorage.getItem(storageKey);
        if (savedContentId) {
            try {
                const saved = await learningApi.getContent(savedContentId);
                if (saved.worldId === worldId && Array.isArray(saved.objectiveIds) &&
                    saved.objectiveIds.length === 1 && saved.objectiveIds[0] === objectiveId) {
                    lesson = saved;
                }
            } catch (resumeError) {
                if (![404, 409].includes(resumeError.status)) throw resumeError;
            }
        }
        if (!lesson) {
            sessionStorage.removeItem(storageKey);
            lesson = await learningApi.getLesson(worldId, objectiveId);
            if (lesson.contentId) sessionStorage.setItem(storageKey, String(lesson.contentId));
        }
        appState.currentLesson = lesson;
        appState.currentExerciseSet = null;
        renderLesson(lesson);
    } catch (error) {
        if (panel) panel.textContent = error.message || 'Lumi ne peut pas préparer cette mission pour le moment.';
        showBanner(error.message || 'Mission indisponible.', '⚠️');
    }
}

function returnToCurrentWorldHub() {
    const world = mapWorldsConfig.find(item => item.id === appState.activeWorldId);
    if (!world) return switchView('view-map');
    renderWorldHub(world);
    switchView('view-world-hub');
    refreshCurrentWorldProgress(world);
}

// Un changement de monde dans Jeux peut précéder la fin du chargement des missions.
let worldProgressRevision = 0;
async function refreshCurrentWorldProgress(world) {
    const revision = ++worldProgressRevision;
    const progress = document.getElementById('hub-world-progress');
    const courses = document.getElementById('hub-courses-grid');
    try {
        const data = await learningApi.getWorldProgress(world.key);
        if (revision !== worldProgressRevision) return null;
        let plan = null;
        try { plan = await learningApi.getWorldPlan(world.key); } catch (_) {}
        if (revision !== worldProgressRevision) return null;
        appState.currentWorldProgress = data.world || null;
        const mastery = Math.max(0, Math.min(100, Number(data.world?.mastery || 0)));
        const learningProgress = Math.max(0, Math.min(100, Number(data.world?.learningProgress || 0)));
        const canComplete = data.world?.canComplete === true;
        const sourceObjectives = Array.isArray(plan?.objectives) ? plan.objectives : (Array.isArray(data.objectives) ? data.objectives : []);
        const progressById = new Map((Array.isArray(data.objectives) ? data.objectives : []).map(item => [item.id, item]));
        const objectives = sourceObjectives.map(item => {
            const measured = progressById.get(item.id) || {};
            const practicedQuestions = Math.max(0, Number(measured.practicedQuestions || 0));
            return {
                ...item,
                practicedQuestions,
                learningAnswers: Math.max(0, Number(measured.learningAnswers || 0)),
                hasBeenPracticed: measured.hasBeenPracticed === true || practicedQuestions > 0,
                progressPercent: item.isMastered === true ? 100 : Math.min(100, Math.round(practicedQuestions * 20))
            };
        });
        appState.currentWorldPlan = plan;
        appState.currentWorldObjectives = Array.isArray(data.objectives) ? data.objectives : [];
        const priorityIds = new Set(plan?.priorityObjectiveIds || []);
        const required = objectives.filter(item => item.isRequired);
        const masteredRequired = required.filter(item => item.isMastered).length;
        if (progress) {
            progress.innerHTML = '<div class="world-progress-panel">' +
                '<div class="flex justify-between items-center gap-3"><strong>📚 Progression d’apprentissage</strong><strong>' + learningProgress + '%</strong></div>' +
                '<div class="mastery-track mt-2"><div class="mastery-fill" style="width:' + learningProgress + '%"></div></div>' +
                '<div class="flex justify-between items-center gap-3 mt-4"><strong>🏆 Maîtrise du monde</strong><strong>' + mastery + '%</strong></div>' +
                '<div class="mastery-track mt-2"><div class="mastery-fill" style="width:' + mastery + '%"></div></div>' +
                '<p class="text-sm mt-2">' + masteredRequired + ' mission(s) essentielle(s) maîtrisée(s) sur ' + required.length + '.</p>' +
                (plan ? '<p class="text-xs mt-1">Niveau ' + escapeHtml(plan.level || appState.level) + ' • ' + escapeHtml(plan.cefr || appState.cefr) + '</p>' : '') +
                (canComplete ? '<button type="button" class="cta-primary w-full p-3 rounded-xl font-bold mt-4" onclick="completeCurrentMapWorld()">Valider ce monde et continuer 🎉</button>' : '<p class="text-xs text-slate-600 mt-2">Termine les missions essentielles pour ouvrir le prochain monde.</p>') +
                '</div>';
        }
        renderObjectiveCourseCards(objectives, priorityIds, world);
        return data;
    } catch (error) {
        if (revision !== worldProgressRevision) return null;
        if (progress) progress.textContent = error.message;
        if (courses) courses.innerHTML = '<div class="course-empty-state">Impossible de charger les missions. Vérifie ta connexion et réessaie.</div>';
        return null;
    }
}
async function openWorldActivity(activity) {
    const world = mapWorldsConfig.find(item => item.id === appState.activeWorldId);
    if (!world) return;
    if (activity === 'story') { switchView('view-story'); return; }
    if (activity === 'speaking') { prepareOralPromptForWorld(world); switchView('view-oral'); return; }
    if (activity === 'games') { switchView('view-games'); return; }
    switchView('view-lesson');
    if (!appState.currentLesson || appState.currentLesson.worldId !== world.key) await loadLessonForWorld(world);
    if (activity === 'practice' && appState.currentLesson?.contentId) await loadExercisesForLesson();
}
function handleWorldCardClick(worldId) {
    openWorld(worldId);
}

function getSavedContentKey(kind, worldId) {
    const childId = authState.child?.id || authState.userId || 'child';
    return 'curiofun_' + kind + '_' + childId + '_' + worldId;
}

function getSavedAttemptKey(kind, contentId) {
    const childId = authState.child?.id || authState.userId || 'child';
    const storageKey = 'curiofun_attempt_' + childId + '_' + kind + '_' + contentId;
    let attemptKey = sessionStorage.getItem(storageKey);
    if (!attemptKey) {
        attemptKey = (crypto.randomUUID ? crypto.randomUUID() :
            'attempt-' + Date.now() + '-' + Math.random().toString(16).slice(2));
        sessionStorage.setItem(storageKey, attemptKey);
    }
    return { storageKey, attemptKey };
}

async function loadLessonForWorld(world) {
    const panel = document.getElementById('lesson-content');
    if (panel) panel.textContent = 'Lumi prépare ton cours personnalisé…';
    const storageKey = getSavedContentKey('lesson', world.key);
    const savedContentId = sessionStorage.getItem(storageKey);
    try {
        if (savedContentId) {
            try {
                const savedLesson = await learningApi.getContent(savedContentId);
                if (savedLesson.worldId === world.key) {
                    appState.currentLesson = savedLesson;
                    renderLesson(savedLesson);
                    return;
                }
            } catch (resumeError) {
                if (![404, 409].includes(resumeError.status)) throw resumeError;
            }
            sessionStorage.removeItem(storageKey);
        }
        const lesson = await learningApi.getLesson(world.key);
        appState.currentLesson = lesson;
        if (lesson.contentId) sessionStorage.setItem(storageKey, String(lesson.contentId));
        renderLesson(lesson);
    } catch (error) {
        if (panel) panel.textContent = error.message;
    }
}

function renderLesson(lesson) {
    setLumiMessage('Ta mission commence ! On y va ensemble.', 'curious');
    const panel = document.getElementById('lesson-content');
    if (!panel) return;
    const vocab = Array.isArray(lesson.vocabulary) ? lesson.vocabulary.slice(0, 6) : [];
    const examples = Array.isArray(lesson.examples) ? lesson.examples.slice(0, 2) : [];
    const short = (value, limit) => {
        const text = String(value || '').trim();
        return escapeHtml(text.length > limit ? text.slice(0, limit - 1).trim() + '…' : text);
    };
    panel.innerHTML = '<div class="lesson-lite">' +
        '<div class="lesson-lite__heading"><span>🌟 ' + escapeHtml(lesson.level || appState.level) + '</span><h2>' + escapeHtml(lesson.title || 'Ta mission') + '</h2></div>' +
        (lesson.introduction ? '<p class="lesson-lite__intro">' + short(lesson.introduction, 120) + '</p>' : '') +
        (lesson.explanation ? '<div class="lesson-lite__rule"><span>💡 À retenir</span><p>' + short(lesson.explanation, 260) + '</p></div>' : '') +
        (vocab.length ? '<div class="lesson-lite__words">' + vocab.map(item =>
            '<div class="lesson-word"><strong>' + escapeHtml(item.en) + '</strong><span>' + escapeHtml(item.translation) + '</span></div>'
        ).join('') + '</div>' : '') +
        (examples.length ? '<div class="lesson-lite__examples">' + examples.map(example =>
            '<div><strong>' + escapeHtml(typeof example === 'string' ? example : example.en || '') + '</strong>' +
            (example.translation ? '<span>' + escapeHtml(example.translation) + '</span>' : '') + '</div>'
        ).join('') + '</div>' : '') +
        '<button class="cta-primary w-full p-4 rounded-xl font-bold" onclick="loadExercisesForLesson()">Faire le défi ✨</button></div>';
}

async function loadExercisesForLesson() {
    const lesson = appState.currentLesson;
    if (!lesson?.contentId) return showBanner('Cours invalide. Recharge le monde.', '⚠️');
    const worldId = lesson.worldId || mapWorldsConfig.find(w => w.id === appState.activeWorldId)?.key;
    if (!worldId) return showBanner('Monde introuvable. Recharge la carte.', '⚠️');

    const panel = document.getElementById('lesson-content');
    const lessonMarkup = panel?.innerHTML || '';
    if (panel) panel.insertAdjacentHTML('beforeend', '<p class="exercise-loading-note">🐉 Lumi prépare ton défi…</p>');

    const contentStorageKey = getSavedContentKey('exercises', worldId + '_' + lesson.contentId);
    try {
        let exercises = null;
        const savedContentId = sessionStorage.getItem(contentStorageKey);
        if (savedContentId) {
            try {
                const saved = await learningApi.getContent(savedContentId);
                if (saved.worldId === worldId && saved.parentContentId === lesson.contentId && saved.type === 'exercise') {
                    exercises = saved;
                }
            } catch (resumeError) {
                if (![404, 409].includes(resumeError.status)) throw resumeError;
            }
        }
        if (!exercises) {
            sessionStorage.removeItem(contentStorageKey);
            exercises = await learningApi.getExercises(worldId, lesson.contentId);
            if (exercises.contentId) sessionStorage.setItem(contentStorageKey, String(exercises.contentId));
        }
        appState.currentExerciseSet = exercises;
        const savedAttempt = getSavedAttemptKey('exercise', exercises.contentId);
        appState.attemptKey = savedAttempt.attemptKey;
        renderExercises(exercises);
    } catch (error) {
        if (panel) {
            panel.innerHTML = lessonMarkup +
                '<div class="exercise-retry-card"><span>🐉</span><strong>Lumi fait une petite pause.</strong>' +
                '<button type="button" onclick="loadExercisesForLesson()">Réessayer</button></div>';
        }
    }
}

let EXERCISE_CURRENT_INDEX = 0;
let EXERCISE_ANSWERS = new Map();

function renderExercises(exercises) {
    EXERCISE_CURRENT_INDEX = 0;
    EXERCISE_ANSWERS = new Map();
    renderCurrentExerciseQuestion(exercises);
}

function renderCurrentExerciseQuestion(exercises = appState.currentExerciseSet) {
    const panel = document.getElementById('lesson-content');
    const questions = Array.isArray(exercises?.questions) ? exercises.questions : [];
    if (!panel || !questions.length) return;

    const index = Math.max(0, Math.min(EXERCISE_CURRENT_INDEX, questions.length - 1));
    EXERCISE_CURRENT_INDEX = index;
    const question = questions[index];
    const selected = EXERCISE_ANSWERS.get(String(question.id)) || '';
    const progress = Math.round(((index + 1) / questions.length) * 100);
    const isLast = index === questions.length - 1;

    panel.innerHTML = '<div class="exercise-one-card">' +
        '<div class="exercise-one-top"><span>🧩 Défi</span><strong>' + (index + 1) + ' / ' + questions.length + '</strong></div>' +
        '<div class="placement-progress-track"><span style="width:' + progress + '%"></span></div>' +
        '<h2 class="exercise-one-question">' + escapeHtml(question.question) + '</h2>' +
        '<div class="exercise-one-choices">' + (question.options || []).map((option, optionIndex) =>
            '<button type="button" class="exercise-one-choice ' + (selected === option.id ? 'is-selected' : '') +
            '" data-exercise-option="' + escapeHtml(option.id) + '" aria-pressed="' + (selected === option.id) + '">' +
            '<span>' + String.fromCharCode(65 + optionIndex) + '</span><strong>' + escapeHtml(option.label) + '</strong>' +
            (selected === option.id ? '<b>✓</b>' : '') + '</button>'
        ).join('') + '</div>' +
        '<div class="placement-navigation">' +
            (index > 0 ? '<button type="button" class="placement-back" onclick="moveExerciseQuestion(-1)">← Retour</button>' : '<span></span>') +
            (isLast
                ? '<button type="button" class="placement-next placement-submit" onclick="submitCurrentExercises()" ' + (selected ? '' : 'disabled') + '>Vérifier ⭐</button>'
                : '<button type="button" class="placement-next" onclick="moveExerciseQuestion(1)" ' + (selected ? '' : 'disabled') + '>Continuer →</button>') +
        '</div></div>';

    panel.querySelectorAll('[data-exercise-option]').forEach(button => {
        button.addEventListener('click', () => selectExerciseOption(button.dataset.exerciseOption));
    });
}

function selectExerciseOption(optionId) {
    const question = appState.currentExerciseSet?.questions?.[EXERCISE_CURRENT_INDEX];
    if (!question?.options?.some(option => String(option.id) === String(optionId))) return;
    EXERCISE_ANSWERS.set(String(question.id), String(optionId));
    renderCurrentExerciseQuestion();
}

function moveExerciseQuestion(step) {
    const questions = appState.currentExerciseSet?.questions || [];
    const next = EXERCISE_CURRENT_INDEX + step;
    if (next < 0 || next >= questions.length) return;
    const current = questions[EXERCISE_CURRENT_INDEX];
    if (step > 0 && !EXERCISE_ANSWERS.has(String(current.id))) return;
    EXERCISE_CURRENT_INDEX = next;
    renderCurrentExerciseQuestion();
}

function renderSubmissionFeedback(result, questions = [], activityType = 'exercise') {
    const corrections = Array.isArray(result.answers) ? result.answers : [];
    const objectiveProgress = Array.isArray(result.objectiveProgress) ? result.objectiveProgress : [];
    const helpSuggestions = Array.isArray(result.helpSuggestions) ? result.helpSuggestions : [];
    const correctionHtml = corrections.map(correction => {
        const question = questions.find(item => String(item.id) === String(correction.questionId));
        const selected = question?.options?.find(option => String(option.id) === String(correction.selectedOptionId));
        const correct = question?.options?.find(option => String(option.id) === String(correction.correctOptionId));
        return '<div class="rounded-xl border p-3 ' + (correction.isCorrect ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200') + '">' +
            '<strong>' + (correction.isCorrect ? '✅ Bonne réponse' : '💡 À corriger') + '</strong>' +
            '<p class="text-sm mt-1">Ta réponse : ' + escapeHtml(selected?.label || correction.selectedOptionId) + '</p>' +
            '<p class="text-sm">Bonne réponse : ' + escapeHtml(correct?.label || correction.correctOptionId) + '</p>' +
            '<p class="text-sm mt-1">' + escapeHtml(correction.explanation || '') + '</p></div>';
    }).join('');
    const progressHtml = objectiveProgress.map(item =>
        '<div class="rounded-lg bg-white border p-2 text-sm"><strong>' + escapeHtml(getObjectiveDisplayTitle(item.objectiveId)) + '</strong> — ' +
        (item.isMastered ? '✅ Objectif maîtrisé' : '📘 Encore à travailler') +
        '<span class="block text-xs text-slate-600">' + Number(item.correctAnswers || 0) + ' bonnes réponses sur ' + Number(item.totalAnswers || 0) + ' • maîtrise ' + Number(item.mastery || 0) + '%</span></div>'
    ).join('');
    const helpHtml = helpSuggestions.map(item =>
        '<button type="button" class="tile-peach border-2 rounded-xl p-3 text-left w-full" onclick="requestLumiExplanation(\'' +
        escapeHtml(item.worldId) + '\',\'' + escapeHtml(item.objectiveId) + '\')">🐉 Demander à Lumi : ' +
        escapeHtml(item.title) + ' (' + Number(item.recentErrorCount || 0) + ' erreurs récentes)</button>'
    ).join('');
    const world = result.world || {};
    return '<section class="mt-4 space-y-3 text-left"><div class="rounded-2xl bg-sky-50 border border-sky-200 p-4">' +
        '<h3 class="font-game text-2xl">Résultat : ' + Number(result.correct || 0) + '/' + Number(result.total || 0) + '</h3>' +
        '<p class="text-sm">' + (result.assessmentEligible ? 'Cette activité peut contribuer à ta maîtrise.' : 'Cette activité est formative et ne compte pas dans la maîtrise.') + '</p>' +
        '<p class="text-sm mt-1">Progression d’apprentissage : ' + Number(world.learningProgress || 0) + '% • Maîtrise évaluée : ' + Number(world.mastery || 0) + '%.</p>' +
        '<p class="text-xs mt-1 text-slate-600">' + Number(world.practicedObjectives || 0) + '/' + Number(world.requiredObjectives || 5) + ' objectifs explorés. Le déblocage reste basé sur la maîtrise.</p></div>' +
        '<h3 class="font-game text-xl">Corrections détaillées</h3>' + correctionHtml +
        (progressHtml ? '<h3 class="font-game text-xl">Progression par objectif</h3>' + progressHtml : '') +
        (helpHtml ? '<h3 class="font-game text-xl">Lumi peut t’aider</h3><p class="text-sm">Choisis si tu souhaites une explication personnalisée.</p>' + helpHtml : '') +
        (activityType === 'story'
            ? '<div class="grid sm:grid-cols-2 gap-2 pt-2">' +
                '<button type="button" class="tile-mint border-2 rounded-xl p-3 font-bold" onclick="generateNewAIStory()">📖 Nouvelle histoire</button>' +
                '<button type="button" class="tile-sky border-2 rounded-xl p-3 font-bold" onclick="openWorldActivity(&quot;speaking&quot;)">🎤 Parler avec Lumi</button>' +
                '<button type="button" class="cta-primary rounded-xl p-3 font-bold sm:col-span-2" onclick="switchView(&quot;view-world-hub&quot;)">🗺️ Retour au catalogue du monde</button>' +
            '</div>'
            : '<div class="grid sm:grid-cols-2 gap-2 pt-2">' +
                '<button type="button" class="tile-sky border-2 rounded-xl p-3 font-bold" onclick="reviewCurrentLesson()">↻ Réviser cette leçon</button>' +
                '<button type="button" class="tile-mint border-2 rounded-xl p-3 font-bold" onclick="loadExercisesForLesson()">🧩 Nouveaux exercices</button>' +
                '<button type="button" class="cta-primary rounded-xl p-3 font-bold" onclick="returnToCurrentWorldHub()">🗺️ Retour aux missions</button>' +
                '<button type="button" class="tile-peach border-2 rounded-xl p-3 font-bold" onclick="switchView(&quot;view-world-hub&quot;)">🗺️ Catalogue du monde</button>' +
            '</div>') +
        '</section>';
}
function getObjectiveDisplayTitle(objectiveId) {
    const objectives = [
        ...(Array.isArray(appState.currentWorldPlan?.objectives) ? appState.currentWorldPlan.objectives : []),
        ...(Array.isArray(appState.currentWorldObjectives) ? appState.currentWorldObjectives : [])
    ];
    return objectives.find(item => item.id === objectiveId)?.title || 'Objectif pédagogique';
}

function reviewCurrentLesson() {
    if (!appState.currentLesson) {
        showBanner('Cette leçon n’est plus disponible. Choisis-en une nouvelle.', '📚');
        return returnToCurrentWorldHub();
    }
    renderLesson(appState.currentLesson);
    switchView('view-lesson');
}

async function requestLumiExplanation(worldId, objectiveId) {
    const panel = document.getElementById('lesson-content') || document.getElementById('story-comprehension-box');
    if (panel) panel.innerHTML = '<p id="lumi-explanation-loading" class="text-sm">Lumi prépare une explication…</p>';
    try {
        const result = await learningApi.getExplanation(worldId, objectiveId);
        appState.currentExplanation = result;
        const loading = document.getElementById('lumi-explanation-loading');
        if (loading) loading.remove();
        const q = result.practiceQuestion || {};
        const options = Array.isArray(q.options) ? q.options : [];
        const html = '<aside id="lumi-explanation-card" class="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 mt-4 text-left">' +
            '<h3 class="font-game text-xl">🐉 ' + escapeHtml(result.title || 'Lumi t’explique') + '</h3>' +
            '<p class="mt-2">' + escapeHtml(result.encouragement || '') + '</p>' +
            '<p class="mt-2">' + escapeHtml(result.explanation || '') + '</p>' +
            '<p class="font-bold mt-2">' + escapeHtml(result.rule || '') + '</p>' +
            (Array.isArray(result.examples) ? result.examples.map(item => '<p class="text-sm">' + escapeHtml(item.en || '') + ' — ' + escapeHtml(item.translation || '') + '</p>').join('') : '') +
            '<p class="text-sm mt-2">' + escapeHtml(result.tip || '') + '</p>' +
            '<fieldset class="mt-3"><legend class="font-bold">' + escapeHtml(q.question || 'Petit défi') + '</legend>' +
            options.map(option => '<label class="block p-2 bg-white rounded-lg my-1"><input type="radio" name="lumi-help-option" value="' + escapeHtml(option.id) + '"> ' + escapeHtml(option.label) + '</label>').join('') +
            '</fieldset><button type="button" class="cta-primary w-full p-3 rounded-xl mt-3" onclick="checkLumiExplanation()">Vérifier ma réponse</button></aside>';
        if (panel) panel.insertAdjacentHTML('beforeend', html);
    } catch (error) {
        const loading = document.getElementById('lumi-explanation-loading');
        if (loading) loading.textContent = error.message;
        showBanner(error.message, '⚠️');
    }
}

async function checkLumiExplanation() {
    const explanation = appState.currentExplanation;
    const selectedOptionId = document.querySelector('input[name="lumi-help-option"]:checked')?.value;
    if (!explanation?.explanationId || !selectedOptionId) return showBanner('Choisis une réponse avant de valider.', '📝');
    try {
        const result = await learningApi.checkExplanation(explanation.explanationId, selectedOptionId);
        const card = document.getElementById('lumi-explanation-card');
        if (card) {
            const feedback = document.createElement('p');
            feedback.className = 'rounded-xl bg-white p-3 mt-3 font-bold';
            feedback.textContent = (result.isCorrect ? '🎉 Bravo ! ' : 'On réessaie ! ') + (result.explanation || '');
            card.appendChild(feedback);
        }
    } catch (error) { showBanner(error.message, '⚠️'); }
}

async function submitCurrentExercises() {
    const exercise = appState.currentExerciseSet;
    if (!exercise?.contentId) return;
    const exerciseQuestions = Array.isArray(exercise.questions) ? exercise.questions : [];
    if (exerciseQuestions.length !== 5) {
        return showBanner('Lumi doit préparer cinq questions.', '⚠️');
    }
    const answers = exerciseQuestions.map(q => ({
        questionId: q.id,
        selectedOptionId: EXERCISE_ANSWERS.get(String(q.id)) || ''
    }));
    if (answers.some(answer => !answer.selectedOptionId)) return showBanner('Choisis une réponse à chaque question.', '📝');
    try {
        const result = await learningApi.submit({ contentId: exercise.contentId, attemptKey: appState.attemptKey, answers });
        const attemptStorageKey = getSavedAttemptKey('exercise', exercise.contentId).storageKey;
        sessionStorage.removeItem(attemptStorageKey);
        const worldKey = exercise.worldId || mapWorldsConfig.find(item => item.id === appState.activeWorldId)?.key;
        const parentLessonId = exercise.parentContentId || appState.currentLesson?.contentId;
        if (parentLessonId) sessionStorage.removeItem(getSavedContentKey('exercises', worldKey + '_' + parentLessonId));
        if (appState.currentObjectiveId) {
            sessionStorage.removeItem(getSavedContentKey('lesson-objective-' + appState.currentObjectiveId, worldKey));
        } else {
            sessionStorage.removeItem(getSavedContentKey('lesson', worldKey));
        }
        appState.currentLessonCompleted = true;
        const panel = document.getElementById('lesson-content');
        if (panel) panel.innerHTML = renderSubmissionFeedback(result, exercise.questions);
        EXERCISE_ANSWERS = new Map();
        await syncProgress();
        await refreshWorldsFromServer();
        await refreshCurrentWorldProgress(mapWorldsConfig.find(item => item.id === appState.activeWorldId));
    } catch (error) {
        showBanner(error.status === 503 || error.status === 502
            ? 'Lumi fait une pause. Tes réponses sont gardées : réessaie.'
            : error.message, '🐉');
    }
}


function renderCurrentWorldQuestion() {
    // Les questions évaluées sont générées et affichées par renderExercises().
}


function answerWorldChapterQuestion() {
    showBanner('Les réponses sont maintenant évaluées par le serveur.', '🔐');
}


async function completeCurrentMapWorld() {
    const world = mapWorldsConfig.find(item => item.id === appState.activeWorldId);
    if (!world) return;
    try {
        const progress = await learningApi.getWorldProgress(world.key);
        if (progress.world?.canComplete !== true) {
            showBanner('Il reste des objectifs obligatoires à maîtriser.', '📘');
            await refreshCurrentWorldProgress(world);
            return;
        }
        const result = await learningApi.completeWorld(world.key);
        await refreshWorldsFromServer();
        if (result.nextWorldId) showBanner('Nouveau monde débloqué ! 🎉', '🌟');
        else showBanner(result.message || 'Le serveur a vérifié ta progression.', '🏆');
        await refreshCurrentWorldProgress(world);
    } catch (error) { showBanner(error.message, '⚠️'); }
}


// Ouvre le test ou affiche le résultat déjà enregistré depuis le bouton « Niveau ».
function showSavedLevel() {
    if (!authState.isAuthenticated || authState.role !== 'child') {
        showBanner('Connecte-toi avec ton profil enfant pour consulter ton niveau.', '🔐');
        switchView('view-intro');
        return;
    }
    switchView('view-placement');
}

function renderSavedPlacementResult(result) {
    const container = document.getElementById('placement-test-box');
    if (!container || !result) return;
    const weaknesses = Array.isArray(result.weaknesses) ? result.weaknesses.slice(0, 2) : [];
    container.innerHTML = '<div class="placement-saved-card">' +
        '<span>🌟 Ton niveau</span><strong>' + escapeHtml(result.level || appState.level || 'Starter') + '</strong>' +
        '<small>' + escapeHtml(result.cefr || appState.cefr || 'A1') + '</small>' +
        (result.score !== undefined ? '<p>' + escapeHtml(result.score) + ' / 11</p>' : '') +
        (weaknesses.length ? '<p>À renforcer : ' + weaknesses.map(escapeHtml).join(' · ') + '</p>' : '<p>Bravo !</p>') +
        '</div>';
}

function lumiMascotSvg(mood = 'happy') {
    const eyes = mood === 'thinking'
        ? '<path d="M84 91q8-7 16 0M125 91q8-7 16 0" fill="none" stroke="#3f315f" stroke-width="5" stroke-linecap="round"/>'
        : '<ellipse cx="99" cy="91" rx="7" ry="10" fill="#30254f"/><ellipse cx="137" cy="91" rx="7" ry="10" fill="#30254f"/><circle cx="102" cy="87" r="2.5" fill="#fff"/><circle cx="140" cy="87" r="2.5" fill="#fff"/>';
    const mouth = mood === 'thinking'
        ? '<path d="M111 112q8-7 16 0" fill="none" stroke="#8c4961" stroke-width="4" stroke-linecap="round"/>'
        : mood === 'celebrate'
            ? '<path d="M105 108q13 20 27 0" fill="none" stroke="#8c4961" stroke-width="5" stroke-linecap="round"/>'
            : '<path d="M106 108q12 13 24 0" fill="none" stroke="#8c4961" stroke-width="4" stroke-linecap="round"/>';
    const sparkle = mood === 'celebrate'
        ? '<path d="m45 39 5 12 12 5-12 5-5 12-5-12-12-5 12-5zM184 62l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#ffd86b"/>'
        : '<path d="m176 45 4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#ffd86b"/>';
    return '<svg class="lumi-mascot lumi-mascot--'+mood+'" viewBox="0 0 220 190" role="img" aria-label="Lumi le petit dragon">'+
        '<ellipse cx="110" cy="174" rx="62" ry="10" fill="#7660a8" opacity=".16"/>'+
        '<path d="M75 117Q35 91 39 62q30 2 52 37M148 116q38-28 33-55-28 5-48 40" fill="#8edbd1" stroke="#367d83" stroke-width="5" stroke-linejoin="round"/>'+
        '<path d="M83 139q-28 19-34 5 0-18 26-25M143 139q28 19 34 5 0-18-26-25" fill="#9ee8dd" stroke="#367d83" stroke-width="5"/>'+
        '<path d="M79 61 66 25q27 0 42 28M135 53q13-29 39-27l-17 39" fill="#f5bd77" stroke="#a86f59" stroke-width="5" stroke-linejoin="round"/>'+
        '<path d="M56 116q-5 39 24 49 34 20 68 0 27-15 16-54-9-41-54-43-43 1-54 48z" fill="#a8e9df" stroke="#367d83" stroke-width="5"/>'+
        '<path d="M79 130q30 22 62 0 1 29-31 30-29-1-31-30" fill="#f8d9b7"/>'+
        '<path d="M83 75q26-20 53-2" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>'+
        eyes+mouth+
        '<ellipse cx="76" cy="107" rx="10" ry="6" fill="#f59ab0" opacity=".75"/><ellipse cx="158" cy="107" rx="10" ry="6" fill="#f59ab0" opacity=".75"/>'+
        '<path d="M104 143q8 7 17 0" fill="none" stroke="#c58a42" stroke-width="5" stroke-linecap="round"/>'+
        '<circle cx="111" cy="155" r="8" fill="#f7cf69" stroke="#b78336" stroke-width="3"/>'+
        sparkle+'</svg>';
}

const lumiMessages = {
    'view-intro':['Salut ! Moi, c’est Lumi. Prêt(e) pour l’aventure ?', 'happy'],
    'view-avatar':['Choisissons ton héros ! Je garde un œil sur toi.', 'curious'],
    'view-placement':['Pas de stress. Fais de ton mieux, je suis là !', 'thinking'],
    'view-quiz':['Observe bien les images. Tu vas y arriver !', 'curious'],
    'view-map':['Qu’allons-nous explorer aujourd’hui ?', 'happy'],
    'view-world-hub':['Regarde autour de toi… une mission t’attend !', 'curious'],
    'view-lesson':['On apprend ensemble, une petite étape à la fois.', 'thinking'],
    'view-story':['Ouvre grand tes oreilles : notre histoire commence !', 'happy'],
    'view-oral':['À toi de parler ! Je t’écoute.', 'listen']
};

function updateLumiCompanion(viewId) {
    if (viewId === 'view-parent-dashboard' || viewId === 'view-games') {
        document.getElementById('lumi-companion')?.classList.add('hidden');
        return;
    }
    let companion = document.getElementById('lumi-companion');
    if (!companion) {
        companion = document.createElement('aside');
        companion.id = 'lumi-companion';
        companion.className = 'lumi-companion';
        companion.setAttribute('aria-label', 'Lumi, ton compagnon');
        document.body.appendChild(companion);
    }
    const [message, mood] = lumiMessages[viewId] || lumiMessages['view-map'];
    companion.classList.remove('hidden');
    companion.innerHTML = '<div class="lumi-companion__bubble" id="lumi-companion-bubble"><span>'+message+'</span></div>'+
        '<button type="button" class="lumi-companion__button" aria-label="Écouter Lumi" aria-expanded="true" onclick="toggleLumiMessage()">'+
        lumiMascotSvg(mood)+'<span class="lumi-companion__spark">✦</span></button>';
}
function toggleLumiMessage() {
    const bubble = document.getElementById('lumi-companion-bubble');
    if (!bubble) return;
    bubble.classList.toggle('is-collapsed');
    const button = document.querySelector('.lumi-companion__button');
    if (button) button.setAttribute('aria-expanded', String(!bubble.classList.contains('is-collapsed')));
}
function setLumiMessage(message, mood = 'happy') {
    const companion = document.getElementById('lumi-companion');
    if (!companion) return;
    const bubble = document.getElementById('lumi-companion-bubble');
    if (bubble) bubble.innerHTML = '<span>'+escapeHtml(message)+'</span>';
    const button = companion.querySelector('.lumi-companion__button');
    if (button) {
        button.innerHTML = lumiMascotSvg(mood)+'<span class="lumi-companion__spark">✦</span>';
        button.classList.add('lumi-companion__button--react');
        window.setTimeout(() => button.classList.remove('lumi-companion__button--react'), 550);
    }
}

const CURIOFUN_VIEW_IDS = [
    'view-intro', 'view-avatar', 'view-placement', 'view-placement-result',
    'view-quiz', 'view-map', 'view-world-hub', 'view-story', 'view-oral',
    'view-games', 'view-lesson', 'view-parent-dashboard'
];

function getCurioFunViewFromUrl() {
    const route = window.location.hash.replace(/^#/, '').trim().replace(/^view-/, '');
    const candidate = route ? 'view-' + route : 'view-intro';
    return CURIOFUN_VIEW_IDS.includes(candidate) ? candidate : 'view-intro';
}

function switchView(id, options = {}) {
    if (!CURIOFUN_VIEW_IDS.includes(id)) return;
    if (id === 'view-parent-dashboard' && (!authState.isAuthenticated || authState.role !== 'parent')) {
        showBanner('Espace réservé au parent.', '🔐');
        return;
    }

    if (id === 'view-games') {
        if (!authState.isAuthenticated || authState.role !== 'child' || !authState.accessToken) {
            return showBanner('Connecte-toi avec ton profil enfant pour jouer.', '🔐');
        }
        if (!authState.hasTakenTest) return showBanner('Fais d’abord ton test de niveau pour jouer.', '🎯');
    }
    if (gamesView) {
        gamesView.controller.abort();
        gamesView.instance?.destroy();
        gamesView = null;
    }
    document.body.classList.toggle('games-active', id === 'view-games');

    // Chaque écran est une étape de navigation. L'URL et l'état history
    // restent synchronisés pour que Retour restaure exactement l'écran précédent.
    const routeHash = '#' + id.replace(/^view-/, '');
    if (options.history !== false && window.history &&
        (window.history.state?.curiofunView !== id || window.location.hash !== routeHash)) {
        const routeUrl = new URL(window.location.href);
        routeUrl.hash = routeHash.slice(1);
        window.history.pushState({ ...(window.history.state || {}), curiofunView: id }, '', routeUrl);
    }

    CURIOFUN_VIEW_IDS.forEach(view => {
        document.getElementById(view)?.classList.add('hidden');
    });
    document.getElementById(id)?.classList.remove('hidden');
    updateLumiCompanion(id);
    if (id === 'view-lesson') { const guide = document.querySelector('.lumi-lesson-guide__svg'); if (guide) guide.innerHTML = lumiMascotSvg('happy'); }
    if (id === 'view-avatar') { renderCharacterAvatars(); renderInteractiveAdventureMap(); }
    if (id === 'view-placement') {
        if (authState.hasTakenTest) {
            loadExistingPlacementResult().then(result => renderSavedPlacementResult(result));
        } else if (!PLACEMENT_TEST_QUESTIONS.length) {
            loadPlacementQuestions();
        } else {
            renderPlacementTest();
        }
    }
    if (id === 'view-map') refreshWorldsFromServer();
    if (id === 'view-oral') setLumiMessage('Je t’écoute. Prononce les mots doucement !', 'listen');
    if (id === 'view-story') setLumiMessage('Écoutons cette histoire ensemble.', 'happy');
    if (id === 'view-story') generateNewAIStory();
    if (id === 'view-games') openGamesView();
}


function showBanner(text, icon = '✨') {
    const box = document.getElementById('ui-banner-msg');
    const textEl = document.getElementById('ui-banner-text');
    const iconEl = document.getElementById('ui-banner-icon');
    if (!box || !textEl || !iconEl) return;

    textEl.textContent = text;
    iconEl.textContent = icon;
    box.classList.remove('hidden');
    clearTimeout(window.bannerTimer);
    window.bannerTimer = setTimeout(() => box.classList.add('hidden'), 2200);
}

function answerPreviewQuiz() {
    showBanner('Termine une activité pour enregistrer ta progression avec Lumi.', '📚');
}

function addPreviewStreak() {
    showBanner('Ton streak est calculé automatiquement par le serveur.', '🔥');
}


function speakPreview(text) {
    if (typeof speakEnglish === 'function') {
        speakEnglish(text);
    } else if ('speechSynthesis' in window) {
        try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = 'en-US';
            utter.rate = 0.9;
            window.speechSynthesis.speak(utter);
        } catch (err) {}
    }
    showBanner(`🔊 ${text}`, '🔊');
}

// Short story générée par Groq + question de compréhension cohérente avec l'histoire
function renderInteractiveStoryText(storyText, vocabulary) {
    const words = Array.isArray(vocabulary) ? vocabulary : [];
    const parts = String(storyText || '').split(/(\s+)/);
    return parts.map(part => {
        if (!part || /^\s+$/.test(part)) return part;
        const normalized = part.toLowerCase().replace(/^[^a-z]+|[^a-z']+$/gi, '');
        const index = words.findIndex(item => String(item.en || item.word || '').toLowerCase() === normalized);
        if (index < 0) return escapeHtml(part);
        return '<button type="button" class="story-word" onclick="showStoryWordTranslation(' + index + ')">' + escapeHtml(part) + '</button>';
    }).join('');
}

async function generateNewAIStory() {
    const rawEl = document.getElementById('story-english-raw');
    const box = document.getElementById('story-comprehension-box');
    const vocabularyBox = document.getElementById('story-vocabulary');
    const world = mapWorldsConfig.find(item => item.id === appState.activeWorldId);
    if (!world) return;
    if (rawEl) rawEl.textContent = 'Lumi prépare une histoire adaptée à ce monde…';
    if (box) box.textContent = '';
    if (vocabularyBox) vocabularyBox.textContent = '';
    try {
        const storageKey = getSavedContentKey('story', world.key);
        const savedContentId = sessionStorage.getItem(storageKey);
        let result = null;
        if (savedContentId) {
            try {
                result = await learningApi.getContent(savedContentId);
                if (result.worldId !== world.key) result = null;
            } catch (resumeError) {
                if (![404, 409].includes(resumeError.status)) throw resumeError;
            }
        }
        if (!result) {
            sessionStorage.removeItem(storageKey);
            result = await learningApi.getStory(world.key);
            if (result.contentId) sessionStorage.setItem(storageKey, String(result.contentId));
        }
        const storyWords = Array.isArray(result.words) ? result.words : (Array.isArray(result.vocabulary) ? result.vocabulary : []);
        appState.currentStory = { ...result, vocabulary: storyWords };
        const savedStoryAttempt = getSavedAttemptKey('story', result.contentId);
        appState.storyAttemptKey = savedStoryAttempt.attemptKey;
        const storyText = result.english || result.story || result.content || result.text || '';
        const title = document.getElementById('story-title');
        const emoji = document.getElementById('story-visual-emoji');
        if (title) title.textContent = result.title || ('Une aventure dans ' + world.title);
        if (emoji) {
            emoji.innerHTML = '<div class="story-adventure-art"><span class="story-art-tree story-art-tree--left" aria-hidden="true">🌲</span><span class="story-art-book" aria-hidden="true">📖</span><span class="story-art-map" aria-hidden="true">🗺️</span><span class="story-art-tree story-art-tree--right" aria-hidden="true">🌳</span><span class="story-art-path" aria-hidden="true">🍄　🌿　🪵</span></div><p class="story-adventure-caption">Ouvre le livre… et suis la carte vers l’aventure !</p>';
        }
        if (rawEl) rawEl.innerHTML = renderInteractiveStoryText(storyText || 'L’histoire arrive bientôt !', storyWords);
        const vocab = storyWords;
        if (vocabularyBox) vocabularyBox.innerHTML = vocab.map((item,index) =>
            '<button type="button" class="story-word px-3 py-1 rounded-full bg-white/80" onclick="showStoryWordTranslation(' + index + ')">' + escapeHtml(item.en || item.word || '') + '</button>'
        ).join('');
        if (box) {
            const questions = Array.isArray(result.questions) ? result.questions.slice(0,3) : [];
            box.innerHTML = questions.map((q,index) =>
                '<fieldset class="p-4 rounded-xl bg-white/90 border border-sky-200 text-left my-3"><legend class="font-bold">' + (index+1) + '. ' + escapeHtml(q.question || '') + '</legend>' +
                (q.options || []).map(option => '<label class="block p-2 rounded-lg my-1 bg-sky-50"><input type="radio" name="story_' + escapeHtml(q.id) + '" value="' + escapeHtml(option.id || option.label) + '"> ' + escapeHtml(option.label) + '</label>').join('') + '</fieldset>'
            ).join('') + (questions.length ? '<button type="button" onclick="submitStoryComprehension()" class="cta-primary w-full p-3 rounded-xl font-bold">Valider mes réponses</button>' : '<p class="text-sm text-slate-600">Les questions de compréhension seront bientôt disponibles.</p>');
        }
        if (storyText) speakPreview(storyText);
    } catch (error) {
        if (rawEl) rawEl.textContent = error.message;
        showBanner(error.message, '⚠️');
    }
}

function showStoryWordTranslation(index) {
    const item = appState.currentStory?.vocabulary?.[index];
    if (!item) return;
    showBanner((item.en || item.word || '') + ' : ' + (item.translation || item.fr || 'Traduction indisponible'), '💡');
}

async function submitStoryComprehension() {
    const story = appState.currentStory;
    if (!story?.contentId) return showBanner('Cette histoire ne permet pas encore de soumettre les réponses.', 'ℹ️');
    const questions = (story.questions || []).slice(0,3);
    const answers = questions.map(q => ({
        questionId: q.id,
        selectedOptionId: document.querySelector('input[name="story_' + CSS.escape(q.id) + '"]:checked')?.value || ''
    }));
    if (questions.length !== 3 || answers.some(answer => !answer.selectedOptionId)) return showBanner('Réponds aux trois questions avant de valider.', '📝');
    try {
        const result = await learningApi.submit({ contentId: story.contentId, attemptKey: appState.storyAttemptKey, answers });
        const attemptStorageKey = getSavedAttemptKey('story', story.contentId).storageKey;
        sessionStorage.removeItem(attemptStorageKey);
        sessionStorage.removeItem(getSavedContentKey('story', story.worldId || mapWorldsConfig.find(item => item.id === appState.activeWorldId)?.key));
        const box = document.getElementById('story-comprehension-box');
        if (box) box.insertAdjacentHTML('beforeend', renderSubmissionFeedback(result, questions, 'story'));
        await syncProgress();
        await refreshWorldsFromServer();
        await refreshCurrentWorldProgress(mapWorldsConfig.find(item => item.id === appState.activeWorldId));
    } catch (error) { showBanner(error.message, '⚠️'); }
}

function answerStoryComprehension() { submitStoryComprehension(); }

function prepareOralPromptForWorld(world) {
    const promptEl = document.getElementById('oral-prompt');
    const mascotEl = document.getElementById('lumi-mascot-large');
    if (mascotEl) {
        mascotEl.classList.add('text-9xl', 'scale-110', 'transition-transform');
    }
    if (promptEl && world) {
        promptEl.textContent = `"Welcome to ${world.title}! Let's speak in English!"`;
    }
}

function updateSpeechBubbleNearLumi(spokenText, lumiReply) {
    const promptEl = document.getElementById('oral-prompt');
    let bubbleEl = document.getElementById('lumi-speech-bubble');

    if (!bubbleEl && promptEl && promptEl.parentElement) {
        bubbleEl = document.createElement('div');
        bubbleEl.id = 'lumi-speech-bubble';
        bubbleEl.className = 'mt-3 inline-block px-5 py-2.5 rounded-3xl bg-amber-100 text-emerald-950 font-game font-bold text-lg border-3 border-amber-400 shadow-lg';
        promptEl.parentElement.appendChild(bubbleEl);
    }

    if (bubbleEl) {
        bubbleEl.textContent = `🗣️ ${appState.username} : "${spokenText}"`;
    }
    if (promptEl) {
        promptEl.textContent = `"${lumiReply}"`;
    }
}

function startOralVoiceExchange() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return showBanner('La reconnaissance vocale n’est pas disponible sur ce navigateur.', '⚠️');
    try {
        const promptEl = document.getElementById('oral-prompt');
        const recognition = new SpeechRecognition();
        recognition.lang = 'en-US';
        recognition.interimResults = false;
        recognition.onresult = async event => {
            const transcript = event.results?.[0]?.[0]?.transcript?.trim();
            if (!transcript) return showBanner('Aucune parole reconnue. Réessaie.', '🎙️');
            try {
                const world = mapWorldsConfig.find(item => item.id === appState.activeWorldId);
                const result = await learningApi.practice({
                    topic: world.topic,
                    currentPrompt: promptEl?.textContent || ('Talk about ' + world.topic),
                    transcript
                });
                const reply = result.reply || 'Good try! Keep speaking English.';
                updateSpeechBubbleNearLumi(transcript, reply);
                speakPreview(reply);
            } catch (error) { showBanner(error.message, '⚠️'); }
        };
        recognition.onerror = () => showBanner('Le microphone n’a pas pu reconnaître ta voix. Vérifie les autorisations et réessaie.', '🎙️');
        recognition.start();
        showBanner('Écoute en cours… parle en anglais !', '🎙️');
    } catch (_) { showBanner('Impossible de démarrer le microphone.', '⚠️'); }
}


let gamesView = null;

async function openGamesView() {
    const controller = new AbortController();
    const { signal } = controller;
    gamesView = { controller };
    const status = document.getElementById('cf-games-status');
    const retry = status.querySelector('button');
    const message = status.querySelector('p');
    status.hidden = false;
    retry.hidden = true;
    message.textContent = 'Chargement des jeux…';
    window.scrollTo(0, 0);

    // Le client commun invalide la session et revient à l’accueil sur une réponse 401.
    async function request(path, body) {
        try {
            return await apiRequest(path, body ? { method: 'POST', body, signal } : { signal });
        } catch (error) {
            if (error.status === 401) showBanner(error.message, '🔐');
            throw error;
        }
    }

    try {
        const data = await request(APP_CONFIG.endpoints.worlds);
        if (signal.aborted) return;
        appState.worlds = Array.isArray(data.worlds) ? data.worlds : [];
        const available = mapWorldsConfig.filter(world => appState.worlds.some(item =>
            item.id === world.key && ['unlocked', 'in_progress', 'completed'].includes(item.status)));
        const current = available.find(world => world.id === appState.activeWorldId) || available[0];
        if (!current) throw new Error('Aucun monde accessible pour le moment. Retourne à la carte.');
        if (!window.CurioGames?.mount) throw new Error('Les jeux n’ont pas pu se charger. Actualise la page.');

        function selectWorld(key) {
            const world = available.find(item => item.key === key);
            if (!world || signal.aborted) return;
            appState.activeWorldId = world.id;
            document.body.dataset.world = key;
        }

        selectWorld(current.key);
        gamesView.instance = window.CurioGames.mount(document.getElementById('cf-games'), {
            userId: authState.userId,
            name: appState.username,
            avatar: resolveAvatar(appState.avatar).image,
            level: appState.level,
            worldId: current.key,
            openWorlds: available.map(world => world.key),
            onWorld: selectWorld,
            exit: returnToCurrentWorldHub,
            api: {
                start: ({ game, worldId }) => request(APP_CONFIG.endpoints.gameStart, { game, worldId }),
                answer: ({ sessionId, step, answer }) => request(APP_CONFIG.endpoints.gameAnswer, { sessionId, step, answer })
            }
        });
        status.hidden = true;
    } catch (error) {
        if (signal.aborted) return;
        message.textContent = error.message || 'Les jeux sont indisponibles pour le moment.';
        retry.hidden = false;
    }
}

document.addEventListener('DOMContentLoaded', async function () {
    // Reprend la route présente dans l'URL (ou l'accueil si aucune route n'est définie).
    // Cela évite de perdre l'écran courant lors d'un rechargement ou d'un retour navigateur.
    const initialViewFromState = window.history.state?.curiofunView;
    const initialView = CURIOFUN_VIEW_IDS.includes(initialViewFromState)
        ? initialViewFromState
        : getCurioFunViewFromUrl();
    const initialRouteUrl = new URL(window.location.href);
    initialRouteUrl.hash = initialView.replace(/^view-/, '');
    window.history.replaceState(
        { ...(window.history.state || {}), curiofunView: initialView },
        '',
        initialRouteUrl
    );

    window.addEventListener('popstate', event => {
        const stateView = event.state?.curiofunView;
        const previousView = CURIOFUN_VIEW_IDS.includes(stateView)
            ? stateView
            : getCurioFunViewFromUrl();
        if (gamesView && previousView === 'view-world-hub') return returnToCurrentWorldHub();
        switchView(previousView, { history: false });
    });

    loadAuthSession();
    selectUserRole(authState.isAuthenticated ? authState.role : 'child');
    renderCharacterAvatars();
    renderInteractiveAdventureMap();
    renderWorldCards();
    if (authState.isAuthenticated && authState.role === 'child') {
        await continueChildJourney({ child: authState.child });
        if (authState.hasTakenTest) await syncProgress();
    } else if (authState.isAuthenticated && authState.role === 'parent') {
        await openParentDashboard();
    }
});