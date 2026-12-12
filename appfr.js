/* =====================================================================
   LOGIQUE PRINCIPALE CURIOFUN • ENGLISHQUEST
===================================================================== */

const STORAGE_KEY_CURIOFUN =
    (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.storageKeys && APP_CONFIG.storageKeys.progress)
        ? APP_CONFIG.storageKeys.progress
        : 'curiofun_progress_v1';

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
    role: 'child',
    username: 'Lina',
    avatar: '👧🏽',
    pet: '🐉 Sparky',
    streak: 1,
    lastActiveDate: getTodayDateKey(),
    stars: 6,
    coins: 80,
    level: 'Débutant (5e • 6e)',
    recommendedStartWorldId: 1,
    weakTopics: ['animaux', 'couleurs'],
    unlockedWorldIds: [1],
    completedWorldIds: [],
    activeWorldId: 1,
    currentStoryQuestion: null,
    currentWorldQuestions: [],
    currentWorldQuestionIndex: 0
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
        targetView: 'view-story',
        topic: 'animals and nature',
        summary: 'Explore les arbres magiques, rencontre les animaux et découvre leurs noms en anglais.'
    },
    {
        id: 2,
        key: 'cascade-cristal',
        badge: '2',
        title: 'Cascade Bleue',
        icon: '💧',
        btnClass: 'btn-blue',
        targetView: 'view-quiz',
        topic: 'colors and weather',
        summary: 'Traverse la rivière scintillante en répondant aux défis de couleurs et d’eau.'
    },
    {
        id: 3,
        key: 'sommets-etoiles',
        badge: '3',
        title: 'Sommets Étoilés',
        icon: '🌙',
        btnClass: 'btn-pink',
        targetView: 'view-oral',
        topic: 'expressions and emotions',
        summary: 'Grimpe sous les étoiles et discute à voix haute avec Lumi.'
    },
    {
        id: 4,
        key: 'chateau-nuages',
        badge: '4',
        title: 'Château Soleil',
        icon: '👑',
        btnClass: 'btn-gold',
        targetView: 'view-games',
        topic: 'vocabulary and revision',
        summary: 'Affronte les épreuves finales et les jeux magiques au sommet des nuages.'
    }
];

function syncProgress() {
    try {
        localStorage.setItem(STORAGE_KEY_CURIOFUN, JSON.stringify(appState));

        if (
            typeof APP_CONFIG !== 'undefined' &&
            APP_CONFIG.backendBaseUrl &&
            APP_CONFIG.endpoints &&
            APP_CONFIG.endpoints.progressSync
        ) {
            const headers = { 'Content-Type': 'application/json' };
            if (typeof authState !== 'undefined' && authState.token) {
                headers['Authorization'] = `Bearer ${authState.token}`;
            }

            fetch(`${APP_CONFIG.backendBaseUrl}${APP_CONFIG.endpoints.progressSync}`, {
                method: 'POST',
                headers,
                body: JSON.stringify(appState)
            }).catch(() => {});
        }
    } catch (err) {}
}

function loadProgress() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY_CURIOFUN);
        if (!raw) return;
        const saved = JSON.parse(raw);
        if (saved && typeof saved === 'object') {
            Object.assign(appState, saved);
        }
    } catch (err) {}
}

function updateDailyStreakOnInteraction(notifyIncrease = false) {
    const today = getTodayDateKey();
    const yesterday = getYesterdayDateKey();

    if (!appState.lastActiveDate) {
        appState.streak = 1;
        appState.lastActiveDate = today;
    } else if (appState.lastActiveDate === today) {
        if (!appState.streak || appState.streak < 1) {
            appState.streak = 1;
        }
    } else if (appState.lastActiveDate === yesterday) {
        appState.streak = (appState.streak || 0) + 1;
        appState.lastActiveDate = today;
        if (notifyIncrease) {
            showBanner(`🔥 Flamme ${appState.streak} jours ! Continue comme ça !`, '🔥');
        }
    } else {
        appState.streak = 1;
        appState.lastActiveDate = today;
    }

    updateTopBar();
    syncProgress();
}

function updateTopBar() {
    const avatarEl = document.getElementById('top-avatar-display');
    const nameEl = document.getElementById('top-user-name');
    const streakEl = document.getElementById('top-streak');
    const starsEl = document.getElementById('top-stars');
    const coinsEl = document.getElementById('top-coins');

    if (avatarEl) avatarEl.innerHTML = avatarImage(appState.avatar, 'top');
    if (nameEl) nameEl.textContent = appState.username;
    if (streakEl) streakEl.textContent = appState.streak;
    if (starsEl) starsEl.textContent = appState.stars;
    if (coinsEl) coinsEl.textContent = appState.coins;
}

function selectUserRole(role) {
    if (!['parent', 'child'].includes(role)) return;

    if (typeof authState !== 'undefined' && authState.role !== role) {
        authState.isAuthenticated = false;
        authState.userId = null;
        authState.token = '';
        try {
            localStorage.removeItem(APP_CONFIG.storageKeys.auth);
        } catch (error) {}
    }

    appState.role = role;
    if (typeof authState !== 'undefined') {
        authState.role = role;
    }

    const childFields = document.getElementById('child-auth-fields');
    const parentFields = document.getElementById('parent-auth-fields');
    const startButton = document.getElementById('start-adventure-btn');
    const parentControls = document.getElementById('parent-auth-controls');
    const parentChildFields = document.getElementById('parent-child-create-fields');

    if (childFields) childFields.classList.toggle('hidden', role !== 'child');
    if (parentFields) parentFields.classList.toggle('hidden', role !== 'parent');
    if (startButton) startButton.classList.toggle('hidden', role !== 'child');

    if (role === 'parent') {
        if (parentControls) parentControls.classList.remove('hidden');
        if (parentChildFields) parentChildFields.classList.add('hidden');
    }

    showBanner(role === 'parent' ? 'Espace parent : connexion ou création de compte' : 'Mode Enfant 🧒', '✨');
}

async function registerParentFromUI() {
    try {
        await registerParentUser(
            document.getElementById('input-parent-name')?.value,
            document.getElementById('input-parent-email')?.value,
            document.getElementById('input-parent-password')?.value
        );
        document.getElementById('parent-auth-controls')?.classList.add('hidden');
        document.getElementById('parent-child-create-fields')?.classList.remove('hidden');
        showBanner('Compte parent créé. Crée maintenant le profil enfant.', '✅');
    } catch (error) {
        showBanner(error.message || 'Inscription parent impossible.', '⚠️');
    }
}

