import { getVerbConjugation } from './verbConjugator';

/**
 * Wayword Sentence Stream Engine
 * 12 CEFR-mapped sentence blueprints (A1–B2+) across all 7 languages
 * (en, de, fr, es, it, pt, ja) with deterministic verb conjugation,
 * article/case declension (German Accusative/Dative/kein, Romance contractions,
 * Japanese particles), and true native word-order assembly (German V2 / Satzklammer /
 * verb-final subordinate clauses, Japanese SOV).
 */

export const CEFR_ORDER = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

export const BLUEPRINTS = [
  {
    id: 'describe',
    minLevel: 'a1',
    icon: '🎨',
    title: 'Describing Something',
    shortTitle: 'Describe',
    grammarNote: {
      de: 'Predicative adjectives after „sein“ (ist) never take endings in German — great for practicing noun gender (der/die/das)!',
      ja: 'Topic particle は marks the subject; polite です closes the sentence.',
      fr: 'Noun gender (le/la) + être (est) + descriptive adjective.',
      es: 'Noun gender (el/la) + es/está + descriptive adjective.',
      it: 'Noun gender (il/la) + è + descriptive adjective.',
      pt: 'Noun gender (o/a) + é/está + descriptive adjective.',
      en: 'Subject + linking verb (is) + intensity + adjective.',
    },
  },
  {
    id: 'simple_action',
    minLevel: 'a1',
    icon: '⚡',
    title: 'Simple Action',
    shortTitle: 'Action',
    grammarNote: {
      de: 'Accusative direct object: masculine „der“ changes to „den“ (and „ein“ → „einen“), while „die“ and „das“ stay unchanged.',
      ja: 'SOV order: Subject は + Object を + polite Verb (〜ます). The verb always comes at the end!',
      fr: 'Subject + conjugated verb + direct object (with le/la/un/une).',
      es: 'Subject + conjugated verb + direct object (el/la/un/una).',
      it: 'Subject + conjugated verb + direct object (il/la/un/una).',
      pt: 'Subject + conjugated verb + direct object (o/a/um/uma).',
      en: 'Subject + conjugated present verb + direct object.',
    },
  },
  {
    id: 'have_need',
    minLevel: 'a1',
    icon: '🎒',
    title: 'Have / Need / Want',
    shortTitle: 'Have / Need',
    grammarNote: {
      de: 'High-frequency survival verbs (haben, brauchen, suchen) take the Accusative: „der“ → „einen“, „die“ → „eine“, „das“ → „ein“.',
      ja: 'Expressing possession or need uses が before あります / 必要です / ほしいです.',
      fr: 'Essential everyday verbs (avoir, chercher, acheter) + indefinite article (un/une).',
      es: 'High-frequency verbs (tener, necesitar, buscar) + un/una.',
      it: 'High-frequency verbs (avere, cercare, comprare) + un/una.',
      pt: 'High-frequency verbs (ter, precisar de, procurar) + um/uma.',
      en: 'Essential everyday verbs (have, need, want, buy) + a/an.',
    },
  },
  {
    id: 'question',
    minLevel: 'a1',
    icon: '❓',
    title: 'Asking a Question',
    shortTitle: 'Question',
    grammarNote: {
      de: 'W-Question word order: Question word (Pos. 1) → Verb (Pos. 2!) → Subject (Pos. 3) → Object.',
      ja: 'Japanese questions keep SOV order and simply add the question particle か at the end.',
      fr: 'Question word + subject + verb + object (everyday spoken order).',
      es: 'Question word + verb + subject + object with ¿…?.',
      it: 'Question word + verb + subject + object.',
      pt: 'Question word + verb + subject + object.',
      en: 'Question word + do/does + subject + base verb + object.',
    },
  },
  {
    id: 'modal_bracket',
    minLevel: 'a2',
    icon: '🧩',
    title: 'Want / Can / Must',
    shortTitle: 'Modals',
    grammarNote: {
      de: 'German Satzklammer (verb bracket): the modal verb sits in Position 2 and kicks the infinitive verb all the way to the end!',
      ja: 'Subject は + Object を + verb in desire (〜たいです) or ability (〜できます) form.',
      fr: 'Modal verb (vouloir, pouvoir, devoir) + infinitive + object.',
      es: 'Modal verb (querer, poder, deber) + infinitive + object.',
      it: 'Modal verb (volere, potere, dovere) + infinitive + object.',
      pt: 'Modal verb (querer, poder, dever) + infinitive + object.',
      en: 'Modal verb (want to, can, must) + base verb + object.',
    },
  },
  {
    id: 'time_v2',
    minLevel: 'a2',
    icon: '⏰',
    title: 'Time First (V2 Inversion)',
    shortTitle: 'Time First',
    grammarNote: {
      de: 'German V2 Rule: when a time word takes Position 1, the conjugated verb stays locked in Position 2 and the subject jumps to Position 3!',
      ja: 'Time expression leads the sentence, followed by Subject は + Object を + Verb.',
      fr: 'Time expression + subject + verb + object.',
      es: 'Time expression + subject + verb + object.',
      it: 'Time expression + subject + verb + object.',
      pt: 'Time expression + subject + verb + object.',
      en: 'Time adverbial + subject + verb + object.',
    },
  },
  {
    id: 'negation',
    minLevel: 'a2',
    icon: '🚫',
    title: 'Negation (kein / not)',
    shortTitle: 'Negation',
    grammarNote: {
      de: 'German negates indefinite nouns with „kein“ (Accusative: keinen / keine / kein) instead of „nicht ein“.',
      ja: 'Negative polite verb endings (〜ません) go at the end of the sentence.',
      fr: 'French wraps the verb in „ne … pas“ (with „de“ before the negated noun).',
      es: 'Place „no“ directly before the conjugated verb.',
      it: 'Place „non“ directly before the conjugated verb.',
      pt: 'Place „não“ directly before the conjugated verb.',
      en: 'Use „do not / does not“ before the base verb.',
    },
  },
  {
    id: 'place',
    minLevel: 'a2',
    icon: '📍',
    title: 'Going / Being Somewhere',
    shortTitle: 'Places',
    grammarNote: {
      de: 'Two-way prepositions: motion (gehen) takes Accusative (in den / in die / ins), while static location (sein/arbeiten) takes Dative (im / in der)!',
      ja: 'Use に for destination (行きます) and で for action location (働きます / 待ちます).',
      fr: 'Contractions: à + le → au, à + la → à la, dans le / dans la.',
      es: 'Contraction: a + el → al (going to), en el / en la (being in).',
      it: 'Articulated prepositions: nel / nella (in), al / alla (to).',
      pt: 'Contractions: ao / à (to), no / na (in).',
      en: 'Motion verb + to the [place], or state verb + at/in the [place].',
    },
  },
  {
    id: 'because',
    minLevel: 'b1',
    icon: '🔗',
    title: 'Because… (Reason)',
    shortTitle: 'Because',
    grammarNote: {
      de: 'German „weil“ is a subordinating conjunction — it kicks the conjugated verb (bin/bist/ist/sind) to the very end of the clause!',
      ja: 'In Japanese, the reason clause with から comes FIRST, followed by the main result.',
      fr: 'Main clause + „parce que“ + subject + être + adjective.',
      es: 'Main clause + „porque“ + subject + estar/ser + adjective.',
      it: 'Main clause + „perché“ + subject + essere + adjective.',
      pt: 'Main clause + „porque“ + subject + estar/ser + adjective.',
      en: 'Main clause + „because“ + subject + be + adjective.',
    },
  },
  {
    id: 'conditional',
    minLevel: 'b1',
    icon: '🌤️',
    title: 'If… Then…',
    shortTitle: 'If… Then',
    grammarNote: {
      de: 'German „Wenn“ kicks the verb to the end of the if-clause — and the main clause immediately starts with its Verb (Verb-comma-Verb rule)!',
      ja: 'Conditional 〜ば / 〜たら sets the scene first, followed by the main SOV action.',
      fr: 'Si-clause + main clause (subject + verb + object).',
      es: 'Si-clause + main clause (subject + verb + object).',
      it: 'Se-clause + main clause (subject + verb + object).',
      pt: 'Se-clause + main clause (subject + verb + object).',
      en: 'If-clause + main clause (subject + verb + object).',
    },
  },
  {
    id: 'opinion_dass',
    minLevel: 'b1',
    icon: '💭',
    title: 'Opinion (that / dass)',
    shortTitle: 'Opinion',
    grammarNote: {
      de: 'Just like „weil“, German „dass“ sends the verb („ist“) all the way to the end of the clause!',
      ja: 'Quotative particle と links the thought before 思います (I think).',
      fr: 'Opinion phrase + „que“ + subject + est + adjective.',
      es: 'Opinion phrase + „que“ + subject + es + adjective.',
      it: 'Opinion phrase + „che“ + subject + è + adjective.',
      pt: 'Opinion phrase + „que“ + subject + é + adjective.',
      en: 'Opinion opener + „that“ + subject + is + adjective.',
    },
  },
  {
    id: 'hypothetical',
    minLevel: 'b2',
    icon: '✨',
    title: 'Would / Polite Wish',
    shortTitle: 'Would',
    grammarNote: {
      de: 'German Konjunktiv II: „würde“ (Pos. 2) + „gern“ + Accusative object + infinitive verb at the end!',
      ja: 'Polite wish / trying something: Object を + Verb (〜たいと思います).',
      fr: 'Polite conditional: „voudrais / aimerais“ + infinitive + object.',
      es: 'Polite conditional: „me gustaría / querría“ + infinitive + object.',
      it: 'Polite conditional: „vorrei / mi piacerebbe“ + infinitive + object.',
      pt: 'Polite conditional: „gostaria de / poderia“ + infinitive + object.',
      en: 'Polite conditional: „would love to / would like to / could“ + verb + object.',
    },
  },
];

export function getBlueprintsForLevel(cefrLevel = 'a2') {
  const maxIdx = Math.max(0, CEFR_ORDER.indexOf(cefrLevel));
  return BLUEPRINTS.filter((bp) => CEFR_ORDER.indexOf(bp.minLevel) <= maxIdx);
}

/* ============================================================================
 * SEMANTIC FILTERS (English anchor gloss -> works across all 7 languages)
 * ========================================================================== */
