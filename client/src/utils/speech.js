// Studio Neural TTS audio playback (from static Wayword-Audio GitHub Pages CDN)
// with automatic Web Speech API fallback, iOS Silent-Mode Playback session unlock,
// and reactive loading/playing state for audio button icons.

export const AUDIO_BASE_URL = 'https://spekachu.github.io/Wayword-Audio/audio';

export const SPEECH_LOCALE = {
  en: 'en-US',
  de: 'de-DE',
  fr: 'fr-FR',
  es: 'es-ES',
  it: 'it-IT',
  pt: 'pt-PT',
  ja: 'ja-JP',
};

// Minimal valid 0.05s silent PCM WAV (8kHz, 8-bit mono) to promote iOS Safari/PWA to Playback session
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

let sharedAudioEl = null;
let silentAudioEl = null;
let activePlayToken = 0;
let activeUtterance = null; // module-level ref prevents Safari/Chrome GC from dropping utterances
let safetyTimer = null;

let speechState = { playKey: null, status: 'idle' }; // status: 'idle' | 'loading' | 'playing'
const listeners = new Set();

function setSpeechState(next) {
  if (speechState.playKey === next.playKey && speechState.status === next.status) {
    return;
  }
  speechState = next;
  listeners.forEach((fn) => {
    try {
      fn(speechState);
    } catch {
      // ignore subscriber errors
    }
  });
}

function clearSafetyTimer() {
  if (safetyTimer) {
    clearTimeout(safetyTimer);
    safetyTimer = null;
  }
}

export function getSpeechState() {
  return speechState;
}

export function subscribeSpeechState(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function ensurePlaybackSession() {
  if (typeof window === 'undefined') return;
  try {
    if (navigator?.audioSession && navigator.audioSession.type !== 'playback') {
      navigator.audioSession.type = 'playback';
    }
  } catch {
    // ignore unsupported browsers
  }
}

function unlockIosWebSpeech() {
  ensurePlaybackSession();
  try {
    if (!silentAudioEl) {
      silentAudioEl = new Audio(SILENT_WAV_DATA_URI);
      silentAudioEl.setAttribute('playsinline', '');
      silentAudioEl.volume = 0.01;
    }
    silentAudioEl.currentTime = 0;
    const p = silentAudioEl.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch {
    // ignore autoplay errors
  }
}

let iosSilentTipShown = false;

function isIosDevice() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iP(hone|ad|od)/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function maybeNotifyIosSilentMode() {
  if (iosSilentTipShown || typeof window === 'undefined' || !isIosDevice()) return;
  iosSilentTipShown = true;
  try {
    if (sessionStorage.getItem('wayword_ios_silent_tip')) return;
    sessionStorage.setItem('wayword_ios_silent_tip', '1');
  } catch {
    // ignore private mode storage errors
  }
  window.dispatchEvent(new CustomEvent('wayword:ios-silent-tip'));
}

function speakWithWebSpeech(text, langCode = 'de', rate = 1.0, myToken = activePlayToken, playKey = null, alreadyCancelled = false) {
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (myToken === activePlayToken) {
      clearSafetyTimer();
      setSpeechState({ playKey: null, status: 'idle' });
    }
    return;
  }

  unlockIosWebSpeech();
  maybeNotifyIosSilentMode();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = SPEECH_LOCALE[langCode] || langCode;
  utterance.rate = rate;
  activeUtterance = utterance;

  const finishIfCurrent = () => {
    if (myToken !== activePlayToken) return;
    clearSafetyTimer();
    if (activeUtterance === utterance) activeUtterance = null;
    setSpeechState({ playKey: null, status: 'idle' });
  };

  utterance.onstart = () => {
    if (myToken !== activePlayToken) return;
    clearSafetyTimer();
    setSpeechState({ playKey, status: 'playing' });
  };
  utterance.onend = finishIfCurrent;
  utterance.onerror = finishIfCurrent;

  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    if (!alreadyCancelled) {
      window.speechSynthesis.cancel();
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    finishIfCurrent();
    return;
  }

  // Safety timeout: if browser has no voice or silently drops onstart, never leave spinner stuck
  clearSafetyTimer();
  safetyTimer = setTimeout(() => {
    if (myToken === activePlayToken && speechState.status === 'loading') {
      finishIfCurrent();
    }
  }, 3500);
}

/**
 * Play pronunciation for a word, conjugated form, or example sentence.
 * When `options.wordId` is provided, plays the pre-generated Neural TTS MP3 via HTML5 <audio>
 * (bypasses iPhone Silent Mode reliably, cached offline by sw.js) and falls back to Web Speech on error.
 * Pass `options.playKey` to drive loading/playing icon feedback on the triggering button.
 */
export function speakText(text, langCode = 'de', rate = 1.0, options = null) {
  if (!text || typeof window === 'undefined') return;

  activePlayToken += 1;
  const myToken = activePlayToken;
  const playKey = options?.playKey || null;

  clearSafetyTimer();
  activeUtterance = null;

  // Cancel any in-flight Web Speech or previous MP3 playback
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  if (sharedAudioEl) {
    try {
      sharedAudioEl.onplaying = null;
      sharedAudioEl.onwaiting = null;
      sharedAudioEl.onstalled = null;
      sharedAudioEl.onended = null;
      sharedAudioEl.onerror = null;
      sharedAudioEl.pause();
    } catch {
      // ignore
    }
  }

  setSpeechState({ playKey, status: 'loading' });

  const wordId = options?.wordId;
  const kind = options?.kind === 'ex' ? 'ex' : 'w';

  if (wordId && SPEECH_LOCALE[langCode]) {
    ensurePlaybackSession();
    const url = `${AUDIO_BASE_URL}/${langCode}/${kind}/${wordId}.mp3`;

    if (!sharedAudioEl) {
      sharedAudioEl = new Audio();
      sharedAudioEl.setAttribute('playsinline', '');
      sharedAudioEl.preload = 'auto';
    }

    let fellBack = false;
    const fallbackOnce = () => {
      if (fellBack || myToken !== activePlayToken) return;
      fellBack = true;
      clearSafetyTimer();
      speakWithWebSpeech(text, langCode, rate, myToken, playKey);
    };

    sharedAudioEl.onplaying = () => {
      if (myToken !== activePlayToken) return;
      clearSafetyTimer();
      setSpeechState({ playKey, status: 'playing' });
    };
    sharedAudioEl.onwaiting = () => {
      if (myToken !== activePlayToken) return;
      setSpeechState({ playKey, status: 'loading' });
    };
    sharedAudioEl.onended = () => {
      if (myToken !== activePlayToken) return;
      clearSafetyTimer();
      setSpeechState({ playKey: null, status: 'idle' });
    };
    sharedAudioEl.onerror = fallbackOnce;
    sharedAudioEl.src = url;
    sharedAudioEl.playbackRate = Math.max(0.5, Math.min(1.5, rate || 1.0));
    sharedAudioEl.currentTime = 0;

    // If network fetch stalls for >6s, fall back to Web Speech so user isn't stuck on a spinner
    safetyTimer = setTimeout(() => {
      if (myToken === activePlayToken && speechState.status === 'loading') {
        fallbackOnce();
      }
    }, 6000);

    try {
      const playPromise = sharedAudioEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(fallbackOnce);
      }
    } catch {
      fallbackOnce();
    }
    return;
  }

  speakWithWebSpeech(text, langCode, rate, myToken, playKey, true);
}
