// Pure helpers for Practice / Quiz Mode across all 5 recall types + Smart adaptive progression.

export const QUIZ_TYPES = [
  { id: 'smart', icon: '✨' },
  { id: 'flashcard', icon: '🃏' },
  { id: 'choice', icon: '🎯' },
  { id: 'typing', icon: '⌨️' },
  { id: 'cloze', icon: '📝' },
  { id: 'listening', icon: '🎧' },
];

const ARTICLE_PREFIXES = {
  en: /^(the|an?|to)\s+/i,
  de: /^(der|die|das|ein|eine|einen|einem|einer)\s+/i,
  fr: /^(l['’]|le|la|les|un|une|des|du|de\s+la|de\s+l['’])\s*/i,
  es: /^(el|la|los|las|un|una|unos|unas)\s+/i,
  it: /^(l['’]|il|lo|la|i|gli|le|un|uno|una|un['’])\s*/i,
  pt: /^(o|a|os|as|um|uma|uns|umas)\s+/i,
};

/** Normalize whitespace, punctuation, and smart quotes. */
export const normalizeBasic = (text) =>
  String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?;:()[\]"«»„“”]/g, '')
    .replace(/\s+/g, ' ');

/** Strip leading definite/indefinite article (or English 'to ') for forgiving checks. */
export const stripLeadingArticle = (text, langCode) => {
  const cleaned = normalizeBasic(text);
  const rx = ARTICLE_PREFIXES[langCode];
  if (!rx) return cleaned;
  const stripped = cleaned.replace(rx, '').trim();
  return stripped || cleaned;
};

/** Fold accents & ligatures (café -> cafe, über -> uber, ß -> ss, œ -> oe). */
export const stripDiacritics = (text) =>
  normalizeBasic(text)
    .replace(/ß/g, 'ss')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/**
 * Grade a typed target-language answer with forgiving article & accent tolerance.
 * Returns { status: 'exact' | 'accent' | 'wrong', matchedTarget: string }
 */
export const gradeTypedAnswer = (rawInput, selectedWord, langCode) => {
  const inputNorm = normalizeBasic(rawInput);
  if (!inputNorm || !selectedWord?.translations?.target) {
    return { status: 'wrong', matchedTarget: '' };
  }

  const targetEntry = selectedWord.translations.target;
  const candidates = [
    targetEntry.translation,
    ...(targetEntry.alternateTranslations || []).map((a) => a.translation),
  ].filter(Boolean);

  // Also split slash-separated variants like "bill / check"
  const expanded = [];
  candidates.forEach((c) => {
    expanded.push(c);
    if (c.includes('/')) {
      c.split('/').forEach((part) => {
        if (part.trim()) expanded.push(part.trim());
      });
    }
  });

  const inputNoArt = stripLeadingArticle(inputNorm, langCode);
  const inputAscii = stripDiacritics(inputNorm);
  const inputAsciiNoArt = stripDiacritics(inputNoArt);

  // 1. Exact match (with or without leading article)
  for (const cand of expanded) {
    const cNorm = normalizeBasic(cand);
    const cNoArt = stripLeadingArticle(cand, langCode);
    if (inputNorm === cNorm || inputNoArt === cNoArt || inputNorm === cNoArt) {
      return { status: 'exact', matchedTarget: cand };
    }
  }

  // 2. Accent / diacritic tolerant match
  for (const cand of expanded) {
    const cAscii = stripDiacritics(cand);
    const cAsciiNoArt = stripDiacritics(stripLeadingArticle(cand, langCode));
    if (
      inputAscii === cAscii ||
      inputAsciiNoArt === cAsciiNoArt ||
      inputAscii === cAsciiNoArt
    ) {
      return { status: 'accent', matchedTarget: cand };
    }
  }

  return { status: 'wrong', matchedTarget: targetEntry.translation || '' };
};

/**
 * Build a progressive letter hint for Typing mode (e.g. "k _ _ _ _").
 */
export const buildTypingHint = (targetText, langCode, revealCount = 1) => {
  const core = stripLeadingArticle(targetText, langCode);
  const words = core.split(' ');
  return words
    .map((w) => {
      if (w.length <= revealCount) return w;
      return `${w.slice(0, revealCount)} ${'_ '.repeat(Math.min(w.length - revealCount, 10)).trim()}`;
    })
    .join('   ');
};

/**
 * Blank out the target word inside its contextual example sentence.
 * Handles articles, capitalization, accents, and common verb/noun inflections.
 */