const TRANSITIVE_VERBS_EN = new Set([
  'eat', 'drink', 'buy', 'find', 'see', 'read', 'write', 'make', 'cook', 'bake',
  'love', 'like', 'want', 'need', 'hold', 'carry', 'open', 'close', 'watch', 'hear',
  'clean', 'wash', 'take', 'bring', 'send', 'give', 'show', 'build', 'paint', 'draw',
  'play', 'visit', 'know', 'understand', 'remember', 'forget', 'choose', 'prepare',
  'order', 'pay', 'share', 'cut', 'mix', 'fix', 'repair', 'check', 'save', 'pack',
  'wear', 'use', 'keep', 'learn', 'study', 'teach', 'enjoy', 'prefer', 'admire',
  'explore', 'discover', 'create', 'design', 'solve', 'explain', 'describe', 'protect',
  'support', 'appreciate', 'collect', 'organize', 'finish', 'start', 'begin', 'try',
  'test', 'smell', 'taste', 'touch', 'lift', 'push', 'pull', 'throw', 'catch', 'lock',
  'borrow', 'sell', 'lose', 'win', 'miss', 'search', 'seek', 'plan', 'change', 'leave',
  'pick', 'grab', 'pour', 'serve', 'feed', 'wrap', 'fold', 'iron', 'measure', 'count',
  'record', 'photograph', 'film', 'translate', 'repeat', 'practice', 'review', 'print',
  'decorate', 'plant', 'water', 'harvest', 'peel', 'slice', 'boil', 'fry', 'roast',
]);

const PLACE_NOUNS_EN = new Set([
  'park', 'cafe', 'café', 'station', 'train station', 'city', 'town', 'beach', 'forest',
  'woods', 'mountain', 'hotel', 'airport', 'museum', 'library', 'office', 'school',
  'university', 'kitchen', 'garden', 'market', 'shop', 'store', 'supermarket',
  'restaurant', 'cinema', 'theater', 'theatre', 'bridge', 'street', 'square', 'village',
  'island', 'lake', 'river', 'sea', 'ocean', 'hospital', 'pharmacy', 'bakery', 'bank',
  'harbor', 'harbour', 'port', 'castle', 'church', 'gallery', 'studio', 'gym', 'stadium',
  'farm', 'zoo', 'house', 'home', 'apartment', 'room', 'bedroom', 'bathroom', 'balcony',
  'cellar', 'attic', 'garage', 'office', 'factory', 'clinic', 'bar', 'pub', 'club',
  'playground', 'pool', 'swimming pool', 'meadow', 'valley', 'desert', 'cave', 'camp',
  'campground', 'bookshop', 'bookstore', 'post office', 'town hall', 'subway', 'metro',
]);

const cleanEnBase = (en = '') =>
  String(en || '')
    .toLowerCase()
    .split('/')[0]
    .replace(/\([^)]*\)/g, '')
    .replace(/^to\s+/, '')
    .replace(/^(the|a|an)\s+/, '')
    .trim();

const stripWordNote = (raw = '') =>
  String(raw || '')
    .split('/')[0]
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/* ============================================================================
 * CLOSED-CLASS GRAMMAR TABLES (ALL 7 LANGUAGES)
 * ========================================================================== */
const PRONOUNS = {
  en: [
    { key: '1s', text: 'I', gloss: 'I', rowIdx: 0 },
    { key: '2s', text: 'you', gloss: 'you', rowIdx: 1 },
    { key: '3sm', text: 'he', gloss: 'he', rowIdx: 2 },
    { key: '3sf', text: 'she', gloss: 'she', rowIdx: 2 },
    { key: '1p', text: 'we', gloss: 'we', rowIdx: 3 },
    { key: '3p', text: 'they', gloss: 'they', rowIdx: 5 },
  ],
  de: [
    { key: '1s', text: 'ich', gloss: 'I', rowIdx: 0 },
    { key: '2s', text: 'du', gloss: 'you', rowIdx: 1 },
    { key: '3sm', text: 'er', gloss: 'he', rowIdx: 2 },
    { key: '3sf', text: 'sie', gloss: 'she', rowIdx: 2 },
    { key: '1p', text: 'wir', gloss: 'we', rowIdx: 3 },
    { key: '2p', text: 'ihr', gloss: 'you all', rowIdx: 4 },
    { key: '3p', text: 'Sie', gloss: 'you (formal)', rowIdx: 5 },
  ],
  fr: [
    { key: '1s', text: 'je', gloss: 'I', rowIdx: 0 },
    { key: '2s', text: 'tu', gloss: 'you', rowIdx: 1 },
    { key: '3sm', text: 'il', gloss: 'he', rowIdx: 2 },
    { key: '3sf', text: 'elle', gloss: 'she', rowIdx: 2 },
    { key: '1p', text: 'nous', gloss: 'we', rowIdx: 3 },
    { key: '2p', text: 'vous', gloss: 'you (formal/pl.)', rowIdx: 4 },
    { key: '3p', text: 'ils', gloss: 'they', rowIdx: 5 },
  ],
  es: [
    { key: '1s', text: 'yo', gloss: 'I', rowIdx: 0 },
    { key: '2s', text: 'tú', gloss: 'you', rowIdx: 1 },
    { key: '3sm', text: 'él', gloss: 'he', rowIdx: 2 },
    { key: '3sf', text: 'ella', gloss: 'she', rowIdx: 2 },
    { key: '1p', text: 'nosotros', gloss: 'we', rowIdx: 3 },
    { key: '3p', text: 'ellos', gloss: 'they', rowIdx: 5 },
  ],
  it: [
    { key: '1s', text: 'io', gloss: 'I', rowIdx: 0 },
    { key: '2s', text: 'tu', gloss: 'you', rowIdx: 1 },
    { key: '3sm', text: 'lui', gloss: 'he', rowIdx: 2 },
    { key: '3sf', text: 'lei', gloss: 'she', rowIdx: 2 },
    { key: '1p', text: 'noi', gloss: 'we', rowIdx: 3 },
    { key: '3p', text: 'loro', gloss: 'they', rowIdx: 5 },
  ],
  pt: [
    { key: '1s', text: 'eu', gloss: 'I', rowIdx: 0 },
    { key: '2s', text: 'tu', gloss: 'you', rowIdx: 1 },
    { key: '3sm', text: 'ele', gloss: 'he', rowIdx: 2 },
    { key: '3sf', text: 'ela', gloss: 'she', rowIdx: 2 },
    { key: '1p', text: 'nós', gloss: 'we', rowIdx: 3 },
    { key: '3p', text: 'eles', gloss: 'they', rowIdx: 5 },
  ],
  ja: [
    { key: '1s', text: '私', reading: 'わたし', gloss: 'I', rowIdx: 0 },
    { key: '2s', text: 'あなた', reading: 'あなた', gloss: 'you', rowIdx: 1 },
    { key: '3sm', text: '彼', reading: 'かれ', gloss: 'he', rowIdx: 2 },
    { key: '3sf', text: '彼女', reading: 'かのじょ', gloss: 'she', rowIdx: 2 },
    { key: '1p', text: '私たち', reading: 'わたしたち', gloss: 'we', rowIdx: 3 },
    { key: '3p', text: 'みんな', reading: 'みんな', gloss: 'everyone', rowIdx: 5 },
  ],
};

const BE_CONJ = {
  en: { '1s': 'am', '2s': 'are', '3sm': 'is', '3sf': 'is', '1p': 'are', '2p': 'are', '3p': 'are' },
  de: { '1s': 'bin', '2s': 'bist', '3sm': 'ist', '3sf': 'ist', '1p': 'sind', '2p': 'seid', '3p': 'sind' },
  fr: { '1s': 'suis', '2s': 'es', '3sm': 'est', '3sf': 'est', '1p': 'sommes', '2p': 'êtes', '3p': 'sont' },
  es: { '1s': 'estoy', '2s': 'estás', '3sm': 'está', '3sf': 'está', '1p': 'estamos', '2p': 'estáis', '3p': 'están' },
  it: { '1s': 'sono', '2s': 'sei', '3sm': 'è', '3sf': 'è', '1p': 'siamo', '2p': 'siete', '3p': 'sono' },
  pt: { '1s': 'estou', '2s': 'estás', '3sm': 'está', '3sf': 'está', '1p': 'estamos', '2p': 'estais', '3p': 'estão' },
  ja: { '1s': 'です', '2s': 'です', '3sm': 'です', '3sf': 'です', '1p': 'です', '2p': 'です', '3p': 'です' },
};

const LINKING_VERBS_3S = {
  en: [
    { key: 'is', text: 'is', gloss: 'is' },
    { key: 'looks', text: 'looks', gloss: 'looks' },
    { key: 'seems', text: 'seems', gloss: 'seems' },
    { key: 'feels', text: 'feels', gloss: 'feels' },
    { key: 'stays', text: 'stays', gloss: 'stays' },
  ],
  de: [
    { key: 'is', text: 'ist', gloss: 'is' },
    { key: 'looks', text: 'wirkt', gloss: 'seems / looks' },
    { key: 'seems', text: 'scheint', gloss: 'seems' },
    { key: 'stays', text: 'bleibt', gloss: 'stays' },
    { key: 'becomes', text: 'wird', gloss: 'becomes' },
  ],
  fr: [
    { key: 'is', text: 'est', gloss: 'is' },
    { key: 'seems', text: 'semble', gloss: 'seems' },
    { key: 'stays', text: 'reste', gloss: 'stays' },
    { key: 'becomes', text: 'devient', gloss: 'becomes' },
  ],
  es: [
    { key: 'is', text: 'es', gloss: 'is (inherent)' },
    { key: 'is_state', text: 'está', gloss: 'is (state)' },
    { key: 'seems', text: 'parece', gloss: 'seems' },
    { key: 'stays', text: 'sigue', gloss: 'stays' },
  ],
  it: [
    { key: 'is', text: 'è', gloss: 'is' },
    { key: 'seems', text: 'sembra', gloss: 'seems' },
    { key: 'stays', text: 'resta', gloss: 'stays' },
    { key: 'becomes', text: 'diventa', gloss: 'becomes' },
  ],
  pt: [
    { key: 'is', text: 'é', gloss: 'is (inherent)' },
    { key: 'is_state', text: 'está', gloss: 'is (state)' },
    { key: 'seems', text: 'parece', gloss: 'seems' },
    { key: 'stays', text: 'fica', gloss: 'stays / becomes' },
  ],
  ja: [
    { key: 'very', text: 'とても', reading: 'とても', gloss: 'very' },
    { key: 'really', text: '本当に', reading: 'ほんとうに', gloss: 'really' },
    { key: 'a_bit', text: '少し', reading: 'すこし', gloss: 'a little' },
    { key: 'always', text: 'いつも', reading: 'いつも', gloss: 'always' },
    { key: 'today', text: '今日は', reading: 'きょうは', gloss: 'today' },
  ],
};

