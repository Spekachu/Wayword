import { getVerbConjugation } from './verbConjugator';
import {
  CEFR_ORDER,
  BLUEPRINTS,
  TRANSITIVE_VERBS_EN,
  PLACE_NOUNS_EN,
  PRONOUNS,
  BE_CONJ,
  LINKING_VERBS_3S,
  INTENSIFIERS,
  HAVE_NEED_VERBS,
  MODALS,
  QUESTION_WORDS,
  TIME_EXPRESSIONS,
  PLACE_VERBS,
  BECAUSE_STARTERS,
  BECAUSE_CONJ,
  CONDITIONAL_CLAUSES,
  OPINION_OPENERS,
  THAT_CONJ,
  HYPOTHETICAL_AUX,
  JA_NA_ADJ_I_EXCEPTIONS,
  FR_FEM_ADJ_IRREG,
  VERB_TO_DOMAINS,
  NOUN_DOMAIN_KEYWORDS,
  INTRANSITIVE_VERBS_EN,
  ADJECTIVE_DOMAINS,
  MANNER_ADVERBS,
  DITRANSITIVE_VERBS_EN,
  CLAUSE_CONNECTORS,
  OBJECT_PRONOUNS,
  PERSON_OBJECT_VERBS_EN,
} from './streamGrammarData';

export { CEFR_ORDER, BLUEPRINTS };

/**
 * Wayword Sentence Stream Engine
 * Live rule-based grammar engine (zero extra dataset metadata required):
 * - Rotating weighted pool sampling (Saved First never blocks Fresh Words)
 * - Exact sentence-order steps with live re-conjugation when Subject comes after Verb (German V2!)
 * - German separable-verb prefix splitting (prefix moves to clause end!)
 * - Romance feminine adjective agreement (FR / ES / IT / PT)
 * - Japanese i-adj vs na-adj だ-insertion before から / と
 */

export function getBlueprintsForLevel(cefrLevel = 'all') {
  if (cefrLevel === 'all') return BLUEPRINTS;
  const maxIdx = Math.max(0, CEFR_ORDER.indexOf(cefrLevel));
  return BLUEPRINTS.filter((bp) => CEFR_ORDER.indexOf(bp.minLevel) <= maxIdx);
}

const cleanEnBase = (en = '') =>
  String(en || '')
    .toLowerCase()
    .split('/')[0]
    .replace(/\([^)]*\)/g, '')
    .replace(/^to\s+/, '')
    .replace(/^(the|a|an)\s+/, '')
    .trim();

export const stripWordNote = (raw = '') =>
  String(raw || '')
    .split('/')[0]
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const isTransitiveWord = (w) => TRANSITIVE_VERBS_EN.has(cleanEnBase(w.enText));
const isIntransitiveWord = (w) => INTRANSITIVE_VERBS_EN.has(cleanEnBase(w.enText));
const isDitransitiveWord = (w) => Boolean(w?.enText && DITRANSITIVE_VERBS_EN.has(cleanEnBase(w.enText)));
const isPlaceWord = (w) => PLACE_NOUNS_EN.has(cleanEnBase(w.enText));

const THEME_TO_DOMAINS = {
  kitchen: ['food', 'drink'],
  food: ['food', 'drink'],
  clothing: ['clothing', 'shop'],
  gardening: ['plant'],
  farming: ['plant', 'animal', 'food'],
  animals: ['animal'],
  travel: ['place', 'vehicle'],
  city: ['place'],
  nature: ['place', 'plant'],
  family: ['person'],
  shopping: ['shop', 'clothing'],
  arts: ['audio', 'text'],
  home: ['openable', 'tangible'],
};

const UNIVERSAL_TANGIBLE_VERBS = new Set([
  'see', 'find', 'buy', 'like', 'love', 'need', 'want', 'have', 'choose',
  'remember', 'describe', 'draw', 'photograph', 'bring', 'take', 'carry',
  'keep', 'use', 'enjoy', 'prefer', 'admire', 'discover',
]);

function getNounDomains(nounWord) {
  const domains = new Set();
  const base = cleanEnBase(nounWord?.enText);
  if (base) {
    for (const [domain, kwSet] of Object.entries(NOUN_DOMAIN_KEYWORDS)) {
      if (kwSet.has(base)) domains.add(domain);
    }
    if (PLACE_NOUNS_EN.has(base)) domains.add('place');
  }
  for (const th of nounWord?.themes || []) {
    for (const d of THEME_TO_DOMAINS[th] || []) domains.add(d);
  }
  if (domains.size === 0) domains.add('tangible');
  return domains;
}

function isAnimateSubjectNoun(nounWord) {
  const base = cleanEnBase(nounWord?.enText);
  if (!base) return false;
  return Boolean(
    NOUN_DOMAIN_KEYWORDS.person?.has(base) || NOUN_DOMAIN_KEYWORDS.animal?.has(base)
  );
}

function nounMatchesVerb(nounWord, verbWord) {
  const verbBase = cleanEnBase(verbWord?.enText);
  const allowed = VERB_TO_DOMAINS[verbBase];
  if (!allowed || allowed.length === 0) return true;
  const nounDomains = getNounDomains(nounWord);
  return allowed.some((d) => nounDomains.has(d));
}

function verbMatchesNoun(verbWord, nounWord) {
  const verbBase = cleanEnBase(verbWord?.enText);
  if (UNIVERSAL_TANGIBLE_VERBS.has(verbBase)) return true;
  const allowed = VERB_TO_DOMAINS[verbBase];
  if (!allowed || allowed.length === 0) return false;
  const nounDomains = getNounDomains(nounWord);
  return allowed.some((d) => nounDomains.has(d));
}

function adjectiveMatchesSubject(adjWord, picks) {
  const adjBase = cleanEnBase(adjWord?.enText);
  if (!adjBase) return true;
  // Pronoun subject (because blueprint) or animate noun subject -> human/animate states
  if (picks?.subject && !picks?.subjectNoun) {
    return ADJECTIVE_DOMAINS.animate.has(adjBase);
  }
  const subjWord = picks?.subjectNoun?.meta;
  if (!subjWord) return true;
  const domains = getNounDomains(subjWord);
  if (domains.has('person') || domains.has('animal')) return ADJECTIVE_DOMAINS.animate.has(adjBase);
  if (domains.has('food') || domains.has('drink')) return ADJECTIVE_DOMAINS.food.has(adjBase);
  if (domains.has('place')) return ADJECTIVE_DOMAINS.place.has(adjBase);
  if (subjWord.themes?.includes('ideas') || subjWord.themes?.includes('feelings')) {
    return ADJECTIVE_DOMAINS.abstract.has(adjBase);
  }
  return ADJECTIVE_DOMAINS.tangible.has(adjBase) || ADJECTIVE_DOMAINS.abstract.has(adjBase);
}

/* ============================================================================
 * GENDER, ADJECTIVE AGREEMENT & JAPANESE NA-ADJ HELPERS
 * ========================================================================== */
export function detectNounGender(rawNoun = '', lang = 'de', explicitGender = null) {
  if (explicitGender === 'f' || explicitGender === 'm' || explicitGender === 'n') {
    return explicitGender;
  }
  const clean = stripWordNote(rawNoun).toLowerCase();
  if (lang === 'fr') return clean.startsWith('la ') ? 'f' : 'm';
  if (lang === 'es') return clean.startsWith('la ') ? 'f' : 'm';
  if (lang === 'it') return clean.startsWith('la ') ? 'f' : 'm';
  if (lang === 'pt') return clean.startsWith('a ') ? 'f' : 'm';
  if (lang === 'de') {
    if (clean.startsWith('die ')) return 'f';
    if (clean.startsWith('das ')) return 'n';
    return 'm';
  }
  return 'm';
}

export function agreeRomanceAdjective(rawAdj, lang, gender = 'm') {
  const clean = stripWordNote(rawAdj);
  if (!clean || gender !== 'f') return { text: clean, note: '', isInflected: false };

  if (lang === 'es' || lang === 'pt' || lang === 'it') {
    if (clean.endsWith('o')) {
      const fem = `${clean.slice(0, -1)}a`;
      return { text: fem, note: `${clean} → ${fem} (fem.)`, isInflected: true };
    }
    return { text: clean, note: '', isInflected: false };
  }

  if (lang === 'fr') {
    const lower = clean.toLowerCase();
    if (FR_FEM_ADJ_IRREG[lower]) {
      const fem = FR_FEM_ADJ_IRREG[lower];
      return { text: fem, note: `${clean} → ${fem} (fem.)`, isInflected: true };
    }
    if (lower.endsWith('e')) return { text: clean, note: '', isInflected: false };
    let fem = `${clean}e`;
    if (lower.endsWith('eux')) fem = `${clean.slice(0, -3)}euse`;
    else if (lower.endsWith('if')) fem = `${clean.slice(0, -2)}ive`;
    else if (lower.endsWith('el')) fem = `${clean}le`;
    else if (lower.endsWith('er')) fem = `${clean.slice(0, -2)}ère`;
    return { text: fem, note: `${clean} → ${fem} (fem.)`, isInflected: true };
  }

  return { text: clean, note: '', isInflected: false };
}

export function isJapaneseNaAdjective(rawAdj = '') {
  const clean = stripWordNote(rawAdj).replace(/な$/, '').trim();
  if (!clean) return false;
  if (JA_NA_ADJ_I_EXCEPTIONS.has(clean)) return true;
  return !clean.endsWith('い');
}

/* ============================================================================
 * VERB CONJUGATION & GERMAN SEPARABLE PREFIX SPLITTING
 * ========================================================================== */
export function conjugateVerbForPerson(verbText, lang, personKey = '1s', mode = 'present') {
  const clean = stripWordNote(verbText);
  if (!clean) return { text: clean, sepPrefix: '', note: '', isInflected: false };

  if (mode === 'infinitive') {
    const text = lang === 'en' ? clean.replace(/^to\s+/i, '') : clean;
    return { text, sepPrefix: '', note: '', isInflected: false };
  }

  const conj = getVerbConjugation(clean, lang);
  if (!conj?.tenses?.length) return { text: clean, sepPrefix: '', note: '', isInflected: false };

  if (lang === 'ja') {
    const pres = conj.tenses.find((t) => t.id === 'present') || conj.tenses[0];
    const fut = conj.tenses.find((t) => t.id === 'future');
    const imp = conj.tenses.find((t) => t.id === 'imperfect');
    if (mode === 'ja_neg') {
      const negRow = pres?.rows?.find((r) => /Polite Neg/i.test(r.pronoun));
      return { text: negRow?.form || clean, sepPrefix: '', note: 'Polite negative', isInflected: true };
    }
    if (mode === 'ja_pot') {
      const potRow = fut?.rows?.find((r) => /Can \(Polite\)/i.test(r.pronoun));
      return { text: potRow?.form || clean, sepPrefix: '', note: 'Potential', isInflected: true };
    }
    if (mode === 'ja_tai') {
      const polite = pres?.rows?.find((r) => /Polite$/i.test(r.pronoun))?.form || '';
      if (polite.endsWith('ます')) {
        return { text: `${polite.slice(0, -2)}たいです`, sepPrefix: '', note: '〜たいです (want to)', isInflected: true };
      }
      return { text: polite || clean, sepPrefix: '', note: '', isInflected: true };
    }
    if (mode === 'ja_te_mitai') {
      const te = imp?.rows?.find((r) => /Te-form/i.test(r.pronoun))?.form || '';
      return { text: te ? `${te}みたいです` : clean, sepPrefix: '', note: '〜てみたいです', isInflected: true };
    }
    const polite = pres?.rows?.find((r) => /Polite$/i.test(r.pronoun));
    const form = polite?.form || clean;
    return { text: form, sepPrefix: '', note: '', isInflected: form !== clean };
  }

  const pres = conj.tenses.find((t) => t.id === 'present') || conj.tenses[0];
  const rows = pres?.rows || [];
  const idxMap = { '1s': 0, '2s': 1, '3sm': 2, '3sf': 2, '1p': 3, '2p': 4, '3p': 5 };
  let idx = idxMap[personKey] ?? 0;
  if (idx >= rows.length) idx = Math.max(0, rows.length - 1);
  const rawForm = (rows[idx]?.form || clean).trim();

  // German separable verbs: verbConjugator produces "kaufe ein", "rufe an", "bringe mit"
  // Split stem (Pos. 2) and prefix (clause end!) when the base verb is a single word
  if (lang === 'de' && !clean.includes(' ') && rawForm.includes(' ')) {
    const parts = rawForm.split(/\s+/);
    if (parts.length === 2) {
      const [stem, sepPrefix] = parts;
      return {
        text: stem,
        sepPrefix,
        note: '',
        isInflected: true,
      };
    }
  }

  const changed = rawForm.toLowerCase() !== clean.toLowerCase();
  return {
    text: rawForm,
    sepPrefix: '',
    note: changed ? `${clean} → ${rawForm}` : '',
    isInflected: changed,
  };
}

function formatNegatedVerb(base, lang, pKey = '1s') {
  const isEn = lang === 'en';
  const conj = conjugateVerbForPerson(base, lang, pKey, isEn ? 'infinitive' : 'present');
  let text = conj.text;
  if (isEn) text = `${pKey === '3sm' || pKey === '3sf' ? "doesn't" : "don't"} ${conj.text}`;
  else if (lang === 'fr') {
    const elide = /^[aeiouhâêîôûéè]/i.test(conj.text);
    text = `${elide ? 'n’' : 'ne '}${conj.text} pas`;
  } else if (lang === 'es') text = `no ${conj.text}`;
  else if (lang === 'it') text = `non ${conj.text}`;
  else if (lang === 'pt') text = `não ${conj.text}`;
  return { text, note: conj.note };
}

function getEnglishIndefArticle(bare = '') {
  const lower = bare.toLowerCase();
  if (/^(hour|honest|honor|honour|heir)\b/.test(lower)) return 'an';
  if (/^(uni|use|user|useful|usual|euro|one|once|utensil|ukulele)/.test(lower)) return 'a';
  return /^[aeiou]/.test(lower) ? 'an' : 'a';
}

/* ============================================================================
 * NOUN ARTICLE / CASE / PREPOSITION INFLECTION
 * ========================================================================== */