async function loginParentFromUI() {
    try {
        await loginParentUser(
            document.getElementById('input-parent-email')?.value,
            document.getElementById('input-parent-password')?.value
        );
        document.getElementById('parent-auth-controls')?.classList.add('hidden');
        document.getElementById('parent-child-create-fields')?.classList.remove('hidden');
        showBanner('Parent connecté. Crée ou prépare le profil enfant.', '✅');
    } catch (error) {
        showBanner(error.message || 'Connexion parent impossible.', '⚠️');
    }
}

async function createChildAndStartAdventure() {
    const nickname = document.getElementById('input-child-nickname')?.value.trim() || '';
    const pin = document.getElementById('input-child-pin')?.value.trim() || '';
    const schoolYear = Number(document.getElementById('input-child-school-year')?.value || 5);
    const helperLanguage = document.getElementById('input-child-helper-language')?.value || 'fr';

    try {
        await createChildProfileForParent({
            nickname,
            pin,
            schoolYear,
            avatar: 'lumi',
            helperLanguage
        });

        authState.role = 'child';
        appState.role = 'child';
        await loginUser(nickname, pin);

        updateTopBar();
        syncProgress();
        showBanner(`Bienvenue ${appState.username} ! 🚀`, '✨');
        switchView('view-avatar');
    } catch (error) {
        authState.role = 'parent';
        appState.role = 'parent';
        showBanner(error.message || 'Impossible de créer le profil enfant.', '⚠️');
    }
}