const INTENSIFIERS = {
  en: [
    { key: 'very', text: 'very', gloss: 'very' },
    { key: 'really', text: 'really', gloss: 'really' },
    { key: 'quite', text: 'quite', gloss: 'quite' },
    { key: 'so', text: 'so', gloss: 'so' },
    { key: 'a_bit', text: 'a bit', gloss: 'a bit' },
    { key: 'always', text: 'always', gloss: 'always' },
  ],
  de: [
    { key: 'very', text: 'sehr', gloss: 'very' },
    { key: 'really', text: 'wirklich', gloss: 'really' },
    { key: 'quite', text: 'ziemlich', gloss: 'quite' },
    { key: 'so', text: 'so', gloss: 'so' },
    { key: 'a_bit', text: 'ein bisschen', gloss: 'a bit' },
    { key: 'always', text: 'immer', gloss: 'always' },
  ],
  fr: [
    { key: 'very', text: 'très', gloss: 'very' },
    { key: 'really', text: 'vraiment', gloss: 'really' },
    { key: 'quite', text: 'assez', gloss: 'quite' },
    { key: 'so', text: 'tellement', gloss: 'so' },
    { key: 'a_bit', text: 'un peu', gloss: 'a bit' },
    { key: 'always', text: 'toujours', gloss: 'always' },
  ],
  es: [
    { key: 'very', text: 'muy', gloss: 'very' },
    { key: 'really', text: 'realmente', gloss: 'really' },
    { key: 'quite', text: 'bastante', gloss: 'quite' },
    { key: 'so', text: 'tan', gloss: 'so' },
    { key: 'a_bit', text: 'un poco', gloss: 'a bit' },
    { key: 'always', text: 'siempre', gloss: 'always' },
  ],
  it: [
    { key: 'very', text: 'molto', gloss: 'very' },
    { key: 'really', text: 'davvero', gloss: 'really' },
    { key: 'quite', text: 'abbastanza', gloss: 'quite' },
    { key: 'so', text: 'così', gloss: 'so' },
    { key: 'a_bit', text: 'un po’', gloss: 'a bit' },
    { key: 'always', text: 'sempre', gloss: 'always' },
  ],
  pt: [
    { key: 'very', text: 'muito', gloss: 'very' },
    { key: 'really', text: 'realmente', gloss: 'really' },
    { key: 'quite', text: 'bastante', gloss: 'quite' },
    { key: 'so', text: 'tão', gloss: 'so' },
    { key: 'a_bit', text: 'um pouco', gloss: 'a bit' },
    { key: 'always', text: 'sempre', gloss: 'always' },
  ],
  ja: [
    { key: 'very', text: 'とても', reading: 'とても', gloss: 'very' },
    { key: 'really', text: '本当に', reading: 'ほんとうに', gloss: 'really' },
    { key: 'quite', text: 'かなり', reading: 'かなり', gloss: 'quite' },
    { key: 'a_bit', text: '少し', reading: 'すこし', gloss: 'a bit' },
    { key: 'always', text: 'いつも', reading: 'いつも', gloss: 'always' },
  ],
};

const HAVE_NEED_VERBS = {
  en: [
    { key: 'have', base: 'have', gloss: 'have' },
    { key: 'need', base: 'need', gloss: 'need' },
    { key: 'want', base: 'want', gloss: 'want' },
    { key: 'search', base: 'find', gloss: 'find' },
    { key: 'buy', base: 'buy', gloss: 'buy' },
  ],
  de: [
    { key: 'have', base: 'haben', gloss: 'have' },
    { key: 'need', base: 'brauchen', gloss: 'need' },
    { key: 'search', base: 'suchen', gloss: 'look for' },
    { key: 'buy', base: 'kaufen', gloss: 'buy' },
    { key: 'find', base: 'finden', gloss: 'find' },
  ],
  fr: [
    { key: 'have', base: 'avoir', gloss: 'have' },
    { key: 'search', base: 'chercher', gloss: 'look for' },
    { key: 'buy', base: 'acheter', gloss: 'buy' },
    { key: 'find', base: 'trouver', gloss: 'find' },
    { key: 'want', base: 'vouloir', gloss: 'want' },
  ],
  es: [
    { key: 'have', base: 'tener', gloss: 'have' },
    { key: 'need', base: 'necesitar', gloss: 'need' },
    { key: 'search', base: 'buscar', gloss: 'look for' },
    { key: 'buy', base: 'comprar', gloss: 'buy' },
    { key: 'want', base: 'querer', gloss: 'want' },
  ],
  it: [
    { key: 'have', base: 'avere', gloss: 'have' },
    { key: 'search', base: 'cercare', gloss: 'look for' },
    { key: 'buy', base: 'comprare', gloss: 'buy' },
    { key: 'find', base: 'trovare', gloss: 'find' },
    { key: 'want', base: 'volere', gloss: 'want' },
  ],
  pt: [
    { key: 'have', base: 'ter', gloss: 'have' },
    { key: 'search', base: 'procurar', gloss: 'look for' },
    { key: 'buy', base: 'comprar', gloss: 'buy' },
    { key: 'find', base: 'encontrar', gloss: 'find' },
    { key: 'want', base: 'querer', gloss: 'want' },
  ],
  ja: [
    { key: 'have', text: 'あります', reading: 'あります', gloss: 'have' },
    { key: 'need', text: '必要です', reading: 'ひつようです', gloss: 'need' },
    { key: 'want', text: 'ほしいです', reading: 'ほしいです', gloss: 'want' },
    { key: 'buy', text: '買います', reading: 'かいます', gloss: 'buy', particle: 'を' },
    { key: 'find', text: '探しています', reading: 'さがしています', gloss: 'looking for', particle: 'を' },
  ],
};

const MODALS = {
  en: [
    { key: 'want', forms: { '1s': 'want to', '2s': 'want to', '3sm': 'wants to', '3sf': 'wants to', '1p': 'want to', '3p': 'want to' }, gloss: 'want to' },
    { key: 'can', forms: { '1s': 'can', '2s': 'can', '3sm': 'can', '3sf': 'can', '1p': 'can', '3p': 'can' }, gloss: 'can' },
    { key: 'must', forms: { '1s': 'must', '2s': 'must', '3sm': 'must', '3sf': 'must', '1p': 'must', '3p': 'must' }, gloss: 'must' },
    { key: 'should', forms: { '1s': 'should', '2s': 'should', '3sm': 'should', '3sf': 'should', '1p': 'should', '3p': 'should' }, gloss: 'should' },
  ],
  de: [
    { key: 'would_like', forms: { '1s': 'möchte', '2s': 'möchtest', '3sm': 'möchte', '3sf': 'möchte', '1p': 'möchten', '2p': 'möchtet', '3p': 'möchten' }, gloss: 'would like to' },
    { key: 'can', forms: { '1s': 'kann', '2s': 'kannst', '3sm': 'kann', '3sf': 'kann', '1p': 'können', '2p': 'könnt', '3p': 'können' }, gloss: 'can' },
    { key: 'must', forms: { '1s': 'muss', '2s': 'musst', '3sm': 'muss', '3sf': 'muss', '1p': 'müssen', '2p': 'müsst', '3p': 'müssen' }, gloss: 'must' },
    { key: 'want', forms: { '1s': 'will', '2s': 'willst', '3sm': 'will', '3sf': 'will', '1p': 'wollen', '2p': 'wollt', '3p': 'wollen' }, gloss: 'want to' },
    { key: 'should', forms: { '1s': 'soll', '2s': 'sollst', '3sm': 'soll', '3sf': 'soll', '1p': 'sollen', '2p': 'sollt', '3p': 'sollen' }, gloss: 'should' },
  ],
  fr: [
    { key: 'want', forms: { '1s': 'veux', '2s': 'veux', '3sm': 'veut', '3sf': 'veut', '1p': 'voulons', '2p': 'voulez', '3p': 'veulent' }, gloss: 'want to' },
    { key: 'can', forms: { '1s': 'peux', '2s': 'peux', '3sm': 'peut', '3sf': 'peut', '1p': 'pouvons', '2p': 'pouvez', '3p': 'peuvent' }, gloss: 'can' },
    { key: 'must', forms: { '1s': 'dois', '2s': 'dois', '3sm': 'doit', '3sf': 'doit', '1p': 'devons', '2p': 'devez', '3p': 'doivent' }, gloss: 'must' },
  ],
  es: [
    { key: 'want', forms: { '1s': 'quiero', '2s': 'quieres', '3sm': 'quiere', '3sf': 'quiere', '1p': 'queremos', '3p': 'quieren' }, gloss: 'want to' },
    { key: 'can', forms: { '1s': 'puedo', '2s': 'puedes', '3sm': 'puede', '3sf': 'puede', '1p': 'podemos', '3p': 'pueden' }, gloss: 'can' },
    { key: 'must', forms: { '1s': 'debo', '2s': 'debes', '3sm': 'debe', '3sf': 'debe', '1p': 'debemos', '3p': 'deben' }, gloss: 'must' },
  ],
  it: [
    { key: 'want', forms: { '1s': 'voglio', '2s': 'vuoi', '3sm': 'vuole', '3sf': 'vuole', '1p': 'vogliamo', '3p': 'vogliono' }, gloss: 'want to' },
    { key: 'can', forms: { '1s': 'posso', '2s': 'puoi', '3sm': 'può', '3sf': 'può', '1p': 'possiamo', '3p': 'possono' }, gloss: 'can' },
    { key: 'must', forms: { '1s': 'devo', '2s': 'devi', '3sm': 'deve', '3sf': 'deve', '1p': 'dobbiamo', '3p': 'devono' }, gloss: 'must' },
  ],
  pt: [
    { key: 'want', forms: { '1s': 'quero', '2s': 'queres', '3sm': 'quer', '3sf': 'quer', '1p': 'queremos', '3p': 'querem' }, gloss: 'want to' },
    { key: 'can', forms: { '1s': 'posso', '2s': 'podes', '3sm': 'pode', '3sf': 'pode', '1p': 'podemos', '3p': 'podem' }, gloss: 'can' },
    { key: 'must', forms: { '1s': 'devo', '2s': 'deves', '3sm': 'deve', '3sf': 'deve', '1p': 'devemos', '3p': 'devem' }, gloss: 'must' },
  ],
  ja: [
    { key: 'want', suffix: 'たいです', gloss: 'want to' },
    { key: 'can', suffix: 'できます', gloss: 'can' },
    { key: 'try', suffix: 'てみたいです', gloss: 'want to try' },
  ],
};

