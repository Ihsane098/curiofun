function speakEnglish(text, onEndCallback = null) {
    if ('speechSynthesis' in window) {
        try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = 'en-US';
            utter.rate = 0.9;
            utter.pitch = 1.12;
            if (onEndCallback) utter.onend = onEndCallback;
            window.speechSynthesis.speak(utter);
        } catch (err) {
            if (onEndCallback) setTimeout(onEndCallback, 1000);
        }
    } else if (onEndCallback) {
        setTimeout(onEndCallback, 1000);
    }
}

function saveVoiceExchangeToDB() {
    // Les transcriptions vocales ne sont pas stockées dans le navigateur.
}