export const buildClozeSentence = (example, targetTranslation, langCode) => {
  if (!example || !targetTranslation) {
    return { before: example || '', blanked: '', after: '', found: false };
  }

  // Take primary phrase before any slash
  const primary = targetTranslation.split('/')[0].trim();
  const core = stripLeadingArticle(primary, langCode);
  const tokens = core.split(/\s+/).filter(Boolean);
  const keyWord = tokens[tokens.length - 1] || core;

  // Tokenize sentence preserving whitespace & punctuation
  const parts = example.split(/(\s+)/);
  const keyAscii = stripDiacritics(keyWord);
  const stemLen = keyAscii.length >= 5 ? Math.max(4, keyAscii.length - 2) : keyAscii.length;
  const keyStem = keyAscii.slice(0, stemLen);

  let matchIdx = -1;
  // Pass 1: exact diacritic-insensitive word match
  for (let i = 0; i < parts.length; i += 1) {
    const tokAscii = stripDiacritics(parts[i]);
    if (tokAscii && tokAscii === keyAscii) {
      matchIdx = i;
      break;
    }
  }
  // Pass 2: stem prefix match (handles conjugated verbs & inflected nouns/adjectives)
  if (matchIdx === -1 && keyStem.length >= 4) {
    for (let i = 0; i < parts.length; i += 1) {
      const tokAscii = stripDiacritics(parts[i]);
      if (tokAscii && tokAscii.startsWith(keyStem) && tokAscii.length <= keyAscii.length + 5) {
        matchIdx = i;
        break;
      }
    }
  }

  if (matchIdx === -1) {
    return { before: example, blanked: primary, after: '', found: false };
  }

  // Preserve leading/trailing punctuation attached to the matched token
  const rawToken = parts[matchIdx];
  const punctMatch = rawToken.match(/^([«„"'(¡¿]*)(.*?)([.,!?;:»“"')]*)$/);
  const leadP = punctMatch ? punctMatch[1] : '';
  const blankedWord = punctMatch ? punctMatch[2] : rawToken;
  const trailP = punctMatch ? punctMatch[3] : '';

  const before = parts.slice(0, matchIdx).join('') + leadP;
  const after = trailP + parts.slice(matchIdx + 1).join('');
  return { before, blanked: blankedWord, after, found: true };
};

/**
 * Deterministic 4-option builder for Multiple Choice, Listening, and Cloze challenges.
 */
export const buildQuizOptions = (selectedWord, currentWordList) => {
  if (!selectedWord || !currentWordList?.length) return [];
  const correctOption = {
    id: selectedWord.id,
    sourceText: selectedWord.translations.source.translation,
    targetText: selectedWord.translations.target.translation,
    isCorrect: true,
  };

  const pool = currentWordList.filter(
    (w) =>
      w.id !== selectedWord.id &&
      w.translations.source.translation !== correctOption.sourceText &&
      w.translations.target.translation !== correctOption.targetText
  );

  const seeded = [...pool].sort((a, b) => {
    const ha = ((a.id * 2654435761 + selectedWord.id * 40503) >>> 0) % 1000;
    const hb = ((b.id * 2654435761 + selectedWord.id * 40503) >>> 0) % 1000;
    return ha - hb;
  });

  const distractors = seeded.slice(0, 3).map((w) => ({
    id: w.id,
    sourceText: w.translations.source.translation,
    targetText: w.translations.target.translation,
    isCorrect: false,
  }));

  return [...distractors, correctOption].sort((a, b) => {
    const ha = ((a.id * 73856093 + selectedWord.id * 19349663) >>> 0) % 997;
    const hb = ((b.id * 73856093 + selectedWord.id * 19349663) >>> 0) % 997;
    return ha - hb;
  });
};

/**
 * Resolve the concrete challenge type for a word.
 * In 'smart' mode, adapts difficulty to SRS repetitions:
 *   0 reps -> Multiple Choice (recognition)
 *   1 rep  -> Flashcard or Listening (alternating)
 *   2 reps -> Cloze in-context (falls back to Flashcard if example has no clean blank)
 *   3+ reps -> Type It (active spelling production)
 */
export const resolveEffectiveQuizType = (
  quizType,
  selectedWord,
  srs,
  targetExample,
  langCode
) => {
  const hasCloze =
    Boolean(targetExample) &&
    buildClozeSentence(
      targetExample,
      selectedWord?.translations?.target?.translation,
      langCode
    ).found;

  if (quizType && quizType !== 'smart') {
    if (quizType === 'cloze' && !hasCloze) return 'choice';
    return quizType;
  }

  const reps = srs?.repetitions || 0;
  if (reps === 0) return 'choice';
  if (reps === 1) return (selectedWord?.id || 0) % 2 === 0 ? 'flashcard' : 'listening';
  if (reps === 2) return hasCloze ? 'cloze' : 'flashcard';
  return 'typing';
};
