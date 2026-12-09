import React, { createContext, useState, useContext, useCallback } from 'react';
import { computeNextSrs } from '../utils/srs';
import { sanitizeSticker } from '../utils/emoji';

const AuthContext = createContext();

const ASSOCIATIONS_KEY = 'wordWanderer_associations_v2';
const LEGACY_KEY = 'wordWanderer_associations';
const QUIZ_STATS_KEY = 'wordWanderer_quizStats_v1';
const PREFS_KEY = 'wordWanderer_preferences';

export const AuthProvider = ({ children }) => {
  const [userWordAssociations, setUserWordAssociations] = useState(() => {
    try {
      const savedV2 = localStorage.getItem(ASSOCIATIONS_KEY);
      if (savedV2) return JSON.parse(savedV2);
      const legacy = localStorage.getItem(LEGACY_KEY);
      return legacy ? JSON.parse(legacy) : {};
    } catch {
      return {};
    }
  });

  const [quizStats, setQuizStats] = useState(() => {
    try {
      const raw = localStorage.getItem(QUIZ_STATS_KEY);
      return raw
        ? JSON.parse(raw)
        : { streak: 0, bestStreak: 0, totalCorrect: 0 };
    } catch {
      return { streak: 0, bestStreak: 0, totalCorrect: 0 };
    }
  });

  const persistAssociations = (next) => {
    try {
      localStorage.setItem(ASSOCIATIONS_KEY, JSON.stringify(next));
    } catch (e) {
      console.error('Failed to persist word associations:', e);
    }
  };

  const updateUserWordAssociation = useCallback(
    (wordId, emoji, highlightColor, languageCode, emoji2) => {
      setUserWordAssociations((prev) => {
        const existing = prev[wordId] || {};
        const cleanEmoji = emoji !== undefined ? sanitizeSticker(emoji) : undefined;
        const cleanEmoji2 = emoji2 !== undefined ? sanitizeSticker(emoji2) : undefined;
        const nextEmoji = cleanEmoji ?? existing.emoji ?? '';
        const nextEmoji2 = cleanEmoji2 ?? existing.emoji2 ?? '';
        const nextColor = highlightColor ?? existing.highlightColor ?? '#ffffff';
        const hasMnemonic = Boolean(
          nextEmoji || nextEmoji2 || (nextColor && nextColor !== '#ffffff')
        );
        const isMastered = (existing.masteredLanguages || []).includes(languageCode);
        const nextSrsMap = { ...(existing.srs || {}) };
        if (hasMnemonic && !isMastered && languageCode && !nextSrsMap[languageCode]) {
          // Assigning a mnemonic queues the word for spaced-repetition review
          nextSrsMap[languageCode] = computeNextSrs(null, 'good');
        }
        const nextEntry = {
          ...existing,
          emoji: nextEmoji,
          emoji2: nextEmoji2,
          highlightColor: nextColor,
          languageCodes: [
            ...new Set([...(existing.languageCodes || []), languageCode]),
          ],
          masteredLanguages: existing.masteredLanguages || [],
          ...(Object.keys(nextSrsMap).length ? { srs: nextSrsMap } : {}),
        };
        if (nextEmoji) delete nextEntry.doodle;
        if (nextEmoji2) delete nextEntry.doodle2;
        const next = {
          ...prev,
          [wordId]: nextEntry,
        };
        persistAssociations(next);
        return next;
      });
    },
    []
  );

  const updateWordNote = useCallback((wordId, note, languageCode) => {
    if (!wordId) return;
    const trimmed = typeof note === 'string' ? note.trim().slice(0, 120) : '';
    setUserWordAssociations((prev) => {
      const existing = prev[wordId] || {
        emoji: '',
        emoji2: '',
        highlightColor: '#ffffff',
        languageCodes: languageCode ? [languageCode] : [],
        masteredLanguages: [],
      };
      if ((existing.note || '') === trimmed) return prev;
      const isMastered = languageCode
        ? (existing.masteredLanguages || []).includes(languageCode)
        : false;
      const nextSrsMap = { ...(existing.srs || {}) };
      if (trimmed && !isMastered && languageCode && !nextSrsMap[languageCode]) {
        nextSrsMap[languageCode] = computeNextSrs(null, 'good');
      }
      const next = {
        ...prev,
        [wordId]: {
          ...existing,
          note: trimmed,
          languageCodes: languageCode
            ? [...new Set([...(existing.languageCodes || []), languageCode])]
            : existing.languageCodes || [],
          masteredLanguages: existing.masteredLanguages || [],
          ...(Object.keys(nextSrsMap).length ? { srs: nextSrsMap } : {}),
        },
      };
      persistAssociations(next);
      return next;
    });
  }, []);

  const updateWordDoodle = useCallback((wordId, doodle, languageCode, slot = 1) => {
    if (!wordId) return;
    const valid =
      doodle &&
      ((Array.isArray(doodle.strokes) && doodle.strokes.length > 0) ||
        (Array.isArray(doodle.paths) && doodle.paths.length > 0))
        ? doodle
        : null;
    setUserWordAssociations((prev) => {
      const existing = prev[wordId] || {
        emoji: '',
        emoji2: '',
        highlightColor: '#ffffff',
        languageCodes: languageCode ? [languageCode] : [],
        masteredLanguages: [],
      };
      const isMastered = languageCode
        ? (existing.masteredLanguages || []).includes(languageCode)
        : false;
      const nextSrsMap = { ...(existing.srs || {}) };
      if (valid && !isMastered && languageCode && !nextSrsMap[languageCode]) {
        nextSrsMap[languageCode] = computeNextSrs(null, 'good');
      }
      const nextEntry = {
        ...existing,
        languageCodes: languageCode
          ? [...new Set([...(existing.languageCodes || []), languageCode])]
          : existing.languageCodes || [],
        masteredLanguages: existing.masteredLanguages || [],
        ...(Object.keys(nextSrsMap).length ? { srs: nextSrsMap } : {}),
      };
      if (slot === 2) {
        if (valid) {
          nextEntry.doodle2 = valid;
          nextEntry.emoji2 = '';
        } else {
          delete nextEntry.doodle2;
        }
      } else {
        if (valid) {
          nextEntry.doodle = valid;
          nextEntry.emoji = '';
        } else {
          delete nextEntry.doodle;
        }
      }
      const next = { ...prev, [wordId]: nextEntry };
      persistAssociations(next);
      return next;
    });
  }, []);

  const toggleMasteredWord = useCallback((wordId, languageCode, forceMastered) => {
    setUserWordAssociations((prev) => {
      const existing = prev[wordId] || {
        emoji: '',
        emoji2: '',
        highlightColor: '#ffffff',
        languageCodes: [languageCode],
        masteredLanguages: [],
      };
      const currentMastered = new Set(existing.masteredLanguages || []);
      const shouldAdd =
        typeof forceMastered === 'boolean'
          ? forceMastered
          : !currentMastered.has(languageCode);

      const nextSrsMap = { ...(existing.srs || {}) };
      if (shouldAdd) {
        currentMastered.add(languageCode);
        // Marking Mastered graduates the word OUT of the spaced-repetition review queue
        delete nextSrsMap[languageCode];
      } else {
        currentMastered.delete(languageCode);
        const hasMnemonic = Boolean(
          existing.emoji ||
            existing.emoji2 ||
            (existing.highlightColor && existing.highlightColor !== '#ffffff')
        );
        if (hasMnemonic && !nextSrsMap[languageCode]) {
          nextSrsMap[languageCode] = computeNextSrs(null, 'good');
        }
      }

      const next = {
        ...prev,
        [wordId]: {
          ...existing,
          languageCodes: [
            ...new Set([...(existing.languageCodes || []), languageCode]),
          ],
          masteredLanguages: [...currentMastered],
          srs: nextSrsMap,
        },
      };
      persistAssociations(next);
      return next;
    });
  }, []);

  /**
   * Spaced repetition rating for a word: 'again' | 'good' | 'easy'.
   * Advances or resets the review schedule without marking the word mastered;
   * users explicitly mark a word Mastered to graduate it out of the review queue.
   */
  const recordReviewResult = useCallback((wordId, languageCode, rating) => {
    if (!wordId || !languageCode) return;
    setUserWordAssociations((prev) => {
      const existing = prev[wordId] || {
        emoji: '',
        emoji2: '',
        highlightColor: '#ffffff',
        languageCodes: [languageCode],
        masteredLanguages: [],
      };
      // Already mastered words stay graduated out of the review queue
      if ((existing.masteredLanguages || []).includes(languageCode)) {
        return prev;
      }
      const prevSrs = existing.srs?.[languageCode] || null;

      const next = {
        ...prev,
        [wordId]: {
          ...existing,
          languageCodes: [
            ...new Set([...(existing.languageCodes || []), languageCode]),
          ],
          masteredLanguages: existing.masteredLanguages || [],
          srs: {
            ...(existing.srs || {}),
            [languageCode]: computeNextSrs(prevSrs, rating),
          },
        },
      };
      persistAssociations(next);
      return next;
    });
  }, []);

  const recordQuizResult = useCallback(
    (isCorrect, wordId, languageCode, skipSrsUpdate = false) => {
      setQuizStats((prev) => {
        const nextStreak = isCorrect ? prev.streak + 1 : 0;
        const next = {
          streak: nextStreak,
          bestStreak: Math.max(prev.bestStreak || 0, nextStreak),
          totalCorrect: (prev.totalCorrect || 0) + (isCorrect ? 1 : 0),
        };
        try {
          localStorage.setItem(QUIZ_STATS_KEY, JSON.stringify(next));
        } catch {
          // ignore storage error
        }
        return next;
      });

      if (!wordId || !languageCode || skipSrsUpdate) return;
      if (isCorrect) {
        // Only enroll words that don't have an SRS schedule yet (1d).
        // Already-scheduled words are NOT advanced by early quizzing; only reviewing
        // them once actually due (via SrsRatingBar -> recordReviewResult) advances the ladder.
        setUserWordAssociations((prev) => {
          const existing = prev[wordId] || {
            emoji: '',
            emoji2: '',
            highlightColor: '#ffffff',
            languageCodes: [languageCode],
            masteredLanguages: [],
          };
          if ((existing.masteredLanguages || []).includes(languageCode)) return prev;
          if (existing.srs?.[languageCode]) return prev;

          const next = {
            ...prev,
            [wordId]: {
              ...existing,
              languageCodes: [
                ...new Set([...(existing.languageCodes || []), languageCode]),
              ],
              masteredLanguages: existing.masteredLanguages || [],
              srs: {
                ...(existing.srs || {}),
                [languageCode]: computeNextSrs(null, 'good'),
              },
            },
          };
          persistAssociations(next);
          return next;
        });
      } else {
        // A miss only resets the schedule for words already in review
        setUserWordAssociations((prev) => {
          const existing = prev[wordId];
          if (!existing?.srs?.[languageCode]) return prev;
          const next = {
            ...prev,
            [wordId]: {
              ...existing,
              srs: {
                ...existing.srs,
                [languageCode]: computeNextSrs(existing.srs[languageCode], 'again'),
              },
            },
          };
          persistAssociations(next);
          return next;
        });
      }
    },
    []
  );

  /** Build a portable JSON snapshot of all local progress. */
  const exportProgressJson = useCallback(() => {
    let preferences = {};
    try {
      preferences = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    } catch {
      preferences = {};
    }
    return {
      app: 'word-wanderer',
      version: 1,
      exportedAt: new Date().toISOString(),
      userWordAssociations,
      quizStats,
      preferences,
    };
  }, [userWordAssociations, quizStats]);

  /**
   * Merge an exported JSON snapshot into local progress (never deletes local data).
   * Returns the number of words imported.
   */
  const importProgressJson = useCallback((payload) => {
    if (!payload || typeof payload !== 'object' || typeof payload.userWordAssociations !== 'object') {
      throw new Error('This file is not a Word Wanderer progress backup.');
    }
    const incoming = payload.userWordAssociations || {};
    const count = Object.keys(incoming).length;

    setUserWordAssociations((prev) => {
      const next = { ...prev };
      for (const [wordId, inc] of Object.entries(incoming)) {
        if (!inc || typeof inc !== 'object') continue;
        const cur = prev[wordId] || {};
        const mergedSrs = { ...(cur.srs || {}) };
        for (const [lang, s] of Object.entries(inc.srs || {})) {
          const mine = mergedSrs[lang];
          if (!mine || (s?.lastReviewedAt || 0) > (mine.lastReviewedAt || 0)) {
            mergedSrs[lang] = s;
          }
        }
        const incColor = inc.highlightColor && inc.highlightColor !== '#ffffff';
        const incEmoji = sanitizeSticker(inc.emoji);
        const curEmoji = sanitizeSticker(cur.emoji);
        const incEmoji2 = sanitizeSticker(inc.emoji2);
        const curEmoji2 = sanitizeSticker(cur.emoji2);
        const incNote = typeof inc.note === 'string' ? inc.note.trim().slice(0, 120) : '';
        const curNote = typeof cur.note === 'string' ? cur.note.trim().slice(0, 120) : '';
        const mergedDoodle =
          cur.doodle?.strokes?.length || cur.doodle?.paths?.length
            ? cur.doodle
            : inc.doodle?.strokes?.length || inc.doodle?.paths?.length
            ? inc.doodle
            : null;
        const mergedDoodle2 =
          cur.doodle2?.strokes?.length || cur.doodle2?.paths?.length
            ? cur.doodle2
            : inc.doodle2?.strokes?.length || inc.doodle2?.paths?.length
            ? inc.doodle2
            : null;
        next[wordId] = {
          ...cur,
          emoji: incEmoji || curEmoji || '',
          emoji2: incEmoji2 || curEmoji2 || '',
          highlightColor: incColor ? inc.highlightColor : cur.highlightColor || '#ffffff',
          ...(incNote || curNote ? { note: curNote || incNote } : {}),
          ...(mergedDoodle ? { doodle: mergedDoodle } : {}),
          ...(mergedDoodle2 ? { doodle2: mergedDoodle2 } : {}),
          languageCodes: [
            ...new Set([...(cur.languageCodes || []), ...(inc.languageCodes || [])]),
          ],
          masteredLanguages: [
            ...new Set([...(cur.masteredLanguages || []), ...(inc.masteredLanguages || [])]),
          ],
          srs: mergedSrs,
        };
      }
      persistAssociations(next);
      return next;
    });

    if (payload.quizStats && typeof payload.quizStats === 'object') {
      setQuizStats((prev) => {
        const next = {
          streak: prev.streak || 0,
          bestStreak: Math.max(prev.bestStreak || 0, payload.quizStats.bestStreak || 0),
          totalCorrect: Math.max(prev.totalCorrect || 0, payload.quizStats.totalCorrect || 0),
        };
        try {
          localStorage.setItem(QUIZ_STATS_KEY, JSON.stringify(next));
        } catch {
          // ignore storage error
        }
        return next;
      });
    }
    return count;
  }, []);

  const clearAllProgress = useCallback(() => {
    setUserWordAssociations({});
    setQuizStats({ streak: 0, bestStreak: 0, totalCorrect: 0 });
    try {
      localStorage.removeItem(ASSOCIATIONS_KEY);
      localStorage.removeItem(LEGACY_KEY);
      localStorage.removeItem(QUIZ_STATS_KEY);
    } catch {
      // ignore storage error
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        userWordAssociations,
        setUserWordAssociations,
        updateUserWordAssociation,
        updateWordNote,
        updateWordDoodle,
        toggleMasteredWord,
        quizStats,
        recordQuizResult,
        recordReviewResult,
        exportProgressJson,
        importProgressJson,
        clearAllProgress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
