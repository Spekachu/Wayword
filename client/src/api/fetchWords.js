import coreWords from '../data/split/core.json';

export const ALL_LANGUAGES = ['en', 'de', 'fr', 'es', 'it', 'pt', 'ja'];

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
  { id: 'colors', icon: '🌈', group: 'leisure', accent: 'from-rose-400 via-amber-300 to-sky-400' },
];

// Dynamic per-language webpack chunks so initial load only downloads the active language pair
const LANG_LOADERS = {
  en: () => import(/* webpackChunkName: "lang-en" */ '../data/split/lang-en.json'),
  de: () => import(/* webpackChunkName: "lang-de" */ '../data/split/lang-de.json'),
  fr: () => import(/* webpackChunkName: "lang-fr" */ '../data/split/lang-fr.json'),
  es: () => import(/* webpackChunkName: "lang-es" */ '../data/split/lang-es.json'),
  it: () => import(/* webpackChunkName: "lang-it" */ '../data/split/lang-it.json'),
  pt: () => import(/* webpackChunkName: "lang-pt" */ '../data/split/lang-pt.json'),
  ja: () => import(/* webpackChunkName: "lang-ja" */ '../data/split/lang-ja.json'),
};

const langCache = {};
const langPromises = {};

// Normalize compact core.json records once into fast O(1) lookup structures
const normalizedCore = coreWords.map((w) => ({
  word_id: w.id,
  level: w.l,
  part_of_speech: w.p,
  frequency_score: w.f ?? 50,
  themes: w.th || [],
  cluster: w.c || '',
  related_ids: w.rel || [],
}));

const coreWordById = new Map();
for (const w of normalizedCore) {
  coreWordById.set(w.word_id, w);
}

export function getEffectiveTarget(sourceLanguage, targetLanguage) {
  if (sourceLanguage !== targetLanguage) return targetLanguage;
  return sourceLanguage === 'en' ? 'de' : 'en';
}

export async function ensureLanguageLoaded(langCode) {
  if (!langCode || !LANG_LOADERS[langCode]) return null;
  if (langCache[langCode]) return langCache[langCode];
  if (!langPromises[langCode]) {
    langPromises[langCode] = LANG_LOADERS[langCode]()
      .then((mod) => {
        const data = mod?.default || mod || {};
        langCache[langCode] = data;
        return data;
      })
      .catch((err) => {
        delete langPromises[langCode];
        throw err;
      });
  }
  return langPromises[langCode];
}

export async function ensureLanguagesLoaded(langCodes = []) {
  const unique = [...new Set(langCodes.filter((c) => c && LANG_LOADERS[c]))];
  await Promise.all(unique.map((c) => ensureLanguageLoaded(c)));
}

export async function ensureAllLanguagesLoaded() {
  await ensureLanguagesLoaded(ALL_LANGUAGES);
}

export function isLanguageLoaded(langCode) {
  return Boolean(langCache[langCode]);
}

export function areAllLanguagesLoaded() {
  return ALL_LANGUAGES.every((code) => Boolean(langCache[code]));
}

export function getTranslation(wordId, langCode) {
  const bucket = langCache[langCode];
  if (!bucket) return null;
  const raw = bucket[wordId];
  if (!raw?.t) return null;
  return {
    language_code: langCode,
    translation: raw.t,
    reading: raw.rd || null,
    romaji: raw.rm || null,
    literal_translation: raw.lit || null,
    example: raw.ex || null,
    gender: raw.g || null,
    translation_rank: raw.r || 1,
  };
}

/**
 * Build a map of translations across all currently loaded languages for a given word_id.
 * Call ensureAllLanguagesLoaded() first when opening the 7-language polyglot drawer.
 */
