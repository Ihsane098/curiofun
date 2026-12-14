(() => {
  'use strict';

  // Notes en ré majeur. Chaque ligne indique le décalage, la fréquence,
  // la durée, le volume et, en option, la fréquence finale d'un glissé.
  const cues = new Map([
    ['tap',     [[0, 520, .065, .055, 360]]],
    ['flip',    [[0, 320, .052, .042, 460], [.043, 540, .070, .040, 730]]],
    ['start',   [[0, 440, .15, .055], [.090, 587.33, .24, .060]]],
    ['correct', [[0, 587.33, .18, .073], [.095, 880, .27, .064]]],
    ['wrong',   [[0, 392, .14, .065, 370], [.100, 293.66, .22, .073]]],
    ['win',     [[0, 587.33, .23, .069], [.085, 739.99, .22, .062],
                 [.17, 880, .25, .058], [.265, 1174.66, .39, .049],
                 [.265, 587.33, .35, .040]]]
  ]);
  let audio;

  function note(time, pitch, length, level, endPitch) {
    const voice = audio.createOscillator();
    const envelope = audio.createGain();
    voice.type = 'sine';
    voice.frequency.setValueAtTime(pitch, time);
    if (endPitch) voice.frequency.exponentialRampToValueAtTime(endPitch, time + length * .7);
    // Attaque arrondie et retour à zéro pour éviter les clics.
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(level, time + .008);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + length);
    envelope.gain.linearRampToValueAtTime(0, time + length + .004);
    voice.connect(envelope);
    envelope.connect(audio.destination);
    voice.onended = () => { voice.disconnect(); envelope.disconnect(); };
    voice.start(time);
    voice.stop(time + length + .006);
  }

  window.playCue = async function playCue(name) {
    const notes = cues.get(name);
    if (!notes || window.navigator?.userActivation?.hasBeenActive === false) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!audio || audio.state === 'closed') audio = new Audio();
      if (audio.state !== 'running') {
        const requested = Date.now();
        await audio.resume();
        if (audio.state !== 'running' || Date.now() - requested > 300) return;
      }
      const start = audio.currentTime + .005;
      for (const [delay, ...params] of notes) note(start + delay, ...params);
    } catch {
      // Le jeu reste jouable lorsque le navigateur désactive le son.
    }
  };
})();
