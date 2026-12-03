import React, { createContext, useState, useContext, useCallback } from 'react';

const AuthContext = createContext();

const ASSOCIATIONS_KEY = 'wordWanderer_associations_v2';
const LEGACY_KEY = 'wordWanderer_associations';
const QUIZ_STATS_KEY = 'wordWanderer_quizStats_v1';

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
    (wordId, emoji, highlightColor, languageCode) => {
      setUserWordAssociations((prev) => {
        const existing = prev[wordId] || {};
        const next = {
          ...prev,
          [wordId]: {
            ...existing,
            emoji: emoji ?? existing.emoji ?? '',
            highlightColor: highlightColor ?? existing.highlightColor ?? '#ffffff',
            languageCodes: [
              ...new Set([...(existing.languageCodes || []), languageCode]),
            ],
            masteredLanguages: existing.masteredLanguages || [],
          },
        };
        persistAssociations(next);
        return next;
      });
    },
    []
  );

  const toggleMasteredWord = useCallback((wordId, languageCode, forceMastered) => {
    setUserWordAssociations((prev) => {
      const existing = prev[wordId] || {
        emoji: '',
        highlightColor: '#ffffff',
        languageCodes: [languageCode],
        masteredLanguages: [],
      };
      const currentMastered = new Set(existing.masteredLanguages || []);
      const shouldAdd =
        typeof forceMastered === 'boolean'
          ? forceMastered
          : !currentMastered.has(languageCode);

      if (shouldAdd) {
        currentMastered.add(languageCode);
      } else {
        currentMastered.delete(languageCode);
      }

      const next = {
        ...prev,
        [wordId]: {
          ...existing,
          languageCodes: [
            ...new Set([...(existing.languageCodes || []), languageCode]),
          ],
          masteredLanguages: [...currentMastered],
        },
      };
      persistAssociations(next);
      return next;
    });
  }, []);

  const recordQuizResult = useCallback(
    (isCorrect, wordId, languageCode) => {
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

      if (isCorrect && wordId && languageCode) {
        toggleMasteredWord(wordId, languageCode, true);
      }
    },
    [toggleMasteredWord]
  );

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
        toggleMasteredWord,
        quizStats,
        recordQuizResult,
        clearAllProgress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