export function getAllLanguagesForWord(wordId) {
  const map = {};
  for (const code of ALL_LANGUAGES) {
    const tr = getTranslation(wordId, code);
    if (tr?.translation) {
      map[code] = {
        translation: tr.translation,
        reading: tr.reading,
        romaji: tr.romaji,
        literal_translation: tr.literal_translation,
        example: tr.example,
        gender: tr.gender,
      };
    }
  }
  return map;
}

function resolveRelatedSummary(relatedIds, sourceLanguage, targetLanguage) {
  if (!relatedIds?.length) return [];
  const resolved = [];
  for (const rid of relatedIds) {
    const rw = coreWordById.get(rid);
    if (!rw) continue;
    const src = getTranslation(rid, sourceLanguage);
    const tgt = getTranslation(rid, targetLanguage);
    if (!src?.translation || !tgt?.translation) continue;
    resolved.push({
      id: rw.word_id,
      level: rw.level,
      partOfSpeech: rw.part_of_speech,
      themes: rw.themes,
      cluster: rw.cluster,
      sourceText: src.translation,
      targetText: tgt.translation,
    });
  }
  return resolved;
}

function formatWordGroup(group, sourceLanguage, targetLanguage) {
  const highestRankedWord = group.reduce((highest, current) => {
    const currentTarget = getTranslation(current.word_id, targetLanguage);
    const highestTarget = getTranslation(highest.word_id, targetLanguage);
    return (currentTarget?.translation_rank || 1) < (highestTarget?.translation_rank || 1)
      ? current
      : highest;
  });

  const sourceTranslation = getTranslation(highestRankedWord.word_id, sourceLanguage);
  const targetTranslation = getTranslation(highestRankedWord.word_id, targetLanguage);

  const alternateTranslations = group
    .filter((word) => word !== highestRankedWord)
    .map((word) => {
      const altSource = getTranslation(word.word_id, sourceLanguage);
      return {
        translation: altSource?.translation,
        literal_translation: altSource?.literal_translation,
        translation_rank: altSource?.translation_rank,
      };
    })
    .filter((alt) => alt.translation);

  const relatedIds = highestRankedWord.related_ids || [];

  return {
    id: highestRankedWord.word_id,
    partOfSpeech: highestRankedWord.part_of_speech,
    level: highestRankedWord.level,
    frequencyScore: highestRankedWord.frequency_score || 50,
    themes: highestRankedWord.themes,
    cluster: highestRankedWord.cluster,
    relatedIds,
    relatedWords: resolveRelatedSummary(relatedIds, sourceLanguage, targetLanguage),
    allLanguages: getAllLanguagesForWord(highestRankedWord.word_id),
    translations: {
      source: {
        languageCode: sourceLanguage,
        translation: sourceTranslation?.translation || '',
        reading: sourceTranslation?.reading || null,
        romaji: sourceTranslation?.romaji || null,
        literal_translation: sourceTranslation?.literal_translation || null,
        example: sourceTranslation?.example || null,
        gender: sourceTranslation?.gender || null,
        translationRank: sourceTranslation?.translation_rank || 1,
        alternateTranslations,
      },
      target: {
        languageCode: targetLanguage,
        translation: targetTranslation?.translation || '',
        reading: targetTranslation?.reading || null,
        romaji: targetTranslation?.romaji || null,
        literal_translation: targetTranslation?.literal_translation || null,
        example: targetTranslation?.example || null,
        gender: targetTranslation?.gender || null,
        translationRank: targetTranslation?.translation_rank || 1,
      },
    },
  };
}

const CEFR_RANK = { a1: 0, a2: 1, b1: 2, b2: 3, c1: 4, c2: 5 };