export function inflectNoun(
  rawNoun,
  lang,
  role = 'nominative',
  explicitGender = null,
  definiteness = null
) {
  const clean = stripWordNote(rawNoun);
  if (!clean) return { text: clean, note: '', isInflected: false };

  const isIndef =
    definiteness === 'indefinite' ||
    (definiteness !== 'definite' && role === 'accusative_indef');

  if (lang === 'de') {
    const m = clean.match(/^(der|die|das)\s+(.+)$/i);
    if (!m) return { text: clean, note: '', isInflected: false };
    const art = m[1].toLowerCase();
    const stem = m[2];

    if (role === 'nominative') {
      if (isIndef) {
        if (art === 'die') return { text: `eine ${stem}`, note: 'die → eine', isInflected: true };
        return { text: `ein ${stem}`, note: `${art} → ein`, isInflected: true };
      }
      return { text: `${art} ${stem}`, note: '', isInflected: false };
    }
    if (role === 'accusative' || role === 'accusative_indef') {
      if (isIndef) {
        if (art === 'der') return { text: `einen ${stem}`, note: 'der → einen (Accusative)', isInflected: true };
        if (art === 'die') return { text: `eine ${stem}`, note: '', isInflected: true };
        return { text: `ein ${stem}`, note: '', isInflected: true };
      }
      if (art === 'der') return { text: `den ${stem}`, note: 'der → den (Accusative)', isInflected: true };
      return { text: `${art} ${stem}`, note: '', isInflected: false };
    }
    if (role === 'kein_acc') {
      if (art === 'der') return { text: `keinen ${stem}`, note: 'der → keinen (Acc. Neg.)', isInflected: true };
      if (art === 'die') return { text: `keine ${stem}`, note: 'die → keine', isInflected: true };
      return { text: `kein ${stem}`, note: 'das → kein', isInflected: true };
    }
    if (role === 'dative') {
      if (isIndef) {
        if (art === 'die') return { text: `einer ${stem}`, note: 'die → einer (Dative)', isInflected: true };
        return { text: `einem ${stem}`, note: `${art} → einem (Dative)`, isInflected: true };
      }
      if (art === 'die') return { text: `der ${stem}`, note: 'die → der (Dative)', isInflected: true };
      return { text: `dem ${stem}`, note: `${art} → dem (Dative)`, isInflected: true };
    }
    if (role === 'place_motion') {
      if (isIndef) {
        if (art === 'der') return { text: `in einen ${stem}`, note: 'Motion → Accusative (in einen)', isInflected: true };
        if (art === 'die') return { text: `in eine ${stem}`, note: 'Motion → Accusative (in eine)', isInflected: true };
        return { text: `in ein ${stem}`, note: 'Motion → Accusative (in ein)', isInflected: true };
      }
      if (art === 'der') return { text: `in den ${stem}`, note: 'Motion → Accusative (in den)', isInflected: true };
      if (art === 'die') return { text: `in die ${stem}`, note: 'Motion → Accusative (in die)', isInflected: true };
      return { text: `ins ${stem}`, note: 'in + das → ins (Motion)', isInflected: true };
    }
    if (role === 'place_static') {
      if (isIndef) {
        if (art === 'die') return { text: `in einer ${stem}`, note: 'Location → Dative (in einer)', isInflected: true };
        return { text: `in einem ${stem}`, note: 'Location → Dative (in einem)', isInflected: true };
      }
      if (art === 'der') return { text: `im ${stem}`, note: 'Location → Dative (in + dem = im)', isInflected: true };
      if (art === 'die') return { text: `in der ${stem}`, note: 'Location → Dative (die → der)', isInflected: true };
      return { text: `im ${stem}`, note: 'Location → Dative (in + dem = im)', isInflected: true };
    }
    return { text: clean, note: '', isInflected: false };
  }

  if (lang === 'en') {
    const bare = clean.replace(/^(the|a|an)\s+/i, '');
    const indef = `${getEnglishIndefArticle(bare)} ${bare}`;
    if (role === 'nominative' || role === 'accusative' || role === 'accusative_indef') {
      return { text: isIndef ? indef : `the ${bare}`, note: '', isInflected: true };
    }
    if (role === 'kein_acc') return { text: indef, note: '', isInflected: true };
    if (role === 'dative' || role === 'place_motion') return { text: isIndef ? `to ${indef}` : `to the ${bare}`, note: '', isInflected: true };
    if (role === 'place_static') return { text: isIndef ? `at ${indef}` : `at the ${bare}`, note: '', isInflected: true };
    return { text: bare, note: '', isInflected: false };
  }

  if (lang === 'fr') {
    const m = clean.match(/^(le|la|l'|l’)\s*(.+)$/i);
    if (!m) return { text: clean, note: '', isInflected: false };
    const art = m[1].toLowerCase();
    const stem = m[2];
    const isFem = explicitGender === 'f' || art === 'la';
    const frIndef = isFem ? `une ${stem}` : `un ${stem}`;
    if (role === 'nominative' || role === 'accusative' || role === 'accusative_indef') {
      return isIndef
        ? { text: frIndef, note: '', isInflected: true }
        : { text: clean, note: '', isInflected: false };
    }
    if (role === 'kein_acc') {
      const elide = /^[aeiouhâêîôûéèëïü]/i.test(stem);
      return { text: elide ? `d’${stem}` : `de ${stem}`, note: 'Negation → de', isInflected: true };
    }
    if (role === 'dative' || role === 'place_motion') {
      if (isIndef) return { text: `à ${frIndef}`, note: '', isInflected: true };
      if (art === 'le') return { text: `au ${stem}`, note: 'à + le → au', isInflected: true };
      if (art === 'la') return { text: `à la ${stem}`, note: '', isInflected: true };
      return { text: `à l’${stem}`, note: '', isInflected: true };
    }
    if (role === 'place_static') {
      return { text: isIndef ? `dans ${frIndef}` : `dans ${clean}`, note: '', isInflected: true };
    }
    return { text: clean, note: '', isInflected: false };
  }

  if (lang === 'es') {
    const m = clean.match(/^(el|la)\s+(.+)$/i);
    if (!m) return { text: clean, note: '', isInflected: false };
    const art = m[1].toLowerCase();
    const stem = m[2];
    const esIndef = art === 'la' ? `una ${stem}` : `un ${stem}`;
    if (role === 'nominative' || role === 'accusative' || role === 'accusative_indef') {
      return isIndef
        ? { text: esIndef, note: '', isInflected: true }
        : { text: clean, note: '', isInflected: false };
    }
    if (role === 'kein_acc') {
      return { text: esIndef, note: '', isInflected: true };
    }
    if (role === 'dative' || role === 'place_motion') {
      if (isIndef) return { text: `a ${esIndef}`, note: '', isInflected: true };
      return { text: art === 'el' ? `al ${stem}` : `a la ${stem}`, note: art === 'el' ? 'a + el → al' : '', isInflected: true };
    }
    if (role === 'place_static') {
      return { text: isIndef ? `en ${esIndef}` : `en ${clean}`, note: '', isInflected: true };
    }
    return { text: clean, note: '', isInflected: false };
  }

  if (lang === 'it') {
    const m = clean.match(/^(il|lo|la|l'|l’)\s*(.+)$/i);
    if (!m) return { text: clean, note: '', isInflected: false };
    const art = m[1].toLowerCase();
    const stem = m[2];
    const isFem = explicitGender === 'f' || art === 'la';
    const itIndef = isFem
      ? /^[aeiouàèéìòù]/i.test(stem)
        ? `un’${stem}`
        : `una ${stem}`
      : art === 'lo'
      ? `uno ${stem}`
      : `un ${stem}`;
    if (role === 'nominative' || role === 'accusative' || role === 'accusative_indef') {
      return isIndef
        ? { text: itIndef, note: '', isInflected: true }
        : { text: clean, note: '', isInflected: false };
    }
    if (role === 'kein_acc') {
      return { text: itIndef, note: '', isInflected: true };
    }
    if (role === 'dative' || role === 'place_motion') {
      if (isIndef) return { text: `a ${itIndef}`, note: '', isInflected: true };
      if (art === 'il') return { text: `al ${stem}`, note: 'a + il → al', isInflected: true };
      if (art === 'lo') return { text: `allo ${stem}`, note: 'a + lo → allo', isInflected: true };
      if (art === 'la') return { text: `alla ${stem}`, note: 'a + la → alla', isInflected: true };
      return { text: `all’${stem}`, note: '', isInflected: true };
    }
    if (role === 'place_static') {
      if (isIndef) return { text: `in ${itIndef}`, note: '', isInflected: true };
      if (art === 'il') return { text: `nel ${stem}`, note: 'in + il → nel', isInflected: true };
      if (art === 'lo') return { text: `nello ${stem}`, note: 'in + lo → nello', isInflected: true };
      if (art === 'la') return { text: `nella ${stem}`, note: 'in + la → nella', isInflected: true };
      return { text: `nell’${stem}`, note: '', isInflected: true };
    }
    return { text: clean, note: '', isInflected: false };
  }

  if (lang === 'pt') {
    const m = clean.match(/^(o|a)\s+(.+)$/i);
    if (!m) return { text: clean, note: '', isInflected: false };
    const art = m[1].toLowerCase();
    const stem = m[2];
    const ptIndef = art === 'a' ? `uma ${stem}` : `um ${stem}`;
    if (role === 'nominative' || role === 'accusative' || role === 'accusative_indef') {
      return isIndef
        ? { text: ptIndef, note: '', isInflected: true }
        : { text: clean, note: '', isInflected: false };
    }
    if (role === 'kein_acc') {
      return { text: ptIndef, note: '', isInflected: true };
    }
    if (role === 'dative' || role === 'place_motion') {
      if (isIndef) return { text: `a ${ptIndef}`, note: '', isInflected: true };
      return { text: art === 'o' ? `ao ${stem}` : `à ${stem}`, note: art === 'o' ? 'a + o → ao' : 'a + a → à', isInflected: true };
    }
    if (role === 'place_static') {
      if (isIndef) {
        return {
          text: art === 'a' ? `numa ${stem}` : `num ${stem}`,
          note: art === 'a' ? 'em + uma → numa' : 'em + um → num',
          isInflected: true,
        };
      }
      return { text: art === 'o' ? `no ${stem}` : `na ${stem}`, note: art === 'o' ? 'em + o → no' : 'em + a → na', isInflected: true };
    }
    return { text: clean, note: '', isInflected: false };
  }

  if (lang === 'ja') {
    if (role === 'nominative') return { text: `${clean}は`, note: 'は (topic)', isInflected: true };
    if (role === 'accusative' || role === 'accusative_indef') return { text: `${clean}を`, note: 'を (object)', isInflected: true };
    if (role === 'kein_acc') return { text: `${clean}が`, note: 'が (subject)', isInflected: true };
    if (role === 'dative') return { text: `${clean}に`, note: 'に (recipient)', isInflected: true };
    if (role === 'place_motion') return { text: `${clean}に`, note: 'に (destination)', isInflected: true };
    if (role === 'place_static') return { text: `${clean}で`, note: 'で (location)', isInflected: true };
    return { text: clean, note: '', isInflected: false };
  }

  return { text: clean, note: '', isInflected: false };
}

/* ============================================================================
 * WEIGHTED ROTATING POOL SAMPLER (Saved First NEVER blocks Fresh Words!)
 * ========================================================================== */
function seededShuffle(arr, seed = 1) {
  const out = [...arr];
  let s = (seed * 2654435761) >>> 0;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Take `count` items from `arr` starting at a rotating window offset based on `turn` */
function takeRotating(arr, count, turn = 0) {
  if (!arr.length || count <= 0) return [];
  if (arr.length <= count) return arr;
  const start = (turn * count) % arr.length;
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push(arr[(start + i) % arr.length]);
  }
  return out;
}

let _activeSearchQuery = '';

export function samplePool(
  allWords,
  {
    pos,
    cefrLevel = 'a2',
    selectedThemes = [],
    pickedThemes = [],
    savedWordIds = null,
    dueWordIds = null,
    preferSaved = true,
    filterFn = null,
    semanticMatchFn = null,
    limit = 27,
    seed = 1,
    laneTurn = 0,
    targetLang = 'de',
  }
) {
  const maxLevelIdx =
    cefrLevel === 'all' ? CEFR_ORDER.length - 1 : Math.max(0, CEFR_ORDER.indexOf(cefrLevel));
  const themeSet = new Set(selectedThemes || []);
  const contextThemeSet = new Set(pickedThemes || []);

  const isEligible = (w) => {
    if (w.pos !== pos) return false;
    if (filterFn && !filterFn(w)) return false;
    const clean = stripWordNote(w.targetText);
    if (!clean || clean.length > 28) return false;
    if (targetLang === 'de' && pos === 'verb' && /^sich\s+/i.test(clean)) return false;
    return true;
  };

  if (_activeSearchQuery) {
    const q = _activeSearchQuery;
    const seen = new Set();
    const matched = [];
    for (const w of allWords) {
      if (!isEligible(w)) continue;
      const t = stripWordNote(w.targetText).toLowerCase();
      const s = stripWordNote(w.sourceText).toLowerCase();
      const e = stripWordNote(w.enText || '').toLowerCase();
      const r = (w.targetReading || '').toLowerCase();
      if (!t.includes(q) && !s.includes(q) && !e.includes(q) && !r.includes(q)) continue;
      if (seen.has(t)) continue;
      seen.add(t);
      matched.push(w);
      if (matched.length >= 30) break;
    }
    return matched;
  }

  let candidates = allWords.filter((w) => isEligible(w) && CEFR_ORDER.indexOf(w.level) <= maxLevelIdx);
  if (candidates.length < 12) {
    candidates = allWords.filter(isEligible);
  }

  // Deduplicate candidates once by cleaned target text
  const seenBase = new Set();
  const deduped = [];
  for (const w of candidates) {
    const k = stripWordNote(w.targetText).toLowerCase();
    if (seenBase.has(k)) continue;
    seenBase.add(k);
    deduped.push(w);
  }

  // If a semantic compatibility predicate is provided (e.g., verb <-> object match),
  // heavily prioritize compatible words so sentences naturally make sense!
  let primaryPool = deduped;
  let fallbackPool = [];

  if (themeSet.size > 0) {
    primaryPool = deduped.filter((w) => w.themes.some((th) => themeSet.has(th)));
    fallbackPool = deduped.filter((w) => !w.themes.some((th) => themeSet.has(th)));
  }

  if (semanticMatchFn) {
    const semMatched = primaryPool.filter(semanticMatchFn);
    const semFallbackMatched = fallbackPool.filter(semanticMatchFn);
    const semOther = [...primaryPool.filter((w) => !semanticMatchFn(w)), ...fallbackPool.filter((w) => !semanticMatchFn(w))];
    // If theme + semantic match has >= 6 words, use it as primary and fall back to general semantic matches, then other words
    if (semMatched.length >= 6) {
      primaryPool = semMatched;
      fallbackPool = [...semFallbackMatched, ...semOther];
    } else if (semMatched.length + semFallbackMatched.length >= 6) {
      primaryPool = [...semMatched, ...semFallbackMatched];
      fallbackPool = semOther;
    } else if (semMatched.length > 0) {
      primaryPool = [...semMatched, ...semFallbackMatched];
      fallbackPool = semOther;
    }
  }

  const duePrimary = [];
  const savedPrimary = [];
  const themeCoherentPrimary = [];
  const freshPrimary = [];
  for (const w of primaryPool) {
    if (preferSaved && dueWordIds && dueWordIds.has(w.id)) duePrimary.push(w);
    else if (preferSaved && savedWordIds && savedWordIds.has(w.id)) savedPrimary.push(w);
    else if (contextThemeSet.size > 0 && w.themes?.some((th) => contextThemeSet.has(th))) {
      themeCoherentPrimary.push(w);
    } else freshPrimary.push(w);
  }

  // Shuffle each bucket with stable base seed, then rotate window by `laneTurn` so "Fresh words" always deals new items!
  const shufSaved = [...seededShuffle(duePrimary, seed + 5), ...seededShuffle(savedPrimary, seed + 11)];
  const shufFresh = [
    ...seededShuffle(themeCoherentPrimary, seed + 19),
    ...seededShuffle(freshPrimary, seed + 29),
  ];
  const shufFallback = seededShuffle(fallbackPool, seed + 47);

  // Blend: when preferSaved is ON, give saved words up to ~40% of the lane (rotating!), leaving ~60% for fresh words
  const savedQuota = preferSaved
    ? Math.min(shufSaved.length, Math.max(4, Math.floor(limit * 0.4)))
    : 0;
  const pickedSaved = takeRotating(shufSaved, savedQuota, laneTurn);

  const remainingForFresh = limit - pickedSaved.length;
  const pickedFresh = takeRotating(shufFresh, Math.min(shufFresh.length, remainingForFresh), laneTurn);

  let combined = [...pickedSaved, ...pickedFresh];

  // Top up from remaining saved or fallback pool if needed
  if (combined.length < limit) {
    const usedIds = new Set(combined.map((w) => w.id));
    const extras = [...shufSaved, ...shufFallback].filter((w) => !usedIds.has(w.id));
    combined = [...combined, ...takeRotating(extras, limit - combined.length, laneTurn)];
  }

  // Interleave saved & fresh smoothly so saved words sparkle across all 3 rows
  return seededShuffle(combined.slice(0, limit), seed * 7 + laneTurn * 13 + 3);
}

// Dataset word_id links for closed-class Draft verbs & pronouns so users can inspect them in ContentWindow
const CLOSED_VERB_WORD_IDS = {
  have: 2, // to have
  need: 264, // to need
  want: 2768, // to want
  would_like: 2768, // to want
  can: 2769, // can / to be able to
  must: 2770, // must / to have to
  should: 2771, // should / ought to
  search: 59, // to search
  buy: 54, // to buy
  find: 60, // to find
  go: 3, // to go
  walk: 268, // to walk
  drive: 856, // to drive / ride
  be: 1, // to be
  is: 1, // to be
  is_state: 1, // to be
  work: 16, // to work
  wait: 57, // to wait
  stay: 271, // to stay
  stays: 271, // to stay
  feels: 906, // to feel
  becomes: 2775, // to become
  seems: 2776, // to seem
  looks: 2776, // to seem
};

const PRONOUN_WORD_IDS = {
  '1s': 2761, // I
  '2s': 2762, // you
  '3sm': 2763, // he
  '3sf': 2764, // she
  '1p': 2765, // we
  '2p': 2766, // you (plural)
  '3p': 2767, // they
};

const CLOSED_WORD_IDS = {
  // Question words
  where: 2582,
  when: 2581,
  why: 2583,
  how: 2584,
  // Intensifiers
  very: 2607,
  really: 381,
  quite: 2772,
  so: 2773,
  a_bit: 2774,
  always: 2599,
  // Time expressions
  today: 2594,
  tomorrow: 2595,
  sometimes: 2602,
  often: 2601,
  now: 2593,
  in_morning: 286,
  // Manner adverbs
  well: 37,
  gladly: 45,
  early: 890,
  late: 891,
  long: 294,
  quietly: 90,
  softly: 914,
  loudly: 91,
  slowly: 48,
  quickly: 47,
  carefully: 371,
  cheerfully: 1504,
  patiently: 138,
  together: 2606,
  alone: 2738,
};

const NON_EXACT_CLOSED_AUDIO_KEYS = new Set([
  'in_morning',
  'well',
  'gladly',
  'long',
  'quietly',
  'softly',
  'loudly',
  'slowly',
  'quickly',
  'carefully',
  'cheerfully',
  'patiently',
]);

function attachClosedWordIds(list) {
  return (list || []).map((item) => ({
    ...item,
    wordId: CLOSED_WORD_IDS[item.key] || null,
    isInflected: item.isInflected || NON_EXACT_CLOSED_AUDIO_KEYS.has(item.key),
  }));
}

/* ============================================================================
 * STEP DEFINITIONS IN TRUE LEFT-TO-RIGHT SENTENCE ORDER
 * ========================================================================== */
export function getBlueprintSteps(blueprintId, lang = 'de', currentPicks = {}, extensions = {}) {
  const isJa = lang === 'ja';
  const isDe = lang === 'de';
  const isEn = lang === 'en';
  const isRomance = ['fr', 'es', 'it', 'pt'].includes(lang);

  const makeRecipientStep = (id = 'recipient', label = 'To Whom?') => ({
    id,
    label,
    grammarTag: isDe ? 'Dative (Optional)' : isJa ? 'Recipient + に (Optional)' : 'Indirect Object (Optional)',
    closedClass: false,
    optional: true,
    supportsDefiniteness: !isJa,
    defaultDefiniteness: 'definite',
    nounRole: 'dative',
    getOptions: (picks, ctx) => {
      const definiteness = ctx.stepDefiniteness?.[id] || null;
      const words = samplePool(ctx.allWords, {
        pos: 'noun',
        cefrLevel: ctx.cefrLevel,
        selectedThemes: ctx.selectedThemes,
        pickedThemes: ctx.pickedThemes,
        savedWordIds: ctx.savedWordIds,
        dueWordIds: ctx.dueWordIds,
        preferSaved: ctx.preferSaved,
        filterFn: isAnimateSubjectNoun,
        limit: 18,
        seed: ctx.seed + 23,
        laneTurn: ctx.laneSeeds?.[id] || 0,
        targetLang: lang,
      });
      return words.map((w) => {
        const inf = inflectNoun(w.targetText, lang, 'dative', w.targetGender, definiteness);
        return {
          key: `rec_${w.id}`,
          wordId: w.id,
          text: inf.text,
          reading: w.targetReading ? `${w.targetReading}${isJa ? 'に' : ''}` : '',
          gloss: stripWordNote(w.sourceText),
          grammarNote: inf.note,
          isInflected: inf.isInflected,
          meta: w,
        };
      });
    },
  });

  const makePronounStep = (id = 'subject', label = 'Subject', grammarTag = 'Who?') => ({
    id,
    label,
    grammarTag,
    closedClass: true,
    supportsDefiniteness: !isJa,
    defaultDefiniteness: 'definite',
    nounRole: 'nominative',
    getOptions: () =>
      (PRONOUNS[lang] || PRONOUNS.en).map((p) => ({
        key: p.key,
        wordId: PRONOUN_WORD_IDS[p.key] || null,
        text: isJa ? `${p.text}は` : p.text,
        reading: p.reading ? `${p.reading}は` : '',
        gloss: p.gloss,
        grammarNote: isJa ? 'は (topic)' : '',
        isInflected: isJa,
        meta: p,
      })),
    getDriftOptions: (picks, ctx) => {
      if (!ctx?.allWords?.length) return [];
      const definiteness = ctx.stepDefiniteness?.[id] || null;
      const words = samplePool(ctx.allWords, {
        pos: 'noun',
        cefrLevel: ctx.cefrLevel,
        selectedThemes: ctx.selectedThemes,
        pickedThemes: ctx.pickedThemes,
        savedWordIds: ctx.savedWordIds,
        dueWordIds: ctx.dueWordIds,
        preferSaved: ctx.preferSaved,
        filterFn: isAnimateSubjectNoun,
        limit: 18,
        seed: ctx.seed + 19,
        laneTurn: ctx.laneSeeds?.[id] || 0,
        targetLang: lang,
      });
      return words.map((w) => {
        const inf = inflectNoun(w.targetText, lang, 'nominative', w.targetGender, definiteness);
        const gender = detectNounGender(w.targetText, lang, w.targetGender);
        return {
          key: `subj_${w.id}`,
          wordId: w.id,
          text: inf.text,
          reading: w.targetReading ? `${w.targetReading}${isJa ? 'は' : ''}` : '',
          gloss: stripWordNote(w.sourceText),
          grammarNote: inf.note || (isJa ? 'は (topic)' : ''),
          isInflected: inf.isInflected,
          meta: { ...w, key: gender === 'f' ? '3sf' : '3sm', gender, isNounSubject: true },
        };
      });
    },
  });

  const makeObjectNounStep = (
    id = 'object',
    label = 'Object',
    role = 'accusative_indef',
    grammarTag = isDe ? 'Accusative' : isJa ? 'Object + を' : 'Direct Object',
    verbKey = 'verb'
  ) => {
    const getActiveVerbMeta = (picks) =>
      picks[verbKey]?.meta?.enText
        ? picks[verbKey].meta
        : verbKey === 'verb' && picks.infVerb?.meta?.enText
        ? picks.infVerb.meta
        : null;

    const buildObjectPronouns = (picks) => {
      if (role === 'kein_acc') return [];
      const subjectKey =
        id === 'c2_object'
          ? picks.c2_subject?.meta?.key
          : picks.subject?.meta?.key || picks.opener?.meta?.key || '';
      const activeVerbMeta = getActiveVerbMeta(picks);
      const baseVerbEn = activeVerbMeta
        ? stripWordNote(activeVerbMeta.enText || '').toLowerCase().replace(/^to\s+/, '')
        : '';
      const allowsPerson = !baseVerbEn || PERSON_OBJECT_VERBS_EN.has(baseVerbEn);
      const list = OBJECT_PRONOUNS[lang] || OBJECT_PRONOUNS.en;
      return list
        .filter((p) => {
          if (p.key === subjectKey) return false;
          if (!allowsPerson && p.animate) return false;
          return true;
        })
        .map((p) => ({
          key: `obj_p_${p.key}`,
          wordId: PRONOUN_WORD_IDS[p.key] || null,
          text: p.text,
          reading: p.reading || '',
          gloss: p.gloss,
          grammarNote: p.clitic ? 'Object pronoun → before verb!' : isDe ? 'Accusative pronoun' : '',
          isInflected: true,
          meta: { ...p, isObjectPronoun: true, isCliticObject: Boolean(p.clitic) },
        }));
    };

    const buildObjectNouns = (picks, ctx) => {
      const definiteness = ctx.stepDefiniteness?.[id] || null;
      const activeVerbMeta = getActiveVerbMeta(picks);
      const words = samplePool(ctx.allWords, {
        pos: 'noun',
        cefrLevel: ctx.cefrLevel,
        selectedThemes: ctx.selectedThemes,
        pickedThemes: ctx.pickedThemes,
        savedWordIds: ctx.savedWordIds,
        dueWordIds: ctx.dueWordIds,
        preferSaved: ctx.preferSaved,
        semanticMatchFn: activeVerbMeta ? (w) => nounMatchesVerb(w, activeVerbMeta) : null,
        limit: 27,
        seed: ctx.seed + (id === 'c2_object' ? 31 : 1),
        laneTurn: ctx.laneSeeds[id] || 0,
        targetLang: lang,
      });
      return words.map((w) => {
        const inf = inflectNoun(w.targetText, lang, role, w.targetGender, definiteness);
        return {
          key: `w_${w.id}`,
          wordId: w.id,
          text: inf.text,
          reading: w.targetReading ? `${w.targetReading}${isJa ? inf.text.slice(-1) : ''}` : '',
          gloss: stripWordNote(w.sourceText),
          grammarNote: inf.note,
          isInflected: inf.isInflected,
          meta: w,
        };
      });
    };

    return {
      id,
      label,
      grammarTag,
      closedClass: false,
      supportsDefiniteness: !isJa && role !== 'kein_acc',
      defaultDefiniteness: role === 'accusative_indef' ? 'indefinite' : 'definite',
      nounRole: role,
      getOptions: (picks, ctx) => {
        const nouns = buildObjectNouns(picks, ctx);
        if (_activeSearchQuery) {
          return [...buildObjectPronouns(picks), ...nouns];
        }
        return nouns;
      },
      getOptionGroups: (picks, ctx) => {
        const pronouns = buildObjectPronouns(picks);
        const nouns = buildObjectNouns(picks, ctx);
        const half = Math.ceil(nouns.length / 2);
        const row1 = nouns.slice(0, half);
        const row2 = nouns.slice(half);
        const groups = [];
        if (pronouns.length > 0) {
          groups.push({ id: 'obj_pronouns', options: pronouns, forceDrift: false });
        }
        if (row1.length > 0) {
          groups.push({ id: 'obj_nouns_1', options: row1, forceDrift: true });
        }
        if (row2.length > 0) {
          groups.push({ id: 'obj_nouns_2', options: row2, forceDrift: true });
        }
        return groups;
      },
    };
  };

  const makeSubjectNounStep = (id = 'subjectNoun', label = 'Topic') => ({
    id,
    label,
    grammarTag: isDe ? 'Nominative (der/die/das)' : isJa ? 'Topic + は' : 'Subject',
    closedClass: false,
    supportsDefiniteness: !isJa,
    defaultDefiniteness: 'definite',
    nounRole: 'nominative',
    getOptions: (picks, ctx) => {
      const definiteness = ctx.stepDefiniteness?.[id] || null;
      const words = samplePool(ctx.allWords, {
        pos: 'noun',
        cefrLevel: ctx.cefrLevel,
        selectedThemes: ctx.selectedThemes,
        pickedThemes: ctx.pickedThemes,
        savedWordIds: ctx.savedWordIds,
        dueWordIds: ctx.dueWordIds,
        preferSaved: ctx.preferSaved,
        semanticMatchFn: (w) => adjectiveMatchesSubject(w, picks),
        limit: 27,
        seed: ctx.seed + 2,
        laneTurn: ctx.laneSeeds[id] || 0,
        targetLang: lang,
      });
      return words.map((w) => {
        const inf = inflectNoun(w.targetText, lang, 'nominative', w.targetGender, definiteness);
        const gender = detectNounGender(w.targetText, lang, w.targetGender);
        return {
          key: `w_${w.id}`,
          wordId: w.id,
          text: inf.text,
          reading: w.targetReading ? `${w.targetReading}${isJa ? 'は' : ''}` : '',
          gloss: stripWordNote(w.sourceText),
          grammarNote: inf.note,
          isInflected: inf.isInflected,
          meta: { ...w, gender },
        };
      });
    },
  });

  const makeAdjectiveStep = (id = 'adjective', label = 'Adjective', grammarTag = 'Description') => ({
    id,
    label,
    grammarTag,
    closedClass: false,
    getOptions: (picks, ctx) => {
      const gender =
        picks.subjectNoun?.meta?.gender ||
        picks.opener?.meta?.gender ||
        (picks.subject?.meta?.key === '3sf' || picks.opener?.meta?.key === '3sf' ? 'f' : 'm');
      const words = samplePool(ctx.allWords, {
        pos: 'adjective',
        cefrLevel: ctx.cefrLevel,
        selectedThemes: ctx.selectedThemes,
        pickedThemes: ctx.pickedThemes,
        savedWordIds: ctx.savedWordIds,
        dueWordIds: ctx.dueWordIds,
        preferSaved: ctx.preferSaved,
        semanticMatchFn: (w) => adjectiveMatchesSubject(w, picks),
        limit: 27,
        seed: ctx.seed + 3,
        laneTurn: ctx.laneSeeds[id] || 0,
        targetLang: lang,
      });
      return words.map((w) => {
        const rawAdj = isJa ? stripWordNote(w.targetText).replace(/な$/, '').trim() : w.targetText;
        const agreed = isRomance
          ? agreeRomanceAdjective(rawAdj, lang, gender)
          : { text: stripWordNote(rawAdj), note: '', isInflected: false };
        return {
          key: `w_${w.id}`,
          wordId: w.id,
          text: agreed.text,
          reading: w.targetReading || '',
          gloss: stripWordNote(w.sourceText),
          grammarNote: agreed.note,
          isInflected: agreed.isInflected,
          meta: { ...w, isJaNaAdj: isJa ? isJapaneseNaAdjective(w.targetText) : false },
        };
      });
    },
  });

  const makeTransitiveVerbStep = (
    id = 'verb',
    label = 'Action',
    mode = 'present',
    grammarTag = 'Conjugated Verb',
    subjectKey = 'subject',
    objectKey = 'object'
  ) => ({
    id,
    label,
    grammarTag,
    closedClass: false,
    verbMode: mode,
    getOptions: (picks, ctx) => {
      // If Subject hasn't been picked yet (e.g. German V2 where Verb is Step 2 before Subject Step 3),
      // show clean 1s preview and auto-reconjugate the moment Subject is picked!
      const personKey =
        picks[subjectKey]?.meta?.key ||
        (subjectKey === 'subject' ? picks.opener?.meta?.key : null) ||
        '1s';
      const words = samplePool(ctx.allWords, {
        pos: 'verb',
        cefrLevel: ctx.cefrLevel,
        selectedThemes: ctx.selectedThemes,
        pickedThemes: ctx.pickedThemes,
        savedWordIds: ctx.savedWordIds,
        dueWordIds: ctx.dueWordIds,
        preferSaved: ctx.preferSaved,
        filterFn: isTransitiveWord,
        semanticMatchFn: picks[objectKey]?.meta ? (w) => verbMatchesNoun(w, picks[objectKey].meta) : null,
        limit: 27,
        seed: ctx.seed + (id === 'c2_verb' ? 34 : 4),
        laneTurn: ctx.laneSeeds[id] || 0,
        targetLang: lang,
      });
      return words.map((w) => {
        const conj = conjugateVerbForPerson(w.targetText, lang, personKey, mode);
        return {
          key: `w_${w.id}`,
          wordId: w.id,
          text: conj.text,
          sepPrefix: conj.sepPrefix || '',
          reading: w.targetReading || '',
          gloss: stripWordNote(w.sourceText),
          grammarNote: conj.note,
          isInflected: conj.isInflected,
          verbMode: mode,
          meta: w,
        };
      });
    },
  });

  const baseSteps = (() => {
  switch (blueprintId) {
    /* 0. Dynamic — Free Wind (Generative Open-Ended Drafting) */
    case 'free_wind': {
      const buildOpenerPronouns = () =>
        (PRONOUNS[lang] || PRONOUNS.en).map((p) => ({
          key: `op_p_${p.key}`,
          wordId: PRONOUN_WORD_IDS[p.key] || null,
          text: isJa ? `${p.text}は` : p.text,
          reading: p.reading ? `${p.reading}は` : '',
          gloss: p.gloss,
          grammarNote: isJa ? 'は (topic)' : '',
          isInflected: isJa,
          meta: { ...p, openerKind: 'pronoun' },
        }));

      const buildOpenerTimes = () =>
        attachClosedWordIds(TIME_EXPRESSIONS[lang] || TIME_EXPRESSIONS.en).map((t) => ({
          ...t,
          key: `op_t_${t.key}`,
          meta: { ...t, openerKind: 'time' },
        }));

      const buildOpenerQwords = () =>
        attachClosedWordIds(QUESTION_WORDS[lang] || QUESTION_WORDS.en).map((q) => ({
          ...q,
          key: `op_q_${q.key}`,
          meta: { ...q, openerKind: 'qword' },
        }));

      const buildOpenerPeople = (ctx) => {
        if (!ctx?.allWords?.length) return [];
        const definiteness = ctx.stepDefiniteness?.opener || null;
        const subjWords = samplePool(ctx.allWords, {
          pos: 'noun',
          cefrLevel: ctx.cefrLevel,
          selectedThemes: ctx.selectedThemes,
          pickedThemes: ctx.pickedThemes,
          savedWordIds: ctx.savedWordIds,
          dueWordIds: ctx.dueWordIds,
          preferSaved: ctx.preferSaved,
          filterFn: isAnimateSubjectNoun,
          limit: 16,
          seed: ctx.seed + 19,
          laneTurn: ctx.laneSeeds?.opener || 0,
          targetLang: lang,
        });
        return subjWords.map((w) => {
          const inf = inflectNoun(w.targetText, lang, 'nominative', w.targetGender, definiteness);
          const gender = detectNounGender(w.targetText, lang, w.targetGender);
          return {
            key: `op_n_${w.id}`,
            wordId: w.id,
            text: inf.text,
            reading: w.targetReading ? `${w.targetReading}${isJa ? 'は' : ''}` : '',
            gloss: stripWordNote(w.sourceText),
            grammarNote: inf.note || (isJa ? 'は (topic)' : ''),
            isInflected: inf.isInflected,
            meta: { ...w, key: gender === 'f' ? '3sf' : '3sm', gender, isNounSubject: true, openerKind: 'noun_subject' },
          };
        });
      };

      const buildOpenerConds = (ctx) => {
        if (!ctx?.allWords?.length) return [];
        const condWords = samplePool(ctx.allWords, {
          pos: 'phrase',
          cefrLevel: 'all',
          selectedThemes: ctx.selectedThemes,
          pickedThemes: ctx.pickedThemes,
          savedWordIds: ctx.savedWordIds,
          dueWordIds: ctx.dueWordIds,
          preferSaved: ctx.preferSaved,
          filterFn: (w) => w.cluster === 'conditionals',
          limit: 12,
          seed: ctx.seed + 29,
          laneTurn: ctx.laneSeeds?.opener || 0,
          targetLang: lang,
        });
        return condWords.map((w) => {
          const cleanTarget = stripWordNote(w.targetText);
          const cleanSource = stripWordNote(w.sourceText);
          const punct = isJa ? '、' : ',';
          return {
            key: `op_c_${w.id}`,
            wordId: w.id,
            text: isJa
              ? `${cleanTarget}${cleanTarget.endsWith('、') ? '' : punct}`
              : `${capitalizeFirst(cleanTarget)}${cleanTarget.endsWith(',') ? '' : punct}`,
            reading: w.targetReading ? `${w.targetReading}${isJa ? '、' : ''}` : '',
            gloss: `${capitalizeFirst(cleanSource)}${cleanSource.endsWith(',') ? '' : ','}`,
            grammarNote: '',
            isInflected: false,
            meta: { ...w, openerKind: 'cond' },
          };
        });
      };

      const openerStep = {
        id: 'opener',
        label: 'Start With',
        grammarTag: 'Subject · Time · Question · If…',
        closedClass: true,
        supportsDefiniteness: !isJa,
        defaultDefiniteness: 'definite',
        nounRole: 'nominative',
        getOptions: () => [...buildOpenerPronouns(), ...buildOpenerTimes(), ...buildOpenerQwords()],
        getDriftOptions: (picks, ctx) => [...buildOpenerPeople(ctx), ...buildOpenerConds(ctx)],
        getOptionGroups: (picks, ctx) => [
          { id: 'pronouns', label: 'Pronouns', options: buildOpenerPronouns() },
          { id: 'time', label: 'When?', options: buildOpenerTimes() },
          { id: 'qwords', label: 'Questions', options: buildOpenerQwords() },
          { id: 'people', label: 'People & Creatures', options: buildOpenerPeople(ctx), forceDrift: true },
          { id: 'cond', label: 'If…', options: buildOpenerConds(ctx), forceDrift: true },
        ].filter((g) => g.options.length > 0),
      };

      const openerKind = currentPicks.opener?.meta?.openerKind;
      if (!openerKind) return [openerStep];

      if (isJa) {
        if (openerKind === 'pronoun' || openerKind === 'noun_subject') {
          return [
            openerStep,
            makeObjectNounStep('object', 'Object', 'accusative', 'Object + を'),
            makeTransitiveVerbStep('verb', 'Action', 'present', 'Verb (ます)'),
          ];
        }
        return [
          openerStep,
          makePronounStep('subject', 'Subject', 'Topic + は'),
          makeObjectNounStep('object', 'Object', 'accusative', 'Object + を'),
          makeTransitiveVerbStep('verb', 'Action', 'present', openerKind === 'qword' ? '+ か？' : 'Verb (ます)'),
        ];
      }

      if (openerKind === 'qword') {
        if (isEn) {
          return [
            openerStep,
            makePronounStep('subject', 'Subject', 'Sets do / does'),
            makeTransitiveVerbStep('verb', 'Action', 'infinitive', 'Base verb'),
            makeObjectNounStep('object', 'Object', 'accusative'),
          ];
        }
        return [
          openerStep,
          makeTransitiveVerbStep('verb', 'Action', 'present', isDe ? 'Position 2 (V2!)' : 'Verb'),
          makePronounStep('subject', 'Subject', isDe ? 'Position 3 (after Verb!)' : 'Subject'),
          makeObjectNounStep('object', 'Object', 'accusative'),
        ];
      }

      if (openerKind === 'time' || openerKind === 'cond') {
        if (isDe) {
          return [
            openerStep,
            makeTransitiveVerbStep('verb', 'Action', 'present', 'Position 2 (V2!)'),
            makePronounStep('subject', 'Subject', 'Position 3 (inverted!)'),
            makeObjectNounStep('object', 'Object', 'accusative_indef'),
          ];
        }
        return [
          openerStep,
          makePronounStep('subject', 'Subject'),
          makeTransitiveVerbStep('verb', 'Action', 'present', 'Auto-conjugated'),
          makeObjectNounStep('object', 'Object', 'accusative_indef'),
        ];
      }

      // Subject opener (pronoun or animate noun) -> Unified Dynamic Verb river!
      const freeWindVerbStep = {
        id: 'verb',
        label: 'Verb',
        grammarTag: 'Action · Modal · State · Place',
        closedClass: true,
        getOptions: (picks) => {
          const pKey = picks.opener?.meta?.key || '1s';
          const modalOpts = (MODALS[lang] || MODALS.en).map((m) => ({
            key: `fw_m_${m.key}`,
            wordId: CLOSED_VERB_WORD_IDS[m.key] || null,
            text: m.forms?.[pKey] || m.forms?.['1s'] || '',
            gloss: m.gloss,
            isInflected: true,
            meta: { ...m, verbKind: 'modal' },
          }));
          const beOpt = {
            key: 'fw_l_be',
            wordId: 1,
            text: BE_CONJ[lang]?.[pKey] || 'is',
            gloss: 'am / is / are',
            isInflected: true,
            meta: { key: 'be', verbKind: 'linking' },
          };
          const placeOpts = (PLACE_VERBS[lang] || PLACE_VERBS.en)
            .filter((v) => v.key !== 'be')
            .slice(0, 3)
            .map((v) => {
              const conj = conjugateVerbForPerson(v.base, lang, pKey, 'present');
              return {
                key: `fw_pl_${v.key}`,
                wordId: CLOSED_VERB_WORD_IDS[v.key] || null,
                text: conj.text,
                gloss: v.gloss,
                grammarNote: conj.note,
                isInflected: true,
                meta: { ...v, verbKind: 'place' },
              };
            });
          return [beOpt, ...modalOpts, ...placeOpts];
        },
        getDriftOptions: (picks, ctx) => {
          if (!ctx?.allWords?.length) return [];
          const pKey = picks.opener?.meta?.key || '1s';
          const words = samplePool(ctx.allWords, {
            pos: 'verb',
            cefrLevel: ctx.cefrLevel,
            selectedThemes: ctx.selectedThemes,
            pickedThemes: ctx.pickedThemes,
            savedWordIds: ctx.savedWordIds,
            dueWordIds: ctx.dueWordIds,
            preferSaved: ctx.preferSaved,
            filterFn: (w) => isTransitiveWord(w) || isIntransitiveWord(w),
            limit: 27,
            seed: ctx.seed + 41,
            laneTurn: ctx.laneSeeds?.verb || 0,
            targetLang: lang,
          });
          return words.map((w) => {
            const conj = conjugateVerbForPerson(w.targetText, lang, pKey, 'present');
            const verbKind = isDitransitiveWord(w)
              ? 'ditransitive'
              : isTransitiveWord(w)
              ? 'transitive'
              : 'intransitive';
            return {
              key: `fw_v_${w.id}`,
              wordId: w.id,
              text: conj.text,
              sepPrefix: conj.sepPrefix || '',
              reading: w.targetReading || '',
              gloss: stripWordNote(w.sourceText),
              grammarNote: conj.note,
              isInflected: conj.isInflected,
              verbMode: 'present',
              meta: { ...w, verbKind },
            };
          });
        },
      };

      const verbKind = currentPicks.verb?.meta?.verbKind;
      if (!verbKind) return [openerStep, freeWindVerbStep];

      if (verbKind === 'modal') {
        return isDe
          ? [
              openerStep,
              freeWindVerbStep,
              makeObjectNounStep('object', 'Object', 'accusative_indef', 'Inside bracket (Acc.)'),
              makeTransitiveVerbStep('infVerb', 'Action', 'infinitive', 'Infinitive at END!'),
            ]
          : [
              openerStep,
              freeWindVerbStep,
              makeTransitiveVerbStep('infVerb', 'Action', 'infinitive', 'Infinitive'),
              makeObjectNounStep('object', 'Object', 'accusative_indef'),
            ];
      }

      if (verbKind === 'linking') {
        return [
          openerStep,
          freeWindVerbStep,
          {
            id: 'intensity',
            label: 'Intensity',
            grammarTag: 'Optional Adverb',
            closedClass: true,
            optional: true,
            getOptions: () => attachClosedWordIds(INTENSIFIERS[lang] || INTENSIFIERS.en),
          },
          makeAdjectiveStep(
            'adjective',
            'Adjective',
            isDe ? 'No ending needed!' : isRomance ? 'Agrees with gender' : 'Description'
          ),
        ];
      }

      if (verbKind === 'place') {
        return [
          openerStep,
          freeWindVerbStep,
          {
            id: 'place',
            label: 'Place',
            grammarTag: isDe ? 'in den/ins (Acc.) · im/in der (Dat.)' : 'Location',
            closedClass: false,
            supportsDefiniteness: !isJa,
            defaultDefiniteness: 'definite',
            getNounRole: (picks) =>
              (picks.verb?.meta?.mode || 'motion') === 'motion' ? 'place_motion' : 'place_static',
            getOptions: (picks, ctx) => {
              const mode = picks.verb?.meta?.mode || 'motion';
              const role = mode === 'motion' ? 'place_motion' : 'place_static';
              const definiteness = ctx.stepDefiniteness?.place || null;
              const words = samplePool(ctx.allWords, {
                pos: 'noun',
                cefrLevel: ctx.cefrLevel,
                selectedThemes: ctx.selectedThemes,
                savedWordIds: ctx.savedWordIds,
                preferSaved: ctx.preferSaved,
                filterFn: isPlaceWord,
                limit: 27,
                seed: ctx.seed + 5,
                laneTurn: ctx.laneSeeds?.place || 0,
                targetLang: lang,
              });
              return words.map((w) => {
                const inf = inflectNoun(w.targetText, lang, role, w.targetGender, definiteness);
                return {
                  key: `w_${w.id}`,
                  wordId: w.id,
                  text: inf.text,
                  reading: '',
                  gloss: stripWordNote(w.sourceText),
                  grammarNote: inf.note,
                  isInflected: inf.isInflected,
                  meta: w,
                };
              });
            },
          },
        ];
      }

      if (verbKind === 'intransitive') {
        return [
          openerStep,
          freeWindVerbStep,
          {
            id: 'manner',
            label: 'How?',
            grammarTag: 'Optional Manner',
            closedClass: true,
            optional: true,
            getOptions: () => attachClosedWordIds(MANNER_ADVERBS[lang] || MANNER_ADVERBS.en),
          },
        ];
      }

      // 'transitive' or 'ditransitive' (recipient step inserted below automatically!)
      return [
        openerStep,
        freeWindVerbStep,
        makeObjectNounStep('object', 'Object', 'accusative_indef'),
      ];
    }

    /* 1. A1 — Describing Something */
    case 'describe':
      if (isJa) {
        return [
          makeSubjectNounStep('subjectNoun', 'Topic'),
          { id: 'intensity', label: 'Intensity', grammarTag: 'Adverb', closedClass: true, getOptions: () => attachClosedWordIds(INTENSIFIERS.ja) },
          makeAdjectiveStep('adjective', 'Adjective', '+ です'),
        ];
      }
      return [
        makeSubjectNounStep('subjectNoun', 'Subject'),
        {
          id: 'link',
          label: 'State Verb',
          grammarTag: 'Position 2',
          closedClass: true,
          getOptions: () =>
            (LINKING_VERBS_3S[lang] || LINKING_VERBS_3S.en).map((v) => ({
              ...v,
              wordId: CLOSED_VERB_WORD_IDS[v.key] || null,
              isInflected: true,
            })),
        },
        { id: 'intensity', label: 'Intensity', grammarTag: 'Adverb', closedClass: true, getOptions: () => attachClosedWordIds(INTENSIFIERS[lang] || INTENSIFIERS.en) },
        makeAdjectiveStep('adjective', 'Adjective', isDe ? 'No ending needed!' : isRomance ? 'Agrees with gender' : 'Description'),
      ];

    /* 2. A1 — Simple Action */
    case 'simple_action':
      if (isJa) {
        return [
          makePronounStep('subject', 'Subject', 'Topic + は'),
          makeObjectNounStep('object', 'Object', 'accusative', 'Object + を'),
          makeTransitiveVerbStep('verb', 'Action', 'present', 'Verb at end (ます)'),
        ];
      }
      return [
        makePronounStep('subject', 'Subject'),
        makeTransitiveVerbStep('verb', 'Action', 'present', 'Auto-conjugated'),
        makeObjectNounStep('object', 'Object', 'accusative_indef'),
      ];

    /* 2b. A1 — Everyday Action (Intransitive Verbs + Time & Manner!) */
    case 'daily_habit': {
      const makeIntransitiveVerbStep = (grammarTag) => ({
        id: 'verb',
        label: 'Action',
        grammarTag,
        closedClass: false,
        verbMode: 'present',
        getOptions: (picks, ctx) => {
          const personKey = picks.subject?.meta?.key || '1s';
          const words = samplePool(ctx.allWords, {
            pos: 'verb',
            cefrLevel: ctx.cefrLevel,
            selectedThemes: ctx.selectedThemes,
            savedWordIds: ctx.savedWordIds,
            preferSaved: ctx.preferSaved,
            filterFn: isIntransitiveWord,
            limit: 27,
            seed: ctx.seed + 6,
            laneTurn: ctx.laneSeeds.verb || 0,
            targetLang: lang,
          });
          return words.map((w) => {
            const conj = conjugateVerbForPerson(w.targetText, lang, personKey, 'present');
            return {
              key: `w_${w.id}`,
              wordId: w.id,
              text: conj.text,
              sepPrefix: conj.sepPrefix || '',
              reading: w.targetReading || '',
              gloss: stripWordNote(w.sourceText),
              grammarNote: conj.note,
              isInflected: conj.isInflected,
              verbMode: 'present',
              meta: w,
            };
          });
        },
      });
      const timeStep = {
        id: 'time',
        label: 'When?',
        grammarTag: isDe ? 'Time (before Manner!)' : 'When?',
        closedClass: true,
        getOptions: () =>
          attachClosedWordIds(
            (TIME_EXPRESSIONS[lang] || TIME_EXPRESSIONS.en).map((tItem) => ({
              ...tItem,
              text: isJa ? tItem.text : tItem.text.toLowerCase(),
            }))
          ),
      };
      const mannerStep = {
        id: 'manner',
        label: 'How?',
        grammarTag: 'Manner',
        closedClass: true,
        getOptions: () => attachClosedWordIds(MANNER_ADVERBS[lang] || MANNER_ADVERBS.en),
      };

      if (isJa) {
        return [
          makePronounStep('subject', 'Subject', 'Topic + は'),
          timeStep,
          mannerStep,
          makeIntransitiveVerbStep('Verb at end (ます)'),
        ];
      }
      if (isDe) {
        return [
          makePronounStep('subject', 'Subject'),
          makeIntransitiveVerbStep('Intransitive (Pos. 2)'),
          timeStep,
          mannerStep,
        ];
      }
      return [
        makePronounStep('subject', 'Subject'),
        makeIntransitiveVerbStep('Intransitive Verb'),
        mannerStep,
        timeStep,
      ];
    }

    /* 3. A1 — Have / Need */
    case 'have_need':
      if (isJa) {
        return [
          makePronounStep('subject', 'Subject', 'Topic + は'),
          makeObjectNounStep('object', 'Thing', 'kein_acc', 'Object + が'),
          {
            id: 'haveVerb',
            label: 'Have / Need',
            grammarTag: 'Predicate',
            closedClass: true,
            getOptions: () =>
              HAVE_NEED_VERBS.ja.map((v) => ({
                ...v,
                wordId: CLOSED_VERB_WORD_IDS[v.key] || null,
                isInflected: true,
              })),
          },
        ];
      }
      return [
        makePronounStep('subject', 'Subject'),
        {
          id: 'haveVerb',
          label: 'Have / Need',
          grammarTag: 'Auto-conjugated',
          closedClass: true,
          getOptions: (picks) => {
            const personKey = picks.subject?.meta?.key || '1s';
            return (HAVE_NEED_VERBS[lang] || HAVE_NEED_VERBS.en).map((v) => {
              const conj = conjugateVerbForPerson(v.base, lang, personKey, 'present');
              return {
                key: v.key,
                wordId: CLOSED_VERB_WORD_IDS[v.key] || null,
                text: conj.text,
                gloss: v.gloss,
                grammarNote: conj.note,
                isInflected: conj.isInflected,
                meta: v,
              };
            });
          },
        },
        makeObjectNounStep('object', 'Thing', 'accusative_indef'),
      ];

    /* 4. A1 — Asking a Question (TRUE SENTENCE ORDER!) */
    case 'question':
      if (isJa) {
        return [
          makePronounStep('subject', 'Subject', 'Topic + は'),
          { id: 'qword', label: 'Question Word', grammarTag: 'Where / When / Why', closedClass: true, getOptions: () => attachClosedWordIds(QUESTION_WORDS.ja) },
          makeObjectNounStep('object', 'Object', 'accusative', 'Object + を'),
          makeTransitiveVerbStep('verb', 'Action', 'present', '+ か？'),
        ];
      }
      if (isEn) {
        return [
          { id: 'qword', label: 'Question Word', grammarTag: 'Position 1', closedClass: true, getOptions: () => attachClosedWordIds(QUESTION_WORDS.en) },
          makePronounStep('subject', 'Subject', 'Sets do / does'),
          makeTransitiveVerbStep('verb', 'Action', 'infinitive', 'Base verb'),
          makeObjectNounStep('object', 'Object', 'accusative'),
        ];
      }
      // DE / FR / ES / IT / PT: Question Word -> Verb (Pos. 2!) -> Subject (Pos. 3!) -> Object
      return [
        { id: 'qword', label: 'Question Word', grammarTag: 'Position 1', closedClass: true, getOptions: () => attachClosedWordIds(QUESTION_WORDS[lang] || QUESTION_WORDS.en) },
        makeTransitiveVerbStep('verb', 'Action', 'present', isDe ? 'Position 2 (auto-matches Subject!)' : 'Verb (auto-matches Subject)'),
        makePronounStep('subject', 'Subject', isDe ? 'Position 3 (after Verb!)' : 'Subject'),
        makeObjectNounStep('object', 'Object', 'accusative'),
      ];

    /* 5. A2 — Want / Can / Must (Modal Bracket) */
    case 'modal_bracket':
      if (isJa) {
        return [
          makePronounStep('subject', 'Subject', 'Topic + は'),
          makeObjectNounStep('object', 'Object', 'accusative', 'Object + を'),
          makeTransitiveVerbStep('verb', 'Want to…', 'ja_tai', '〜たいです'),
        ];
      }
      return [
        makePronounStep('subject', 'Subject'),
        {
          id: 'modal',
          label: 'Modal Verb',
          grammarTag: isDe ? 'Position 2 (Bracket open)' : 'Modal',
          closedClass: true,
          getOptions: (picks) => {
            const pKey = picks.subject?.meta?.key || '1s';
            return (MODALS[lang] || MODALS.en).map((m) => ({
              key: m.key,
              wordId: CLOSED_VERB_WORD_IDS[m.key] || null,
              text: m.forms?.[pKey] || m.forms?.['1s'] || '',
              gloss: m.gloss,
              isInflected: true,
              meta: m,
            }));
          },
        },
        ...(isDe
          ? [
              makeObjectNounStep('object', 'Object', 'accusative_indef', 'Inside bracket (Acc.)'),
              makeTransitiveVerbStep('verb', 'Action', 'infinitive', 'Infinitive at END!'),
            ]
          : [
              makeTransitiveVerbStep('verb', 'Action', 'infinitive', 'Infinitive'),
              makeObjectNounStep('object', 'Object', 'accusative_indef'),
            ]),
      ];

    /* 6. A2 — Time First (TRUE V2 ORDER IN GERMAN!) */
    case 'time_v2':
      if (isJa) {
        return [
          { id: 'time', label: 'When?', grammarTag: 'Time First', closedClass: true, getOptions: () => attachClosedWordIds(TIME_EXPRESSIONS.ja) },
          makePronounStep('subject', 'Subject', 'Topic + は'),
          makeObjectNounStep('object', 'Object', 'accusative', 'Object + を'),
          makeTransitiveVerbStep('verb', 'Action', 'present', 'Verb (ます)'),
        ];
      }
      if (isDe) {
        return [
          { id: 'time', label: 'When?', grammarTag: 'Position 1', closedClass: true, getOptions: () => attachClosedWordIds(TIME_EXPRESSIONS.de) },
          makeTransitiveVerbStep('verb', 'Action', 'present', 'Position 2 (V2 · auto-matches Subject!)'),
          makePronounStep('subject', 'Subject', 'Position 3 (inverted!)'),
          makeObjectNounStep('object', 'Object', 'accusative_indef'),
        ];
      }
      return [
        { id: 'time', label: 'When?', grammarTag: 'Position 1', closedClass: true, getOptions: () => attachClosedWordIds(TIME_EXPRESSIONS[lang] || TIME_EXPRESSIONS.en) },
        makePronounStep('subject', 'Subject'),
        makeTransitiveVerbStep('verb', 'Action', 'present', 'Auto-conjugated'),
        makeObjectNounStep('object', 'Object', 'accusative_indef'),
      ];

    /* 7. A2 — Negation */
    case 'negation':
      if (isJa) {
        return [
          makePronounStep('subject', 'Subject', 'Topic + は'),
          makeObjectNounStep('object', 'Object', 'accusative', 'Object + を'),
          makeTransitiveVerbStep('verb', 'Action (Neg.)', 'ja_neg', '〜ません'),
        ];
      }
      return [
        makePronounStep('subject', 'Subject'),
        {
          id: 'haveVerb',
          label: 'Verb',
          grammarTag: isDe ? 'With kein/keine/keinen' : 'Negated Verb',
          closedClass: true,
          getOptions: (picks) => {
            const pKey = picks.subject?.meta?.key || '1s';
            const list = HAVE_NEED_VERBS[lang] || HAVE_NEED_VERBS.en;
            return list.slice(0, 4).map((v) => {
              const neg = formatNegatedVerb(v.base, lang, pKey);
              return {
                key: v.key,
                wordId: CLOSED_VERB_WORD_IDS[v.key] || null,
                text: neg.text,
                gloss: `don't ${v.gloss}`,
                grammarNote: neg.note,
                isInflected: true,
                isNegated: true,
                meta: v,
              };
            });
          },
        },
        makeObjectNounStep('object', 'Negated Thing', 'kein_acc', isDe ? 'kein / keine / keinen' : 'Object'),
      ];

    /* 8. A2 — Going / Being Somewhere (TRUE SOV ORDER IN JAPANESE!) */
    case 'place':
      if (isJa) {
        return [
          makePronounStep('subject', 'Subject', 'Topic + は'),
          {
            id: 'place',
            label: 'Place',
            grammarTag: 'に (to/at) · で (action)',
            closedClass: false,
            getOptions: (picks, ctx) => {
              const mode = picks.placeVerb?.meta?.mode || 'motion';
              const role = mode === 'motion' ? 'place_motion' : 'place_static';
              const words = samplePool(ctx.allWords, {
                pos: 'noun',
                cefrLevel: ctx.cefrLevel,
                selectedThemes: ctx.selectedThemes,
                savedWordIds: ctx.savedWordIds,
                preferSaved: ctx.preferSaved,
                filterFn: isPlaceWord,
                limit: 27,
                seed: ctx.seed + 5,
                laneTurn: ctx.laneSeeds.place || 0,
                targetLang: lang,
              });
              return words.map((w) => {
                const inf = inflectNoun(w.targetText, lang, role);
                return {
                  key: `w_${w.id}`,
                  wordId: w.id,
                  text: inf.text,
                  reading: w.targetReading ? `${w.targetReading}${inf.text.slice(-1)}` : '',
                  gloss: stripWordNote(w.sourceText),
                  grammarNote: inf.note,
                  isInflected: true,
                  meta: w,
                };
              });
            },
          },
          {
            id: 'placeVerb',
            label: 'Go / Be / Work',
            grammarTag: 'Sets に or で automatically!',
            closedClass: true,
            getOptions: () =>
              PLACE_VERBS.ja.map((v) => ({
                ...v,
                wordId: CLOSED_VERB_WORD_IDS[v.key] || null,
                isInflected: true,
                meta: v,
              })),
          },
        ];
      }
      return [
        makePronounStep('subject', 'Subject'),
        {
          id: 'placeVerb',
          label: 'Go / Be / Work',
          grammarTag: isDe ? 'Sets Acc. or Dat.' : 'Verb',
          closedClass: true,
          getOptions: (picks) => {
            const pKey = picks.subject?.meta?.key || '1s';
            return (PLACE_VERBS[lang] || PLACE_VERBS.en).map((v) => {
              const conj =
                v.key === 'be'
                  ? { text: BE_CONJ[lang]?.[pKey] || 'is', note: '' }
                  : conjugateVerbForPerson(v.base, lang, pKey, 'present');
              return {
                key: v.key,
                wordId: CLOSED_VERB_WORD_IDS[v.key] || null,
                text: conj.text,
                gloss: v.gloss,
                grammarNote: conj.note,
                isInflected: true,
                meta: v,
              };
            });
          },
        },
        {
          id: 'place',
          label: 'Place',
          grammarTag: isDe ? 'in den/ins (Acc.) · im/in der (Dat.)' : 'Location',
          closedClass: false,
          supportsDefiniteness: !isJa,
          defaultDefiniteness: 'definite',
          getNounRole: (picks) =>
            (picks.placeVerb?.meta?.mode || 'motion') === 'motion'
              ? 'place_motion'
              : 'place_static',
          getOptions: (picks, ctx) => {
            const mode = picks.placeVerb?.meta?.mode || 'motion';
            const role = mode === 'motion' ? 'place_motion' : 'place_static';
            const definiteness = ctx.stepDefiniteness?.place || null;
            const words = samplePool(ctx.allWords, {
              pos: 'noun',
              cefrLevel: ctx.cefrLevel,
              selectedThemes: ctx.selectedThemes,
              savedWordIds: ctx.savedWordIds,
              preferSaved: ctx.preferSaved,
              filterFn: isPlaceWord,
              limit: 27,
              seed: ctx.seed + 5,
              laneTurn: ctx.laneSeeds.place || 0,
              targetLang: lang,
            });
            return words.map((w) => {
              const inf = inflectNoun(w.targetText, lang, role, w.targetGender, definiteness);
              return {
                key: `w_${w.id}`,
                wordId: w.id,
                text: inf.text,
                reading: '',
                gloss: stripWordNote(w.sourceText),
                grammarNote: inf.note,
                isInflected: inf.isInflected,
                meta: w,
              };
            });
          },
        },
      ];

    /* 9. B1 — Because… (Reason) */
    case 'because':
      if (isJa) {
        return [
          makePronounStep('subject', 'Who?', 'Topic + は'),
          makeAdjectiveStep('adjective', 'Reason (Adjective)', '+ から (because)'),
          { id: 'starter', label: 'Result Clause', grammarTag: 'Main Action', closedClass: true, getOptions: () => BECAUSE_STARTERS.ja },
        ];
      }
      return [
        { id: 'starter', label: 'Main Clause', grammarTag: 'Result', closedClass: true, getOptions: () => BECAUSE_STARTERS[lang] || BECAUSE_STARTERS.en },
        makePronounStep('subject', 'Because who?', isDe ? 'After „weil“' : 'Sub-subject'),
        makeAdjectiveStep('adjective', 'Reason (Adjective)', isDe ? 'Verb „bin/ist“ jumps to END!' : 'Reason'),
      ];

    /* 10. B1 — If… Then… (TRUE V2 ORDER IN GERMAN!) */
    case 'conditional': {
      const makeConditionalStep = (grammarTag) => ({
        id: 'cond',
        label: 'If-Condition',
        grammarTag,
        closedClass: false,
        getOptions: (picks, ctx) => {
          const words = samplePool(ctx.allWords, {
            pos: 'phrase',
            cefrLevel: 'all',
            selectedThemes: ctx.selectedThemes,
            pickedThemes: ctx.pickedThemes,
            savedWordIds: ctx.savedWordIds,
            dueWordIds: ctx.dueWordIds,
            preferSaved: ctx.preferSaved,
            filterFn: (w) => w.cluster === 'conditionals',
            limit: 18,
            seed: ctx.seed + 17,
            laneTurn: ctx.laneSeeds?.cond || 0,
            targetLang: lang,
          });
          if (!words.length) {
            return CONDITIONAL_CLAUSES[lang] || CONDITIONAL_CLAUSES.en;
          }
          return words.map((w) => {
            const cleanTarget = stripWordNote(w.targetText);
            const cleanSource = stripWordNote(w.sourceText);
            const punct = isJa ? '、' : ',';
            const displayText = isJa
              ? `${cleanTarget}${cleanTarget.endsWith('、') ? '' : punct}`
              : `${capitalizeFirst(cleanTarget)}${cleanTarget.endsWith(',') ? '' : punct}`;
            const displayGloss = `${capitalizeFirst(cleanSource)}${cleanSource.endsWith(',') ? '' : ','}`;
            return {
              key: `cond_${w.id}`,
              wordId: w.id,
              text: displayText,
              reading: w.targetReading ? `${w.targetReading}${isJa ? '、' : ''}` : '',
              gloss: displayGloss,
              grammarNote: '',
              isInflected: false,
              meta: w,
            };
          });
        },
      });

      if (isJa) {
        return [
          makeConditionalStep('〜ば / 〜たら'),
          makeObjectNounStep('object', 'Object', 'accusative', 'Object + を'),
          makeTransitiveVerbStep('verb', 'Then Action', 'present', 'Verb (ます)'),
        ];
      }
      if (isDe) {
        return [
          makeConditionalStep('Wenn … (verb-final)'),
          makeTransitiveVerbStep('verb', 'Then Action', 'present', 'Verb right after comma (V2!)'),
          makePronounStep('subject', 'Who?', 'After Verb (V2!)'),
          makeObjectNounStep('object', 'Object', 'accusative_indef'),
        ];
      }
      return [
        makeConditionalStep('Condition'),
        makePronounStep('subject', 'Who?'),
        makeTransitiveVerbStep('verb', 'Then Action', 'present', 'Auto-conjugated'),
        makeObjectNounStep('object', 'Object', 'accusative_indef'),
      ];
    }

    /* 11. B1 — Opinion (that / dass) */
    case 'opinion_dass': {
      const OPINION_VERB_IDS = {
        think: 261,
        think2: 261,
        believe: 868,
        hope: 329,
        know: 262,
        find: 60,
        say: 6,
        hear: 267,
      };
      const mapOpinionOpeners = (list) =>
        (list || []).map((item) => ({
          ...item,
          wordId: OPINION_VERB_IDS[item.key] || null,
          isInflected: true,
        }));

      if (isJa) {
        return [
          makeSubjectNounStep('subjectNoun', 'Topic'),
          makeAdjectiveStep('adjective', 'Opinion (Adjective)', 'Description'),
          { id: 'opener', label: 'I think / believe', grammarTag: 'と + 思います', closedClass: true, getOptions: () => mapOpinionOpeners(OPINION_OPENERS.ja) },
        ];
      }
      return [
        { id: 'opener', label: 'Opinion Opener', grammarTag: isDe ? '+ , dass' : '+ that', closedClass: true, getOptions: () => mapOpinionOpeners(OPINION_OPENERS[lang] || OPINION_OPENERS.en) },
        makeSubjectNounStep('subjectNoun', 'Topic'),
        makeAdjectiveStep('adjective', 'Opinion (Adjective)', isDe ? '„ist“ jumps to END!' : isRomance ? 'Agrees with gender' : 'Description'),
      ];
    }

    /* 12. B2 — Would / Polite Wish */
    case 'hypothetical':
      if (isJa) {
        return [
          makePronounStep('subject', 'Subject', 'Topic + は'),
          makeObjectNounStep('object', 'Object', 'accusative', 'Object + を'),
          makeTransitiveVerbStep('verb', 'Would love to…', 'ja_te_mitai', '〜てみたいです'),
        ];
      }
      return [
        makePronounStep('subject', 'Subject'),
        {
          id: 'hyp',
          label: 'Would / Could',
          grammarTag: isDe ? 'Konjunktiv II (Pos. 2)' : 'Conditional',
          closedClass: true,
          getOptions: (picks) => {
            const pKey = picks.subject?.meta?.key || '1s';
            return (HYPOTHETICAL_AUX[lang] || HYPOTHETICAL_AUX.en).map((h) => ({
              key: h.key,
              text: h.forms ? h.forms[pKey] || h.forms['1s'] : h.text,
              gloss: h.gloss,
              isInflected: true,
              meta: h,
            }));
          },
        },
        ...(isDe
          ? [
              makeObjectNounStep('object', 'Object', 'accusative_indef', 'Accusative'),
              makeTransitiveVerbStep('verb', 'Action', 'infinitive', 'Infinitive at END!'),
            ]
          : [
              makeTransitiveVerbStep('verb', 'Action', 'infinitive', 'Infinitive'),
              makeObjectNounStep('object', 'Object', 'accusative_indef'),
            ]),
      ];

    default:
      return [];
  }
  })();

  // 1. Dynamically bloom an optional Recipient (Indirect Object) step whenever a ditransitive verb is chosen
  const stepsOut = [...baseSteps];
  const activeVerbMeta =
    currentPicks.verb?.meta?.enText
      ? currentPicks.verb.meta
      : currentPicks.infVerb?.meta?.enText
      ? currentPicks.infVerb.meta
      : null;
  if (
    activeVerbMeta &&
    isDitransitiveWord(activeVerbMeta) &&
    stepsOut.some((s) => s.id === 'object') &&
    !stepsOut.some((s) => s.id === 'recipient')
  ) {
    const objIdx = stepsOut.findIndex((s) => s.id === 'object');
    const recStep = makeRecipientStep('recipient', 'To Whom?');
    // DE & JA place Recipient BEFORE Object; EN & Romance place "to [Recipient]" AFTER Object
    if (isDe || isJa) {
      stepsOut.splice(objIdx, 0, recStep);
    } else {
      stepsOut.splice(objIdx + 1, 0, recStep);
    }
  }

  // 2. Append live user-requested extensions (Time, Manner, Connector + Clause 2)
  if (extensions?.addTime && !stepsOut.some((s) => s.id === 'extTime' || s.id === 'time')) {
    stepsOut.push({
      id: 'extTime',
      label: 'When?',
      grammarTag: 'Added Time',
      closedClass: true,
      getOptions: () =>
        attachClosedWordIds(
          (TIME_EXPRESSIONS[lang] || TIME_EXPRESSIONS.en).map((tItem) => ({
            ...tItem,
            text: isJa ? tItem.text : tItem.text.toLowerCase(),
          }))
        ),
    });
  }

  if (extensions?.addManner && !stepsOut.some((s) => s.id === 'extManner' || s.id === 'manner')) {
    stepsOut.push({
      id: 'extManner',
      label: 'How?',
      grammarTag: 'Added Manner',
      closedClass: true,
      getOptions: () => attachClosedWordIds(MANNER_ADVERBS[lang] || MANNER_ADVERBS.en),
    });
  }

  if (extensions?.addConnector) {
    stepsOut.push({
      id: 'connector',
      label: 'Connector',
      grammarTag: isDe ? 'und/aber (V2) · weil/obwohl (Verb end!)' : 'Join Clause 2',
      closedClass: true,
      getOptions: () =>
        (CLAUSE_CONNECTORS[lang] || CLAUSE_CONNECTORS.en).map((c) => ({
          ...c,
          isInflected: false,
          meta: c,
        })),
    });
    if (currentPicks.connector) {
      const isDeVerbFinal = isDe && currentPicks.connector?.meta?.deOrder === 'verb_final';
      stepsOut.push(makePronounStep('c2_subject', 'Clause 2 · Subject', isJa ? 'Topic + は' : 'Who?'));
      if (isJa || isDeVerbFinal) {
        stepsOut.push(
          makeObjectNounStep(
            'c2_object',
            'Clause 2 · Object',
            isJa ? 'accusative' : 'accusative_indef',
            isJa ? 'Object + を' : 'Accusative',
            'c2_verb'
          )
        );
        stepsOut.push(
          makeTransitiveVerbStep(
            'c2_verb',
            'Clause 2 · Action',
            'present',
            isDeVerbFinal ? 'Verb at END (subordinate!)' : 'Verb (ます)',
            'c2_subject',
            'c2_object'
          )
        );
      } else {
        stepsOut.push(
          makeTransitiveVerbStep(
            'c2_verb',
            'Clause 2 · Action',
            'present',
            'Auto-conjugated',
            'c2_subject',
            'c2_object'
          )
        );
        stepsOut.push(
          makeObjectNounStep(
            'c2_object',
            'Clause 2 · Object',
            'accusative_indef',
            isDe ? 'Accusative' : 'Direct Object',
            'c2_verb'
          )
        );
      }
    }
  }

  return stepsOut;
}

/* ============================================================================
 * LIVE DEPENDENT RE-INFLECTION (when Subject/PlaceVerb is picked AFTER Verb/Place!)
 * ========================================================================== */
export function reconcileDependentPicks(picks, changedStepId, lang, stepDefiniteness = null) {
  const next = { ...picks };

  // When Subject is chosen/changed, re-conjugate any already-picked verb/modal/hyp/placeVerb in place!
  if (changedStepId === 'subject' && next.subject?.meta?.key) {
    const pKey = next.subject.meta.key;
    if (next.verb?.meta?.targetText && next.verb.verbMode !== 'infinitive') {
      const conj = conjugateVerbForPerson(next.verb.meta.targetText, lang, pKey, next.verb.verbMode || 'present');
      next.verb = {
        ...next.verb,
        text: conj.text,
        sepPrefix: conj.sepPrefix || '',
        grammarNote: conj.note,
        isInflected: conj.isInflected,
      };
    }
    if (next.haveVerb?.meta?.base) {
      if (next.haveVerb.isNegated) {
        const neg = formatNegatedVerb(next.haveVerb.meta.base, lang, pKey);
        next.haveVerb = { ...next.haveVerb, text: neg.text, grammarNote: neg.note, isInflected: true };
      } else {
        const conj = conjugateVerbForPerson(next.haveVerb.meta.base, lang, pKey, 'present');
        next.haveVerb = { ...next.haveVerb, text: conj.text, grammarNote: conj.note, isInflected: conj.isInflected };
      }
    }
    if (next.modal?.meta?.forms) {
      next.modal = { ...next.modal, text: next.modal.meta.forms[pKey] || next.modal.text };
    }
    if (next.hyp?.meta?.forms) {
      next.hyp = { ...next.hyp, text: next.hyp.meta.forms[pKey] || next.hyp.text };
    }
    if (next.placeVerb?.meta?.base) {
      const v = next.placeVerb.meta;
      const conj =
        v.key === 'be'
          ? { text: BE_CONJ[lang]?.[pKey] || 'is', note: '' }
          : conjugateVerbForPerson(v.base, lang, pKey, 'present');
      next.placeVerb = { ...next.placeVerb, text: conj.text, grammarNote: conj.note };
    }
    if (['fr', 'es', 'it', 'pt'].includes(lang) && next.adjective?.meta?.targetText) {
      const gender = pKey === '3sf' ? 'f' : 'm';
      const agreed = agreeRomanceAdjective(next.adjective.meta.targetText, lang, gender);
      next.adjective = {
        ...next.adjective,
        text: agreed.text,
        grammarNote: agreed.note,
        isInflected: agreed.isInflected,
      };
    }
  }

  // When PlaceVerb is chosen/changed (e.g. Japanese SOV Step 3, or editing German Step 2), re-inflect Place in place!
  if (changedStepId === 'placeVerb' && next.place?.meta?.targetText) {
    const mode = next.placeVerb?.meta?.mode || 'motion';
    const role = mode === 'motion' ? 'place_motion' : 'place_static';
    const inf = inflectNoun(
      next.place.meta.targetText,
      lang,
      role,
      next.place.meta.targetGender,
      stepDefiniteness?.place || null
    );
    next.place = {
      ...next.place,
      text: inf.text,
      reading: next.place.meta.targetReading
        ? `${next.place.meta.targetReading}${lang === 'ja' ? inf.text.slice(-1) : ''}`
        : '',
      grammarNote: inf.note,
      isInflected: inf.isInflected,
    };
  }

  // When SubjectNoun is changed in Romance describe/opinion, re-agree already-picked Adjective!
  if (
    changedStepId === 'subjectNoun' &&
    ['fr', 'es', 'it', 'pt'].includes(lang) &&
    next.adjective?.meta?.targetText
  ) {
    const gender = next.subjectNoun?.meta?.gender || 'm';
    const agreed = agreeRomanceAdjective(next.adjective.meta.targetText, lang, gender);
    next.adjective = {
      ...next.adjective,
      text: agreed.text,
      grammarNote: agreed.note,
      isInflected: agreed.isInflected,
    };
  }

  // When Free Wind opener is changed, re-conjugate verb/modal/be/placeVerb if still a subject opener,
  // or clear incompatible downstream picks if switching between subject / time / qword / cond
  if (changedStepId === 'opener' && next.opener?.meta) {
    const kind = next.opener.meta.openerKind;
    const isSubjOpener = kind === 'pronoun' || kind === 'noun_subject';
    if (isSubjOpener && next.opener.meta.key) {
      const pKey = next.opener.meta.key;
      if (next.verb?.meta?.verbKind === 'modal' && next.verb.meta.forms) {
        next.verb = { ...next.verb, text: next.verb.meta.forms[pKey] || next.verb.text };
      } else if (next.verb?.meta?.verbKind === 'linking') {
        next.verb = { ...next.verb, text: BE_CONJ[lang]?.[pKey] || next.verb.text };
      } else if (next.verb?.meta?.verbKind === 'place' && next.verb.meta.base) {
        const conj = conjugateVerbForPerson(next.verb.meta.base, lang, pKey, 'present');
        next.verb = { ...next.verb, text: conj.text, grammarNote: conj.note };
      } else if (next.verb?.meta?.targetText && next.verb.verbMode !== 'infinitive') {
        const conj = conjugateVerbForPerson(next.verb.meta.targetText, lang, pKey, next.verb.verbMode || 'present');
        next.verb = {
          ...next.verb,
          text: conj.text,
          sepPrefix: conj.sepPrefix || '',
          grammarNote: conj.note,
          isInflected: conj.isInflected,
        };
      }
      if (['fr', 'es', 'it', 'pt'].includes(lang) && next.adjective?.meta?.targetText) {
        const gender = next.opener.meta.gender || (pKey === '3sf' ? 'f' : 'm');
        const agreed = agreeRomanceAdjective(next.adjective.meta.targetText, lang, gender);
        next.adjective = { ...next.adjective, text: agreed.text, grammarNote: agreed.note, isInflected: agreed.isInflected };
      }
      delete next.subject;
    } else if (!isSubjOpener) {
      delete next.intensity;
      delete next.adjective;
      delete next.place;
      delete next.manner;
      delete next.infVerb;
      if (next.verb?.meta?.verbKind && !['transitive', 'ditransitive'].includes(next.verb.meta.verbKind)) {
        delete next.verb;
      }
    }
  }

  // When Verb changes, clear recipient if no longer ditransitive, and clear incompatible Free Wind slots
  if (changedStepId === 'verb') {
    const vMeta = next.verb?.meta;
    if (!isDitransitiveWord(vMeta)) {
      delete next.recipient;
    }
    const vKind = vMeta?.verbKind;
    if (vKind) {
      if (vKind !== 'modal') delete next.infVerb;
      if (vKind !== 'linking') {
        delete next.intensity;
        delete next.adjective;
      }
      if (vKind !== 'place') delete next.place;
      if (vKind !== 'intransitive') delete next.manner;
      if (!['transitive', 'ditransitive', 'modal'].includes(vKind)) delete next.object;
    }
  }

  // When Clause 2 Subject changes, re-conjugate Clause 2 Verb in place
  if (changedStepId === 'c2_subject' && next.c2_subject?.meta?.key && next.c2_verb?.meta?.targetText) {
    const pKey = next.c2_subject.meta.key;
    const conj = conjugateVerbForPerson(next.c2_verb.meta.targetText, lang, pKey, 'present');
    next.c2_verb = {
      ...next.c2_verb,
      text: conj.text,
      sepPrefix: conj.sepPrefix || '',
      grammarNote: conj.note,
      isInflected: conj.isInflected,
    };
  }

  return next;
}

/* ============================================================================
 * SENTENCE ASSEMBLER (orders tokens in true native grammar + separable prefixes!)
 * ========================================================================== */
function capitalizeFirst(str = '') {
  if (!str) return '';
  if (/^[¿¡]/.test(str)) return str[0] + str[1].toUpperCase() + str.slice(2);
  return str[0].toUpperCase() + str.slice(1);
}

export function assembleSentence(blueprintId, lang, picks = {}, extensions = {}) {
  const isJa = lang === 'ja';
  const isDe = lang === 'de';
  const isEn = lang === 'en';

  const tok = (stepId, fallbackLabel, override = null) => {
    const p = picks[stepId];
    if (!p && !override) {
      return { id: stepId, placeholder: fallbackLabel };
    }
    const text = override?.text ?? p?.text ?? '';
    return {
      id: stepId,
      text,
      reading: override?.reading ?? p?.reading ?? '',
      gloss: override?.gloss ?? p?.gloss ?? '',
      wordId: p?.wordId,
      grammarNote: override?.grammarNote ?? p?.grammarNote ?? '',
      highlight: Boolean(override?.highlight || p?.grammarNote),
      attachPrev: override?.attachPrev ?? p?.attachPrev ?? false,
      attachNext: override?.attachNext ?? p?.attachNext ?? false,
    };
  };

  const fixed = (id, text, gloss, extra = {}) => ({
    id,
    text,
    gloss,
    fixed: true,
    ...extra,
  });

  // Append German separable prefix at clause end if the chosen conjugated verb has one!
  const maybeSepPrefix = (verbKey = 'verb') =>
    isDe && picks[verbKey]?.sepPrefix
      ? [
          fixed(`sep_prefix_${verbKey}`, picks[verbKey].sepPrefix, '', {
            highlight: true,
            grammarNote: `Separable prefix „${picks[verbKey].sepPrefix}“ → end!`,
          }),
        ]
      : [];

  let tokens = [];
  let punct = isJa ? '。' : '.';

  switch (blueprintId) {
    case 'free_wind': {
      const openerKind = picks.opener?.meta?.openerKind;
      if (!openerKind) {
        tokens = [tok('opener', 'Start anywhere…')];
        break;
      }
      if (isJa) {
        if (openerKind === 'pronoun' || openerKind === 'noun_subject') {
          tokens = [tok('opener', 'Topicは'), tok('object', 'Objectを'), tok('verb', 'Verbます')];
        } else if (openerKind === 'qword') {
          tokens = [
            tok('subject', 'Whoは'),
            tok('opener', 'Where / Why'),
            tok('object', 'Objectを'),
            tok('verb', 'Verbます'),
            fixed('ka', 'か', '?', { attachPrev: true }),
          ];
          punct = '？';
        } else {
          tokens = [
            tok('opener', 'When / If'),
            tok('subject', 'Whoは'),
            tok('object', 'Objectを'),
            tok('verb', 'Verbます'),
          ];
        }
        break;
      }

      if (openerKind === 'qword') {
        punct = '?';
        if (isEn) {
          const doAux = ['3sm', '3sf'].includes(picks.subject?.meta?.key) ? 'does' : 'do';
          tokens = [
            tok('opener', 'Question'),
            fixed('do', doAux, doAux, { highlight: true }),
            tok('subject', 'Who'),
            tok('verb', 'Action'),
            tok('object', 'Object'),
          ];
        } else {
          const esOpen = lang === 'es' ? [fixed('open_q', '¿', '', { attachNext: true })] : [];
          tokens = [
            ...esOpen,
            tok('opener', 'Question'),
            tok('verb', 'Verb'),
            tok('subject', 'Who'),
            tok('object', 'Object'),
            ...maybeSepPrefix('verb'),
          ];
        }
        break;
      }

      if (openerKind === 'time' || openerKind === 'cond') {
        if (isDe) {
          tokens = [
            tok('opener', 'Time / If'),
            tok('verb', 'Verb (V2)'),
            tok('subject', 'Who'),
            tok('object', 'Object'),
            ...maybeSepPrefix('verb'),
          ];
        } else {
          tokens = [
            tok('opener', 'Time / If'),
            tok('subject', 'Who'),
            tok('verb', 'Verb'),
            tok('object', 'Object'),
          ];
        }
        break;
      }

      const verbKind = picks.verb?.meta?.verbKind;
      if (!verbKind) {
        tokens = [tok('opener', 'Subject'), tok('verb', 'Verb')];
      } else if (verbKind === 'modal') {
        tokens = isDe
          ? [
              tok('opener', 'Subject'),
              tok('verb', 'Modal'),
              tok('object', 'Object'),
              tok('infVerb', 'Verb (End)'),
            ]
          : [
              tok('opener', 'Subject'),
              tok('verb', 'Modal'),
              tok('infVerb', 'Action'),
              tok('object', 'Object'),
            ];
      } else if (verbKind === 'linking') {
        tokens = [
          tok('opener', 'Subject'),
          tok('verb', 'is'),
          ...(picks.intensity ? [tok('intensity', 'very')] : []),
          tok('adjective', 'Adjective'),
        ];
      } else if (verbKind === 'place') {
        tokens = [
          tok('opener', 'Subject'),
          tok('verb', 'go / am'),
          tok('place', 'Place'),
          ...maybeSepPrefix('verb'),
        ];
      } else if (verbKind === 'intransitive') {
        tokens = [
          tok('opener', 'Subject'),
          tok('verb', 'Verb'),
          ...(picks.manner ? [tok('manner', 'How?')] : []),
          ...maybeSepPrefix('verb'),
        ];
      } else {
        tokens = [
          tok('opener', 'Subject'),
          tok('verb', 'Verb'),
          tok('object', 'Object'),
          ...maybeSepPrefix('verb'),
        ];
      }
      break;
    }

    case 'describe':
      if (isJa) {
        tokens = [
          tok('subjectNoun', 'Topicは'),
          tok('intensity', 'とても'),
          tok('adjective', 'Adjective'),
          fixed('desu', 'です', 'is'),
        ];
      } else {
        tokens = [
          tok('subjectNoun', 'Subject'),
          tok('link', 'is'),
          tok('intensity', 'very'),
          tok('adjective', 'Adjective'),
        ];
      }
      break;

    case 'simple_action':
      if (isJa) {
        tokens = [tok('subject', 'Whoは'), tok('object', 'Objectを'), tok('verb', 'Verbます')];
      } else {
        tokens = [tok('subject', 'Subject'), tok('verb', 'Verb'), tok('object', 'Object'), ...maybeSepPrefix()];
      }
      break;

    case 'daily_habit':
      if (isJa) {
        tokens = [tok('subject', 'Whoは'), tok('time', '今日'), tok('manner', 'ゆっくり'), tok('verb', 'Verbます')];
      } else if (isDe) {
        tokens = [tok('subject', 'Subject'), tok('verb', 'Verb'), tok('time', 'heute'), tok('manner', 'gern'), ...maybeSepPrefix()];
      } else {
        tokens = [tok('subject', 'Subject'), tok('verb', 'Verb'), tok('manner', 'well'), tok('time', 'today')];
      }
      break;

    case 'have_need':
      if (isJa) {
        const hv = picks.haveVerb;
        const obj = picks.object;
        const objOverride =
          hv?.particle && obj ? { text: `${obj.text.slice(0, -1)}${hv.particle}` } : null;
        tokens = [tok('subject', 'Whoは'), tok('object', 'Thingが', objOverride), tok('haveVerb', 'あります')];
      } else {
        tokens = [tok('subject', 'Subject'), tok('haveVerb', 'have/need'), tok('object', 'Thing')];
      }
      break;

    case 'question':
      punct = isJa ? 'か？' : '?';
      if (isJa) {
        tokens = [tok('subject', 'Whoは'), tok('qword', 'どこで'), tok('object', 'Objectを'), tok('verb', 'Verbます')];
      } else if (isEn) {
        const pKey = picks.subject?.meta?.key;
        const aux = pKey === '3sm' || pKey === '3sf' ? 'does' : 'do';
        tokens = [tok('qword', 'Where'), fixed('aux', aux, aux), tok('subject', 'Subject'), tok('verb', 'Verb'), tok('object', 'Object')];
      } else if (isDe) {
        tokens = [
          tok('qword', 'Wo'),
          tok('verb', 'Verb (Pos. 2)', picks.verb ? { highlight: true } : null),
          tok('subject', 'Subject (Pos. 3)'),
          tok('object', 'Object'),
          ...maybeSepPrefix(),
        ];
      } else {
        tokens = [tok('qword', 'Where'), tok('verb', 'Verb'), tok('subject', 'Subject'), tok('object', 'Object')];
      }
      break;

    case 'modal_bracket':
      if (isJa) {
        tokens = [tok('subject', 'Whoは'), tok('object', 'Objectを'), tok('verb', 'Verbたいです')];
      } else if (isDe) {
        tokens = [
          tok('subject', 'Subject'),
          tok('modal', 'Modal (Pos. 2)'),
          tok('object', 'Object (Acc.)'),
          tok('verb', 'Infinitive (End!)', picks.verb ? { highlight: true } : null),
        ];
      } else {
        tokens = [tok('subject', 'Subject'), tok('modal', 'Modal'), tok('verb', 'Infinitive'), tok('object', 'Object')];
      }
      break;

    case 'time_v2':
      if (isJa) {
        tokens = [tok('time', '今日'), tok('subject', 'Whoは'), tok('object', 'Objectを'), tok('verb', 'Verbます')];
      } else if (isDe) {
        tokens = [
          tok('time', 'Heute'),
          tok('verb', 'Verb (Pos. 2!)', picks.verb ? { highlight: true } : null),
          tok('subject', 'Subject (Pos. 3)'),
          tok('object', 'Object'),
          ...maybeSepPrefix(),
        ];
      } else {
        tokens = [tok('time', 'Today'), tok('subject', 'Subject'), tok('verb', 'Verb'), tok('object', 'Object')];
      }
      break;

    case 'negation':
      if (isJa) {
        tokens = [tok('subject', 'Whoは'), tok('object', 'Objectを'), tok('verb', 'Verbません')];
      } else {
        tokens = [tok('subject', 'Subject'), tok('haveVerb', 'Verb'), tok('object', 'Object')];
      }
      break;

    case 'place':
      if (isJa) {
        tokens = [tok('subject', 'Whoは'), tok('place', 'Placeに/で'), tok('placeVerb', '行きます')];
      } else {
        tokens = [tok('subject', 'Subject'), tok('placeVerb', 'Verb'), tok('place', 'Place')];
      }
      break;

    case 'because': {
      const pKey = picks.subject?.meta?.key || '1s';
      const beForm = BE_CONJ[lang]?.[pKey] || 'is';
      if (isJa) {
        const isNa = Boolean(picks.adjective?.meta?.isJaNaAdj);
        tokens = [
          tok('subject', 'Whoは'),
          tok('adjective', 'Adjective'),
          fixed('kara', isNa ? 'だから、' : 'から、', 'because', isNa ? { highlight: true, grammarNote: 'na-adj + だ + から' } : {}),
          tok('starter', 'Main clause'),
        ];
      } else if (isDe) {
        tokens = [
          tok('starter', 'Main clause'),
          fixed('weil', ', weil', 'because', { attachPrev: true }),
          tok('subject', 'who'),
          tok('adjective', 'Adjective'),
          fixed('be_end', beForm, 'am/is/are', {
            highlight: true,
            grammarNote: `weil → „${beForm}“ moves to the end!`,
          }),
        ];
      } else {
        tokens = [
          tok('starter', 'Main clause'),
          fixed('because', BECAUSE_CONJ[lang] || 'because', 'because'),
          tok('subject', 'who'),
          fixed('be', beForm, 'am/is/are'),
          tok('adjective', 'Adjective'),
        ];
      }
      break;
    }

    case 'conditional':
      if (isJa) {
        tokens = [tok('cond', '条件があれば、'), tok('object', 'Objectを'), tok('verb', 'Verbます')];
      } else if (isDe) {
        tokens = [
          tok('cond', 'Wenn … ,'),
          tok('verb', 'Verb (V2!)', picks.verb ? { highlight: true } : null),
          tok('subject', 'Subject'),
          tok('object', 'Object'),
          ...maybeSepPrefix(),
        ];
      } else {
        tokens = [tok('cond', 'If … ,'), tok('subject', 'Subject'), tok('verb', 'Verb'), tok('object', 'Object')];
      }
      break;

    case 'opinion_dass':
      if (isJa) {
        const isNa = Boolean(picks.adjective?.meta?.isJaNaAdj);
        tokens = [
          tok('subjectNoun', 'Topicは'),
          tok('adjective', 'Adjective'),
          ...(isNa ? [fixed('da', 'だ', '', { highlight: true, grammarNote: 'na-adj + だ + と' })] : []),
          tok('opener', 'と思います'),
        ];
      } else if (isDe) {
        tokens = [
          tok('opener', 'Ich glaube'),
          fixed('dass', ', dass', 'that', { attachPrev: true }),
          tok('subjectNoun', 'Topic'),
          tok('adjective', 'Adjective'),
          fixed('ist_end', 'ist', 'is', {
            highlight: true,
            grammarNote: 'dass → „ist“ moves to the end!',
          }),
        ];
      } else {
        tokens = [
          tok('opener', 'I think'),
          fixed('that', THAT_CONJ[lang] || 'that', 'that'),
          tok('subjectNoun', 'Topic'),
          fixed('is', BE_CONJ[lang]?.['3sm'] || 'is', 'is'),
          tok('adjective', 'Adjective'),
        ];
      }
      break;

    case 'hypothetical':
      if (isJa) {
        tokens = [tok('subject', 'Whoは'), tok('object', 'Objectを'), tok('verb', 'Verbてみたいです')];
      } else if (isDe) {
        tokens = [
          tok('subject', 'Subject'),
          tok('hyp', 'würde gern'),
          tok('object', 'Object (Acc.)'),
          tok('verb', 'Infinitive (End!)', picks.verb ? { highlight: true } : null),
        ];
      } else {
        tokens = [tok('subject', 'Subject'), tok('hyp', 'would like to'), tok('verb', 'Infinitive'), tok('object', 'Object')];
      }
      break;

    default:
      break;
  }

  // Insert optional Recipient (Indirect Object) in native position if picked
  if (picks.recipient && !tokens.some((t) => t.id === 'recipient')) {
    const objIdx = tokens.findIndex((t) => t.id === 'object');
    if (objIdx !== -1) {
      const recTok = tok('recipient', 'To Whom?');
      if (isDe || isJa) {
        tokens.splice(objIdx, 0, recTok);
      } else {
        tokens.splice(objIdx + 1, 0, recTok);
      }
    }
  }

  // Insert live extensions (Time, Manner) in true native position before Connector + Clause 2:
  // - German (TeKaMoLo + Satzklammer): Time before Manner, placed inside the bracket (before intensity/adj, place, object, infVerb, or sep prefix)
  // - Japanese (SOV): Time before Manner, placed right after Topic (or after Conditional clause)
  // - English & Romance: Manner before Time at the end of Clause 1
  const extAdverbs = [];
  if (isDe || isJa) {
    if (extensions?.addTime) extAdverbs.push(tok('extTime', 'When?'));
    if (extensions?.addManner) extAdverbs.push(tok('extManner', 'How?'));
  } else {
    if (extensions?.addManner) extAdverbs.push(tok('extManner', 'How?'));
    if (extensions?.addTime) extAdverbs.push(tok('extTime', 'When?'));
  }

  if (extAdverbs.length > 0) {
    if (isJa) {
      const condIdx = tokens.findIndex((t) => t.id === 'cond');
      const topicIdx = tokens.findIndex(
        (t) => t.id === 'subject' || t.id === 'opener' || t.id === 'subjectNoun'
      );
      const anchorIdx = condIdx !== -1 ? condIdx + 1 : topicIdx !== -1 ? topicIdx + 1 : 0;
      tokens.splice(anchorIdx, 0, ...extAdverbs);
    } else if (isDe) {
      // Find the earliest right-bracket / Mittelfeld anchor to insert Time+Manner BEFORE it
      const anchorIds = ['intensity', 'adjective', 'place', 'object', 'infVerb', 'sep_prefix_verb'];
      let insertIdx = -1;
      for (const aId of anchorIds) {
        const idx = tokens.findIndex((t) => t.id === aId);
        if (idx !== -1 && (insertIdx === -1 || idx < insertIdx)) {
          insertIdx = idx;
        }
      }
      if (insertIdx !== -1) {
        tokens.splice(insertIdx, 0, ...extAdverbs);
      } else {
        tokens.push(...extAdverbs);
      }
    } else {
      tokens.push(...extAdverbs);
    }
  }
  if (extensions?.addConnector) {
    if (isJa) {
      tokens.push(fixed('ja_clause_comma', '、', '', { attachPrev: true }));
    }
    tokens.push(tok('connector', 'and / but / because'));
    if (picks.connector) {
      const isDeVerbFinal = isDe && picks.connector?.meta?.deOrder === 'verb_final';
      tokens.push(tok('c2_subject', 'Subject'));
      if (isJa || isDeVerbFinal) {
        tokens.push(tok('c2_object', 'Object'));
        // In German subordinate clauses, separable prefix re-attaches in front of the verb!
        if (isDeVerbFinal && picks.c2_verb?.sepPrefix) {
          tokens.push(
            tok('c2_verb', 'Verb (End!)', {
              text: `${picks.c2_verb.sepPrefix}${picks.c2_verb.text}`,
              highlight: true,
              grammarNote: 'Subordinate clause → verb moves to the end!',
            })
          );
        } else {
          tokens.push(tok('c2_verb', 'Verb', isDeVerbFinal ? { highlight: true } : null));
        }
      } else {
        tokens.push(tok('c2_verb', 'Verb'));
        tokens.push(tok('c2_object', 'Object'));
        tokens.push(...maybeSepPrefix('c2_verb'));
      }
    }
  }

  // Romance clitic object pronouns (fr/es/it/pt) move right BEFORE their verb!
  if (['fr', 'es', 'it', 'pt'].includes(lang)) {
    const moveCliticBeforeVerb = (objId, verbIds) => {
      if (!picks[objId]?.meta?.isCliticObject) return;
      const objIdx = tokens.findIndex((t) => t.id === objId);
      if (objIdx === -1) return;
      let targetIdx = -1;
      for (const vId of verbIds) {
        const idx = tokens.findIndex((t) => t.id === vId);
        if (idx !== -1) {
          targetIdx = idx;
          break;
        }
      }
      if (targetIdx !== -1 && objIdx > targetIdx) {
        const [cliticTok] = tokens.splice(objIdx, 1);
        tokens.splice(targetIdx, 0, cliticTok);
      }
    };
    moveCliticBeforeVerb('object', ['infVerb', 'verb', 'haveVerb']);
    moveCliticBeforeVerb('c2_object', ['c2_verb']);
  }

  // French elision ("je", "me", "te", "le", "la") before vowel/h-muet
  if (lang === 'fr') {
    const elisionMap = { je: 'j’', me: 'm’', te: 't’', le: 'l’', la: 'l’' };
    for (let i = 0; i < tokens.length - 1; i++) {
      const lower = tokens[i].text?.toLowerCase();
      if (
        elisionMap[lower] &&
        tokens[i + 1].text &&
        /^[aeiouhâêîôûéèëïü]/i.test(tokens[i + 1].text)
      ) {
        tokens[i] = { ...tokens[i], text: elisionMap[lower], attachNext: true };
      }
    }
  }

  const isComplete = tokens.every((t) => !t.placeholder);

  let fullText = '';
  const glossParts = [];
  const grammarNotes = [];

  tokens.forEach((t, idx) => {
    if (t.grammarNote) grammarNotes.push(t.grammarNote);
    if (t.placeholder) return;
    const piece = idx === 0 && !isJa ? capitalizeFirst(t.text) : t.text;
    if (idx === 0) {
      fullText = piece;
    } else if (isJa || t.attachPrev || tokens[idx - 1]?.attachNext) {
      fullText += piece;
    } else {
      fullText += ` ${piece}`;
    }
    if (t.gloss) glossParts.push(t.gloss);
  });

  if (isComplete && fullText) {
    fullText = `${fullText}${punct}`;
  }

  return {
    tokens,
    isComplete,
    fullText,
    fullGloss: glossParts.join(' · '),
    grammarNotes: [...new Set(grammarNotes)],
    punct,
  };
}

const POS_LABELS = {
  noun: 'Noun',
  verb: 'Verb',
  adjective: 'Adjective',
  adverb: 'Adverb',
  pronoun: 'Pronoun',
  phrase: 'Phrase',
  preposition: 'Preposition',
  conjunction: 'Conjunction',
};

/**
 * Search for a specific word in the active Draft step.
 * Returns both valid choices for this step (already inflected/conjugated & selectable)
 * and dictionary matches that are NOT valid for this slot with a clear explanation.
 */
export function searchStepWords(step, rawQuery, picks = {}, ctx = {}) {
  const q = (rawQuery || '').trim().toLowerCase();
  if (!step || !q) return { validMatches: [], invalidMatches: [] };

  let rawValid = [];
  _activeSearchQuery = q;
  try {
    const base = step.getOptions ? step.getOptions(picks, ctx) : [];
    const drift = step.getDriftOptions ? step.getDriftOptions(picks, ctx) : [];
    rawValid = [...base, ...drift];
  } finally {
    _activeSearchQuery = '';
  }

  const scoreMatch = (fields) => {
    let best = 0;
    for (const raw of fields) {
      const f = (raw || '').toLowerCase().trim();
      if (!f) continue;
      if (f === q) return 3;
      if (f.startsWith(q)) best = Math.max(best, 2);
      else if (f.includes(q)) best = Math.max(best, 1);
    }
    return best;
  };

  const seenKeys = new Set();
  const validWordIds = new Set();
  const validTextSet = new Set();
  const scoredValid = [];

  for (const opt of rawValid) {
    const score = scoreMatch([
      opt.text,
      opt.reading,
      opt.gloss,
      opt.meta?.targetText ? stripWordNote(opt.meta.targetText) : '',
      opt.meta?.sourceText ? stripWordNote(opt.meta.sourceText) : '',
      opt.meta?.enText ? stripWordNote(opt.meta.enText) : '',
    ]);
    if (score === 0) continue;
    const dedupeKey = opt.wordId ? `id_${opt.wordId}_${opt.meta?.openerKind || ''}` : `k_${opt.key}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);
    if (opt.wordId) validWordIds.add(opt.wordId);
    if (opt.text) validTextSet.add(opt.text.toLowerCase());
    scoredValid.push({ opt, score });
  }

  scoredValid.sort((a, b) => b.score - a.score || (a.opt.text?.length || 0) - (b.opt.text?.length || 0));
  const validMatches = scoredValid.slice(0, 14).map((x) => x.opt);

  // Also check the rest of the dictionary so the user knows whether their word exists
  // and why it isn't a valid choice for this specific slot
  const invalidScored = [];
  const seenInvalid = new Set();
  const allWords = ctx?.allWords || [];
  for (const w of allWords) {
    if (validWordIds.has(w.id)) continue;
    const targetClean = stripWordNote(w.targetText);
    const sourceClean = stripWordNote(w.sourceText);
    const enClean = stripWordNote(w.enText || '');
    const score = scoreMatch([targetClean, w.targetReading, sourceClean, enClean]);
    if (score === 0) continue;
    if (validTextSet.has(targetClean.toLowerCase())) continue;
    const invKey = targetClean.toLowerCase();
    if (seenInvalid.has(invKey)) continue;
    seenInvalid.add(invKey);

    const posName = POS_LABELS[w.pos] || w.pos || 'Word';
    let reason = `${posName} · not valid here`;
    if (w.pos === 'verb' && (step.id === 'verb' || step.id === 'infVerb' || step.id === 'c2_verb')) {
      reason = isIntransitiveWord(w) ? 'Intransitive verb · needs an object verb' : 'Verb · not compatible here';
    } else if (w.pos === 'noun' && step.id === 'place') {
      reason = 'Noun · not a place';
    } else if (w.pos === 'noun' && step.id === 'recipient') {
      reason = 'Noun · needs a person/creature';
    } else if (w.pos === 'noun' && (step.id === 'subject' || step.id === 'opener')) {
      reason = 'Noun · needs a person/creature';
    }

    invalidScored.push({
      score,
      item: {
        wordId: w.id,
        text: targetClean,
        reading: w.targetReading || '',
        gloss: sourceClean,
        pos: w.pos,
        reason,
      },
    });
  }

  invalidScored.sort((a, b) => b.score - a.score || a.item.text.length - b.item.text.length);
  const invalidMatches = invalidScored.slice(0, 6).map((x) => x.item);

  return { validMatches, invalidMatches };
}