async function startAdventureFlow() {
    updateDailyStreakOnInteraction(false);

    const nameInput = document.getElementById('input-player-name');
    const passInput = document.getElementById('input-player-pass');
    const nameVal = nameInput ? nameInput.value.trim() : '';
    const passVal = passInput ? passInput.value.trim() : '';

    if (nameVal) {
        appState.username = nameVal;
    }

    if (appState.role !== 'child') {
        showBanner('Pour commencer une aventure, sélectionne le profil Explorer.', '🔒');
        return;
    }

    if (!nameVal || !passVal) {
        showBanner('Entre ton pseudonyme et ton code PIN.', '⚠️');
        return;
    }

    try {
        await loginUser(nameVal, passVal);
    } catch (error) {
        showBanner(error.message || 'Connexion impossible. Vérifie ton pseudonyme et ton PIN.', '⚠️');
        return;
    }

    updateTopBar();
    syncProgress();
    showBanner(`Bienvenue ${appState.username} ! 🚀`, '✨');
    switchView('view-avatar');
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
                aria-pressed="${isSelected}" class="btn-3d ${colors[idx % colors.length]} ${activeRing} p-3.5 flex flex-col items-center transition-all">
                <div class="character-portrait">${avatarImage(char.emoji, 'card')}</div>
                <div class="text-base font-bold mt-2">${char.name}</div>
                <div class="text-[11px] opacity-95 mt-0.5">${char.vibe}</div>
            </button>
        `;
    }).join('');
}

function setAvatar(emoji, name, vibe = '') {
    updateDailyStreakOnInteraction(false);
    appState.avatar = emoji;
    if (name) {
        appState.username = name;
    }
    updateTopBar();
    syncProgress();
    renderCharacterAvatars();
    renderInteractiveAdventureMap();
    showBanner(`${name}${vibe ? ' • ' + vibe : ''}`, '🌟');
}

function setPet(petText) {
    updateDailyStreakOnInteraction(false);
    appState.pet = petText;
    syncProgress();
    showBanner(petText, '🐾');
}

function renderInteractiveAdventureMap() {
    const mapBox = document.getElementById('avatar-adventure-map');
    if (!mapBox) return;

    const nodesHtml = mapWorldsConfig.map((world, index) => {
        const isUnlocked = appState.unlockedWorldIds.includes(world.id);
        const isCompleted = appState.completedWorldIds.includes(world.id);
        const isCurrent = appState.activeWorldId === world.id;

        return `
            <button type="button"
                onclick="${isUnlocked ? `openWorld(${world.id})` : `showBanner('🔒 Termine le test ou le chapitre précédent !', '🔒')`}"
                class="relative z-10 flex flex-col items-center p-3 rounded-2xl border-2 transition-all text-center ${
                    isUnlocked
                        ? 'bg-emerald-900/90 border-amber-300 hover:-translate-y-1 cursor-pointer shadow-lg'
                        : 'bg-slate-900/80 border-slate-600 opacity-75 cursor-not-allowed'
                }">
                ${isCurrent ? `
                    <span class="mb-1 text-xs font-extrabold px-2 py-0.5 rounded-full bg-amber-400 text-amber-950">
                        ${avatarImage(appState.avatar, 'map')} Ici
                    </span>
                ` : `
                    <span class="mb-1 text-[11px] font-bold text-emerald-200">
                        Étape ${index + 1}
                    </span>
                `}
                <div class="text-3xl mb-1">${isUnlocked ? world.icon : '🔒'}</div>
                <div class="font-game text-sm text-white leading-tight">${world.title}</div>
                <div class="text-[11px] text-amber-200 mt-0.5">
                    ${isCompleted ? '⭐ Terminé' : (isUnlocked ? '▶ Accessible' : '🔒 Verrouillé')}
                </div>
            </button>
        `;
    }).join('');

    mapBox.innerHTML = `
        <div class="relative rounded-2xl overflow-hidden bg-gradient-to-r from-emerald-900 via-teal-900 to-amber-900/70 p-3 sm:p-4 border border-amber-300/40">
            <svg viewBox="0 0 800 90" preserveAspectRatio="none" class="hidden sm:block w-full h-7 mb-1" aria-hidden="true">
                <path d="M 90 55 Q 240 10 310 50 T 510 45 T 710 55"
                    fill="none" stroke="#fbbf24" stroke-width="6" stroke-dasharray="12 10" stroke-linecap="round" />
            </svg>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                ${nodesHtml}
            </div>
        </div>
    `;
}

// Test de niveau IA avant l'entrée dans les mondes
// Les questions et les corrections viennent du backend.
// Le navigateur n'a jamais accès aux bonnes réponses pendant le test.
let PLACEMENT_TEST_QUESTIONS = [];
let placementQuestionsLoadedForUser = null;
let placementQuestionsLoadError = '';

function escapeCurioFunHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function renderPlacementTest() {
    const container = document.getElementById('placement-test-box');
    if (!container) return;

    if (!authState || !authState.token) {
        container.innerHTML = `
            <div class="rounded-2xl bg-amber-50 border-2 border-amber-300 p-4 text-left">
                <p class="font-bold text-amber-900">🔐 Connecte-toi avec un profil enfant avant de passer le test.</p>
                <p class="text-sm text-amber-800 mt-1">Les questions et l'évaluation sont chargées depuis le backend sécurisé.</p>
            </div>`;
        return;
    }

    container.innerHTML = '<p class="font-bold text-sky-900">Chargement des questions du test...</p>';

    const currentUserId = String(authState.userId || '');
    if (placementQuestionsLoadedForUser === currentUserId && PLACEMENT_TEST_QUESTIONS.length) {
        renderPlacementQuestions(container);
        return;
    }

    getPlacementTestQuestions()
        .then(data => {
            if (!Array.isArray(data.questions) || data.questions.length !== 11) {
                throw new Error('Le backend doit fournir les 11 questions du test.');
            }

            PLACEMENT_TEST_QUESTIONS = data.questions.map(question => ({
                id: question.id,
                topic: question.category,
                prompt: question.question,
                choices: question.options
            }));

            placementQuestionsLoadedForUser = currentUserId;
            placementQuestionsLoadError = '';
            renderPlacementQuestions(container);
        })
        .catch(error => {
            placementQuestionsLoadError = error.message;
            container.innerHTML = `
                <div class="rounded-2xl bg-rose-50 border-2 border-rose-300 p-4 text-left">
                    <p class="font-bold text-rose-900">Impossible de charger le test de niveau.</p>
                    <p class="text-sm text-rose-800 mt-1">${escapeCurioFunHtml(error.message)}</p>
                    <p class="text-xs text-rose-700 mt-2">Vérifie le serveur backend et ta session enfant.</p>
                </div>`;
        });
}

function renderPlacementQuestions(container) {
    container.innerHTML = `
        <div class="bg-emerald-950/75 border-2 border-amber-400 rounded-3xl p-5 mb-5 text-left space-y-4">
            <div class="flex items-center justify-between gap-2 flex-wrap">
                <h3 class="font-game text-xl text-amber-300">🎯 Test de Placement</h3>
                <span class="text-xs font-bold px-3 py-1 rounded-full bg-amber-400 text-amber-950">
                    ${PLACEMENT_TEST_QUESTIONS.length} questions
                </span>
            </div>
            ${PLACEMENT_TEST_QUESTIONS.map((item, index) => `
                <div class="p-3 rounded-2xl bg-emerald-900/60">
                    <p class="font-bold text-white mb-2">${index + 1}. ${escapeCurioFunHtml(item.prompt)}</p>
                    <div class="flex flex-wrap gap-2">
                        ${item.choices.map(choice => `
                            <label class="inline-flex items-center gap-1.5 bg-emerald-950 px-3 py-1.5 rounded-xl cursor-pointer text-sm text-amber-100">
                                <input type="radio" name="placement_${escapeCurioFunHtml(item.id)}" value="${escapeCurioFunHtml(choice)}">
                                <span>${escapeCurioFunHtml(choice)}</span>
                            </label>
                        `).join('')}
                    </div>
                </div>
            `).join('')}
            <button type="button" onclick="submitPlacementTest()" class="w-full btn-3d btn-gold py-3 text-lg">
                ✨ Analyser mon Niveau avec l'IA
            </button>
            <div id="placement-feedback" class="text-sm font-bold text-amber-200" aria-live="polite"></div>
        </div>
    `;
}

// Les niveaux internes CurioFun déterminent le monde de départ.
function applyPlacementLevelToAdventure(score, weakTopics, aiLevelLabel) {
    const level = String(aiLevelLabel || '').toLowerCase();
    let startWorldId = 1;
    let normalizedLevel = 'Starter (A1)';
    let unlocked = [1];

    if (level.includes('adventurer') || level.includes('a2') || level.includes('avanc')) {
        startWorldId = 3;
        normalizedLevel = 'Adventurer (A2)';
        unlocked = [1, 2, 3];
    } else if (level.includes('explorer') || level.includes('a1+') || level.includes('interm')) {
        startWorldId = 2;
        normalizedLevel = 'Explorer (A1+)';
        unlocked = [1, 2];
    } else if (level.includes('starter') || level.includes('a1') || level.includes('début')) {
        startWorldId = 1;
        normalizedLevel = 'Starter (A1)';
        unlocked = [1];
    }

    appState.level = normalizedLevel;
    appState.recommendedStartWorldId = startWorldId;
    appState.activeWorldId = startWorldId;
    appState.unlockedWorldIds = Array.from(new Set([...appState.unlockedWorldIds, ...unlocked]));
    appState.weakTopics = Array.isArray(weakTopics) && weakTopics.length
        ? weakTopics.slice(0, 8)
        : ['vocabulaire général'];
}

async function submitPlacementTest() {
    updateDailyStreakOnInteraction(false);

    const feedbackEl = document.getElementById('placement-feedback');
    if (!authState || !authState.token) {
        if (feedbackEl) feedbackEl.textContent = 'Connecte-toi avec ton profil enfant pour envoyer tes réponses.';
        return;
    }

    if (!PLACEMENT_TEST_QUESTIONS.length) {
        if (feedbackEl) feedbackEl.textContent = placementQuestionsLoadError || 'Les questions ne sont pas encore chargées.';
        return;
    }

    const answers = PLACEMENT_TEST_QUESTIONS.map(question => {
        const selected = document.querySelector(`input[name="placement_${question.id}"]:checked`);
        return {
            questionId: question.id,
            studentAnswer: selected ? selected.value : ''
        };
    });

    if (answers.some(answer => !answer.studentAnswer)) {
        if (feedbackEl) feedbackEl.textContent = 'Réponds à toutes les questions avant de soumettre le test.';
        return;
    }

    const submitButton = document.querySelector('#placement-test-box button[onclick="submitPlacementTest()"]');
    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'Analyse de ton niveau...';
    }

    try {
        const result = await evaluatePlacementTest(answers);

        applyPlacementLevelToAdventure(
            result.score,
            result.weaknesses,
            result.level || result.cefr
        );

        appState.stars += Number(result.score) || 0;
        appState.coins += (Number(result.score) || 0) * 10;

        updateTopBar();
        syncProgress();
        renderWorldCards();
        renderInteractiveAdventureMap();

        const startWorld = mapWorldsConfig.find(world => world.id === appState.recommendedStartWorldId) || mapWorldsConfig[0];
        const strengths = Array.isArray(result.strengths) ? result.strengths.join(', ') : '';
        const weaknesses = Array.isArray(result.weaknesses) ? result.weaknesses.join(', ') : '';

        if (feedbackEl) {
            feedbackEl.textContent =
                `Résultat : ${result.score}/${result.maxScore} • ${result.level} (${result.cefr}). ${result.feedback} ` +
                (strengths ? `Points forts : ${strengths}. ` : '') +
                (weaknesses ? `À améliorer : ${weaknesses}.` : '');
        }

        showBanner(`Niveau déterminé : ${startWorld.title} ${startWorld.icon}`, '🎯');
    } catch (error) {
        if (feedbackEl) feedbackEl.textContent = error.message || 'Le test ne peut pas être évalué pour le moment.';
        showBanner('Évaluation indisponible. Réessaie.', '⚠️');
    } finally {
        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = '✨ Analyser mon Niveau avec l’IA';
        }
    }
}

function enterAdventureAfterPlacement() {
    const targetWorldId = appState.recommendedStartWorldId || appState.activeWorldId || 1;
    openWorld(targetWorldId);
}

function renderWorldCards() {
    const grid = document.getElementById('world-cards-grid');
    if (!grid) return;

    const levelBanner = document.getElementById('map-level-banner');
    const startWorld = mapWorldsConfig.find(w => w.id === appState.recommendedStartWorldId) || mapWorldsConfig[0];
    if (levelBanner) {
        levelBanner.textContent = `Niveau : ${appState.level} • Monde assigné : ${startWorld.icon} ${startWorld.title} • À renforcer : ${appState.weakTopics.join(', ')}`;
    }

    grid.innerHTML = mapWorldsConfig.map(w => {
        const isUnlocked = appState.unlockedWorldIds.includes(w.id);
        const isCompleted = appState.completedWorldIds.includes(w.id);

        return `
            <div onclick="handleWorldCardClick(${w.id})"
                class="world-card ${isUnlocked ? 'is-unlocked cursor-pointer hover:-translate-y-1.5' : 'is-locked cursor-not-allowed'} transition-all duration-200 rounded-3xl border-4 p-5 shadow-xl flex flex-col justify-between text-center">
                <div>
                    <div class="flex items-center justify-between mb-3">
                        <span class="bg-amber-400 text-amber-950 font-game font-bold text-sm px-3 py-0.5 rounded-full">Monde ${w.badge}</span>
                        <span class="text-xl">${isUnlocked ? (isCompleted ? '⭐⭐⭐' : '🔓') : '🔒'}</span>
                    </div>

                    <div class="relative w-24 h-24 mx-auto my-3 rounded-3xl bg-emerald-950/50 border-3 border-amber-300 flex items-center justify-center text-6xl">
                        <span>${w.icon}</span>
                        ${!isUnlocked ? `
                            <div class="absolute inset-0 rounded-3xl bg-slate-950/70 flex items-center justify-center text-4xl">
                                🔒
                            </div>
                        ` : ''}
                    </div>

                    <h3 class="font-game font-bold text-2xl text-white">${w.title}</h3>
                    <p class="text-xs sm:text-sm text-emerald-100 mt-2 leading-snug">${w.summary}</p>
                </div>

                <div class="mt-5">
                    ${isUnlocked
                        ? `<button type="button" onclick="event.stopPropagation(); openWorld(${w.id});" class="w-full btn-3d ${w.btnClass} py-3 text-base">Jouer 🚀</button>`
                        : `<div class="w-full py-2.5 rounded-2xl bg-slate-800 text-amber-300 font-game text-sm">🔒 Verrouillé</div>`
                    }
                </div>
            </div>
        `;
    }).join('');
}

async function openWorld(worldId) {
    updateDailyStreakOnInteraction(false);

    const world = mapWorldsConfig.find(w => w.id === worldId);
    if (!world) return;

    if (!appState.unlockedWorldIds.includes(worldId)) {
        showBanner('🔒 Passe le test de niveau ou termine le chapitre précédent !', '🔒');
        return;
    }

    appState.activeWorldId = worldId;
    document.body.setAttribute('data-world', world.key);
    syncProgress();
    showBanner(`${world.icon} ${world.title} (${world.topic})`, '🌍');

    await loadWorldChapterQuestions(world);

    if (world.id === 1) {
        switchView('view-story');
        generateNewAIStory();
    } else if (world.id === 3) {
        switchView('view-oral');
    } else if (world.id === 4) {
        switchView('view-games');
        await generateAIMiniGame();
    } else {
        switchView('view-quiz');
    }
}

function handleWorldCardClick(worldId) {
    openWorld(worldId);
}

async function loadWorldChapterQuestions(world) {
    const weakFocus = (appState.weakTopics && appState.weakTopics.length)
        ? appState.weakTopics.join(', ')
        : 'vocabulaire de base';

    const fallbackQuestions = [
        {
            question: `Dans ${world.title} (${world.topic}), que signifie « Tree » ?`,
            emoji: '🌲',
            options: [
                { label: '🌳 Arbre', isCorrect: true, topic: 'nature' },
                { label: '🌊 Rivière', isCorrect: false, topic: 'nature' },
                { label: '⭐ Étoile', isCorrect: false, topic: 'espace' }
            ]
        },
        {
            question: `Quel mot anglais correspond à « Bleu » pour ${appState.username} ?`,
            emoji: '💧',
            options: [
                { label: '💙 Blue', isCorrect: true, topic: 'couleurs' },
                { label: '💚 Green', isCorrect: false, topic: 'couleurs' },
                { label: '🧡 Orange', isCorrect: false, topic: 'couleurs' }
            ]
        }
    ];

    const prompt = `Tu es un professeur d'anglais ludique pour un enfant francophone de 10 ans (${appState.username}, niveau ${appState.level}).