const THEME_CORE_CLUSTERS = {
  home: new Set(['rooms', 'furniture', 'housing', 'appliances', 'chores', 'structure']),
  kitchen: new Set(['cookware', 'cooking', 'ingredients', 'meals', 'produce', 'tableware']),
  dining: new Set(['meals', 'drinks', 'tableware', 'taste', 'cooking']),
  shopping: new Set(['deals', 'stores', 'payment', 'money']),
  clothing: new Set(['clothes']),
  family: new Set(['kin', 'relatives', 'events', 'care', 'people']),
  health: new Set(['health', 'body']),
  feelings: new Set(['emotions', 'states', 'social']),
  ideas: new Set(['thinking', 'debate']),
  office: new Set(['workplace', 'career', 'work', 'tasks', 'strategy']),
  tech: new Set(['hardware', 'software', 'web', 'files', 'data', 'security', 'ai']),
  nature: new Set(['plants', 'land', 'water', 'sky', 'ecology', 'animals']),
  weather: new Set(['weather', 'sky', 'seasons']),
  animals: new Set(['animals', 'livestock']),
  farming: new Set(['farm', 'crops', 'livestock', 'plants']),
  gardening: new Set(['plants', 'tools', 'produce']),
  travel: new Set(['transit', 'navigation', 'stay', 'luggage', 'documents']),
  city: new Set(['city', 'navigation', 'stores', 'transit']),
  sports: new Set(['outdoors']),
  arts: new Set(['arts', 'social']),
  colors: new Set(['colors']),
};

function getThemeLeadScore(word, selectedTheme) {
  const cefrRank = CEFR_RANK[word.level] ?? 2;
  const themes = word.themes || [];
  const coreClusters = THEME_CORE_CLUSTERS[selectedTheme];

  let score = 0;
  // Gentle CEFR progression: trail starts simple & focused (A1/A2) and grows harder/more abstract
  score -= cefrRank * 26;

  // Classic domain focus: words dedicated to or primarily in this theme lead the trail
  if (themes.length === 1) {
    score += 24;
  } else if (themes.length === 2) {
    score += 10;
  }
  if (themes[0] === selectedTheme) {
    score += 12;
  }
  if (coreClusters && word.cluster && coreClusters.has(word.cluster)) {
    score += 18;
  }

  // Concrete nouns & verbs open the trail ahead of idioms/phrases
  if (word.partOfSpeech === 'noun' || word.partOfSpeech === 'verb') {
    score += 6;
  } else if (word.partOfSpeech === 'phrase') {
    score -= 10;
  }

  score += (word.frequencyScore || 50) * 0.45;
  return score;
}

/**
 * Greedy semantic nearest-neighbor chain so adjacent words along a Constellation Trail
 * share semantic clusters and themes while gently progressing by CEFR level when enabled.
 */
