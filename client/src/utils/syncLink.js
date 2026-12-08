import LZString from 'lz-string';
import { sanitizeSticker } from './emoji';

const LANG_ORDER = ['en', 'de', 'fr', 'es', 'it', 'pt', 'ja'];
export const MAX_QR_URL_LENGTH = 1850;

const encodeLangMask = (codes = []) => {
  let mask = 0;
  for (const c of codes) {
    const idx = LANG_ORDER.indexOf(c);
    if (idx !== -1) mask |= 1 << idx;
  }
  return mask;
};

const decodeLangMask = (mask) => {
  const out = [];
  for (let i = 0; i < LANG_ORDER.length; i += 1) {
    if (mask & (1 << i)) out.push(LANG_ORDER[i]);
  }
  return out;
};

const encodeColor = (hex) => {
  if (!hex || hex.toLowerCase() === '#ffffff') return '';
  return hex.startsWith('#') ? hex.slice(1) : hex;
};

const decodeColor = (raw) => {
  if (!raw) return '#ffffff';
  return raw.startsWith('#') ? raw : `#${raw}`;
};

/**
 * Pack Word Wanderer progress into a minimal tuple representation, then
 * compress with LZ-String for URL-safe QR codes & shareable sync links.
 */
export const buildSyncLink = (exportPayload, baseHref) => {
  const associations = exportPayload?.userWordAssociations || {};
  const stats = exportPayload?.quizStats || {};

  const words = [];
  for (const [idStr, assoc] of Object.entries(associations)) {
    if (!assoc || typeof assoc !== 'object') continue;
    const id = Number(idStr);
    if (!Number.isFinite(id)) continue;

    const emoji1 = sanitizeSticker(assoc.emoji);
    const emoji2 = sanitizeSticker(assoc.emoji2);
    const emoji = emoji2 ? `${emoji1}\t${emoji2}` : emoji1;
    const color = encodeColor(assoc.highlightColor);
    const langMask = encodeLangMask(assoc.languageCodes);
    const masteredMask = encodeLangMask(assoc.masteredLanguages);

    const srsEntries = [];
    if (assoc.srs && typeof assoc.srs === 'object') {
      for (const [lang, s] of Object.entries(assoc.srs)) {
        const langIdx = LANG_ORDER.indexOf(lang);
        if (langIdx === -1 || !s) continue;
        srsEntries.push([
          langIdx,
          s.intervalDays || 0,
          s.repetitions || 0,
          s.nextReviewAt ? Math.round(s.nextReviewAt / 60000) : 0,
          s.lastReviewedAt ? Math.round(s.lastReviewedAt / 60000) : 0,
        ]);
      }
    }

    // Skip completely empty entries
    if (!emoji && !color && !langMask && !masteredMask && !srsEntries.length) continue;

    const tuple = [id, emoji, color, langMask, masteredMask];
    if (srsEntries.length) tuple.push(srsEntries);
    words.push(tuple);
  }

  const compact = { v: 1, w: words };
  if (stats.bestStreak || stats.totalCorrect) {
    compact.q = [stats.bestStreak || 0, stats.totalCorrect || 0];
  }

  const code = LZString.compressToEncodedURIComponent(JSON.stringify(compact));
  const originAndPath =
    baseHref ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://spekachu.github.io/Word-Wanderer/');
  const url = `${originAndPath}#/sync?d=${code}`;

  return {
    code,
    url,
    wordCount: words.length,
    charLength: url.length,
    qrFits: url.length <= MAX_QR_URL_LENGTH,
  };
};

/**
 * Extract the compressed sync token from a pasted URL, hash fragment, or raw code.
 */
export const extractSyncCode = (input) => {
  const trimmed = String(input || '').trim();
  if (!trimmed) return '';
  const match = trimmed.match(/[?&]d=([^&#\s]+)/);
  if (match) return match[1];
  return trimmed;
};

/**
 * Decode a sync URL or compressed code back into the standard importProgressJson payload.
 */
export const decodeSyncCode = (rawInput) => {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) {
    throw new Error('Paste a Word Wanderer sync link or code first.');
  }

  // Also allow pasting raw exported JSON directly
  if (trimmed.startsWith('{')) {
    const parsedJson = JSON.parse(trimmed);
    if (parsedJson && typeof parsedJson.userWordAssociations === 'object') {
      return parsedJson;
    }
  }

  const code = extractSyncCode(trimmed);
  const jsonStr = LZString.decompressFromEncodedURIComponent(code);
  if (!jsonStr) {
    throw new Error('Could not read that sync link. Make sure the whole link was copied.');
  }

  let compact;
  try {
    compact = JSON.parse(jsonStr);
  } catch {
    throw new Error('Sync link data appears corrupted or incomplete.');
  }

  if (!compact || compact.v !== 1 || !Array.isArray(compact.w)) {
    throw new Error('Unrecognized Word Wanderer sync format.');
  }

  const userWordAssociations = {};
  for (const tuple of compact.w) {
    if (!Array.isArray(tuple) || tuple.length < 5) continue;
    const [id, emoji, color, langMask, masteredMask, srsEntries] = tuple;
    const srs = {};
    if (Array.isArray(srsEntries)) {
      for (const entry of srsEntries) {
        if (!Array.isArray(entry) || entry.length < 5) continue;
        const [langIdx, intervalDays, repetitions, nextMin, lastMin] = entry;
        const lang = LANG_ORDER[langIdx];
        if (!lang) continue;
        srs[lang] = {
          intervalDays,
          repetitions,
          nextReviewAt: nextMin ? nextMin * 60000 : 0,
          lastReviewedAt: lastMin ? lastMin * 60000 : 0,
        };
      }
    }
    const [rawE1 = '', rawE2 = ''] = String(emoji || '').split('\t');
    userWordAssociations[String(id)] = {
      emoji: sanitizeSticker(rawE1),
      emoji2: sanitizeSticker(rawE2),
      highlightColor: decodeColor(color),
      languageCodes: decodeLangMask(langMask || 0),
      masteredLanguages: decodeLangMask(masteredMask || 0),
      ...(Object.keys(srs).length ? { srs } : {}),
    };
  }

  const quizStats = Array.isArray(compact.q)
    ? { streak: 0, bestStreak: compact.q[0] || 0, totalCorrect: compact.q[1] || 0 }
    : { streak: 0, bestStreak: 0, totalCorrect: 0 };

  return {
    app: 'word-wanderer',
    version: 1,
    userWordAssociations,
    quizStats,
  };
};

/** Summarize a decoded sync payload for the merge confirmation card. */
export const summarizeSyncPayload = (payload) => {
  const entries = Object.values(payload?.userWordAssociations || {});
  let masteredCount = 0;
  let stickerCount = 0;
  let highlightCount = 0;

  for (const a of entries) {
    if (a?.masteredLanguages?.length) masteredCount += 1;
    if (a?.emoji || a?.emoji2) stickerCount += 1;
    if (a?.highlightColor && a.highlightColor !== '#ffffff') highlightCount += 1;
  }

  return {
    wordCount: entries.length,
    masteredCount,
    stickerCount,
    highlightCount,
    bestStreak: payload?.quizStats?.bestStreak || 0,
  };
};
