// Studio Neural TTS audio playback (from static Word-Wanderer-Audio GitHub Pages CDN)
// with automatic Web Speech API fallback and iOS Silent-Mode Playback session unlock.

export const AUDIO_BASE_URL = 'https://spekachu.github.io/Word-Wanderer-Audio/audio';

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

function speakWithWebSpeech(text, langCode = 'de', rate = 1.0) {
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  unlockIosWebSpeech();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = SPEECH_LOCALE[langCode] || langCode;
  utterance.rate = rate;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

/**
 * Play pronunciation for a word or example sentence.
 * When `options.wordId` is provided, plays the pre-generated Neural TTS MP3 via HTML5 <audio>
 * (bypasses iPhone Silent Mode reliably, cached offline by sw.js) and falls back to Web Speech on error.
 */
export function speakText(text, langCode = 'de', rate = 1.0, options = null) {
  if (!text || typeof window === 'undefined') return;

  activePlayToken += 1;
  const myToken = activePlayToken;

  // Cancel any in-flight Web Speech or previous MP3 playback
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  if (sharedAudioEl) {
    try {
      sharedAudioEl.pause();
    } catch {
      // ignore
    }
  }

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
      speakWithWebSpeech(text, langCode, rate);
    };

    sharedAudioEl.onerror = fallbackOnce;
    sharedAudioEl.onended = null;
    sharedAudioEl.src = url;
    sharedAudioEl.playbackRate = Math.max(0.5, Math.min(1.5, rate || 1.0));
    sharedAudioEl.currentTime = 0;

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

  speakWithWebSpeech(text, langCode, rate);
}