export function orderBySemanticChain(words, { activeTheme = null, gentleCefr = false } = {}) {
  if (!words || words.length <= 2) return words || [];
  const remaining = [...words];
  const ordered = [remaining.shift()];

  while (remaining.length > 0) {
    const curr = ordered[ordered.length - 1];
    const currThemes = new Set(curr.themes || []);

    let minRemainingCefr = 0;
    if (gentleCefr) {
      minRemainingCefr = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const r = CEFR_RANK[remaining[i].level] ?? 2;
        if (r < minRemainingCefr) minRemainingCefr = r;
      }
    }

    let bestIdx = 0;
    let bestScore = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i];
      let score = 0;
      if (curr.cluster && curr.cluster === cand.cluster) {
        score += gentleCefr ? 40 : 55;
      }
      if (cand.themes?.length) {
        let sharedCount = 0;
        for (const th of cand.themes) {
          if (activeTheme && th === activeTheme) continue;
          if (currThemes.has(th)) sharedCount += 1;
        }
        score += gentleCefr ? Math.min(20, sharedCount * 10) : sharedCount * 18;
      }
      if (cand.level === curr.level) score += 8;

      if (gentleCefr) {
        const candCefr = CEFR_RANK[cand.level] ?? 2;
        const cefrJump = Math.max(0, candCefr - minRemainingCefr);
        score -= cefrJump * 32;
        // Gently preserve the primary domain-first ranking order
        score -= i * 0.35;
      }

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
  if (!langCache[sourceLanguage] || !langCache[effectiveTarget]) {
    return [];
  }

  const markedSet = browseMode === 'marked' ? new Set(markedIds || []) : null;

  const filtered = normalizedCore.filter((word) => {
    if (markedSet) {
      if (!markedSet.has(word.word_id)) return false;
    } else if (browseMode === 'theme') {
      if (!word.themes.includes(selectedTheme)) return false;
      if (!matchesTier(word.level, themeTier)) return false;
    } else {
      if (word.level !== cefrLevel || word.part_of_speech !== partOfSpeech) {
        return false;
      }
    }

    return Boolean(
      getTranslation(word.word_id, sourceLanguage) &&
        getTranslation(word.word_id, effectiveTarget)
    );
  });

  const grouped = filtered.reduce((acc, word) => {
    const targetObj = getTranslation(word.word_id, effectiveTarget);
    if (targetObj?.translation) {
      const key = `${word.part_of_speech}:${targetObj.translation.toLowerCase()}`;
      if (!acc[key]) acc[key] = [];
      acc[key].push(word);
    }
    return acc;
  }, {});

  const formatted = Object.values(grouped).map((group) =>
    formatWordGroup(group, sourceLanguage, effectiveTarget)
  );

  if (browseMode === 'theme') {
    return formatted.sort((a, b) => {
      const diff = getThemeLeadScore(b, selectedTheme) - getThemeLeadScore(a, selectedTheme);
      return diff !== 0 ? diff : b.frequencyScore - a.frequencyScore;
    });
  }

  return formatted.sort((a, b) => b.frequencyScore - a.frequencyScore);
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
  const effectiveTarget = getEffectiveTarget(sourceLanguage, targetLanguage);
  await ensureLanguagesLoaded([sourceLanguage, effectiveTarget]);

  const full = getFormattedConstellationWords(
    sourceLanguage,
    effectiveTarget,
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

  // Order by semantic relatedness in both Path and Bird's-Eye Island layouts,
  // with gentle CEFR progression & domain focus for Theme constellations
  return orderBySemanticChain(sliced, {
    activeTheme: browseMode === 'theme' ? selectedTheme : null,
    gentleCefr: browseMode === 'theme',
  });
};

const POS_CYCLE = ['verb', 'noun', 'adjective', 'phrase', 'connector'];
const LEVEL_CYCLE = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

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
        sourceLanguage,
        targetLanguage,
        cefrLevel,
        partOfSpeech,
        'theme',
        nextTheme,
        themeTier,
        null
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
      sourceLanguage,
      targetLanguage,
      LEVEL_CYCLE[lIdx],
      POS_CYCLE[pIdx],
      'grammar',
      selectedTheme,
      themeTier,
      null
    );
    if (list.length) {
      return { id: list[0].id, level: LEVEL_CYCLE[lIdx], partOfSpeech: POS_CYCLE[pIdx] };
    }
  }
  return null;
};

export const getWordById = (wordId, sourceLanguage = 'en', targetLanguage = 'de') => {
  const raw = coreWordById.get(wordId);
  if (!raw) return null;
  const effectiveTarget = getEffectiveTarget(sourceLanguage, targetLanguage);
  if (!langCache[sourceLanguage] || !langCache[effectiveTarget]) return null;
  return formatWordGroup([raw], sourceLanguage, effectiveTarget);
};