const QUESTION_WORDS = {
  en: [
    { key: 'where', text: 'Where', gloss: 'Where' },
    { key: 'when', text: 'When', gloss: 'When' },
    { key: 'why', text: 'Why', gloss: 'Why' },
    { key: 'how', text: 'How', gloss: 'How' },
  ],
  de: [
    { key: 'where', text: 'Wo', gloss: 'Where' },
    { key: 'when', text: 'Wann', gloss: 'When' },
    { key: 'why', text: 'Warum', gloss: 'Why' },
    { key: 'how', text: 'Wie', gloss: 'How' },
  ],
  fr: [
    { key: 'where', text: 'Où', gloss: 'Where' },
    { key: 'when', text: 'Quand', gloss: 'When' },
    { key: 'why', text: 'Pourquoi', gloss: 'Why' },
    { key: 'how', text: 'Comment', gloss: 'How' },
  ],
  es: [
    { key: 'where', text: '¿Dónde', gloss: 'Where' },
    { key: 'when', text: '¿Cuándo', gloss: 'When' },
    { key: 'why', text: '¿Por qué', gloss: 'Why' },
    { key: 'how', text: '¿Cómo', gloss: 'How' },
  ],
  it: [
    { key: 'where', text: 'Dove', gloss: 'Where' },
    { key: 'when', text: 'Quando', gloss: 'When' },
    { key: 'why', text: 'Perché', gloss: 'Why' },
    { key: 'how', text: 'Come', gloss: 'How' },
  ],
  pt: [
    { key: 'where', text: 'Onde', gloss: 'Where' },
    { key: 'when', text: 'Quando', gloss: 'When' },
    { key: 'why', text: 'Por que', gloss: 'Why' },
    { key: 'how', text: 'Como', gloss: 'How' },
  ],
  ja: [
    { key: 'where', text: 'どこで', reading: 'どこで', gloss: 'where' },
    { key: 'when', text: 'いつ', reading: 'いつ', gloss: 'when' },
    { key: 'why', text: 'どうして', reading: 'どうして', gloss: 'why' },
    { key: 'how', text: 'どうやって', reading: 'どうやって', gloss: 'how' },
  ],
};

const TIME_EXPRESSIONS = {
  en: [
    { key: 'today', text: 'Today', gloss: 'Today' },
    { key: 'tomorrow', text: 'Tomorrow', gloss: 'Tomorrow' },
    { key: 'sometimes', text: 'Sometimes', gloss: 'Sometimes' },
    { key: 'often', text: 'Often', gloss: 'Often' },
    { key: 'now', text: 'Now', gloss: 'Now' },
    { key: 'in_morning', text: 'In the morning', gloss: 'In the morning' },
  ],
  de: [
    { key: 'today', text: 'Heute', gloss: 'Today' },
    { key: 'tomorrow', text: 'Morgen', gloss: 'Tomorrow' },
    { key: 'sometimes', text: 'Manchmal', gloss: 'Sometimes' },
    { key: 'often', text: 'Oft', gloss: 'Often' },
    { key: 'now', text: 'Jetzt', gloss: 'Now' },
    { key: 'in_evening', text: 'Abends', gloss: 'In the evening' },
  ],
  fr: [
    { key: 'today', text: 'Aujourd’hui', gloss: 'Today' },
    { key: 'tomorrow', text: 'Demain', gloss: 'Tomorrow' },
    { key: 'sometimes', text: 'Parfois', gloss: 'Sometimes' },
    { key: 'often', text: 'Souvent', gloss: 'Often' },
    { key: 'now', text: 'Maintenant', gloss: 'Now' },
    { key: 'in_evening', text: 'Le soir', gloss: 'In the evening' },
  ],
  es: [
    { key: 'today', text: 'Hoy', gloss: 'Today' },
    { key: 'tomorrow', text: 'Mañana', gloss: 'Tomorrow' },
    { key: 'sometimes', text: 'A veces', gloss: 'Sometimes' },
    { key: 'often', text: 'A menudo', gloss: 'Often' },
    { key: 'now', text: 'Ahora', gloss: 'Now' },
    { key: 'in_evening', text: 'Por la tarde', gloss: 'In the evening' },
  ],
  it: [
    { key: 'today', text: 'Oggi', gloss: 'Today' },
    { key: 'tomorrow', text: 'Domani', gloss: 'Tomorrow' },
    { key: 'sometimes', text: 'A volte', gloss: 'Sometimes' },
    { key: 'often', text: 'Spesso', gloss: 'Often' },
    { key: 'now', text: 'Adesso', gloss: 'Now' },
    { key: 'in_evening', text: 'La sera', gloss: 'In the evening' },
  ],
  pt: [
    { key: 'today', text: 'Hoje', gloss: 'Today' },
    { key: 'tomorrow', text: 'Amanhã', gloss: 'Tomorrow' },
    { key: 'sometimes', text: 'Às vezes', gloss: 'Sometimes' },
    { key: 'often', text: 'Frequentemente', gloss: 'Often' },
    { key: 'now', text: 'Agora', gloss: 'Now' },
    { key: 'in_evening', text: 'À noite', gloss: 'In the evening' },
  ],
  ja: [
    { key: 'today', text: '今日', reading: 'きょう', gloss: 'Today' },
    { key: 'tomorrow', text: '明日', reading: 'あした', gloss: 'Tomorrow' },
    { key: 'sometimes', text: '時々', reading: 'ときどき', gloss: 'Sometimes' },
    { key: 'often', text: 'よく', reading: 'よく', gloss: 'Often' },
    { key: 'now', text: '今', reading: 'いま', gloss: 'Now' },
    { key: 'every_day', text: '毎日', reading: 'まいにち', gloss: 'Every day' },
  ],
};

const PLACE_VERBS = {
  en: [
    { key: 'go', base: 'go', gloss: 'go', mode: 'motion' },
    { key: 'walk', base: 'walk', gloss: 'walk', mode: 'motion' },
    { key: 'be', base: 'be', gloss: 'am / is / are', mode: 'static' },
    { key: 'work', base: 'work', gloss: 'work', mode: 'static' },
    { key: 'wait', base: 'wait', gloss: 'wait', mode: 'static' },
  ],
  de: [
    { key: 'go', base: 'gehen', gloss: 'go (→ Acc.)', mode: 'motion' },
    { key: 'drive', base: 'fahren', gloss: 'travel/drive (→ Acc.)', mode: 'motion' },
    { key: 'be', base: 'sein', gloss: 'be (→ Dat.)', mode: 'static' },
    { key: 'work', base: 'arbeiten', gloss: 'work (→ Dat.)', mode: 'static' },
    { key: 'wait', base: 'warten', gloss: 'wait (→ Dat.)', mode: 'static' },
    { key: 'stay', base: 'bleiben', gloss: 'stay (→ Dat.)', mode: 'static' },
  ],
  fr: [
    { key: 'go', base: 'aller', gloss: 'go', mode: 'motion' },
    { key: 'be', base: 'être', gloss: 'be', mode: 'static' },
    { key: 'work', base: 'travailler', gloss: 'work', mode: 'static' },
    { key: 'wait', base: 'attendre', gloss: 'wait', mode: 'static' },
    { key: 'stay', base: 'rester', gloss: 'stay', mode: 'static' },
  ],
  es: [
    { key: 'go', base: 'ir', gloss: 'go', mode: 'motion' },
    { key: 'be', base: 'estar', gloss: 'be', mode: 'static' },
    { key: 'work', base: 'trabajar', gloss: 'work', mode: 'static' },
    { key: 'wait', base: 'esperar', gloss: 'wait', mode: 'static' },
  ],
  it: [
    { key: 'go', base: 'andare', gloss: 'go', mode: 'motion' },
    { key: 'be', base: 'essere', gloss: 'be', mode: 'static' },
    { key: 'work', base: 'lavorare', gloss: 'work', mode: 'static' },
    { key: 'stay', base: 'restare', gloss: 'stay', mode: 'static' },
  ],
  pt: [
    { key: 'go', base: 'ir', gloss: 'go', mode: 'motion' },
    { key: 'be', base: 'estar', gloss: 'be', mode: 'static' },
    { key: 'work', base: 'trabalhar', gloss: 'work', mode: 'static' },
    { key: 'stay', base: 'ficar', gloss: 'stay', mode: 'static' },
  ],
  ja: [
    { key: 'go', text: '行きます', reading: 'いきます', gloss: 'go', mode: 'motion' },
    { key: 'be', text: 'います', reading: 'います', gloss: 'am / is (at)', mode: 'static' },
    { key: 'work', text: '働きます', reading: 'はたらきます', gloss: 'work', mode: 'action' },
    { key: 'wait', text: '待ちます', reading: 'まちます', gloss: 'wait', mode: 'action' },
  ],
};

const BECAUSE_STARTERS = {
  en: [
    { key: 'stay', text: 'I stay home', gloss: 'I stay home' },
    { key: 'pause', text: 'We take a break', gloss: 'We take a break' },
    { key: 'coffee', text: 'I drink coffee', gloss: 'I drink coffee' },
    { key: 'smile', text: 'We are smiling', gloss: 'We are smiling' },
    { key: 'hurry', text: 'I leave early', gloss: 'I leave early' },
  ],
  de: [
    { key: 'stay', text: 'Ich bleibe hier', gloss: 'I stay here' },
    { key: 'pause', text: 'Wir machen Pause', gloss: 'We take a break' },
    { key: 'coffee', text: 'Ich trinke Tee', gloss: 'I drink tea' },
    { key: 'smile', text: 'Wir freuen uns', gloss: 'We are happy' },
    { key: 'hurry', text: 'Ich gehe früh', gloss: 'I leave early' },
  ],
  fr: [
    { key: 'stay', text: 'Je reste ici', gloss: 'I stay here' },
    { key: 'pause', text: 'Nous faisons une pause', gloss: 'We take a break' },
    { key: 'coffee', text: 'Je bois du thé', gloss: 'I drink tea' },
    { key: 'hurry', text: 'Je pars tôt', gloss: 'I leave early' },
  ],
  es: [
    { key: 'stay', text: 'Me quedo aquí', gloss: 'I stay here' },
    { key: 'pause', text: 'Hacemos una pausa', gloss: 'We take a break' },
    { key: 'coffee', text: 'Bebo té', gloss: 'I drink tea' },
    { key: 'hurry', text: 'Salgo temprano', gloss: 'I leave early' },
  ],
  it: [
    { key: 'stay', text: 'Resto qui', gloss: 'I stay here' },
    { key: 'pause', text: 'Facciamo una pausa', gloss: 'We take a break' },
    { key: 'coffee', text: 'Bevo un tè', gloss: 'I drink tea' },
    { key: 'hurry', text: 'Parto presto', gloss: 'I leave early' },
  ],
  pt: [
    { key: 'stay', text: 'Fico aqui', gloss: 'I stay here' },
    { key: 'pause', text: 'Fazemos uma pausa', gloss: 'We take a break' },
    { key: 'coffee', text: 'Bebo chá', gloss: 'I drink tea' },
    { key: 'hurry', text: 'Saio cedo', gloss: 'I leave early' },
  ],
  ja: [
    { key: 'stay', text: 'ここにいます', reading: 'ここにいます', gloss: 'I stay here' },
    { key: 'pause', text: '少し休みます', reading: 'すこしやすみます', gloss: 'I take a short rest' },
    { key: 'coffee', text: 'お茶を飲みます', reading: 'おちゃをのみます', gloss: 'I drink tea' },
    { key: 'hurry', text: '早く帰ります', reading: 'はやくかえります', gloss: 'I go home early' },
  ],
};

