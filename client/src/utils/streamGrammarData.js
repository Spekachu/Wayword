/**
 * Static CEFR blueprints, semantic filter sets, and closed-class grammar tables
 * for Wayword's Sentence Stream across all 7 languages (en, de, fr, es, it, pt, ja).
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
      fr: 'Noun gender (le/la) + être (est) + adjective agreeing with gender.',
      es: 'Noun gender (el/la) + es/está + adjective agreeing with gender.',
      it: 'Noun gender (il/la) + è + adjective agreeing with gender.',
      pt: 'Noun gender (o/a) + é/está + adjective agreeing with gender.',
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
      fr: 'Question word + verb + subject + object.',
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
      ja: 'In Japanese, the reason clause with から comes FIRST (na-adjectives add だ before から), followed by the main result.',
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
      ja: 'Quotative particle と links the thought before 思います (na-adjectives add だ before と).',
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
      ja: 'Polite wish / trying something: Object を + Verb (〜てみたいです).',
      fr: 'Polite conditional: „voudrais / aimerais“ + infinitive + object.',
      es: 'Polite conditional: „querría / podría“ + infinitive + object.',
      it: 'Polite conditional: „vorrei / potrei“ + infinitive + object.',
      pt: 'Polite conditional: „gostaria de / poderia“ + infinitive + object.',
      en: 'Polite conditional: „would love to / would like to / could“ + verb + object.',
    },
  },
];

export const TRANSITIVE_VERBS_EN = new Set([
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

export const PLACE_NOUNS_EN = new Set([
  'park', 'cafe', 'café', 'station', 'train station', 'city', 'town', 'beach', 'forest',
  'woods', 'mountain', 'hotel', 'airport', 'museum', 'library', 'office', 'school',
  'university', 'kitchen', 'garden', 'market', 'shop', 'store', 'supermarket',
  'restaurant', 'cinema', 'theater', 'theatre', 'bridge', 'street', 'square', 'village',
  'island', 'lake', 'river', 'sea', 'ocean', 'hospital', 'pharmacy', 'bakery', 'bank',
  'harbor', 'harbour', 'port', 'castle', 'church', 'gallery', 'studio', 'gym', 'stadium',
  'farm', 'zoo', 'house', 'home', 'apartment', 'room', 'bedroom', 'bathroom', 'balcony',
  'cellar', 'attic', 'garage', 'factory', 'clinic', 'bar', 'pub', 'club',
  'playground', 'pool', 'swimming pool', 'meadow', 'valley', 'desert', 'cave', 'camp',
  'campground', 'bookshop', 'bookstore', 'post office', 'town hall', 'subway', 'metro',
]);

export const PRONOUNS = {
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

export const BE_CONJ = {
  en: { '1s': 'am', '2s': 'are', '3sm': 'is', '3sf': 'is', '1p': 'are', '2p': 'are', '3p': 'are' },
  de: { '1s': 'bin', '2s': 'bist', '3sm': 'ist', '3sf': 'ist', '1p': 'sind', '2p': 'seid', '3p': 'sind' },
  fr: { '1s': 'suis', '2s': 'es', '3sm': 'est', '3sf': 'est', '1p': 'sommes', '2p': 'êtes', '3p': 'sont' },
  es: { '1s': 'estoy', '2s': 'estás', '3sm': 'está', '3sf': 'está', '1p': 'estamos', '2p': 'estáis', '3p': 'están' },
  it: { '1s': 'sono', '2s': 'sei', '3sm': 'è', '3sf': 'è', '1p': 'siamo', '2p': 'siete', '3p': 'sono' },
  pt: { '1s': 'estou', '2s': 'estás', '3sm': 'está', '3sf': 'está', '1p': 'estamos', '2p': 'estais', '3p': 'estão' },
  ja: { '1s': 'です', '2s': 'です', '3sm': 'です', '3sf': 'です', '1p': 'です', '2p': 'です', '3p': 'です' },
};

export const LINKING_VERBS_3S = {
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
};

export const INTENSIFIERS = {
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

export const HAVE_NEED_VERBS = {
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

export const MODALS = {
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
};

export const QUESTION_WORDS = {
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

export const TIME_EXPRESSIONS = {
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

export const PLACE_VERBS = {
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
    { key: 'go', text: '行きます', reading: 'いきます', gloss: 'go (→ に)', mode: 'motion' },
    { key: 'be', text: 'います', reading: 'います', gloss: 'am / is (→ に)', mode: 'motion' },
    { key: 'work', text: '働きます', reading: 'はたらきます', gloss: 'work (→ で)', mode: 'static' },
    { key: 'wait', text: '待ちます', reading: 'まちます', gloss: 'wait (→ で)', mode: 'static' },
  ],
};

export const BECAUSE_STARTERS = {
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

export const BECAUSE_CONJ = {
  en: 'because',
  de: ', weil',
  fr: 'parce que',
  es: 'porque',
  it: 'perché',
  pt: 'porque',
  ja: 'から、',
};

export const CONDITIONAL_CLAUSES = {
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

export const OPINION_OPENERS = {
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

export const THAT_CONJ = {
  en: 'that',
  de: ', dass',
  fr: 'que',
  es: 'que',
  it: 'che',
  pt: 'que',
  ja: '',
};

export const HYPOTHETICAL_AUX = {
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
};

// Japanese na-adjectives that happen to end in い (so we don't misclassify them as i-adjectives)
export const JA_NA_ADJ_I_EXCEPTIONS = new Set([
  'きれい', '綺麗', 'きらい', '嫌い', 'ゆうめい', '有名', 'ていねい', '丁寧', 'さいわい', '幸い',
]);

export const FR_FEM_ADJ_IRREG = {
  beau: 'belle',
  nouveau: 'nouvelle',
  vieux: 'vieille',
  blanc: 'blanche',
  doux: 'douce',
  frais: 'fraîche',
  long: 'longue',
  bon: 'bonne',
  gentil: 'gentille',
  gros: 'grosse',
  bas: 'basse',
  épais: 'épaisse',
  faux: 'fausse',
  sec: 'sèche',
  public: 'publique',
};
