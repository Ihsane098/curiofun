/* =====================================================================
   VOICE OUTPUT — TEXT TO SPEECH
   No audio or child transcript is stored by this client.
===================================================================== */

function stopLumiRecognition() {
    const recognition = window.__curioFunLumiRecognition;
    window.__curioFunLumiRecognition = null;
    if (recognition) {
        try { recognition.abort(); } catch (error) {
            try { recognition.stop(); } catch (ignored) {}
        }
    }
}

function stopLumiVoice() {
    stopLumiRecognition();

    const controller = window.__lumiPracticeAbortController;
    window.__lumiPracticeAbortController = null;
    if (controller) {
        try { controller.abort(); } catch (error) {}
    }

    window.__lumiPracticeBusy = false;
    window.__lumiRecognitionSubmitting = false;

    if ('speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (error) {}
    }

    const button = document.getElementById('btn-lumi-talk');
    if (button) button.disabled = false;
}

function speakEnglish(text, onEndCallback = null) {
    if (!text || typeof text !== 'string') {
        if (onEndCallback) onEndCallback();
        return;
    }

    // Stop listening before Lumi speaks; do not retain a previous recording.
    stopLumiRecognition();

    if (!('speechSynthesis' in window)) {
        if (onEndCallback) onEndCallback();
        return;
    }

    let completed = false;
    const finish = () => {
        if (completed) return;
        completed = true;
        if (onEndCallback) onEndCallback();
    };

    try {
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        utterance.rate = 0.9;
        utterance.pitch = 1.12;
        utterance.onend = finish;
        utterance.onerror = finish;

        window.speechSynthesis.speak(utterance);
    } catch (error) {
        console.error('Erreur de synthèse vocale :', error.message);
        finish();
    }
}

// Kept only for compatibility with older UI code. It deliberately stores nothing.
function saveVoiceExchangeToDB() {
    return false;
}

if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', stopLumiVoice);
}