const BECAUSE_CONJ = {
  en: 'because',
  de: ', weil',
  fr: 'parce que',
  es: 'porque',
  it: 'perché',
  pt: 'porque',
  ja: 'から、',
};

const CONDITIONAL_CLAUSES = {
  en: [
    { key: 'time', text: 'If I have time,', gloss: 'If I have time,' },
    { key: 'sun', text: 'If the weather is nice,', gloss: 'If the weather is nice,' },
    { key: 'ready', text: 'If we are ready,', gloss: 'If we are ready,' },
    { key: 'rain', text: 'If it rains today,', gloss: 'If it rains today,' },
    { key: 'free', text: 'If you are free,', gloss: 'If you are free,' },
  ],
  de: [
    { key: 'time', text: 'Wenn ich Zeit habe,', gloss: 'If I have time,' },
    { key: 'sun', text: 'Wenn das Wetter gut ist,', gloss: 'If the weather is good,' },
    { key: 'ready', text: 'Wenn wir bereit sind,', gloss: 'If we are ready,' },
    { key: 'rain', text: 'Wenn es heute regnet,', gloss: 'If it rains today,' },
    { key: 'free', text: 'Wenn du frei hast,', gloss: 'If you are free,' },
  ],
  fr: [
    { key: 'time', text: 'Si j’ai le temps,', gloss: 'If I have time,' },
    { key: 'sun', text: 'S’il fait beau,', gloss: 'If the weather is nice,' },
    { key: 'ready', text: 'Si nous sommes prêts,', gloss: 'If we are ready,' },
    { key: 'rain', text: 'S’il pleut aujourd’hui,', gloss: 'If it rains today,' },
  ],
  es: [
    { key: 'time', text: 'Si tengo tiempo,', gloss: 'If I have time,' },
    { key: 'sun', text: 'Si hace buen tiempo,', gloss: 'If the weather is nice,' },
    { key: 'ready', text: 'Si estamos listos,', gloss: 'If we are ready,' },
    { key: 'rain', text: 'Si llueve hoy,', gloss: 'If it rains today,' },
  ],
  it: [
    { key: 'time', text: 'Se ho tempo,', gloss: 'If I have time,' },
    { key: 'sun', text: 'Se fa bel tempo,', gloss: 'If the weather is nice,' },
    { key: 'ready', text: 'Se siamo pronti,', gloss: 'If we are ready,' },
    { key: 'rain', text: 'Se piove oggi,', gloss: 'If it rains today,' },
  ],
  pt: [
    { key: 'time', text: 'Se eu tiver tempo,', gloss: 'If I have time,' },
    { key: 'sun', text: 'Se o tempo estiver bom,', gloss: 'If the weather is nice,' },
    { key: 'ready', text: 'Se estivermos prontos,', gloss: 'If we are ready,' },
    { key: 'rain', text: 'Se chover hoje,', gloss: 'If it rains today,' },
  ],
  ja: [
    { key: 'time', text: '時間があれば、', reading: 'じかんがあれば、', gloss: 'If there is time,' },
    { key: 'sun', text: '天気がよければ、', reading: 'てんきがよければ、', gloss: 'If the weather is nice,' },
    { key: 'ready', text: '準備ができたら、', reading: 'じゅんびができたら、', gloss: 'When ready,' },
    { key: 'rain', text: '今日雨が降ったら、', reading: 'きょうあめがふったら、', gloss: 'If it rains today,' },
  ],
};

const OPINION_OPENERS = {
  en: [
    { key: 'think', text: 'I think', gloss: 'I think' },
    { key: 'believe', text: 'I believe', gloss: 'I believe' },
    { key: 'hope', text: 'I hope', gloss: 'I hope' },
    { key: 'know', text: 'We know', gloss: 'We know' },
    { key: 'find', text: 'I find', gloss: 'I find' },
  ],
  de: [
    { key: 'think', text: 'Ich glaube', gloss: 'I think / believe' },
    { key: 'find', text: 'Ich finde', gloss: 'I find' },
    { key: 'hope', text: 'Ich hoffe', gloss: 'I hope' },
    { key: 'know', text: 'Wir wissen', gloss: 'We know' },
    { key: 'say', text: 'Sie sagt', gloss: 'She says' },
  ],
  fr: [
    { key: 'think', text: 'Je pense', gloss: 'I think' },
    { key: 'believe', text: 'Je crois', gloss: 'I believe' },
    { key: 'hope', text: 'J’espère', gloss: 'I hope' },
    { key: 'know', text: 'Nous savons', gloss: 'We know' },
  ],
  es: [
    { key: 'think', text: 'Creo', gloss: 'I think' },
    { key: 'think2', text: 'Pienso', gloss: 'I think' },
    { key: 'know', text: 'Sabemos', gloss: 'We know' },
    { key: 'say', text: 'Ella dice', gloss: 'She says' },
  ],
  it: [
    { key: 'think', text: 'Penso', gloss: 'I think' },
    { key: 'believe', text: 'Credo', gloss: 'I believe' },
    { key: 'know', text: 'Sappiamo', gloss: 'We know' },
    { key: 'say', text: 'Lei dice', gloss: 'She says' },
  ],
  pt: [
    { key: 'think', text: 'Acho', gloss: 'I think' },
    { key: 'believe', text: 'Acredito', gloss: 'I believe' },
    { key: 'know', text: 'Sabemos', gloss: 'We know' },
    { key: 'say', text: 'Ela diz', gloss: 'She says' },
  ],
  ja: [
    { key: 'think', text: 'と思います', reading: 'とおもいます', gloss: 'I think' },
    { key: 'believe', text: 'と信じています', reading: 'としんじています', gloss: 'I believe' },
    { key: 'hear', text: 'と聞きました', reading: 'とききました', gloss: 'I heard' },
  ],
};

const THAT_CONJ = {
  en: 'that',
  de: ', dass',
  fr: 'que',
  es: 'que',
  it: 'che',
  pt: 'que',
  ja: '',
};

const HYPOTHETICAL_AUX = {
  en: [
    { key: 'would_love', text: 'would love to', gloss: 'would love to' },
    { key: 'would_like', text: 'would like to', gloss: 'would like to' },
    { key: 'could', text: 'could', gloss: 'could' },
    { key: 'might', text: 'might', gloss: 'might' },
  ],
  de: [
    { key: 'wuerde_gern', forms: { '1s': 'würde gern', '2s': 'würdest gern', '3sm': 'würde gern', '3sf': 'würde gern', '1p': 'würden gern', '2p': 'würdet gern', '3p': 'würden gern' }, gloss: 'would gladly' },
    { key: 'wuerde_lieber', forms: { '1s': 'würde lieber', '2s': 'würdest lieber', '3sm': 'würde lieber', '3sf': 'würde lieber', '1p': 'würden lieber', '2p': 'würdet lieber', '3p': 'würden lieber' }, gloss: 'would rather' },
    { key: 'koennte', forms: { '1s': 'könnte', '2s': 'könntest', '3sm': 'könnte', '3sf': 'könnte', '1p': 'könnten', '2p': 'könntet', '3p': 'könnten' }, gloss: 'could' },
  ],
  fr: [
    { key: 'voudrais', forms: { '1s': 'voudrais', '2s': 'voudrais', '3sm': 'voudrait', '3sf': 'voudrait', '1p': 'voudrions', '2p': 'voudriez', '3p': 'voudraient' }, gloss: 'would like to' },
    { key: 'aimerais', forms: { '1s': 'aimerais', '2s': 'aimerais', '3sm': 'aimerait', '3sf': 'aimerait', '1p': 'aimerions', '2p': 'aimeriez', '3p': 'aimeraient' }, gloss: 'would love to' },
    { key: 'pourrais', forms: { '1s': 'pourrais', '2s': 'pourrais', '3sm': 'pourrait', '3sf': 'pourrait', '1p': 'pourrions', '2p': 'pourriez', '3p': 'pourraient' }, gloss: 'could' },
  ],
  es: [
    { key: 'querria', forms: { '1s': 'querría', '2s': 'querrías', '3sm': 'querría', '3sf': 'querría', '1p': 'querríamos', '3p': 'querrían' }, gloss: 'would like to' },
    { key: 'podria', forms: { '1s': 'podría', '2s': 'podrías', '3sm': 'podría', '3sf': 'podría', '1p': 'podríamos', '3p': 'podrían' }, gloss: 'could' },
  ],
  it: [
    { key: 'vorrei', forms: { '1s': 'vorrei', '2s': 'vorresti', '3sm': 'vorrebbe', '3sf': 'vorrebbe', '1p': 'vorremmo', '3p': 'vorrebbero' }, gloss: 'would like to' },
    { key: 'potrei', forms: { '1s': 'potrei', '2s': 'potresti', '3sm': 'potrebbe', '3sf': 'potrebbe', '1p': 'potremmo', '3p': 'potrebbero' }, gloss: 'could' },
  ],
  pt: [
    { key: 'gostaria', forms: { '1s': 'gostaria de', '2s': 'gostarias de', '3sm': 'gostaria de', '3sf': 'gostaria de', '1p': 'gostaríamos de', '3p': 'gostariam de' }, gloss: 'would like to' },
    { key: 'poderia', forms: { '1s': 'poderia', '2s': 'poderias', '3sm': 'poderia', '3sf': 'poderia', '1p': 'poderíamos', '3p': 'poderiam' }, gloss: 'could' },
  ],
  ja: [
    { key: 'wish', suffix: 'たいと思います', gloss: 'would like to' },
    { key: 'try', suffix: 'てみたいです', gloss: 'would love to try' },
  ],
};

