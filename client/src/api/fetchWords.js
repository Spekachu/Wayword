import allWords from '../data/words.json';

export const THEME_GROUPS = [
  { id: 'everyday', label: 'Everyday Life' },
  { id: 'people', label: 'People & Work' },
  { id: 'nature', label: 'Nature & Outdoors' },
  { id: 'leisure', label: 'Places & Leisure' },
];

export const THEMES = [
  { id: 'home', icon: '🏠', group: 'everyday', accent: 'from-rose-400 to-pink-500' },
  { id: 'kitchen', icon: '🍳', group: 'everyday', accent: 'from-amber-400 to-orange-500' },
  { id: 'dining', icon: '☕', group: 'everyday', accent: 'from-orange-400 to-amber-500' },
  { id: 'shopping', icon: '🛍️', group: 'everyday', accent: 'from-emerald-400 to-teal-500' },
  { id: 'clothing', icon: '👕', group: 'everyday', accent: 'from-pink-400 to-fuchsia-500' },
  { id: 'family', icon: '👨‍👩‍👦', group: 'people', accent: 'from-pink-400 to-rose-500' },
  { id: 'health', icon: '🩺', group: 'people', accent: 'from-rose-400 to-red-500' },
  { id: 'feelings', icon: '💬', group: 'people', accent: 'from-fuchsia-400 to-purple-500' },
  { id: 'ideas', icon: '🧠', group: 'people', accent: 'from-violet-400 to-amber-400' },
  { id: 'office', icon: '💼', group: 'people', accent: 'from-indigo-400 to-violet-500' },
  { id: 'tech', icon: '💻', group: 'people', accent: 'from-cyan-400 to-blue-500' },
  { id: 'nature', icon: '🌲', group: 'nature', accent: 'from-lime-400 to-emerald-500' },
  { id: 'weather', icon: '⛅', group: 'nature', accent: 'from-sky-400 to-cyan-500' },
  { id: 'animals', icon: '🐾', group: 'nature', accent: 'from-amber-400 to-yellow-500' },
  { id: 'farming', icon: '🌾', group: 'nature', accent: 'from-amber-400 to-lime-500' },
  { id: 'gardening', icon: '🌱', group: 'nature', accent: 'from-emerald-400 to-green-500' },
  { id: 'travel', icon: '✈️', group: 'leisure', accent: 'from-sky-400 to-indigo-500' },
  { id: 'city', icon: '🏙️', group: 'leisure', accent: 'from-slate-300 to-sky-400' },
  { id: 'sports', icon: '🏃', group: 'leisure', accent: 'from-lime-400 to-teal-500' },
  { id: 'arts', icon: '🎨', group: 'leisure', accent: 'from-purple-400 to-pink-500' },
];

// Fast O(1) lookup index by word_id
const rawWordById = new Map();
for (const w of allWords) {
  rawWordById.set(w.word_id, w);
}

function getEffectiveTarget(sourceLanguage, targetLanguage) {
  if (sourceLanguage !== targetLanguage) return targetLanguage;
  return sourceLanguage === 'en' ? 'de' : 'en';
}

function resolveRelatedSummary(relatedIds, sourceLanguage, targetLanguage) {
  if (!relatedIds?.length) return [];
  const resolved = [];
  for (const rid of relatedIds) {
    const rw = rawWordById.get(rid);
    if (!rw) continue;
    const src = rw.words_translations.find((t) => t.language_code === sourceLanguage);
    const tgt = rw.words_translations.find((t) => t.language_code === targetLanguage);
    if (!src?.translation || !tgt?.translation) continue;
    resolved.push({
      id: rw.word_id,
      level: rw.level,
      partOfSpeech: rw.part_of_speech,
      themes: rw.themes || [],
      cluster: rw.cluster || '',
      sourceText: src.translation,
      targetText: tgt.translation,
    });
  }
  return resolved;
}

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
        example: t.example || null,
        gender: t.gender || null,
      };
    }
  });

  const relatedIds = highestRankedWord.related_ids || [];

  return {
    id: highestRankedWord.word_id,
    partOfSpeech: highestRankedWord.part_of_speech,
    level: highestRankedWord.level,
    frequencyScore: highestRankedWord.frequency_score || 50,
    themes: highestRankedWord.themes || [],
    cluster: highestRankedWord.cluster || '',
    relatedIds,
    relatedWords: resolveRelatedSummary(relatedIds, sourceLanguage, targetLanguage),
    allLanguages: allLanguageMap,
    translations: {
      source: {
        languageCode: sourceLanguage,
        translation: sourceTranslation?.translation || '',
        literal_translation: sourceTranslation?.literal_translation || null,
        example: sourceTranslation?.example || null,
        gender: sourceTranslation?.gender || null,
        translationRank: sourceTranslation?.translation_rank || 1,
        alternateTranslations,
      },
      target: {
        languageCode: targetLanguage,
        translation: targetTranslation?.translation || '',
        literal_translation: targetTranslation?.literal_translation || null,
        example: targetTranslation?.example || null,
        gender: targetTranslation?.gender || null,
        translationRank: targetTranslation?.translation_rank || 1,
      },
    },
  };
}