Monde actuel : "${world.title}" (${world.topic}).
Points faibles à renforcer : ${weakFocus}.
Génère un objet JSON avec la clé "questions" contenant 2 questions à choix multiples adaptées :
{"questions":[{"question":"...","emoji":"...","options":[{"label":"...","isCorrect":true,"topic":"..."},{"label":"...","isCorrect":false,"topic":"..."},{"label":"...","isCorrect":false,"topic":"..."}]}]}`;

    const aiData = (typeof callAIModelJSON === 'function')
        ? await callAIModelJSON(prompt, null, { questions: fallbackQuestions })
        : { questions: fallbackQuestions };

    const list = Array.isArray(aiData.questions) && aiData.questions.length
        ? aiData.questions
        : fallbackQuestions;

    appState.currentWorldQuestions = list;
    appState.currentWorldQuestionIndex = 0;
    renderCurrentWorldQuestion();
}

function renderCurrentWorldQuestion() {
    const qEmoji = document.getElementById('quiz-emoji');
    const qTitle = document.getElementById('quiz-question');
    const qOptions = document.getElementById('quiz-options');
    const questions = appState.currentWorldQuestions;

    if (!questions || !questions.length || !qTitle || !qOptions) return;

    const current = questions[appState.currentWorldQuestionIndex % questions.length];
    if (qEmoji && current.emoji) qEmoji.textContent = current.emoji;
    qTitle.textContent = current.question;

    const btnColors = ['btn-orange', 'btn-emerald', 'btn-blue'];
    qOptions.innerHTML = (current.options || []).map((opt, idx) => `
        <button type="button"
            onclick="answerWorldChapterQuestion(${Boolean(opt.isCorrect)}, '${String(opt.topic || 'vocabulaire').replace(/'/g, "\\'")}')"
            class="btn-3d ${btnColors[idx % btnColors.length]} py-4 px-2 text-lg sm:text-xl leading-tight">
            ${opt.label}
        </button>
    `).join('');
}

function answerWorldChapterQuestion(isCorrect, topic = 'vocabulaire') {
    updateDailyStreakOnInteraction(false);

    if (isCorrect) {
        appState.stars += 2;
        appState.coins += 15;
        appState.weakTopics = (appState.weakTopics || []).filter(t => t.toLowerCase() !== topic.toLowerCase());
        updateTopBar();
        syncProgress();
        showBanner('Bravo ! +2 ⭐ +15 🪙', '🌟');
        appState.currentWorldQuestionIndex += 1;
        renderCurrentWorldQuestion();
    } else {
        if (!appState.weakTopics.includes(topic)) {
            appState.weakTopics.push(topic);
        }
        syncProgress();
        showBanner(`On renforce « ${topic} » ensemble ! 💡`, '🎯');
    }
}

function completeCurrentMapWorld() {
    updateDailyStreakOnInteraction(false);

    if (!appState.completedWorldIds.includes(appState.activeWorldId)) {
        appState.completedWorldIds.push(appState.activeWorldId);
        appState.stars += 3;
        appState.coins += 25;
        updateTopBar();
    }

    const nextWorldId = appState.activeWorldId + 1;
    if (nextWorldId <= mapWorldsConfig.length && !appState.unlockedWorldIds.includes(nextWorldId)) {
        appState.unlockedWorldIds.push(nextWorldId);
        appState.activeWorldId = nextWorldId;
        const nextWorld = mapWorldsConfig.find(w => w.id === nextWorldId);
        if (nextWorld) {
            document.body.setAttribute('data-world', nextWorld.key);
            showBanner(`🔓 ${nextWorld.title} débloqué !`, '🎉');
        }
    } else {
        showBanner('🏆 Tous les mondes ouverts !', '👑');
    }

    syncProgress();
    renderWorldCards();
    renderInteractiveAdventureMap();
}

function switchView(id) {
    updateDailyStreakOnInteraction(false);

    // L'activité orale est accessible uniquement depuis une session enfant
    // et un monde déjà déverrouillé ; le bouton de navigation n'est pas un accès libre.
    if (id === 'view-oral') {
        if (typeof authState === 'undefined' ||
            authState.role !== 'child' ||
            !authState.isAuthenticated ||
            !authState.token) {
            showBanner('Connecte-toi avec un profil enfant pour pratiquer avec Lumi.', '🔐');
            id = 'view-intro';
        } else {
            const oralWorld = mapWorldsConfig.find(world => world.id === appState.activeWorldId);
            if (!oralWorld || !appState.unlockedWorldIds.includes(oralWorld.id)) {
                showBanner('Déverrouille d’abord ce monde pour accéder à son activité orale.', '🔒');
                id = 'view-map';
            }
        }
    }

    if (id !== 'view-oral' && typeof stopLumiVoice === 'function') {
        stopLumiVoice();
    }

    ['view-intro', 'view-avatar', 'view-placement', 'view-quiz', 'view-map', 'view-story', 'view-oral', 'view-games'].forEach(v => {
        const el = document.getElementById(v);
        if (el) el.classList.add('hidden');
    });
    const target = document.getElementById(id);
    if (target) target.classList.remove('hidden');

    if (id === 'view-avatar') {
        renderCharacterAvatars();
        renderInteractiveAdventureMap();
    }
    if (id === 'view-placement') {
        renderPlacementTest();
    }
    if (id === 'view-quiz' && !appState.currentWorldQuestions.length) {
        const activeWorld = mapWorldsConfig.find(w => w.id === appState.activeWorldId) || mapWorldsConfig[0];
        loadWorldChapterQuestions(activeWorld);
    }
    if (id === 'view-map') renderWorldCards();
    if (id === 'view-games') generateAIMiniGame();
    if (id === 'view-oral') {
        const activeWorld = mapWorldsConfig.find(w => w.id === appState.activeWorldId) || mapWorldsConfig[0];
        prepareOralPromptForWorld(activeWorld);
    }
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

function answerPreviewQuiz(isCorrect) {
    updateDailyStreakOnInteraction(false);
    if (isCorrect) {
        appState.stars += 1;
        appState.coins += 10;
        updateTopBar();
        syncProgress();
        showBanner('Cat = 🐱 +1 ⭐', '🌟');
    } else {
        if (!appState.weakTopics.includes('animaux')) {
            appState.weakTopics.push('animaux');
        }
        syncProgress();
        showBanner('Cat = 🐱 ! On renforce les animaux 💡', '💡');
    }
}

function addPreviewStreak() {
    appState.streak += 1;
    appState.lastActiveDate = getTodayDateKey();
    updateTopBar();
    syncProgress();
    showBanner(`Flamme ${appState.streak} ! 🔥`, '🔥');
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
function getCurioFunLevelCode() {
    const value = String(appState.level || '').toLowerCase();
    if (value.includes('adventurer') || value.includes('avancé') || value.includes('a2')) return 'A2';
    if (value.includes('explorer') || value.includes('intermédiaire') || value.includes('a1+')) return 'A1+';
    return 'A1';
}

// Histoire générée par le backend Groq, avec un exemple clairement signalé en cas d'indisponibilité.
async function generateNewAIStory() {
    updateDailyStreakOnInteraction(false);

    const fallbackStory = {
        title: 'The Little Fox',
        emoji: '🦊🌲',
        english: 'A little fox lives in a green forest. It sees a blue bird. The bird sings in a tall tree.',
        words: [
            { en: 'fox', translation: 'renard' },
            { en: 'forest', translation: 'forêt' },
            { en: 'bird', translation: 'oiseau' }
        ],
        comprehensionQuestions: [
            {
                question: 'Where does the little fox live?',
                options: [
                    { label: 'In a green forest', isCorrect: true },
                    { label: 'In the ocean', isCorrect: false },
                    { label: 'In a school', isCorrect: false }
                ],
                topic: 'reading comprehension',
                explanation: 'The story says the fox lives in a green forest.'
            },
            {
                question: 'What does the fox see?',
                options: [
                    { label: 'A blue bird', isCorrect: true },
                    { label: 'A big bus', isCorrect: false },
                    { label: 'A red fish', isCorrect: false }
                ],
                topic: 'reading comprehension',
                explanation: 'The story says the fox sees a blue bird.'
            },
            {
                question: 'Where does the bird sing?',
                options: [
                    { label: 'In a tall tree', isCorrect: true },
                    { label: 'In a house', isCorrect: false },
                    { label: 'Under the water', isCorrect: false }
                ],
                topic: 'reading comprehension',
                explanation: 'The story says the bird sings in a tall tree.'
            }
        ]
    };

    let story = fallbackStory;
    let generatedByAI = false;

    try {
        const activeWorld = mapWorldsConfig.find(world => world.id === appState.activeWorldId) || mapWorldsConfig[0];
        story = await generateLumiStory({
            level: getCurioFunLevelCode(),
            topic: activeWorld.topic || 'English vocabulary',
            weakTopics: Array.isArray(appState.weakTopics) ? appState.weakTopics.slice(0, 5) : [],
            helperLanguage: (typeof authState !== 'undefined' && authState.helperLanguage) || 'fr'
        });
        generatedByAI = true;
    } catch (error) {
        showBanner('Mode exemple : le service IA des histoires est indisponible.', '⚠️');
        console.warn('Short Story IA indisponible :', error.message);
    }

    const emojiEl = document.getElementById('story-visual-emoji');
    const rawEl = document.getElementById('story-english-raw');
    const lineEl = document.getElementById('story-interactive-line');
    const qBox = document.getElementById('story-comprehension-box');

    if (emojiEl) emojiEl.textContent = story.emoji || '📖';
    if (rawEl) rawEl.textContent = story.english || '';

    if (lineEl) {
        lineEl.replaceChildren();
        const wordsList = Array.isArray(story.words) ? story.words : [];
        wordsList.forEach((word, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'vocab-word';
            button.textContent = word.en || '';
            button.addEventListener('click', () => {
                showBanner(`💡 ${word.translation || word.fr || ''}`, '📘');
            });
            lineEl.appendChild(button);
            if (index < wordsList.length - 1) lineEl.appendChild(document.createTextNode(' '));
        });
    }

    const questions = Array.isArray(story.comprehensionQuestions) && story.comprehensionQuestions.length
        ? story.comprehensionQuestions
        : (story.comprehensionQuestion ? [story.comprehensionQuestion] : fallbackStory.comprehensionQuestions);

    appState.currentStoryQuestions = questions;
    appState.currentStoryQuestion = questions[0] || null;

    if (qBox) {
        qBox.replaceChildren();
        questions.forEach((question, questionIndex) => {
            const card = document.createElement('div');
            card.className = 'p-4 rounded-2xl bg-emerald-950/75 border-2 border-amber-300 text-center mb-3';

            const title = document.createElement('p');
            title.className = 'font-game text-lg text-amber-300 mb-3';
            title.textContent = `Question ${questionIndex + 1} : ${question.question || ''}`;
            card.appendChild(title);

            const optionsGrid = document.createElement('div');
            optionsGrid.className = 'grid grid-cols-1 sm:grid-cols-3 gap-3';

            (question.options || []).forEach((option, optionIndex) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = `btn-3d ${optionIndex % 2 === 0 ? 'btn-emerald' : 'btn-orange'} py-3 px-4 text-base`;
                button.textContent = option.label || '';
                button.addEventListener('click', () => {
                    if (button.disabled) return;
                    optionsGrid.querySelectorAll('button').forEach(item => {
                        item.disabled = true;
                    });
                    answerStoryComprehension(
                        option.isCorrect === true,
                        question.topic || 'reading comprehension',
                        question.explanation || ''
                    );
                });
                optionsGrid.appendChild(button);
            });

            card.appendChild(optionsGrid);
            qBox.appendChild(card);
        });
    }

    if (generatedByAI) {
        speakPreview(story.english || '');
        showBanner('Nouvelle histoire créée par Lumi !', '📖');
    } else {
        speakPreview(story.english || '');
    }
}

function answerStoryComprehension(isCorrect, topic = 'compréhension', explanation = '') {
    updateDailyStreakOnInteraction(false);

    if (isCorrect) {
        appState.stars += 2;
        appState.coins += 15;
        updateTopBar();
        syncProgress();
        showBanner('Super compréhension ! +2 ⭐', '📖');
    } else {
        if (!appState.weakTopics.includes(topic)) {
            appState.weakTopics.push(topic);
        }
        syncProgress();
        showBanner(explanation || 'Relis bien l’histoire et réessaie ! 💡', '🔍');
    }
}



async function prepareOralPromptForWorld(world) {
    const promptEl = document.getElementById('oral-prompt');
    const statusEl = document.getElementById('lumi-topic-status');
    const replyEl = document.getElementById('lumi-reply');
    const talkButton = document.getElementById('btn-lumi-talk');
    if (!world || !promptEl) return;

    if (typeof stopLumiVoice === 'function') stopLumiVoice();
    window.__curioFunLumiContext = null;
    if (talkButton) talkButton.disabled = true;
    promptEl.textContent = 'Lumi prépare ton activité orale...';
    if (replyEl) {
        replyEl.textContent = '';
        replyEl.classList.add('hidden');
    }
    if (statusEl) statusEl.textContent = 'Chargement de ton objectif Speaking...';

    if (!authState || !authState.token || authState.role !== 'child') {
        promptEl.textContent = 'Connecte-toi avec ton profil enfant pour pratiquer avec Lumi.';
        if (statusEl) statusEl.textContent = 'Une session enfant sécurisée est nécessaire.';
        return;
    }
    if (typeof getLumiTopics !== 'function') {
        promptEl.textContent = 'Le service oral de Lumi est indisponible.';
        if (statusEl) statusEl.textContent = 'Client API non chargé.';
        return;
    }

    try {
        const response = await getLumiTopics();
        if (document.getElementById('view-oral')?.classList.contains('hidden')) return;

        const speakingTopic = Array.isArray(response.topics)
            ? response.topics.find(item => item.worldId === world.key)
            : null;
        if (!speakingTopic || !Array.isArray(speakingTopic.prompts) || !speakingTopic.prompts.length) {
            throw new Error('Aucun objectif oral disponible pour ce monde et ce niveau.');
        }

        window.__curioFunLumiContext = {
            worldId: speakingTopic.worldId,
            topic: speakingTopic.topic,
            theme: speakingTopic.theme,
            level: speakingTopic.level,
            cefr: speakingTopic.cefr,
            speakingObjectiveId: speakingTopic.speakingObjectiveId,
            currentPrompt: speakingTopic.prompts[0]
        };
        promptEl.textContent = speakingTopic.prompts[0];
        if (statusEl) {
            statusEl.textContent = speakingTopic.theme + ' · ' + speakingTopic.cefr +
                ' · Objectif oral facultatif';
        }
        if (talkButton) talkButton.disabled = false;
    } catch (error) {
        promptEl.textContent = 'Lumi ne peut pas charger cette activité pour le moment.';
        if (statusEl) statusEl.textContent = error.message || 'Vérifie la connexion au backend.';
        showBanner('Impossible de charger les questions orales de ce monde.', '⚠️');
    }
}

function updateSpeechBubbleNearLumi(spokenText, lumiReply) {
    const bubbleEl = document.getElementById('lumi-speech-bubble');
    const promptEl = document.getElementById('oral-prompt');
    const replyEl = document.getElementById('lumi-reply');

    if (bubbleEl) {
        bubbleEl.textContent = spokenText ? '🗣️ Tu as dit : "' + spokenText + '"' : '';
        bubbleEl.classList.toggle('hidden', !spokenText);
    }
    if (replyEl) {
        replyEl.textContent = lumiReply || '';
        replyEl.classList.toggle('hidden', !lumiReply);
    }
    if (promptEl && window.__curioFunLumiContext) {
        promptEl.textContent = window.__curioFunLumiContext.currentPrompt;
    }
}

function looksLikePrivateChildData(value) {
    const text = String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const patterns = [
        /https?:\/\/|www\./i,
        /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i,
        /(?:^|\D)\+?\d[\d\s().-]{7,}\d(?:$|\D)/,
        /\b(?:my|our)\s+(?:full\s+)?name\s+is\s+[\p{L}][\p{L}'-]+\s+[\p{L}][\p{L}'-]+\b/iu,
        /\b(?:my|our)\s+(?:home\s+)?address\s+is\b|\b(?:i live at|we live at|my street is|my postcode is|my zip code is|my home address is)\b/i,
        /\b(?:mon nom complet est|mon adresse est|mon domicile est|j'habite au|je vis au|mon numero de telephone est|mon mot de passe est|mon code pin est)\b/i,
        /\b(?:mi nombre completo es|mi direccion es|mi numero de telefono es|mi contrasena es|mi escuela es)\b/i,
        /\b(?:password|passcode|pin code|my pin is|credit card|bank account|social security|passport number|medical diagnosis|medical condition|my medication|mot de passe|code pin|carte bancaire|numero de passeport|diagnostic medical)\b/i,
        /\b\d{1,5}\s+(?:rue|avenue|boulevard|route|impasse|calle|carrera)\s+[a-z][\w'-]*(?:\s+[a-z][\w'-]*){0,3}\b|\b\d{1,5}\s+[a-z][\w'-]*(?:\s+[a-z][\w'-]*){0,3}\s+(?:street|st|road|rd|avenue|ave|lane|ln|boulevard|blvd)\b/i
    ];
    return patterns.some(pattern => pattern.test(text));
}

async function startOralVoiceExchange() {
    const oralView = document.getElementById('view-oral');
    const talkButton = document.getElementById('btn-lumi-talk');
    const statusEl = document.getElementById('lumi-topic-status');
    const context = window.__curioFunLumiContext;

    if (!oralView || oralView.classList.contains('hidden')) return;
    if (!authState || !authState.token || authState.role !== 'child') {
        showBanner('Connecte-toi avec ton profil enfant pour parler avec Lumi.', '🔐');
        return;
    }
    if (!context || !context.topic || !context.currentPrompt) {
        showBanner('Lumi doit d’abord charger la question de ce monde.', '⚠️');
        return;
    }
    if (window.__lumiPracticeBusy || window.__curioFunLumiRecognition) {
        showBanner('Lumi écoute ou prépare déjà une réponse. Patiente un instant.', '⏳');
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        showBanner('La reconnaissance vocale n’est pas disponible sur ce navigateur ou cet appareil.', '⚠️');
        return;
    }
    const isLocalhost = window.location &&
        ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (!window.isSecureContext && !isLocalhost) {
        showBanner('Le microphone nécessite une page HTTPS sécurisée.', '⚠️');
        return;
    }
    if (typeof practiceWithLumi !== 'function') {
        showBanner('Le service de pratique orale n’est pas chargé.', '⚠️');
        return;
    }

    const recognition = new SpeechRecognition();
    window.__curioFunLumiRecognition = recognition;
    window.__lumiPracticeBusy = true;
    window.__lumiRecognitionSubmitting = false;
    if (talkButton) talkButton.disabled = true;
    if (statusEl) statusEl.textContent = 'Lumi t’écoute. Réponds à la question en anglais.';

    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    const releaseMicrophone = () => {
        if (window.__curioFunLumiRecognition === recognition) {
            window.__curioFunLumiRecognition = null;
        }
    };
    const resetBusy = () => {
        window.__lumiPracticeBusy = false;
        window.__lumiRecognitionSubmitting = false;
        if (talkButton) talkButton.disabled = false;
    };

    recognition.onstart = () => {
        showBanner('🎙️ Lumi t’écoute. Réponds en anglais !', '🎙️');
    };

    recognition.onresult = async event => {
        const transcript = String(event.results?.[0]?.[0]?.transcript || '').trim();
        window.__lumiRecognitionSubmitting = true;
        try { recognition.stop(); } catch (error) {}
        releaseMicrophone();

        if (!transcript) {
            if (statusEl) statusEl.textContent = 'Aucune parole reconnue. Réessaie.';
            showBanner('Je n’ai pas entendu de réponse. Réessaie.', '🎙️');
            resetBusy();
            return;
        }
        if (looksLikePrivateChildData(transcript)) {
            if (statusEl) statusEl.textContent = 'Informations personnelles détectées : elles ne seront pas envoyées.';
            updateSpeechBubbleNearLumi('', 'Gardons tes informations privées. Répondons seulement à la question de l’exercice.');
            showBanner('Pour ta sécurité, ne partage pas tes informations personnelles avec Lumi.', '🔒');
            resetBusy();
            return;
        }
        if (oralView.classList.contains('hidden')) {
            resetBusy();
            return;
        }

        if (statusEl) statusEl.textContent = 'Lumi réfléchit à ta réponse...';
        updateSpeechBubbleNearLumi(transcript, '');
        const controller = new AbortController();
        window.__lumiPracticeAbortController = controller;

        try {
            const result = await practiceWithLumi({
                topic: context.topic,
                currentPrompt: context.currentPrompt,
                transcript,
                helperLanguage: authState.helperLanguage || 'fr'
            }, controller.signal);

            if (result.worldId !== context.worldId ||
                result.speakingObjectiveId !== context.speakingObjectiveId) {
                throw new Error('La réponse reçue ne correspond pas à ton objectif oral.');
            }

            context.currentPrompt = result.nextQuestion || context.currentPrompt;
            const oralReply = [result.reply, result.explanation]
                .filter(Boolean)
                .join(' ');
            updateSpeechBubbleNearLumi(transcript, oralReply);
            const promptEl = document.getElementById('oral-prompt');
            if (promptEl) promptEl.textContent = context.currentPrompt;

            if (result.correctedSentence) {
                showBanner('💡 ' + result.correctedSentence, '💡');
            }
            if (!oralView.classList.contains('hidden')) {
                speakPreview([result.reply, context.currentPrompt].filter(Boolean).join(' '));
            }
            if (statusEl) {
                statusEl.textContent = result.feedbackType === 'redirect'
                    ? 'Restons sur cette question. Tu peux réessayer.'
                    : 'Très bien ! Tu peux continuer à parler avec Lumi.';
            }
        } catch (error) {
            if (controller.signal.aborted) return;
            if (!oralView.classList.contains('hidden')) {
                updateSpeechBubbleNearLumi('', 'Lumi ne peut pas répondre maintenant. Réessaie dans un instant.');
            }
            showBanner(error.message || 'Le service Lumi est indisponible.', '⚠️');
            if (statusEl) statusEl.textContent = 'Connexion indisponible. Réessaie.';
        } finally {
            if (window.__lumiPracticeAbortController === controller) {
                window.__lumiPracticeAbortController = null;
            }
            resetBusy();
        }
    };

    recognition.onerror = event => {
        releaseMicrophone();
        const messages = {
            'not-allowed': 'Autorise le microphone dans les paramètres du navigateur.',
            'service-not-allowed': 'Le service de reconnaissance vocale est bloqué.',
            'no-speech': 'Aucune parole détectée. Essaie encore.',
            'audio-capture': 'Aucun microphone détecté sur cet appareil.',
            'network': 'La reconnaissance vocale rencontre un problème réseau.',
            'aborted': 'Écoute arrêtée.'
        };
        if (event.error !== 'aborted') {
            showBanner(messages[event.error] || 'Erreur microphone : ' + event.error, '⚠️');
            if (statusEl) statusEl.textContent = messages[event.error] || 'Erreur microphone.';
        }
        if (!window.__lumiRecognitionSubmitting) resetBusy();
    };

    recognition.onend = () => {
        releaseMicrophone();
        if (!window.__lumiRecognitionSubmitting) resetBusy();
    };

    try {
        recognition.start();
    } catch (error) {
        releaseMicrophone();
        resetBusy();
        showBanner('Impossible de démarrer le microphone. Vérifie ses autorisations.', '⚠️');
    }
}

async function generateAIMiniGame() {
    const grid = document.getElementById('mini-memory-grid');
    if (!grid) return;

    const weakFocus = (appState.weakTopics && appState.weakTopics.length)
        ? appState.weakTopics.join(', ')
        : 'vocabulaire anglais';

    const fallbackPairs = [
        ['🐱', 'Cat'],
        ['🐶', 'Dog'],
        ['🌲', 'Tree'],
        ['⭐', 'Star']
    ];

    const prompt = `Génère 4 paires de cartes mémoire en anglais pour ${appState.username} (${appState.level}) autour de : ${weakFocus}.