/* ============================================================================
 * INFLECTION HELPERS
 * ========================================================================== */
export function conjugateVerbForPerson(verbText, lang, personKey = '1s', mode = 'present') {
  const clean = stripWordNote(verbText);
  if (!clean) return { text: clean, note: '' };

  if (mode === 'infinitive') {
    if (lang === 'en') return { text: clean.replace(/^to\s+/i, ''), note: '' };
    return { text: clean, note: '' };
  }

  const conj = getVerbConjugation(clean, lang);
  if (!conj?.tenses?.length) return { text: clean, note: '' };

  if (lang === 'ja') {
    const pres = conj.tenses.find((t) => t.id === 'present') || conj.tenses[0];
    const fut = conj.tenses.find((t) => t.id === 'future');
    const imp = conj.tenses.find((t) => t.id === 'imperfect');
    if (mode === 'ja_neg') {
      const negRow = pres?.rows?.find((r) => /Polite Neg/i.test(r.pronoun));
      return { text: negRow?.form || clean, note: 'Polite negative' };
    }
    if (mode === 'ja_pot') {
      const potRow = fut?.rows?.find((r) => /Can \(Polite\)/i.test(r.pronoun));
      return { text: potRow?.form || clean, note: 'Potential' };
    }
    if (mode === 'ja_tai') {
      const polite = pres?.rows?.find((r) => /Polite$/i.test(r.pronoun))?.form || '';
      if (polite.endsWith('ます')) {
        return { text: `${polite.slice(0, -2)}たいです`, note: '〜たいです (want to)' };
      }
      return { text: polite || clean, note: '' };
    }
    if (mode === 'ja_te_mitai') {
      const te = imp?.rows?.find((r) => /Te-form/i.test(r.pronoun))?.form || '';
      return { text: te ? `${te}みたいです` : clean, note: '〜てみたいです' };
    }
    const polite = pres?.rows?.find((r) => /Polite$/i.test(r.pronoun));
    return { text: polite?.form || clean, note: '' };
  }

  const pres = conj.tenses.find((t) => t.id === 'present') || conj.tenses[0];
  const rows = pres?.rows || [];
  const idxMap = { '1s': 0, '2s': 1, '3sm': 2, '3sf': 2, '1p': 3, '2p': 4, '3p': 5 };
  let idx = idxMap[personKey] ?? 0;
  if (idx >= rows.length) idx = Math.max(0, rows.length - 1);
  const rawForm = rows[idx]?.form || clean;

  // Strip embedded pronouns if verbConjugator includes them (e.g., "I go" / "ich gehe")
  const formOnly = rawForm.trim();
  const changed = formOnly.toLowerCase() !== clean.toLowerCase();
  return {
    text: formOnly,
    note: changed ? `${clean} → ${formOnly}` : '',
  };
}

/**
 * Deterministically inflect a noun with article/case/preposition for the target language.
 */