/**
 * Greedy semantic nearest-neighbor chain so adjacent words along a Constellation Trail
 * share semantic clusters and themes.
 */
export function orderBySemanticChain(words) {
  if (!words || words.length <= 2) return words || [];
  const remaining = [...words];
  const ordered = [remaining.shift()];

  while (remaining.length > 0) {
    const curr = ordered[ordered.length - 1];
    const currThemes = new Set(curr.themes || []);

    let bestIdx = 0;
    let bestScore = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i];
      let score = 0;
      if (curr.cluster && curr.cluster === cand.cluster) {
        score += 55;
      }
      if (cand.themes?.length) {
        for (const th of cand.themes) {
          if (currThemes.has(th)) score += 18;
        }
      }
      if (cand.level === curr.level) score += 8;
      score += (cand.frequencyScore || 50) * 0.08;

      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    ordered.push(remaining.splice(bestIdx, 1)[0]);
  }

  return ordered;
}

function matchesTier(level, themeTier) {
  if (!themeTier || themeTier === 'all') return true;
  if (themeTier === 'starter') return level === 'a1' || level === 'a2';
  if (themeTier === 'mid') return level === 'b1' || level === 'b2';
  if (themeTier === 'advanced') return level === 'c1' || level === 'c2';
  return true;
}

export const PAGE_SIZE = 120;

function getFormattedConstellationWords(
  sourceLanguage = 'en',
  targetLanguage = 'de',
  cefrLevel = 'a1',
  partOfSpeech = 'verb',
  browseMode = 'grammar',
  selectedTheme = 'kitchen',
  themeTier = 'all',
  markedIds = null
) {
  const effectiveTarget = getEffectiveTarget(sourceLanguage, targetLanguage);
  const markedSet = browseMode === 'marked' ? new Set(markedIds || []) : null;

  const filtered = allWords.filter((word) => {
    if (markedSet) {
      if (!markedSet.has(word.word_id)) return false;
    } else if (browseMode === 'theme') {
      if (!word.themes?.includes(selectedTheme)) return false;
      if (!matchesTier(word.level, themeTier)) return false;
    } else {
      if (word.level !== cefrLevel || word.part_of_speech !== partOfSpeech) {
        return false;
      }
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
      const key = `${word.part_of_speech}:${targetObj.translation.toLowerCase()}`;
      if (!acc[key]) acc[key] = [];
      acc[key].push(word);
    }
    return acc;
  }, {});

  return Object.values(grouped)
    .map((group) => formatWordGroup(group, sourceLanguage, effectiveTarget))
    .sort((a, b) => b.frequencyScore - a.frequencyScore);
}

export const getConstellationPageInfo = (
  sourceLanguage = 'en',
  targetLanguage = 'de',
  cefrLevel = 'a1',
  partOfSpeech = 'verb',
  browseMode = 'grammar',
  selectedTheme = 'kitchen',
  themeTier = 'all',
  markedIds = null,
  focusWordId = null
) => {
  const full = getFormattedConstellationWords(
    sourceLanguage,
    targetLanguage,
    cefrLevel,
    partOfSpeech,
    browseMode,
    selectedTheme,
    themeTier,
    markedIds
  );
  const totalInBucket = full.length;
  const totalPages = Math.max(1, Math.ceil(totalInBucket / PAGE_SIZE));
  let pageOfFocusWord = null;
  if (focusWordId != null) {
    const idx = full.findIndex((w) => w.id === focusWordId);
    if (idx !== -1) {
      pageOfFocusWord = Math.floor(idx / PAGE_SIZE) + 1;
    }
  }
  return {
    totalInBucket,
    totalPages,
    pageOfFocusWord,
    bucketWordIds: full.map((w) => w.id),
  };
};

export const fetchWords = async (
  sourceLanguage = 'en',
  targetLanguage = 'de',
  cefrLevel = 'a1',
  partOfSpeech = 'verb',
  browseMode = 'grammar',
  selectedTheme = 'kitchen',
  themeTier = 'all',
  layoutMode = 'island',
  markedIds = null,
  page = 1
) => {
  const full = getFormattedConstellationWords(
    sourceLanguage,
    targetLanguage,
    cefrLevel,
    partOfSpeech,
    browseMode,
    selectedTheme,
    themeTier,
    markedIds
  );

  // Keep any single constellation canvas crisp & 60 FPS (~120 pills max per page)
  const safePage = Math.max(1, page || 1);
  const start = (safePage - 1) * PAGE_SIZE;
  const sliced = full.slice(start, start + PAGE_SIZE);

  // Order by semantic relatedness in both Path and Bird's-Eye Island layouts
  return orderBySemanticChain(sliced);
};

const POS_CYCLE = ['verb', 'noun', 'adjective', 'phrase'];
const LEVEL_CYCLE = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

/**
 * Quiz Mode: when the learner finishes the list they're viewing, find where to continue.
 * Returns the first word of the next page, or of the next constellation
 * (next part of speech / level, or next theme), along with the filters to apply.
 */
