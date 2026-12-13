/* CurioFun — Lumi guided voice practice (STT + TTS)
 * Uses the authenticated child session and the server's fixed Speaking topics.
 * Audio/transcripts are not persisted by this frontend.
 */
(() => {
    'use strict';

    let recognition = null;
    let practiceAbortController = null;
    let busy = false;
    let currentContext = null;

    const byId = id => document.getElementById(id);
    const isChildSession = () =>
        typeof authState !== 'undefined' &&
        authState.isAuthenticated === true &&
        authState.role === 'child' &&
        typeof authState.accessToken === 'string' &&
        authState.accessToken.length > 0;

    function ensureStatus() {
        let status = byId('lumi-topic-status');
        const prompt = byId('oral-prompt');
        if (!status && prompt?.parentElement) {
            status = document.createElement('p');
            status.id = 'lumi-topic-status';
            status.className = 'text-sm font-bold text-slate-600 mt-3';
            status.setAttribute('aria-live', 'polite');
            prompt.parentElement.appendChild(status);
        }
        return status;
    }

    function ensureReply() {
        let reply = byId('lumi-reply');
        const prompt = byId('oral-prompt');
        if (!reply && prompt?.parentElement) {
            reply = document.createElement('p');
            reply.id = 'lumi-reply';
            reply.className = 'hidden rounded-2xl bg-amber-50 border-2 border-amber-200 p-4 mt-3 text-slate-800 font-bold';
            reply.setAttribute('aria-live', 'polite');
            prompt.parentElement.appendChild(reply);
        }
        return reply;
    }

    function setStatus(message) {
        const status = ensureStatus();
        if (status) status.textContent = message;
    }

    function setReply(message) {
        const reply = ensureReply();
        if (!reply) return;
        reply.textContent = message || '';
        reply.classList.toggle('hidden', !message);
    }

    function ensureExplanation() {
        let explanation = byId('lumi-explanation');
        const reply = ensureReply();
        if (!explanation && reply?.parentElement) {
            explanation = document.createElement('p');
            explanation.id = 'lumi-explanation';
            explanation.className = 'hidden rounded-2xl bg-sky-50 border border-sky-200 p-3 mt-2 text-slate-700 text-sm';
            explanation.setAttribute('aria-live', 'polite');
            reply.insertAdjacentElement('afterend', explanation);
        }
        return explanation;
    }

    function setExplanation(message) {
        const explanation = ensureExplanation();
        if (!explanation) return;
        explanation.textContent = message || '';
        explanation.classList.toggle('hidden', !message);
    }

    function renderQuestionControls(canContinue) {
        let controls = byId('lumi-question-controls');
        const reply = ensureReply();
        if (!controls && reply?.parentElement) {
            controls = document.createElement('div');
            controls.id = 'lumi-question-controls';
            controls.className = 'flex flex-wrap justify-center gap-3 mt-4';
            reply.insertAdjacentElement('afterend', controls);
        }
        if (!controls) return;
        controls.innerHTML = canContinue
            ? '<button type="button" class="cta-primary px-5 py-3 rounded-xl font-bold" onclick="continueLumiQuestion()">Question suivante ➜</button>'
            : '';
    }

    function continueLumiQuestion() {
        if (!currentContext?.pendingNextQuestion) return;
        currentContext.currentPrompt = currentContext.pendingNextQuestion;
        currentContext.pendingNextQuestion = null;
        currentContext.attempt = 0;
        const prompt = byId('oral-prompt');
        if (prompt) prompt.textContent = currentContext.currentPrompt;
        setReply('');
        setExplanation('');
        renderQuestionControls(false);
        setStatus('Nouvelle question ! Écoute Lumi et réponds en anglais.');
        if (typeof speakEnglish === 'function') speakEnglish(currentContext.currentPrompt);
    }

    function stopRecognition() {
        const active = recognition;
        recognition = null;
        if (active) {
            try { active.abort(); } catch (_) {
                try { active.stop(); } catch (ignored) {}
            }
        }
    }

    function stopVoice() {
        stopRecognition();
        if (practiceAbortController) {
            try { practiceAbortController.abort(); } catch (_) {}
            practiceAbortController = null;
        }
        busy = false;
        if ('speechSynthesis' in window) {
            try { window.speechSynthesis.cancel(); } catch (_) {}
        }
        const button = document.querySelector('.voice-record-button');
        if (button) button.disabled = false;
    }

    function containsPrivateData(value) {
        const text = String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return [
            /https?:\/\/|www\./i,
            /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i,
            /(?:^|\D)\+?\d[\d\s().-]{7,}\d(?:$|\D)/,
            /\b(?:my|our)\s+(?:full\s+)?name\s+is\s+[\p{L}][\p{L}'-]+\s+[\p{L}][\p{L}'-]+\b/iu,
            /\b(?:my|our)\s+(?:home\s+)?address\s+is\b|\b(?:i live at|we live at|my street is|my postcode is|my zip code is)\b/i,
            /\b(?:password|passcode|pin code|my pin is|credit card|bank account|passport number|medical diagnosis|mot de passe|code pin|carte bancaire|numero de passeport)\b/i,
            /\b\d{1,5}\s+(?:rue|avenue|boulevard|street|road|lane)\s+[a-z][\w'-]*\b/i
        ].some(pattern => pattern.test(text));
    }

    async function prepareOralPromptForWorld(world) {
        stopVoice();
        currentContext = null;
        const prompt = byId('oral-prompt');
        if (prompt) prompt.textContent = 'Lumi prépare ton activité orale…';
        setReply('');
        setExplanation('');
        if (!world) {
            setStatus('Choisis un monde pour commencer.');
            return;
        }
        if (!isChildSession()) {
            if (prompt) prompt.textContent = 'Connecte-toi avec ton profil enfant pour parler avec Lumi.';
            setStatus('Une session enfant sécurisée est nécessaire.');
            return;
        }
        if (!window.isSecureContext && !['localhost', '127.0.0.1'].includes(location.hostname)) {
            if (prompt) prompt.textContent = 'Le microphone nécessite une page HTTPS sécurisée.';
            setStatus('Ouvre CurioFun sur HTTPS pour autoriser le microphone.');
            return;
        }
        if (typeof learningApi === 'undefined' || typeof learningApi.getTopics !== 'function') {
            if (prompt) prompt.textContent = 'Le service oral de Lumi est indisponible.';
            setStatus('Le client API de CurioFun n’est pas chargé.');
            return;
        }
        setStatus('Chargement de ton objectif oral…');
        try {
            const response = await learningApi.getTopics();
            const topic = Array.isArray(response.topics)
                ? response.topics.find(item => item.worldId === world.key)
                : null;
            if (!topic || !Array.isArray(topic.prompts) || !topic.prompts.length) {
                throw new Error('Aucun objectif oral disponible pour ce monde. Vérifie son déblocage et ton test de niveau.');
            }
            currentContext = {
                worldId: topic.worldId,
                topic: topic.topic,
                speakingObjectiveId: topic.speakingObjectiveId,
                currentPrompt: topic.prompts[0],
                prompts: topic.prompts.slice(),
                attempt: 0,
                pendingNextQuestion: null
            };
            if (prompt) prompt.textContent = currentContext.currentPrompt;
            setStatus(topic.theme + ' · ' + topic.cefr + ' · Expression orale guidée');
        } catch (error) {
            if (prompt) prompt.textContent = 'Lumi ne peut pas charger cette activité pour le moment.';
            setStatus(error.message || 'Impossible de joindre le backend.');
        }
    }

    async function startOralVoiceExchange() {
        if (busy) return;
        if (!isChildSession()) {
            if (typeof showBanner === 'function') showBanner('Connecte-toi avec ton profil enfant pour parler avec Lumi.', '🔐');
            return;
        }
        if (!currentContext) {
            if (typeof showBanner === 'function') showBanner('Lumi doit d’abord charger une question pour ce monde.', '⚠️');
            return;
        }
        if (!window.isSecureContext && !['localhost', '127.0.0.1'].includes(location.hostname)) {
            setStatus('Le microphone fonctionne uniquement sur HTTPS ou localhost.');
            return;
        }
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            setStatus('La reconnaissance vocale n’est pas disponible dans ce navigateur. Essaie Chrome ou Edge.');
            return;
        }
        if (typeof learningApi?.practice !== 'function') {
            setStatus('Le service de pratique orale n’est pas chargé.');
            return;
        }

        const button = document.querySelector('.voice-record-button');
        busy = true;
        if (button) button.disabled = true;
        setStatus('Lumi t’écoute. Réponds en anglais…');
        const instance = new SpeechRecognition();
        recognition = instance;
        instance.lang = 'en-US';
        instance.continuous = false;
        instance.interimResults = false;
        instance.maxAlternatives = 1;

        const release = () => {
            if (recognition === instance) recognition = null;
        };
        const reset = () => {
            busy = false;
            if (button) button.disabled = false;
        };

        instance.onstart = () => {
            if (typeof showBanner === 'function') showBanner('🎙️ Lumi t’écoute. Parle en anglais !', '🎙️');
        };
        instance.onresult = async event => {
            const transcript = String(event.results?.[0]?.[0]?.transcript || '').trim();
            try { instance.stop(); } catch (_) {}
            release();
            if (!transcript) {
                setStatus('Je n’ai pas entendu de réponse. Réessaie.');
                reset();
                return;
            }
            if (containsPrivateData(transcript)) {
                setReply('Gardons tes informations personnelles privées. Répondons seulement à la question de l’exercice.');
                setStatus('Informations personnelles détectées : la transcription n’a pas été envoyée.');
                reset();
                return;
            }
            setReply('🗣️ Tu as dit : “' + transcript + '”');
            setExplanation('');
            setStatus('Lumi réfléchit à ta réponse…');
            const controller = new AbortController();
            practiceAbortController = controller;
            try {
                const attempt = currentContext.attempt + 1;
                const result = await learningApi.practice({
                    topic: currentContext.topic,
                    currentPrompt: currentContext.currentPrompt,
                    transcript,
                    attempt,
                    helperLanguage: authState.child?.helperLanguage || 'fr'
                }, { signal: controller.signal });
                if (result.worldId !== currentContext.worldId ||
                    result.speakingObjectiveId !== currentContext.speakingObjectiveId) {
                    throw new Error('La réponse reçue ne correspond pas à ton objectif oral.');
                }

                const isCorrect = result.answerStatus === 'correct';
                const canContinue = isCorrect || attempt >= 3 || result.canContinue === true;
                // La bulle parlée et le TTS restent entièrement en anglais.
                // L'explication dans la langue d'aide est affichée séparément.
                const englishParts = [result.reply, result.correctedSentence];
                if (!isCorrect && attempt >= 3 && result.correctAnswer) {
                    englishParts.push('The expected answer is: ' + result.correctAnswer);
                }
                setReply(englishParts.filter(Boolean).join(' '));
                setExplanation(result.explanation || '');
                if (canContinue) {
                    const candidate = result.nextQuestion;
                    currentContext.pendingNextQuestion = candidate && currentContext.prompts.includes(candidate)
                        ? candidate
                        : currentContext.currentPrompt;
                    renderQuestionControls(true);
                    currentContext.attempt = 0;
                    setStatus(isCorrect
                        ? 'Excellent ! Ta réponse est correcte. Tu peux passer à la suite.'
                        : 'Tu as fait trois essais. Lumi te montre la réponse : répète-la, puis passe à la suite.');
                } else {
                    currentContext.attempt = attempt;
                    renderQuestionControls(false);
                    setStatus(attempt === 1
                        ? 'Premier essai : écoute l’indice de Lumi et réessaie.'
                        : 'Deuxième essai : lis l’explication de Lumi et réessaie une dernière fois.');
                }
                if (typeof speakEnglish === 'function') {
                    speakEnglish([result.reply, result.correctedSentence,
                        (!isCorrect && attempt >= 3) ? result.correctAnswer : '']
                        .filter(Boolean).join('. '));
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setStatus(error.message || 'Lumi est momentanément indisponible. Réessaie.');
                }
            } finally {
                if (practiceAbortController === controller) practiceAbortController = null;
                reset();
            }
        };
        instance.onerror = event => {
            release();
            const messages = {
                'not-allowed': 'Autorise le microphone dans les paramètres du navigateur.',
                'service-not-allowed': 'Le service de reconnaissance vocale est bloqué.',
                'no-speech': 'Aucune parole détectée. Réessaie.',
                'audio-capture': 'Aucun microphone détecté.',
                'network': 'La reconnaissance vocale rencontre un problème réseau.',
                'aborted': 'Écoute arrêtée.'
            };
            if (event.error !== 'aborted') setStatus(messages[event.error] || 'Erreur microphone : ' + event.error);
            reset();
        };
        instance.onend = () => {
            release();
            if (busy && !practiceAbortController) reset();
        };
        try {
            instance.start();
        } catch (_) {
            release();
            reset();
            setStatus('Impossible de démarrer le microphone. Vérifie les autorisations.');
        }
    }

    const originalSwitchView = window.switchView;
    if (typeof originalSwitchView === 'function') {
        window.switchView = function (viewId) {
            if (viewId !== 'view-oral') stopVoice();
            return originalSwitchView.apply(this, arguments);
        };
    }

    window.prepareOralPromptForWorld = prepareOralPromptForWorld;
    window.startOralVoiceExchange = startOralVoiceExchange;
    window.continueLumiQuestion = continueLumiQuestion;
    window.addEventListener('pagehide', stopVoice);
})();