export const searchAllWords = (
  query,
  sourceLanguage = 'en',
  targetLanguage = 'de',
  limit = 12
) => {
  const trimmed = (query || '').trim().toLowerCase();
  if (!trimmed) return [];

  const effectiveTarget = getEffectiveTarget(sourceLanguage, targetLanguage);
  if (!langCache[sourceLanguage] || !langCache[effectiveTarget]) return [];

  const matches = [];
  for (const word of normalizedCore) {
    const src = getTranslation(word.word_id, sourceLanguage);
    const tgt = getTranslation(word.word_id, effectiveTarget);
    if (!src?.translation || !tgt?.translation) continue;

    const srcMatch =
      src.translation.toLowerCase().includes(trimmed) ||
      src.reading?.toLowerCase().includes(trimmed) ||
      src.romaji?.toLowerCase().includes(trimmed);
    const tgtMatch =
      tgt.translation.toLowerCase().includes(trimmed) ||
      tgt.reading?.toLowerCase().includes(trimmed) ||
      tgt.romaji?.toLowerCase().includes(trimmed);
    const litMatch =
      tgt.literal_translation?.toLowerCase().includes(trimmed) ||
      src.literal_translation?.toLowerCase().includes(trimmed);

    if (srcMatch || tgtMatch || litMatch) {
      matches.push({
        id: word.word_id,
        level: word.level,
        partOfSpeech: word.part_of_speech,
        themes: word.themes,
        sourceText: src.translation,
        targetText: tgt.translation,
        targetReading: tgt.reading || null,
        targetRomaji: tgt.romaji || null,
        literalText: tgt.literal_translation || src.literal_translation || null,
        exactBoost:
          tgt.translation.toLowerCase().startsWith(trimmed) ||
          tgt.reading?.toLowerCase().startsWith(trimmed) ||
          tgt.romaji?.toLowerCase().startsWith(trimmed) ||
          src.translation.toLowerCase().startsWith(trimmed)
            ? 1
            : 0,
      });
    }
  }

  return matches.sort((a, b) => b.exactBoost - a.exactBoost).slice(0, limit);
};

export const getDatasetStats = () => {
  const bucketCounts = {};
  const bucketIds = {};
  const themeCounts = {};
  const themeIds = {};

  for (const w of normalizedCore) {
    const key = `${w.level}-${w.part_of_speech}`;
    bucketCounts[key] = (bucketCounts[key] || 0) + 1;
    if (!bucketIds[key]) bucketIds[key] = [];
    bucketIds[key].push(w.word_id);

    for (const th of w.themes) {
      themeCounts[th] = (themeCounts[th] || 0) + 1;
      if (!themeIds[th]) themeIds[th] = [];
      themeIds[th].push(w.word_id);
    }
  }

  return {
    totalWords: normalizedCore.length,
    allWords: normalizedCore,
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
 * in the active source -> target language pair.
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
    const raw = coreWordById.get(Number(id)) || coreWordById.get(id);
    if (!raw) continue;
    const src = getTranslation(raw.word_id, sourceLanguage);
    const tgt = getTranslation(raw.word_id, effectiveTarget);
    if (!src?.translation || !tgt?.translation) continue;
    const tags = [
      'wayword',
      `${sourceLanguage}-${effectiveTarget}`,
      raw.level,
      raw.part_of_speech,
      ...raw.themes,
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

/**
 * Return lightweight word records for Sentence Stream building pools across
 * the active source -> target language pair (plus English anchor gloss for
 * semantic role filtering like transitive verbs & place nouns).
 */
export const getAllWordsForStream = (sourceLanguage = 'en', targetLanguage = 'de') => {
  const effectiveTarget = getEffectiveTarget(sourceLanguage, targetLanguage);
  const out = [];
  for (const raw of normalizedCore) {
    const src = getTranslation(raw.word_id, sourceLanguage);
    const tgt = getTranslation(raw.word_id, effectiveTarget);
    const en = getTranslation(raw.word_id, 'en');
    if (!tgt?.translation) continue;
    out.push({
      id: raw.word_id,
      level: raw.level,
      pos: raw.part_of_speech,
      themes: raw.themes || [],
      cluster: raw.cluster || '',
      targetText: tgt.translation,
      targetReading: tgt.reading || '',
      targetGender: tgt.gender || null,
      sourceText: src?.translation || en?.translation || '',
      enText: en?.translation || '',
    });
  }
  return out;
};

