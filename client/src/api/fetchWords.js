import allWords from '../data/words.json';

function formatWordGroup(group, sourceLanguage, targetLanguage) {
  const highestRankedWord = group.reduce((highest, current) => {
    const currentTarget = current.words_translations.find(
      (t) => t.language_code === targetLanguage
    );
    const highestTarget = highest.words_translations.find(
      (t) => t.language_code === targetLanguage
    );
    return (currentTarget?.translation_rank || 1) < (highestTarget?.translation_rank || 1)
      ? current
      : highest;
  });

  const sourceTranslation = highestRankedWord.words_translations.find(
    (t) => t.language_code === sourceLanguage
  );
  const targetTranslation = highestRankedWord.words_translations.find(
    (t) => t.language_code === targetLanguage
  );

  const alternateTranslations = group
    .filter((word) => word !== highestRankedWord)
    .map((word) => {
      const altSource = word.words_translations.find(
        (t) => t.language_code === sourceLanguage
      );
      return {
        translation: altSource?.translation,
        literal_translation: altSource?.literal_translation,
        translation_rank: altSource?.translation_rank,
      };
    })
    .filter((alt) => alt.translation);

  const allLanguageMap = {};
  highestRankedWord.words_translations.forEach((t) => {
    if (t.translation) {
      allLanguageMap[t.language_code] = {
        translation: t.translation,
        literal_translation: t.literal_translation,
      };
    }
  });

  return {
    id: highestRankedWord.word_id,
    partOfSpeech: highestRankedWord.part_of_speech,
    level: highestRankedWord.level,
    frequencyScore: highestRankedWord.frequency_score || 50,
    allLanguages: allLanguageMap,
    translations: {
      source: {
        languageCode: sourceLanguage,
        translation: sourceTranslation?.translation || '',
        literal_translation: sourceTranslation?.literal_translation || null,
        translationRank: sourceTranslation?.translation_rank || 1,
        alternateTranslations,
      },
      target: {
        languageCode: targetLanguage,
        translation: targetTranslation?.translation || '',
        literal_translation: targetTranslation?.literal_translation || null,
        translationRank: targetTranslation?.translation_rank || 1,
      },
    },
  };
}

export const fetchWords = async (
  sourceLanguage = 'en',
  targetLanguage = 'de',
  cefrLevel = 'a1',
  partOfSpeech = 'verb'
) => {
  const effectiveTarget =
    sourceLanguage === targetLanguage
      ? sourceLanguage === 'en'
        ? 'de'
        : 'en'
      : targetLanguage;

  const filtered = allWords.filter((word) => {
    if (word.level !== cefrLevel || word.part_of_speech !== partOfSpeech) {
      return false;
    }
    const hasSource = word.words_translations.some(
      (t) => t.language_code === sourceLanguage && t.translation
    );
    const hasTarget = word.words_translations.some(
      (t) => t.language_code === effectiveTarget && t.translation
    );
    return hasSource && hasTarget;
  });

  const grouped = filtered.reduce((acc, word) => {
    const targetObj = word.words_translations.find(
      (t) => t.language_code === effectiveTarget
    );
    if (targetObj?.translation) {
      const key = targetObj.translation.toLowerCase();
      if (!acc[key]) acc[key] = [];
      acc[key].push(word);
    }
    return acc;
  }, {});

  return Object.values(grouped)
    .map((group) => formatWordGroup(group, sourceLanguage, effectiveTarget))
    .sort((a, b) => b.frequencyScore - a.frequencyScore);
};

export const searchAllWords = (query, sourceLanguage = 'en', targetLanguage = 'de', limit = 12) => {
  const trimmed = (query || '').trim().toLowerCase();
  if (!trimmed) return [];

  const effectiveTarget =
    sourceLanguage === targetLanguage
      ? sourceLanguage === 'en'
        ? 'de'
        : 'en'
      : targetLanguage;

  const matches = [];
  for (const word of allWords) {
    const src = word.words_translations.find((t) => t.language_code === sourceLanguage);
    const tgt = word.words_translations.find((t) => t.language_code === effectiveTarget);
    if (!src?.translation || !tgt?.translation) continue;

    const srcMatch = src.translation.toLowerCase().includes(trimmed);
    const tgtMatch = tgt.translation.toLowerCase().includes(trimmed);
    const litMatch =
      tgt.literal_translation?.toLowerCase().includes(trimmed) ||
      src.literal_translation?.toLowerCase().includes(trimmed);

    if (srcMatch || tgtMatch || litMatch) {
      matches.push({
        id: word.word_id,
        level: word.level,
        partOfSpeech: word.part_of_speech,
        sourceText: src.translation,
        targetText: tgt.translation,
        literalText: tgt.literal_translation || src.literal_translation || null,
        exactBoost:
          tgt.translation.toLowerCase().startsWith(trimmed) ||
          src.translation.toLowerCase().startsWith(trimmed)
            ? 1
            : 0,
      });
    }
  }

  return matches
    .sort((a, b) => b.exactBoost - a.exactBoost)
    .slice(0, limit);
};

export const getDatasetStats = () => {
  const bucketCounts = {};
  const bucketIds = {};
  for (const w of allWords) {
    const key = `${w.level}-${w.part_of_speech}`;
    bucketCounts[key] = (bucketCounts[key] || 0) + 1;
    if (!bucketIds[key]) bucketIds[key] = [];
    bucketIds[key].push(w.word_id);
  }
  return {
    totalWords: allWords.length,
    allWords,
    bucketCounts,
    bucketIds,
  };
};