/**
 * Interactive Alphabet, Kana & Pronunciation Reference Data for all 7 Wayword languages.
 * Used by AlphabetChart (both in the Atlas Field Guide and the Map HUD quick-peek modal).
 */

/* ============================================================================
 * JAPANESE (ja) — Hiragana & Katakana Gojūon, Dakuten/Handakuten, and Yōon
 * ========================================================================== */
const JA_BASIC_ROWS = [
  { row: '∅', hira: ['あ', 'い', 'う', 'え', 'お'], kata: ['ア', 'イ', 'ウ', 'エ', 'オ'], romaji: ['a', 'i', 'u', 'e', 'o'], hints: ['ah', 'ee', 'oo', 'eh', 'oh'] },
  { row: 'k', hira: ['か', 'き', 'く', 'け', 'こ'], kata: ['カ', 'キ', 'ク', 'ケ', 'コ'], romaji: ['ka', 'ki', 'ku', 'ke', 'ko'] },
  { row: 's', hira: ['さ', 'し', 'す', 'せ', 'そ'], kata: ['サ', 'シ', 'ス', 'セ', 'ソ'], romaji: ['sa', 'shi', 'su', 'se', 'so'] },
  { row: 't', hira: ['た', 'ち', 'つ', 'て', 'と'], kata: ['タ', 'チ', 'ツ', 'テ', 'ト'], romaji: ['ta', 'chi', 'tsu', 'te', 'to'] },
  { row: 'n', hira: ['な', 'に', 'ぬ', 'ね', 'の'], kata: ['ナ', 'ニ', 'ヌ', 'ネ', 'ノ'], romaji: ['na', 'ni', 'nu', 'ne', 'no'] },
  { row: 'h', hira: ['は', 'ひ', 'ふ', 'へ', 'ほ'], kata: ['ハ', 'ヒ', 'フ', 'ヘ', 'ホ'], romaji: ['ha', 'hi', 'fu', 'he', 'ho'] },
  { row: 'm', hira: ['ま', 'み', 'む', 'め', 'も'], kata: ['マ', 'ミ', 'ム', 'メ', 'モ'], romaji: ['ma', 'mi', 'mu', 'me', 'mo'] },
  { row: 'y', hira: ['や', null, 'ゆ', null, 'よ'], kata: ['ヤ', null, 'ユ', null, 'ヨ'], romaji: ['ya', null, 'yu', null, 'yo'] },
  { row: 'r', hira: ['ら', 'り', 'る', 'れ', 'ろ'], kata: ['ラ', 'リ', 'ル', 'レ', 'ロ'], romaji: ['ra', 'ri', 'ru', 're', 'ro'] },
  { row: 'w', hira: ['わ', null, null, null, 'を'], kata: ['ワ', null, null, null, 'ヲ'], romaji: ['wa', null, null, null, 'wo'] },
  { row: 'n', hira: ['ん', null, null, null, null], kata: ['ン', null, null, null, null], romaji: ['n', null, null, null, null] },
];

const JA_DAKUTEN_ROWS = [
  { row: 'g', hira: ['が', 'ぎ', 'ぐ', 'げ', 'ご'], kata: ['ガ', 'ギ', 'グ', 'ゲ', 'ゴ'], romaji: ['ga', 'gi', 'gu', 'ge', 'go'] },
  { row: 'z', hira: ['ざ', 'じ', 'ず', 'ぜ', 'ぞ'], kata: ['ザ', 'ジ', 'ズ', 'ゼ', 'ゾ'], romaji: ['za', 'ji', 'zu', 'ze', 'zo'] },
  { row: 'd', hira: ['だ', 'ぢ', 'づ', 'で', 'ど'], kata: ['ダ', 'ヂ', 'ヅ', 'デ', 'ド'], romaji: ['da', 'ji', 'zu', 'de', 'do'] },
  { row: 'b', hira: ['ば', 'び', 'ぶ', 'べ', 'ぼ'], kata: ['バ', 'ビ', 'ブ', 'ベ', 'ボ'], romaji: ['ba', 'bi', 'bu', 'be', 'bo'] },
  { row: 'p', hira: ['ぱ', 'ぴ', 'ぷ', 'ぺ', 'ぽ'], kata: ['パ', 'ピ', 'プ', 'ペ', 'ポ'], romaji: ['pa', 'pi', 'pu', 'pe', 'po'] },
];