export const getNextConstellationStart = (
  sourceLanguage,
  targetLanguage,
  cefrLevel,
  partOfSpeech,
  browseMode,
  selectedTheme,
  themeTier,
  markedIds,
  currentWordId
) => {
  const full = getFormattedConstellationWords(
    sourceLanguage,
    targetLanguage,
    cefrLevel,
    partOfSpeech,
    browseMode,
    selectedTheme,
    themeTier,
    markedIds
  );
  const idx = full.findIndex((w) => w.id === currentWordId);
  if (idx !== -1) {
    const nextPageStart = (Math.floor(idx / PAGE_SIZE) + 1) * PAGE_SIZE;
    if (nextPageStart < full.length) {
      return { id: full[nextPageStart].id };
    }
  }

  if (browseMode === 'marked') {
    return full[0] ? { id: full[0].id } : null;
  }

  if (browseMode === 'theme') {
    const tIdx = THEMES.findIndex((th) => th.id === selectedTheme);
    for (let step = 1; step <= THEMES.length; step++) {
      const nextTheme = THEMES[(tIdx + step) % THEMES.length].id;
      const list = getFormattedConstellationWords(
        sourceLanguage, targetLanguage, cefrLevel, partOfSpeech, 'theme', nextTheme, themeTier, null
      );
      if (list.length) return { id: list[0].id, theme: nextTheme };
    }
    return null;
  }

  let pIdx = POS_CYCLE.indexOf(partOfSpeech);
  let lIdx = LEVEL_CYCLE.indexOf(cefrLevel);
  for (let step = 0; step < POS_CYCLE.length * LEVEL_CYCLE.length; step++) {
    pIdx += 1;
    if (pIdx >= POS_CYCLE.length) {
      pIdx = 0;
      lIdx = (lIdx + 1) % LEVEL_CYCLE.length;
    }
    const list = getFormattedConstellationWords(
      sourceLanguage, targetLanguage, LEVEL_CYCLE[lIdx], POS_CYCLE[pIdx], 'grammar', selectedTheme, themeTier, null
    );
    if (list.length) {
      return { id: list[0].id, level: LEVEL_CYCLE[lIdx], partOfSpeech: POS_CYCLE[pIdx] };
    }
  }
  return null;
};

export const getWordById = (wordId, sourceLanguage = 'en', targetLanguage = 'de') => {
  const raw = rawWordById.get(wordId);
  if (!raw) return null;
  const effectiveTarget = getEffectiveTarget(sourceLanguage, targetLanguage);
  return formatWordGroup([raw], sourceLanguage, effectiveTarget);
};

export const searchAllWords = (query, sourceLanguage = 'en', targetLanguage = 'de', limit = 12) => {
  const trimmed = (query || '').trim().toLowerCase();
  if (!trimmed) return [];

  const effectiveTarget = getEffectiveTarget(sourceLanguage, targetLanguage);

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
        themes: word.themes || [],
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
  const themeCounts = {};
  const themeIds = {};

  for (const w of allWords) {
    const key = `${w.level}-${w.part_of_speech}`;
    bucketCounts[key] = (bucketCounts[key] || 0) + 1;
    if (!bucketIds[key]) bucketIds[key] = [];
    bucketIds[key].push(w.word_id);

    for (const th of w.themes || []) {
      themeCounts[th] = (themeCounts[th] || 0) + 1;
      if (!themeIds[th]) themeIds[th] = [];
      themeIds[th].push(w.word_id);
    }
  }

  return {
    totalWords: allWords.length,
    allWords,
    bucketCounts,
    bucketIds,
    themeCounts,
    themeIds,
  };
};
const csvCell = (value) => {
  const str = value == null ? '' : String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
};

/**
 * Build an Anki-ready UTF-8 CSV (Anki 2.1.55+ header directives) for the given word ids
 * in the active source → target language pair.
 */
export const buildAnkiCsv = (wordIds, sourceLanguage = 'en', targetLanguage = 'de') => {
  const effectiveTarget = getEffectiveTarget(sourceLanguage, targetLanguage);
  const lines = [
    '#separator:comma',
    '#html:false',
    '#columns:Front,Back,Literal,Example,Example Translation,Tags',
    '#tags column:6',
  ];
  let count = 0;
  for (const id of wordIds) {
    const raw = rawWordById.get(Number(id)) || rawWordById.get(id);
    if (!raw) continue;
    const src = raw.words_translations.find((t) => t.language_code === sourceLanguage);
    const tgt = raw.words_translations.find((t) => t.language_code === effectiveTarget);
    if (!src?.translation || !tgt?.translation) continue;
    const tags = [
      'word-wanderer',
      `${sourceLanguage}-${effectiveTarget}`,
      raw.level,
      raw.part_of_speech,
      ...(raw.themes || []),
    ].join(' ');
    lines.push(
      [
        tgt.translation,
        src.translation,
        tgt.literal_translation || src.literal_translation || '',
        tgt.example || '',
        src.example || '',
        tags,
      ]
        .map(csvCell)
        .join(',')
    );
    count += 1;
  }
  return { csv: '\uFEFF' + lines.join('\n') + '\n', count };
};
