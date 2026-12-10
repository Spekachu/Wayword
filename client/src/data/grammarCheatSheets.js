/**
 * High-signal Grammar Cheat Sheets for all 7 Wayword languages.
 * Flagship focus on German Cases, Articles (der/die/das/den/dem/des),
 * Adjective Endings, Prepositions & Word Order, plus concise essentials for
 * Japanese, French, Spanish, Italian, Portuguese, and English.
 */

export const GRAMMAR_CHEAT_SHEETS = {
  de: {
    title: 'German Cases, Declensions & Rules',
    subtitle: 'The complete der / die / das / den / dem / des quick reference.',
    sections: [
      {
        id: 'de-def',
        title: '1. Definite Articles (the — der / die / das)',
        badge: 'Core Table',
        type: 'table',
        columns: ['Case', 'Masc. (der)', 'Fem. (die)', 'Neut. (das)', 'Plural (die)'],
        colAccents: ['', 'text-sky-300', 'text-pink-300', 'text-emerald-300', 'text-amber-300'],
        rows: [
          {
            label: 'Nominative',
            hint: 'Subject (who?)',
            cells: [
              { text: 'der' },
              { text: 'die' },
              { text: 'das' },
              { text: 'die' },
            ],
          },
          {
            label: 'Accusative',
            hint: 'Direct object',
            cells: [
              { text: 'den', changed: true },
              { text: 'die' },
              { text: 'das' },
              { text: 'die' },
            ],
          },
          {
            label: 'Dative',
            hint: 'Indirect / location',
            cells: [
              { text: 'dem', changed: true },
              { text: 'der', changed: true },
              { text: 'dem', changed: true },
              { text: 'den (+n)', changed: true },
            ],
          },
          {
            label: 'Genitive',
            hint: 'Possession (of)',
            cells: [
              { text: 'des (+s)', changed: true },
              { text: 'der', changed: true },
              { text: 'des (+s)', changed: true },
              { text: 'der', changed: true },
            ],
          },
        ],
        tip: 'Memory trick: "RESE NESE MRMN SRSR" — and notice ONLY masculine changes in Accusative (der → den)!',
      },
      {
        id: 'de-indef',
        title: '2. Indefinite (ein / kein / mein / dein)',
        badge: 'Same Endings',
        type: 'table',
        columns: ['Case', 'Masc.', 'Fem.', 'Neut.', 'Plural (kein)'],
        colAccents: ['', 'text-sky-300', 'text-pink-300', 'text-emerald-300', 'text-amber-300'],
        rows: [
          {
            label: 'Nominative',
            cells: [{ text: 'ein' }, { text: 'eine' }, { text: 'ein' }, { text: 'keine' }],
          },
          {
            label: 'Accusative',
            cells: [{ text: 'einen', changed: true }, { text: 'eine' }, { text: 'ein' }, { text: 'keine' }],
          },
          {
            label: 'Dative',
            cells: [
              { text: 'einem', changed: true },
              { text: 'einer', changed: true },
              { text: 'einem', changed: true },
              { text: 'keinen', changed: true },
            ],
          },
          {
            label: 'Genitive',
            cells: [
              { text: 'eines', changed: true },
              { text: 'einer', changed: true },
              { text: 'eines', changed: true },
              { text: 'keiner', changed: true },
            ],
          },
        ],
        tip: 'Possessives (mein, dein, sein, ihr, unser, euer) and „kein“ use these exact same endings.',
      },
      {
        id: 'de-adj',
        title: '3. Adjective Endings (Quick Shortcut)',
        badge: 'Weak & Mixed',
        type: 'table',
        columns: ['Case', 'After der/die/das', 'After ein/kein/mein', 'Example'],
        colAccents: ['', 'text-amber-200', 'text-indigo-200', 'text-slate-300'],
        rows: [
          {
            label: 'Nom. (M/F/N)',
            cells: [
              { text: '-e / -e / -e' },
              { text: '-er / -e / -es', changed: true },
              { text: 'der gute · ein guter Kaffee' },
            ],
          },
          {
            label: 'Acc. (M/F/N)',
            cells: [
              { text: '-en / -e / -e', changed: true },
              { text: '-en / -e / -es', changed: true },
              { text: 'den guten · einen guten Kaffee' },
            ],
          },
          {
            label: 'Dative (all)',
            cells: [
              { text: '-en (always!)', changed: true },
              { text: '-en (always!)', changed: true },
              { text: 'mit dem / einem guten Freund' },
            ],
          },
          {
            label: 'Plural / Gen.',
            cells: [
              { text: '-en (always!)', changed: true },
              { text: '-en (always!)', changed: true },
              { text: 'die guten Tage' },
            ],
          },
        ],
        tip: 'Predicative adjectives after „sein“ (Der Kaffee ist warm) NEVER take an ending!',
      },
      {
        id: 'de-preps',
        title: '4. Prepositions by Case',
        badge: 'Must Know',
        type: 'chips',
        groups: [
          {
            label: 'Always Accusative (FUDGE-O)',
            accent: 'bg-sky-400/15 border-sky-300/35 text-sky-200',
            items: ['für', 'um', 'durch', 'gegen', 'entlang', 'ohne'],
          },
          {
            label: 'Always Dative',
            accent: 'bg-emerald-400/15 border-emerald-300/35 text-emerald-200',
            items: ['aus', 'außer', 'bei', 'mit', 'nach', 'seit', 'von', 'zu'],
          },
          {
            label: 'Two-Way (Motion → Acc. · Location → Dat.)',
            accent: 'bg-amber-400/15 border-amber-300/35 text-amber-200',
            items: ['an', 'auf', 'hinter', 'in', 'neben', 'über', 'unter', 'vor', 'zwischen'],
          },
        ],
        tip: 'Common contractions: in + dem = im · in + das = ins · an + dem = am · zu + dem = zum · zu + der = zur.',
      },
      {
        id: 'de-order',
        title: '5. Word Order Golden Rules',
        badge: 'Syntax',
        type: 'rules',
        rules: [
          { title: 'V2 Rule (Main Clause)', example: 'Heute trinke ich einen Kaffee.', note: 'Conjugated verb ALWAYS stays in Position 2.' },
          { title: 'Satzklammer (Modals & Perfekt)', example: 'Ich möchte einen Kuchen backen.', note: 'Second verb (infinitive / participle) goes to the very end.' },
          { title: 'Subordinate Clauses (weil, dass, wenn)', example: '…, weil ich heute müde bin.', note: 'Kicks the conjugated verb all the way to the end.' },
          { title: 'TeKaMoLo (Adverb Order)', example: 'Ich fahre heute (T) gern (K) mit dem Zug (M) nach Wien (L).', note: 'Time → Cause → Manner → Place.' },
        ],
      },
    ],
  },

  ja: {
    title: 'Japanese Particles & Core Grammar',
    subtitle: 'SOV word order — the verb always comes last, and particles mark each word’s role.',
    sections: [
      {
        id: 'ja-particles',
        title: '1. Essential Particles (助詞)',
        badge: 'Core',
        type: 'rules',
        rules: [
          { title: 'は (wa) — Topic', example: '私は学生です。', note: 'Marks what the sentence is about ("as for…").' },
          { title: 'が (ga) — Subject', example: '雨が降っています。', note: 'Highlights the grammatical subject or new info.' },
          { title: 'を (o) — Direct Object', example: 'コーヒーを飲みます。', note: 'Marks what receives the action.' },
          { title: 'に (ni) — Destination / Time / Existence', example: '公園に行きます。', note: 'Target destination, specific time (7時に), or static existence (います).' },
          { title: 'で (de) — Action Location / Means', example: 'カフェで働きます。', note: 'Where an action happens, or tool/transport (電車で).' },
          { title: 'の (no) — Possession / Link', example: '私の本 (my book)', note: 'Connects two nouns ("A’s B").' },
          { title: 'から / まで — Because · From / Until', example: '暑いから、水を飲みます。', note: 'After a clause = "because"; after time/place = "from / until".' },
        ],
      },
      {
        id: 'ja-adj',
        title: '2. i-Adjectives vs. na-Adjectives',
        badge: 'Key Rule',
        type: 'table',
        columns: ['Form', 'i-Adj (高い)', 'na-Adj (静か)'],
        colAccents: ['', 'text-sky-300', 'text-amber-300'],
        rows: [
          { label: 'Before noun', cells: [{ text: '高い山' }, { text: '静かな公園', changed: true }] },
          { label: 'Polite present', cells: [{ text: '高いです' }, { text: '静かです' }] },
          { label: 'Polite negative', cells: [{ text: '高くないです', changed: true }, { text: '静かじゃないです', changed: true }] },
          { label: 'Before から / と', cells: [{ text: '高いから' }, { text: '静かだから', changed: true }] },
        ],
        tip: 'Watch exceptions: きれい (clean/pretty), 有名 (famous), and 嫌い (disliked) end in い but are na-adjectives!',
      },
    ],
  },

  fr: {
    title: 'French Articles, Contractions & Rules',
    subtitle: 'Gendered nouns (le/la), vowel elision (l’), and mandatory preposition contractions.',
    sections: [
      {
        id: 'fr-art',
        title: '1. Articles (Definite, Indefinite & Partitive)',
        badge: 'Core Table',
        type: 'table',
        columns: ['Type', 'Masc.', 'Fem.', 'Vowel/h', 'Plural'],
        colAccents: ['', 'text-sky-300', 'text-pink-300', 'text-emerald-300', 'text-amber-300'],
        rows: [
          { label: 'Definite (the)', cells: [{ text: 'le' }, { text: 'la' }, { text: 'l’', changed: true }, { text: 'les' }] },
          { label: 'Indefinite (a/some)', cells: [{ text: 'un' }, { text: 'une' }, { text: 'un / une' }, { text: 'des' }] },
          { label: 'Partitive (some)', cells: [{ text: 'du', changed: true }, { text: 'de la' }, { text: 'de l’', changed: true }, { text: 'des' }] },
          { label: 'à + the (to/at)', cells: [{ text: 'au', changed: true }, { text: 'à la' }, { text: 'à l’' }, { text: 'aux', changed: true }] },
        ],
        tip: 'In negation (ne … pas), un / une / du / de la / des all simplify to „de / d’“ (Je n’ai pas de café).',
      },
      {
        id: 'fr-rules',
        title: '2. Key French Patterns',
        badge: 'Syntax',
        type: 'rules',
        rules: [
          { title: 'Adjective Placement (BAGS)', example: 'un petit café chaud', note: 'Most adjectives go AFTER the noun — except Beauty, Age, Goodness, Size (grand, petit, bon, beau, nouveau, vieux).' },
          { title: 'Negation Sandwich', example: 'Je ne parle pas français.', note: 'Wrap the conjugated verb in ne (n’) … pas.' },
        ],
      },
    ],
  },

  es: {
    title: 'Spanish Articles, Ser vs. Estar & Rules',
    subtitle: 'Gender agreement (el/la) and the two verbs for "to be".',
    sections: [
      {
        id: 'es-art',
        title: '1. Articles & Contractions',
        badge: 'Core Table',
        type: 'table',
        columns: ['Type', 'Masc. Sg.', 'Fem. Sg.', 'Masc. Pl.', 'Fem. Pl.'],
        colAccents: ['', 'text-sky-300', 'text-pink-300', 'text-sky-200', 'text-pink-200'],
        rows: [
          { label: 'Definite (the)', cells: [{ text: 'el' }, { text: 'la' }, { text: 'los' }, { text: 'las' }] },
          { label: 'Indefinite (a/some)', cells: [{ text: 'un' }, { text: 'una' }, { text: 'unos' }, { text: 'unas' }] },
        ],
        tip: 'Only two contractions in Spanish: a + el = al (to the) and de + el = del (of/from the).',
      },
      {
        id: 'es-ser',
        title: '2. Ser vs. Estar',
        badge: 'Must Know',
        type: 'rules',
        rules: [
          { title: 'SER — Identity & Inherent Traits (DOCTOR)', example: 'El café es delicioso. · Soy de México.', note: 'Description, Occupation, Characteristics, Time, Origin, Relationships.' },
          { title: 'ESTAR — Location & States (PLACE)', example: 'Estoy en el parque. · El café está caliente.', note: 'Position, Location, Action (-ando/-iendo), Condition, Emotion.' },
          { title: 'Adjective Order & Agreement', example: 'una casa blanca', note: 'Adjectives usually follow the noun and match gender/plural (-o/-a/-os/-as).' },
        ],
      },
    ],
  },

  it: {
    title: 'Italian Articles & Articulated Prepositions',
    subtitle: 'Picking il / lo / l’ / la and fusing them with a, in, di, su.',
    sections: [
      {
        id: 'it-art',
        title: '1. Definite Articles (the)',
        badge: 'Core Table',
        type: 'table',
        columns: ['Gender / Start', 'Singular', 'Plural', 'Example'],
        colAccents: ['', 'text-sky-300', 'text-amber-300', 'text-slate-300'],
        rows: [
          { label: 'Masc. consonant', cells: [{ text: 'il' }, { text: 'i' }, { text: 'il treno → i treni' }] },
          { label: 'Masc. s+cons / z / gn', cells: [{ text: 'lo', changed: true }, { text: 'gli', changed: true }, { text: 'lo zaino → gli zaini' }] },
          { label: 'Masc. vowel', cells: [{ text: 'l’', changed: true }, { text: 'gli', changed: true }, { text: 'l’amico → gli amici' }] },
          { label: 'Fem. consonant / vowel', cells: [{ text: 'la / l’' }, { text: 'le' }, { text: 'la casa → le case' }] },
        ],
      },
      {
        id: 'it-prep',
        title: '2. Key Articulated Prepositions',
        badge: 'Fused',
        type: 'rules',
        rules: [
          { title: 'a (to/at) + article', example: 'al parco · alla stazione · all’aeroporto', note: 'a + il = al · a + la = alla · a + l’ = all’' },
          { title: 'in (in) + article', example: 'nel giardino · nella cucina', note: 'in + il = nel · in + la = nella · in + l’ = nell’' },
          { title: 'di (of) + article', example: 'del caffè · della città', note: 'di + il = del · di + la = della · di + l’ = dell’' },
        ],
      },
    ],
  },

  pt: {
    title: 'Portuguese Articles & Preposition Contractions',
    subtitle: 'Articles (o/a/os/as) fuse tightly with de, em, a, and por.',
    sections: [
      {
        id: 'pt-cont',
        title: '1. Essential Contractions',
        badge: 'Core Table',
        type: 'table',
        columns: ['Preposition', '+ o (M)', '+ a (F)', '+ os (M.pl)', '+ as (F.pl)'],
        colAccents: ['', 'text-sky-300', 'text-pink-300', 'text-sky-200', 'text-pink-200'],
        rows: [
          { label: 'em (in/at)', cells: [{ text: 'no', changed: true }, { text: 'na', changed: true }, { text: 'nos', changed: true }, { text: 'nas', changed: true }] },
          { label: 'de (of/from)', cells: [{ text: 'do', changed: true }, { text: 'da', changed: true }, { text: 'dos', changed: true }, { text: 'das', changed: true }] },
          { label: 'a (to)', cells: [{ text: 'ao', changed: true }, { text: 'à', changed: true }, { text: 'aos', changed: true }, { text: 'às', changed: true }] },
          { label: 'por (by/through)', cells: [{ text: 'pelo', changed: true }, { text: 'pela', changed: true }, { text: 'pelos', changed: true }, { text: 'pelas', changed: true }] },
        ],
        tip: 'Like Spanish, Portuguese separates Ser (inherent/permanent) and Estar (temporary state/location).',
      },
    ],
  },

  en: {
    title: 'English Articles, Prepositions & Word Order',
    subtitle: 'Quick reference for a/an/the and in/on/at.',
    sections: [
      {
        id: 'en-rules',
        title: '1. Core English Rules',
        badge: 'Quick Guide',
        type: 'rules',
        rules: [
          { title: 'a vs. an vs. the', example: 'a university · an hour · the sun', note: 'Use "an" before a vowel SOUND (not just vowel letter); "the" for specific things.' },
          { title: 'IN / ON / AT (Time & Place)', example: 'in July / in Berlin · on Monday / on the table · at 5pm / at the station', note: 'IN = big/enclosed · ON = surfaces/days · AT = exact point/time.' },
          { title: 'Questions & Negatives', example: 'Where do you live? · She doesn’t drink coffee.', note: 'Use do/does + base verb (no -s on the main verb!).' },
        ],
      },
    ],
  },
};
