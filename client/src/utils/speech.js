// Speech synthesis helper with iOS Silent-Mode Playback audio session unlock.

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

let silentAudioEl = null;

function unlockIosPlaybackSession() {
  if (typeof window === 'undefined') return;
  try {
    // iOS 17+ Safari & Home Screen PWA: explicitly request Playback audio session (bypasses Silent switch)
    if (navigator?.audioSession && navigator.audioSession.type !== 'playback') {
      navigator.audioSession.type = 'playback';
    }
  } catch {
    // ignore unsupported browsers
  }

  try {
    if (!silentAudioEl) {
      silentAudioEl = new Audio(SILENT_WAV_DATA_URI);
      silentAudioEl.setAttribute('playsinline', '');
      silentAudioEl.volume = 0.01;
    }
    silentAudioEl.currentTime = 0;
    const p = silentAudioEl.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  } catch {
    // ignore autoplay errors
  }
}

export function speakText(text, langCode = 'de', rate = 1.0) {
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  unlockIosPlaybackSession();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = SPEECH_LOCALE[langCode] || langCode;
  utterance.rate = rate;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}