export function inflectNoun(rawNoun, lang, role = 'nominative') {
  const clean = stripWordNote(rawNoun);
  if (!clean) return { text: clean, note: '' };

  if (lang === 'de') {
    const m = clean.match(/^(der|die|das)\s+(.+)$/i);
    if (!m) return { text: clean, note: '' };
    const art = m[1].toLowerCase();
    const stem = m[2];

    if (role === 'nominative') return { text: `${art} ${stem}`, note: '' };
    if (role === 'accusative') {
      if (art === 'der') return { text: `den ${stem}`, note: 'der → den (Accusative)' };
      return { text: `${art} ${stem}`, note: '' };
    }
    if (role === 'accusative_indef') {
      if (art === 'der') return { text: `einen ${stem}`, note: 'der → einen (Accusative)' };
      if (art === 'die') return { text: `eine ${stem}`, note: '' };
      return { text: `ein ${stem}`, note: '' };
    }
    if (role === 'kein_acc') {
      if (art === 'der') return { text: `keinen ${stem}`, note: 'der → keinen (Acc. Neg.)' };
      if (art === 'die') return { text: `keine ${stem}`, note: 'die → keine' };
      return { text: `kein ${stem}`, note: 'das → kein' };
    }
    if (role === 'place_motion') {
      if (art === 'der') return { text: `in den ${stem}`, note: 'Motion → Accusative (in den)' };
      if (art === 'die') return { text: `in die ${stem}`, note: 'Motion → Accusative (in die)' };
      return { text: `ins ${stem}`, note: 'in + das → ins (Motion)' };
    }
    if (role === 'place_static') {
      if (art === 'der') return { text: `im ${stem}`, note: 'Location → Dative (in + dem = im)' };
      if (art === 'die') return { text: `in der ${stem}`, note: 'Location → Dative (die → der)' };
      return { text: `im ${stem}`, note: 'Location → Dative (in + dem = im)' };
    }
    return { text: clean, note: '' };
  }

  if (lang === 'en') {
    const bare = clean.replace(/^(the|a|an)\s+/i, '');
    const indef = /^[aeiou]/i.test(bare) ? `an ${bare}` : `a ${bare}`;
    if (role === 'nominative' || role === 'accusative') return { text: `the ${bare}`, note: '' };
    if (role === 'accusative_indef' || role === 'kein_acc') return { text: indef, note: '' };
    if (role === 'place_motion') return { text: `to the ${bare}`, note: '' };
    if (role === 'place_static') return { text: `at the ${bare}`, note: '' };
    return { text: bare, note: '' };
  }

  if (lang === 'fr') {
    const m = clean.match(/^(le|la|l'|l’)\s*(.+)$/i);
    if (!m) return { text: clean, note: '' };
    const art = m[1].toLowerCase();
    const stem = m[2];
    if (role === 'accusative_indef') {
      return { text: art === 'la' ? `une ${stem}` : `un ${stem}`, note: '' };
    }
    if (role === 'kein_acc') {
      const elide = /^[aeiouhâêîôûéèëïü]/i.test(stem);
      return { text: elide ? `d’${stem}` : `de ${stem}`, note: 'Negation → de' };
    }
    if (role === 'place_motion') {
      if (art === 'le') return { text: `au ${stem}`, note: 'à + le → au' };
      if (art === 'la') return { text: `à la ${stem}`, note: '' };
      return { text: `à l’${stem}`, note: '' };
    }
    if (role === 'place_static') {
      return { text: `dans ${clean}`, note: '' };
    }
    return { text: clean, note: '' };
  }

  if (lang === 'es') {
    const m = clean.match(/^(el|la)\s+(.+)$/i);
    if (!m) return { text: clean, note: '' };
    const art = m[1].toLowerCase();
    const stem = m[2];
    if (role === 'accusative_indef' || role === 'kein_acc') {
      return { text: art === 'la' ? `una ${stem}` : `un ${stem}`, note: '' };
    }
    if (role === 'place_motion') {
      return { text: art === 'el' ? `al ${stem}` : `a la ${stem}`, note: art === 'el' ? 'a + el → al' : '' };
    }
    if (role === 'place_static') {
      return { text: `en ${clean}`, note: '' };
    }
    return { text: clean, note: '' };
  }

  if (lang === 'it') {
    const m = clean.match(/^(il|lo|la|l'|l’)\s*(.+)$/i);
    if (!m) return { text: clean, note: '' };
    const art = m[1].toLowerCase();
    const stem = m[2];
    if (role === 'accusative_indef' || role === 'kein_acc') {
      return { text: art === 'la' ? `una ${stem}` : `un ${stem}`, note: '' };
    }
    if (role === 'place_motion') {
      if (art === 'il') return { text: `al ${stem}`, note: 'a + il → al' };
      if (art === 'la') return { text: `alla ${stem}`, note: 'a + la → alla' };
      return { text: `all’${stem}`, note: '' };
    }
    if (role === 'place_static') {
      if (art === 'il') return { text: `nel ${stem}`, note: 'in + il → nel' };
      if (art === 'la') return { text: `nella ${stem}`, note: 'in + la → nella' };
      return { text: `nell’${stem}`, note: '' };
    }
    return { text: clean, note: '' };
  }

  if (lang === 'pt') {
    const m = clean.match(/^(o|a)\s+(.+)$/i);
    if (!m) return { text: clean, note: '' };
    const art = m[1].toLowerCase();
    const stem = m[2];
    if (role === 'accusative_indef' || role === 'kein_acc') {
      return { text: art === 'a' ? `uma ${stem}` : `um ${stem}`, note: '' };
    }
    if (role === 'place_motion') {
      return { text: art === 'o' ? `ao ${stem}` : `à ${stem}`, note: art === 'o' ? 'a + o → ao' : 'a + a → à' };
    }
    if (role === 'place_static') {
      return { text: art === 'o' ? `no ${stem}` : `na ${stem}`, note: art === 'o' ? 'em + o → no' : 'em + a → na' };
    }
    return { text: clean, note: '' };
  }

  if (lang === 'ja') {
    if (role === 'nominative') return { text: `${clean}は`, note: 'は (topic)' };
    if (role === 'accusative' || role === 'accusative_indef') return { text: `${clean}を`, note: 'を (object)' };
    if (role === 'kein_acc') return { text: `${clean}が`, note: 'が (subject)' };
    if (role === 'place_motion') return { text: `${clean}に`, note: 'に (destination)' };
    if (role === 'place_static') return { text: `${clean}で`, note: 'で (location)' };
    return { text: clean, note: '' };
  }

  return { text: clean, note: '' };
}

/* ============================================================================
 * POOL SAMPLING (prioritizes selected themes & user's saved words!)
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

export function samplePool(
  allWords,
  {
    pos,
    cefrLevel = 'a2',
    selectedThemes = [],
    savedWordIds = null,
    preferSaved = true,
    filterFn = null,
    limit = 27,
    seed = 1,
    targetLang = 'de',
  }
) {
  const maxLevelIdx = Math.max(0, CEFR_ORDER.indexOf(cefrLevel));
  const themeSet = new Set(selectedThemes || []);

  // Filter by POS + CEFR ceiling + optional semantic filter (avoid separable German verbs in middle slots if needed)
  let candidates = allWords.filter((w) => {
    if (w.pos !== pos) return false;
    if (CEFR_ORDER.indexOf(w.level) > maxLevelIdx) return false;
    if (filterFn && !filterFn(w)) return false;
    // Skip multi-word or awkward parenthetical-only entries for crisp pills
    const clean = stripWordNote(w.targetText);
    if (!clean || clean.length > 28) return false;
    // Skip German reflexive verbs in simple transitive slots
    if (targetLang === 'de' && pos === 'verb' && /^sich\s+/i.test(clean)) return false;
    return true;
  });

  // Fallback if CEFR+filter is too narrow (e.g. A1 places): widen CEFR gently
  if (candidates.length < 10) {
    candidates = allWords.filter((w) => {
      if (w.pos !== pos) return false;
      if (filterFn && !filterFn(w)) return false;
      const clean = stripWordNote(w.targetText);
      if (!clean || clean.length > 28) return false;
      if (targetLang === 'de' && pos === 'verb' && /^sich\s+/i.test(clean)) return false;
      return true;
    });
  }

  // Bucket into priority tiers: (1) Saved + Theme, (2) Theme, (3) Saved, (4) General
  const t1 = [];
  const t2 = [];
  const t3 = [];
  const t4 = [];

  for (const w of candidates) {
    const inTheme = themeSet.size > 0 && w.themes.some((th) => themeSet.has(th));
    const isSaved = preferSaved && savedWordIds && savedWordIds.has(w.id);
    if (inTheme && isSaved) t1.push(w);
    else if (inTheme) t2.push(w);
    else if (isSaved) t3.push(w);
    else t4.push(w);
  }

  const ordered = [
    ...seededShuffle(t1, seed + 11),
    ...seededShuffle(t2, seed + 23),
    ...seededShuffle(t3, seed + 37),
    ...seededShuffle(t4, seed + 53),
  ];

  // Deduplicate by cleaned target text
  const seen = new Set();
  const unique = [];
  for (const w of ordered) {
    const k = stripWordNote(w.targetText).toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    unique.push(w);
    if (unique.length >= limit) break;
  }

  return unique;
}

/* ============================================================================
 * STEP DEFINITIONS & OPTION BUILDERS FOR ALL 12 BLUEPRINTS
 * ========================================================================== */
const isTransitiveWord = (w) => TRANSITIVE_VERBS_EN.has(cleanEnBase(w.enText));
const isPlaceWord = (w) => PLACE_NOUNS_EN.has(cleanEnBase(w.enText));

/**
 * Returns the ordered interactive steps for a blueprint + language.
 * Each step has:
 * - id: unique slot key
 * - label: user-friendly step name
 * - grammarTag: short grammar pill (e.g. "Pos. 2 · V2", "Accusative", "End of clause!")
 * - closedClass: true for 4-7 fixed options (1 compact row), false for 24-27 drifting words (3 rows!)
 * - getOptions(picks, ctx): returns array of option items { key, text, reading, gloss, wordId?, grammarNote?, meta? }
 */
export function getBlueprintSteps(blueprintId, lang = 'de') {
  const isJa = lang === 'ja';
  const isDe = lang === 'de';
  const isEn = lang === 'en';

  const makePronounStep = (id = 'subject', label = 'Subject', grammarTag = 'Who?') => ({
    id,
    label,
    grammarTag,
    closedClass: true,
    getOptions: () =>
      (PRONOUNS[lang] || PRONOUNS.en).map((p) => ({
        key: p.key,
        text: isJa ? `${p.text}は` : p.text,
        reading: p.reading ? `${p.reading}は` : '',
        gloss: p.gloss,
        grammarNote: isJa ? 'は (topic)' : '',
        meta: p,
      })),
  });

  const makeObjectNounStep = (
    id = 'object',
    label = 'Object',
    role = 'accusative_indef',
    grammarTag = isDe ? 'Accusative' : isJa ? 'Object + を' : 'Direct Object'
  ) => ({
    id,
    label,
    grammarTag,
    closedClass: false,
    getOptions: (picks, ctx) => {
      const words = samplePool(ctx.allWords, {
        pos: 'noun',
        cefrLevel: ctx.cefrLevel,
        selectedThemes: ctx.selectedThemes,
        savedWordIds: ctx.savedWordIds,
        preferSaved: ctx.preferSaved,
        limit: 27,
        seed: ctx.seed + (ctx.laneSeeds[id] || 0) * 17,
        targetLang: lang,
      });
      return words.map((w) => {
        const inf = inflectNoun(w.targetText, lang, role);
        return {
          key: `w_${w.id}`,
          wordId: w.id,
          text: inf.text,
          reading: w.targetReading ? `${w.targetReading}${isJa ? inf.text.slice(-1) : ''}` : '',
          gloss: stripWordNote(w.sourceText),
          grammarNote: inf.note,
          meta: w,
        };
      });
    },
  });

  const makeSubjectNounStep = (id = 'subjectNoun', label = 'Thing / Topic') => ({
    id,
    label,
    grammarTag: isDe ? 'Nominative (der/die/das)' : isJa ? 'Topic + は' : 'Subject',
    closedClass: false,
    getOptions: (picks, ctx) => {
      const words = samplePool(ctx.allWords, {
        pos: 'noun',
        cefrLevel: ctx.cefrLevel,
        selectedThemes: ctx.selectedThemes,
        savedWordIds: ctx.savedWordIds,
        preferSaved: ctx.preferSaved,
        limit: 27,
        seed: ctx.seed + (ctx.laneSeeds[id] || 0) * 19,
        targetLang: lang,
      });
      return words.map((w) => {
        const inf = inflectNoun(w.targetText, lang, 'nominative');
        return {
          key: `w_${w.id}`,
          wordId: w.id,
          text: inf.text,
          reading: w.targetReading ? `${w.targetReading}${isJa ? 'は' : ''}` : '',
          gloss: stripWordNote(w.sourceText),
          grammarNote: inf.note,
          meta: w,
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
      const words = samplePool(ctx.allWords, {
        pos: 'adjective',
        cefrLevel: ctx.cefrLevel,
        selectedThemes: ctx.selectedThemes,
        savedWordIds: ctx.savedWordIds,
        preferSaved: ctx.preferSaved,
        limit: 27,
        seed: ctx.seed + (ctx.laneSeeds[id] || 0) * 29,
        targetLang: lang,
      });
      return words.map((w) => ({
        key: `w_${w.id}`,
        wordId: w.id,
        text: stripWordNote(w.targetText),
        reading: w.targetReading || '',
        gloss: stripWordNote(w.sourceText),
        grammarNote: '',
        meta: w,
      }));
    },
  });

  const makeTransitiveVerbStep = (
    id = 'verb',
    label = 'Action',
    mode = 'present',
    grammarTag = 'Conjugated Verb'
  ) => ({
    id,
    label,
    grammarTag,
    closedClass: false,
    getOptions: (picks, ctx) => {
      const personKey = picks.subject?.meta?.key || '1s';
      const words = samplePool(ctx.allWords, {
        pos: 'verb',
        cefrLevel: ctx.cefrLevel,
        selectedThemes: ctx.selectedThemes,
        savedWordIds: ctx.savedWordIds,
        preferSaved: ctx.preferSaved,
        filterFn: isTransitiveWord,
        limit: 27,
        seed: ctx.seed + (ctx.laneSeeds[id] || 0) * 31,
        targetLang: lang,
      });
      return words.map((w) => {
        const conj = conjugateVerbForPerson(w.targetText, lang, personKey, mode);
        return {
          key: `w_${w.id}`,
          wordId: w.id,
          text: conj.text,
          reading: w.targetReading || '',
          gloss: stripWordNote(w.sourceText),
          grammarNote: conj.note,
          meta: w,
        };
      });
    },
  });

  switch (blueprintId) {
    /* 1. A1 — Describing Something */
    case 'describe':
      if (isJa) {
        return [
          makeSubjectNounStep('subjectNoun', 'Topic'),
          {
            id: 'intensity',
            label: 'Intensity',
            grammarTag: 'Adverb',
            closedClass: true,
            getOptions: () => INTENSIFIERS.ja,
          },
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
          getOptions: () => LINKING_VERBS_3S[lang] || LINKING_VERBS_3S.en,
        },
        {
          id: 'intensity',
          label: 'Intensity',
          grammarTag: 'Adverb',
          closedClass: true,
          getOptions: () => INTENSIFIERS[lang] || INTENSIFIERS.en,
        },
        makeAdjectiveStep('adjective', 'Adjective', isDe ? 'No ending needed!' : 'Description'),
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
            getOptions: () => HAVE_NEED_VERBS.ja,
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
              return { key: v.key, text: conj.text, gloss: v.gloss, grammarNote: conj.note };
            });
          },
        },
        makeObjectNounStep('object', 'Thing', 'accusative_indef'),
      ];

    /* 4. A1 — Asking a Question */
    case 'question':
      if (isJa) {
        return [
          makePronounStep('subject', 'Subject', 'Topic + は'),
          {
            id: 'qword',
            label: 'Question Word',
            grammarTag: 'Where / When / Why',
            closedClass: true,
            getOptions: () => QUESTION_WORDS.ja,
          },
          makeObjectNounStep('object', 'Object', 'accusative', 'Object + を'),
          makeTransitiveVerbStep('verb', 'Action', 'present', '+ か？'),
        ];
      }
      return [
        {
          id: 'qword',
          label: 'Question Word',
          grammarTag: 'Position 1',
          closedClass: true,
          getOptions: () => QUESTION_WORDS[lang] || QUESTION_WORDS.en,
        },
        makePronounStep('subject', 'Subject', isDe ? 'Moves to Pos. 3!' : 'Who?'),
        makeTransitiveVerbStep(
          'verb',
          'Action',
          isEn ? 'infinitive' : 'present',
          isDe ? 'Hops to Pos. 2!' : 'Action'
        ),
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
              text: m.forms?.[pKey] || m.forms?.['1s'] || '',
              gloss: m.gloss,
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

    /* 6. A2 — Time First (V2 Inversion) */
    case 'time_v2':
      if (isJa) {
        return [
          {
            id: 'time',
            label: 'When?',
            grammarTag: 'Time First',
            closedClass: true,
            getOptions: () => TIME_EXPRESSIONS.ja,
          },
          makePronounStep('subject', 'Subject', 'Topic + は'),
          makeObjectNounStep('object', 'Object', 'accusative', 'Object + を'),
          makeTransitiveVerbStep('verb', 'Action', 'present', 'Verb (ます)'),
        ];
      }
      return [
        {
          id: 'time',
          label: 'When?',
          grammarTag: 'Position 1',
          closedClass: true,
          getOptions: () => TIME_EXPRESSIONS[lang] || TIME_EXPRESSIONS.en,
        },
        makePronounStep('subject', 'Subject', isDe ? 'Jumps to Pos. 3!' : 'Subject'),
        makeTransitiveVerbStep('verb', 'Action', 'present', isDe ? 'Locked in Pos. 2!' : 'Verb'),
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
              const conj = conjugateVerbForPerson(v.base, lang, pKey, isEn ? 'infinitive' : 'present');
              let text = conj.text;
              if (isEn) text = `${pKey === '3sm' || pKey === '3sf' ? "doesn't" : "don't"} ${conj.text}`;
              else if (lang === 'fr') {
                const elide = /^[aeiouhâêîôûéè]/i.test(conj.text);
                text = `${elide ? 'n’' : 'ne '}${conj.text} pas`;
              } else if (lang === 'es') text = `no ${conj.text}`;
              else if (lang === 'it') text = `non ${conj.text}`;
              else if (lang === 'pt') text = `não ${conj.text}`;
              return { key: v.key, text, gloss: `don't ${v.gloss}`, grammarNote: conj.note };
            });
          },
        },
        makeObjectNounStep(
          'object',
          'Negated Thing',
          'kein_acc',
          isDe ? 'kein / keine / keinen' : 'Object'
        ),
      ];

    /* 8. A2 — Going / Being Somewhere */
    case 'place':
      if (isJa) {
        return [
          makePronounStep('subject', 'Subject', 'Topic + は'),
          {
            id: 'placeVerb',
            label: 'Go / Be / Work',
            grammarTag: 'Motion vs. Location',
            closedClass: true,
            getOptions: () => PLACE_VERBS.ja,
          },
          {
            id: 'place',
            label: 'Place',
            grammarTag: 'に (to) / で (at)',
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
                seed: ctx.seed + (ctx.laneSeeds.place || 0) * 41,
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
                  meta: w,
                };
              });
            },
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
              return { key: v.key, text: conj.text, gloss: v.gloss, grammarNote: conj.note, meta: v };
            });
          },
        },
        {
          id: 'place',
          label: 'Place',
          grammarTag: isDe ? 'in den/ins (Acc.) · im/in der (Dat.)' : 'Location',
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
              seed: ctx.seed + (ctx.laneSeeds.place || 0) * 41,
              targetLang: lang,
            });
            return words.map((w) => {
              const inf = inflectNoun(w.targetText, lang, role);
              return {
                key: `w_${w.id}`,
                wordId: w.id,
                text: inf.text,
                reading: '',
                gloss: stripWordNote(w.sourceText),
                grammarNote: inf.note,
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
          {
            id: 'starter',
            label: 'Result Clause',
            grammarTag: 'Main Action',
            closedClass: true,
            getOptions: () => BECAUSE_STARTERS.ja,
          },
        ];
      }
      return [
        {
          id: 'starter',
          label: 'Main Clause',
          grammarTag: 'Result',
          closedClass: true,
          getOptions: () => BECAUSE_STARTERS[lang] || BECAUSE_STARTERS.en,
        },
        makePronounStep('subject', 'Because who?', isDe ? 'After „weil“' : 'Sub-subject'),
        makeAdjectiveStep(
          'adjective',
          'Reason (Adjective)',
          isDe ? 'Verb „bin/ist“ jumps to END!' : 'Reason'
        ),
      ];

    /* 10. B1 — If… Then… (Conditional) */
    case 'conditional':
      if (isJa) {
        return [
          {
            id: 'cond',
            label: 'If-Condition',
            grammarTag: '〜ば / 〜たら',
            closedClass: true,
            getOptions: () => CONDITIONAL_CLAUSES.ja,
          },
          makeObjectNounStep('object', 'Object', 'accusative', 'Object + を'),
          makeTransitiveVerbStep('verb', 'Then Action', 'present', 'Verb (ます)'),
        ];
      }
      return [
        {
          id: 'cond',
          label: 'If-Condition',
          grammarTag: isDe ? 'Wenn … (verb-final)' : 'Condition',
          closedClass: true,
          getOptions: () => CONDITIONAL_CLAUSES[lang] || CONDITIONAL_CLAUSES.en,
        },
        makePronounStep('subject', 'Who?', isDe ? 'After Verb (V2!)' : 'Subject'),
        makeTransitiveVerbStep('verb', 'Then Action', 'present', isDe ? 'Verb right after comma!' : 'Verb'),
        makeObjectNounStep('object', 'Object', 'accusative_indef'),
      ];

    /* 11. B1 — Opinion (that / dass) */
    case 'opinion_dass':
      if (isJa) {
        return [
          makeSubjectNounStep('subjectNoun', 'Topic'),
          makeAdjectiveStep('adjective', 'Opinion (Adjective)', 'Description'),
          {
            id: 'opener',
            label: 'I think / believe',
            grammarTag: 'と + 思います',
            closedClass: true,
            getOptions: () => OPINION_OPENERS.ja,
          },
        ];
      }
      return [
        {
          id: 'opener',
          label: 'Opinion Opener',
          grammarTag: isDe ? '+ , dass' : '+ that',
          closedClass: true,
          getOptions: () => OPINION_OPENERS[lang] || OPINION_OPENERS.en,
        },
        makeSubjectNounStep('subjectNoun', 'Topic'),
        makeAdjectiveStep(
          'adjective',
          'Opinion (Adjective)',
          isDe ? '„ist“ jumps to END!' : 'Description'
        ),
      ];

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
}