Réponds uniquement en JSON valide : {"pairs":[["🐱","Cat"],["🐶","Dog"],["🌲","Tree"],["⭐","Star"]]}`;

    const aiGame = (typeof callAIModelJSON === 'function')
        ? await callAIModelJSON(prompt, null, { pairs: fallbackPairs })
        : { pairs: fallbackPairs };

    const pairs = Array.isArray(aiGame.pairs) && aiGame.pairs.length >= 4
        ? aiGame.pairs.slice(0, 4)
        : fallbackPairs;

    const cards = pairs.flat().sort(() => Math.random() - 0.5);
    grid.className = 'grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-xl mx-auto';

    grid.innerHTML = cards.map((label, idx) => {
        const themes = [
            'from-amber-400 to-orange-500 border-amber-200 text-slate-950',
            'from-emerald-400 to-teal-600 border-emerald-200 text-white',
            'from-sky-400 to-indigo-600 border-sky-200 text-white',
            'from-fuchsia-400 to-rose-500 border-fuchsia-200 text-white'
        ];
        const cardStyle = themes[idx % themes.length];

        return `
            <button type="button"
                onclick="updateDailyStreakOnInteraction(false); this.textContent='${String(label).replace(/'/g, "\\'")}'; this.className='rounded-3xl border-3 bg-gradient-to-br ${cardStyle} h-24 px-2 font-game font-bold text-xl shadow-xl transition-transform duration-200 scale-105'; showBanner('${String(label).replace(/'/g, "\\'")}', '✨')"
                class="rounded-3xl border-3 border-amber-300 bg-gradient-to-br from-emerald-900 to-slate-900 hover:from-amber-500 hover:to-orange-600 text-amber-300 hover:text-white h-24 px-2 font-game font-bold text-2xl shadow-xl transition-all duration-200 flex items-center justify-center">
                ✦
            </button>
        `;
    }).join('');
}

function initMiniMemoryGame() {
    generateAIMiniGame();
}

document.addEventListener('DOMContentLoaded', function () {
    if (typeof loadAuthSession === 'function') {
        loadAuthSession();
    }
    loadProgress();

    if (typeof authState !== 'undefined' && authState.isAuthenticated && authState.username) {
        appState.username = authState.username;
    }

    // Restaurer l'espace correspondant à la session chargée.
    const initialRole = (typeof authState !== 'undefined' && authState.role === 'parent')
        ? 'parent'
        : 'child';
    appState.role = initialRole;

    const childAuthFields = document.getElementById('child-auth-fields');
    const parentAuthFields = document.getElementById('parent-auth-fields');
    const startAdventureButton = document.getElementById('start-adventure-btn');
    const parentControls = document.getElementById('parent-auth-controls');
    const parentChildFields = document.getElementById('parent-child-create-fields');

    if (childAuthFields) childAuthFields.classList.toggle('hidden', initialRole !== 'child');
    if (parentAuthFields) parentAuthFields.classList.toggle('hidden', initialRole !== 'parent');
    if (startAdventureButton) startAdventureButton.classList.toggle('hidden', initialRole !== 'child');

    if (initialRole === 'parent' && authState.isAuthenticated) {
        if (parentControls) parentControls.classList.add('hidden');
        if (parentChildFields) parentChildFields.classList.remove('hidden');
    }

    updateDailyStreakOnInteraction(false);
    const activeWorld = mapWorldsConfig.find(w => w.id === appState.activeWorldId) || mapWorldsConfig[0];
    document.body.setAttribute('data-world', activeWorld.key);
    renderCharacterAvatars();
    renderInteractiveAdventureMap();
    renderPlacementTest();
    renderWorldCards();
    initMiniMemoryGame();
});