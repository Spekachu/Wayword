// Lightweight, zero-backend spaced repetition helpers ("Review Due Stars").
// SRS state lives inside each userWordAssociations[wordId].srs[languageCode].

export const DAY_MS = 24 * 60 * 60 * 1000;
export const AGAIN_DELAY_MS = 10 * 60 * 1000; // "Again" resurfaces after ~10 minutes
export const SRS_LADDER_DAYS = [1, 3, 7, 14, 30, 60];

export const getSrs = (assoc, languageCode) => assoc?.srs?.[languageCode] || null;

export const isWordMastered = (assoc, languageCode) =>
  Boolean(assoc?.masteredLanguages?.includes(languageCode));

/** A word is "marked" when the user intentionally kept it: color, sticker, memory hook, or learned. */
export const isWordMarked = (assoc, languageCode) => {
  if (!assoc) return false;
  const hasSticker = Boolean(assoc.emoji || assoc.emoji2);
  const hasColor = Boolean(assoc.highlightColor && assoc.highlightColor !== '#ffffff');
  const hasNote = Boolean(assoc.note && assoc.note.trim());
  const hasDoodle = Boolean(
    assoc.doodle?.strokes?.length ||
      assoc.doodle?.paths?.length ||
      assoc.doodle2?.strokes?.length ||
      assoc.doodle2?.paths?.length
  );
  return hasSticker || hasColor || hasNote || hasDoodle || isWordMastered(assoc, languageCode);
};

export const isWordDueForReview = (assoc, languageCode, now = Date.now()) => {
  if (isWordMastered(assoc, languageCode)) return false;
  const srs = getSrs(assoc, languageCode);
  return Boolean(srs && srs.nextReviewAt && srs.nextReviewAt <= now);
};

/**
 * Compute the next SRS state for a rating.
 * rating: 'again' | 'good' | 'easy'
 */
export const computeNextSrs = (prev, rating, now = Date.now()) => {
  if (rating === 'again') {
    return {
      intervalDays: 0,
      repetitions: 0,
      nextReviewAt: now + AGAIN_DELAY_MS,
      lastReviewedAt: now,
    };
  }
  const prevReps = prev?.repetitions || 0;
  const step = rating === 'easy' ? 2 : 1;
  const repetitions = prevReps + step;
  const intervalDays =
    SRS_LADDER_DAYS[Math.min(repetitions - 1, SRS_LADDER_DAYS.length - 1)];
  return {
    intervalDays,
    repetitions,
    nextReviewAt: now + intervalDays * DAY_MS,
    lastReviewedAt: now,
  };
};

/** Human-friendly "due now" / "in 3d" label. */
export const formatNextReview = (srs, now = Date.now()) => {
  if (!srs?.nextReviewAt) return null;
  const diff = srs.nextReviewAt - now;
  if (diff <= 0) return 'now';
  const mins = Math.round(diff / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m`;
  const hours = Math.round(diff / 3600000);
  if (hours < 24) return `${hours}h`;
  return `${Math.round(diff / DAY_MS)}d`;
};

export const countDueWords = (userWordAssociations, languageCode, now = Date.now()) =>
  Object.values(userWordAssociations || {}).filter((a) =>
    isWordDueForReview(a, languageCode, now)
  ).length;

/** Trigger a client-side file download (no backend required). */
export const downloadTextFile = (filename, text, mime = 'text/plain;charset=utf-8') => {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};

export const todayStamp = () => new Date().toISOString().slice(0, 10);