/* ============================================================================
 * SENTENCE ASSEMBLER (orders tokens in true native grammar!)
 * ========================================================================== */
function capitalizeFirst(str = '') {
  if (!str) return '';
  if (/^[¿¡]/.test(str)) return str[0] + str[1].toUpperCase() + str.slice(2);
  return str[0].toUpperCase() + str.slice(1);
}

/**
 * Returns { tokens: [{ id, text, reading, gloss, highlight?, placeholder? }], fullText, fullReading, fullGloss, grammarNotes }
 */
export function assembleSentence(blueprintId, lang, picks = {}) {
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
    };
  };

  const fixed = (id, text, gloss, extra = {}) => ({
    id,
    text,
    gloss,
    fixed: true,
    ...extra,
  });

  let tokens = [];
  let punct = isJa ? '。' : '.';

  switch (blueprintId) {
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
        tokens = [tok('subject', 'Subject'), tok('verb', 'Verb'), tok('object', 'Object')];
      }
      break;

    case 'have_need':
      if (isJa) {
        const hv = picks.haveVerb;
        const obj = picks.object;
        const objOverride =
          hv?.particle && obj
            ? { text: `${obj.text.slice(0, -1)}${hv.particle}` }
            : null;
        tokens = [
          tok('subject', 'Whoは'),
          tok('object', 'Thingが', objOverride),
          tok('haveVerb', 'あります'),
        ];
      } else {
        tokens = [tok('subject', 'Subject'), tok('haveVerb', 'have/need'), tok('object', 'Thing')];
      }
      break;

    case 'question':
      punct = isJa ? 'か？' : '?';
      if (isJa) {
        tokens = [
          tok('subject', 'Whoは'),
          tok('qword', 'どこで'),
          tok('object', 'Objectを'),
          tok('verb', 'Verbます'),
        ];
      } else if (isEn) {
        const pKey = picks.subject?.meta?.key;
        const aux = pKey === '3sm' || pKey === '3sf' ? 'does' : 'do';
        tokens = [
          tok('qword', 'Where'),
          fixed('aux', aux, aux),
          tok('subject', 'Subject'),
          tok('verb', 'Verb'),
          tok('object', 'Object'),
        ];
      } else if (isDe) {
        tokens = [
          tok('qword', 'Wo'),
          tok('verb', 'Verb (Pos. 2)', picks.verb ? { highlight: true } : null),
          tok('subject', 'Subject (Pos. 3)'),
          tok('object', 'Object'),
        ];
      } else {
        tokens = [
          tok('qword', 'Where'),
          tok('verb', 'Verb'),
          tok('subject', 'Subject'),
          tok('object', 'Object'),
        ];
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
        tokens = [
          tok('subject', 'Subject'),
          tok('modal', 'Modal'),
          tok('verb', 'Infinitive'),
          tok('object', 'Object'),
        ];
      }
      break;

    case 'time_v2':
      if (isJa) {
        tokens = [
          tok('time', '今日'),
          tok('subject', 'Whoは'),
          tok('object', 'Objectを'),
          tok('verb', 'Verbます'),
        ];
      } else if (isDe) {
        tokens = [
          tok('time', 'Heute'),
          tok('verb', 'Verb (Pos. 2!)', picks.verb ? { highlight: true } : null),
          tok('subject', 'Subject (Pos. 3)'),
          tok('object', 'Object'),
        ];
      } else {
        tokens = [
          tok('time', 'Today'),
          tok('subject', 'Subject'),
          tok('verb', 'Verb'),
          tok('object', 'Object'),
        ];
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
        tokens = [
          tok('subject', 'Whoは'),
          tok('adjective', 'Adjective'),
          fixed('kara', 'から、', 'because'),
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
        ];
      } else {
        tokens = [
          tok('cond', 'If … ,'),
          tok('subject', 'Subject'),
          tok('verb', 'Verb'),
          tok('object', 'Object'),
        ];
      }
      break;

    case 'opinion_dass':
      if (isJa) {
        tokens = [
          tok('subjectNoun', 'Topicは'),
          tok('adjective', 'Adjective'),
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
        tokens = [
          tok('subject', 'Subject'),
          tok('hyp', 'would like to'),
          tok('verb', 'Infinitive'),
          tok('object', 'Object'),
        ];
      }
      break;

    default:
      break;
  }

  // Handle French "je" elision before vowel/h-muet (e.g. je + aime -> j’aime)
  if (lang === 'fr') {
    for (let i = 0; i < tokens.length - 1; i++) {
      if (
        tokens[i].text?.toLowerCase() === 'je' &&
        tokens[i + 1].text &&
        /^[aeiouhâêîôûéèëïü]/i.test(tokens[i + 1].text)
      ) {
        tokens[i] = { ...tokens[i], text: 'j’', attachNext: true };
      }
    }
  }

  const isComplete = tokens.every((t) => !t.placeholder);

  // Build readable fullText + fullGloss
  let fullText = '';
  const glossParts = [];
  const grammarNotes = [];

  tokens.forEach((t, idx) => {
    if (t.grammarNote) grammarNotes.push(t.grammarNote);
    if (t.placeholder) return;
    let piece = idx === 0 && !isJa ? capitalizeFirst(t.text) : t.text;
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