const JA_YOON_ROWS = [
  { row: 'ky', hira: ['きゃ', 'きゅ', 'きょ'], kata: ['キャ', 'キュ', 'キョ'], romaji: ['kya', 'kyu', 'kyo'] },
  { row: 'sh', hira: ['しゃ', 'しゅ', 'しょ'], kata: ['シャ', 'シュ', 'ショ'], romaji: ['sha', 'shu', 'sho'] },
  { row: 'ch', hira: ['ちゃ', 'ちゅ', 'ちょ'], kata: ['チャ', 'チュ', 'チョ'], romaji: ['cha', 'chu', 'cho'] },
  { row: 'ny', hira: ['にゃ', 'にゅ', 'にょ'], kata: ['ニャ', 'ニュ', 'ニョ'], romaji: ['nya', 'nyu', 'nyo'] },
  { row: 'hy', hira: ['ひゃ', 'ひゅ', 'ひょ'], kata: ['ヒャ', 'ヒュ', 'ヒョ'], romaji: ['hya', 'hyu', 'hyo'] },
  { row: 'my', hira: ['みゃ', 'みゅ', 'みょ'], kata: ['ミャ', 'ミュ', 'ミョ'], romaji: ['mya', 'myu', 'myo'] },
  { row: 'ry', hira: ['りゃ', 'りゅ', 'りょ'], kata: ['リャ', 'リュ', 'リョ'], romaji: ['rya', 'ryu', 'ryo'] },
  { row: 'gy', hira: ['ぎゃ', 'ぎゅ', 'ぎょ'], kata: ['ギャ', 'ギュ', 'ギョ'], romaji: ['gya', 'gyu', 'gyo'] },
  { row: 'j', hira: ['じゃ', 'じゅ', 'じょ'], kata: ['ジャ', 'ジュ', 'ジョ'], romaji: ['ja', 'ju', 'jo'] },
  { row: 'by', hira: ['びゃ', 'びゅ', 'びょ'], kata: ['ビャ', 'ビュ', 'ビョ'], romaji: ['bya', 'byu', 'byo'] },
  { row: 'py', hira: ['ぴゃ', 'ぴゅ', 'ぴょ'], kata: ['ピャ', 'ピュ', 'ピョ'], romaji: ['pya', 'pyu', 'pyo'] },
];

/* ============================================================================
 * LATIN-SCRIPT LANGUAGES (de, fr, es, it, pt, en)
 * ========================================================================== */
const makeSimpleLetters = (pairs) =>
  pairs.map(([char, phonetic]) => ({ char, phonetic }));

export const ALPHABET_DATA = {
  ja: {
    type: 'kana',
    title: 'Japanese Kana (ひらがな · カタカナ)',
    subtitle: 'Tap any character to hear it pronounced. Pure 5-vowel system: a (ah), i (ee), u (oo), e (eh), o (oh).',
    basicRows: JA_BASIC_ROWS,
    dakutenRows: JA_DAKUTEN_ROWS,
    yoonRows: JA_YOON_ROWS,
    tips: [
      'Small っ / ッ doubles the next consonant with a brief pause (e.g., きって kitte).',
      'Katakana ー extends the preceding vowel sound (e.g., コーヒー kōhī).',
      'Watch look-alikes: シ (shi) strokes point up-right vs. ツ (tsu) strokes point down.',
    ],
  },
  de: {
    type: 'latin',
    title: 'German Alphabet & Key Sounds',
    subtitle: 'German spelling is highly phonetic — once you know these sound pairs, you can read almost any word.',
    specials: [
      { symbol: 'Ä ä', sound: 'eh / air', example: 'Käse', speak: 'Käse', note: 'Like "e" in "bed" or long "air"' },
      { symbol: 'Ö ö', sound: 'er (rounded)', example: 'schön', speak: 'schön', note: 'Say "eh" with rounded lips' },
      { symbol: 'Ü ü', sound: 'oo (fronted)', example: 'grün', speak: 'grün', note: 'Say "ee" with rounded lips' },
      { symbol: 'ß', sound: 'sharp s (ss)', example: 'Straße', speak: 'Straße', note: 'Eszett — always voiceless "ss" after long vowel' },
      { symbol: 'ei', sound: 'eye', example: 'klein', speak: 'klein', note: 'Pronounced like English "eye"' },
      { symbol: 'ie', sound: 'ee', example: 'Liebe', speak: 'Liebe', note: 'Long "ee" (second letter wins!)' },
      { symbol: 'eu / äu', sound: 'oy', example: 'heute', speak: 'heute', note: 'Like "oy" in "boy"' },
      { symbol: 'ch', sound: 'soft h / hard kh', example: 'ich · Buch', speak: 'ich, Buch', note: 'Soft after i/e/ä/ö/ü; throatier after a/o/u' },
      { symbol: 'sch', sound: 'sh', example: 'Schule', speak: 'Schule', note: 'Like "sh" in "shoe"' },
      { symbol: 'sp / st', sound: 'shp / sht', example: 'Stadt', speak: 'Stadt', note: 'At the start of a word/stem' },
      { symbol: 'w / v', sound: 'v / f', example: 'Wasser · Vogel', speak: 'Wasser, Vogel', note: 'W sounds like "v"; V usually sounds like "f"' },
      { symbol: 'z / j', sound: 'ts / y', example: 'Zeit · Jahr', speak: 'Zeit, Jahr', note: 'Z is always "ts"; J is always "y"' },
    ],
    letters: makeSimpleLetters([
      ['A', 'ah'], ['B', 'beh'], ['C', 'tseh'], ['D', 'deh'], ['E', 'eh'], ['F', 'ef'],
      ['G', 'geh'], ['H', 'hah'], ['I', 'ee'], ['J', 'yot'], ['K', 'kah'], ['L', 'el'],
      ['M', 'em'], ['N', 'en'], ['O', 'oh'], ['P', 'peh'], ['Q', 'koo'], ['R', 'ehr'],
      ['S', 'es'], ['T', 'teh'], ['U', 'oo'], ['V', 'fow'], ['W', 'veh'], ['X', 'iks'],
      ['Y', 'üp-silon'], ['Z', 'tset'], ['Ä', 'ä'], ['Ö', 'ö'], ['Ü', 'ü'], ['ß', 'es-tset'],
    ]),
  },
  fr: {
    type: 'latin',
    title: 'French Alphabet & Key Sounds',
    subtitle: 'Accents change vowel quality, nasal vowels resonate through the nose, and many final consonants stay silent.',
    specials: [
      { symbol: 'é', sound: 'ay (closed)', example: 'café', speak: 'café', note: 'Accent aigu — crisp "ay" without glide' },
      { symbol: 'è / ê', sound: 'eh (open)', example: 'mère · forêt', speak: 'mère, forêt', note: 'Like "e" in "bed"' },
      { symbol: 'ç', sound: 'soft s', example: 'garçon', speak: 'garçon', note: 'Cédille makes c soft before a, o, u' },
      { symbol: 'ou', sound: 'oo', example: 'bonjour', speak: 'bonjour', note: 'Like "oo" in "food"' },
      { symbol: 'u', sound: 'rounded ee', example: 'lune', speak: 'lune', note: 'Say "ee" with tightly rounded lips' },
      { symbol: 'au / eau', sound: 'oh', example: 'eau · chaud', speak: 'eau, chaud', note: 'Pure "oh" sound' },
      { symbol: 'oi', sound: 'wah', example: 'merci · soir', speak: 'soir', note: 'Always "wah"' },
      { symbol: 'ch', sound: 'sh', example: 'chat', speak: 'chat', note: 'Soft "sh" like "shoe"' },
      { symbol: 'gn', sound: 'ny', example: 'montagne', speak: 'montagne', note: 'Like "ny" in "canyon"' },
      { symbol: 'an / en', sound: 'ahn (nasal)', example: 'temps', speak: 'temps', note: 'Nasalized open "ah"' },
      { symbol: 'on', sound: 'ohn (nasal)', example: 'maison', speak: 'maison', note: 'Nasalized "oh"' },
      { symbol: 'in / ain', sound: 'ehn (nasal)', example: 'pain', speak: 'pain', note: 'Nasalized "eh"' },
    ],
    letters: makeSimpleLetters([
      ['A', 'ah'], ['B', 'beh'], ['C', 'seh'], ['D', 'deh'], ['E', 'uh'], ['F', 'ef'],
      ['G', 'zheh'], ['H', 'ash'], ['I', 'ee'], ['J', 'zhee'], ['K', 'kah'], ['L', 'el'],
      ['M', 'em'], ['N', 'en'], ['O', 'oh'], ['P', 'peh'], ['Q', 'kü'], ['R', 'ehr'],
      ['S', 'es'], ['T', 'teh'], ['U', 'ü'], ['V', 'veh'], ['W', 'doo-bluh-veh'], ['X', 'eeks'],
      ['Y', 'ee-grek'], ['Z', 'zed'],
    ]),
  },
  es: {
    type: 'latin',
    title: 'Spanish Alphabet & Key Sounds',
    subtitle: 'Spanish has 5 pure vowels (a, e, i, o, u) and super consistent pronunciation rules.',
    specials: [
      { symbol: 'Ñ ñ', sound: 'ny', example: 'mañana', speak: 'mañana', note: 'Like "ny" in "canyon"' },
      { symbol: 'll', sound: 'y', example: 'calle', speak: 'calle', note: 'Usually "y" (or "sh/zh" in Argentina)' },
      { symbol: 'rr', sound: 'rolled r', example: 'perro', speak: 'perro', note: 'Strong tongue trill (also word-initial r)' },
      { symbol: 'j / ge / gi', sound: 'kh (strong h)', example: 'jardín · gente', speak: 'jardín, gente', note: 'Breathy "h" from the back of the mouth' },
      { symbol: 'h', sound: 'silent', example: 'hola · hora', speak: 'hola, hora', note: 'Always silent unless in "ch"' },
      { symbol: 'c (e/i) / z', sound: 's or th', example: 'ciudad · azul', speak: 'ciudad, azul', note: '"s" in Latin America; soft "th" in Spain' },
      { symbol: 'qu', sound: 'k', example: 'queso', speak: 'queso', note: 'The "u" is silent before e/i' },
      { symbol: 'á é í ó ú', sound: 'stress mark', example: 'café · música', speak: 'café, música', note: 'Marks which syllable gets the stress' },
    ],
    letters: makeSimpleLetters([
      ['A', 'ah'], ['B', 'beh'], ['C', 'seh'], ['D', 'deh'], ['E', 'eh'], ['F', 'eh-feh'],
      ['G', 'heh'], ['H', 'ah-cheh'], ['I', 'ee'], ['J', 'hoh-tah'], ['K', 'kah'], ['L', 'eh-leh'],
      ['M', 'eh-meh'], ['N', 'eh-neh'], ['Ñ', 'eh-nyeh'], ['O', 'oh'], ['P', 'peh'], ['Q', 'koo'],
      ['R', 'eh-reh'], ['S', 'eh-seh'], ['T', 'teh'], ['U', 'oo'], ['V', 'oo-beh'], ['W', 'doh-bleh-oo'],
      ['X', 'eh-kees'], ['Y', 'ee-gryeh-gah'], ['Z', 'seh-tah'],
    ]),
  },
  it: {
    type: 'latin',
    title: 'Italian Alphabet & Key Sounds',
    subtitle: 'Italian is pronounced almost exactly as written — watch C/G before E/I and hold double consonants slightly longer.',
    specials: [
      { symbol: 'ci / ce', sound: 'ch', example: 'ciao · cena', speak: 'ciao, cena', note: 'Soft "ch" as in "cheese"' },
      { symbol: 'chi / che', sound: 'k', example: 'chiave · perché', speak: 'chiave, perché', note: 'Silent "h" keeps C hard' },
      { symbol: 'gi / ge', sound: 'j', example: 'giorno · gelato', speak: 'giorno, gelato', note: 'Soft "j" as in "jam"' },
      { symbol: 'ghi / ghe', sound: 'hard g', example: 'ghiaccio', speak: 'ghiaccio', note: 'Silent "h" keeps G hard' },
      { symbol: 'gli', sound: 'lyee', example: 'famiglia', speak: 'famiglia', note: 'Like "lli" in "million"' },
      { symbol: 'gn', sound: 'ny', example: 'montagna', speak: 'montagna', note: 'Like "ny" in "canyon"' },
      { symbol: 'sci / sce', sound: 'sh', example: 'pesce', speak: 'pesce', note: 'Soft "sh" before e/i' },
      { symbol: 'zz / tt / ll', sound: 'held double', example: 'caffè · pizza', speak: 'caffè, pizza', note: 'Hold double consonants a beat longer' },
    ],
    letters: makeSimpleLetters([
      ['A', 'ah'], ['B', 'bee'], ['C', 'chee'], ['D', 'dee'], ['E', 'eh'], ['F', 'ef-feh'],
      ['G', 'jee'], ['H', 'ahk-kah'], ['I', 'ee'], ['L', 'el-leh'], ['M', 'em-meh'], ['N', 'en-neh'],
      ['O', 'oh'], ['P', 'pee'], ['Q', 'koo'], ['R', 'ehr-reh'], ['S', 'es-seh'], ['T', 'tee'],
      ['U', 'oo'], ['V', 'voo'], ['Z', 'dzeh-tah'],
    ]),
  },
  pt: {
    type: 'latin',
    title: 'Portuguese Alphabet & Key Sounds',
    subtitle: 'Watch nasal tilde vowels (ã, õ), soft ç, and the palatal combos lh and nh.',
    specials: [
      { symbol: 'ã / ão', sound: 'nasal ah / ow', example: 'pão · manhã', speak: 'pão, manhã', note: 'Signature nasal vowel sound' },
      { symbol: 'õ / õe', sound: 'nasal oy', example: 'limões', speak: 'limões', note: 'Nasalized "oy" plural ending' },
      { symbol: 'ç', sound: 's', example: 'coração', speak: 'coração', note: 'Always voiceless "s" before a, o, u' },
      { symbol: 'lh', sound: 'ly', example: 'trabalho', speak: 'trabalho', note: 'Like "lli" in "million"' },
      { symbol: 'nh', sound: 'ny', example: 'caminho', speak: 'caminho', note: 'Like "ny" in "canyon"' },
      { symbol: 'ch', sound: 'sh', example: 'chave · chá', speak: 'chave, chá', note: 'Soft "sh" like "shoe"' },
      { symbol: 'rr / initial r', sound: 'strong h / kh', example: 'carro · rua', speak: 'carro, rua', note: 'Guttural "r" or strong "h"' },
      { symbol: 's (between vowels)', sound: 'z', example: 'casa', speak: 'casa', note: 'Single "s" between vowels sounds like "z"' },
    ],
    letters: makeSimpleLetters([
      ['A', 'ah'], ['B', 'beh'], ['C', 'seh'], ['D', 'deh'], ['E', 'eh'], ['F', 'eh-fee'],
      ['G', 'zheh'], ['H', 'ah-gah'], ['I', 'ee'], ['J', 'zhoh-tah'], ['K', 'kah'], ['L', 'eh-lee'],
      ['M', 'eh-mee'], ['N', 'eh-nee'], ['O', 'oh'], ['P', 'peh'], ['Q', 'keh'], ['R', 'eh-hee'],
      ['S', 'eh-see'], ['T', 'teh'], ['U', 'oo'], ['V', 'veh'], ['W', 'dah-blyoo'], ['X', 'shees'],
      ['Y', 'eep-see-lon'], ['Z', 'zeh'],
    ]),
  },
  en: {
    type: 'latin',
    title: 'English Alphabet & Key Digraphs',
    subtitle: 'English spelling mixes many origins — these digraphs and silent letters are the most common patterns.',
    specials: [
      { symbol: 'th', sound: 'θ / ð', example: 'think · this', speak: 'think, this', note: 'Tongue lightly between teeth (soft or voiced)' },
      { symbol: 'sh', sound: 'ʃ', example: 'ship · shadow', speak: 'ship, shadow', note: 'Soft "sh" sound' },
      { symbol: 'ch', sound: 'tʃ', example: 'chair · kitchen', speak: 'chair, kitchen', note: 'Crisp "ch" sound' },
      { symbol: 'ph', sound: 'f', example: 'phone · photo', speak: 'phone, photo', note: 'Greek-origin "f" sound' },
      { symbol: 'kn / wr', sound: 'n / r', example: 'know · write', speak: 'know, write', note: 'Silent initial k or w' },
      { symbol: '-tion', sound: 'shun', example: 'station', speak: 'station', note: 'Common noun ending pronounced "shun"' },
    ],
    letters: makeSimpleLetters([
      ['A', 'ay'], ['B', 'bee'], ['C', 'see'], ['D', 'dee'], ['E', 'ee'], ['F', 'ef'],
      ['G', 'jee'], ['H', 'aych'], ['I', 'eye'], ['J', 'jay'], ['K', 'kay'], ['L', 'el'],
      ['M', 'em'], ['N', 'en'], ['O', 'oh'], ['P', 'pee'], ['Q', 'kyoo'], ['R', 'ar'],
      ['S', 'es'], ['T', 'tee'], ['U', 'yoo'], ['V', 'vee'], ['W', 'double-yoo'], ['X', 'eks'],
      ['Y', 'why'], ['Z', 'zee / zed'],
    ]),
  },
};
