/**
 * Comprehensive 6-Language Verb Conjugation Engine for Word Wanderer
 * Supports English (en), German (de), French (fr), Spanish (es), Italian (it), and Portuguese (pt),
 * including irregular stems, separable German prefixes, reflexive verbs, and multi-word verb expressions.
 */

const stripNotes = (raw = '') =>
  String(raw || '')
    .split('/')[0]
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/* ============================================================================
 * 1. ENGLISH (en)
 * ========================================================================== */
const EN_IRREGULAR = {
  be: { pres1: 'am', pres2: 'are', pres3: 'is', past13: 'was', pastPl: 'were', part: 'been', ger: 'being' },
  have: { pres3: 'has', past: 'had', part: 'had', ger: 'having' },
  do: { pres3: 'does', past: 'did', part: 'done', ger: 'doing' },
  go: { pres3: 'goes', past: 'went', part: 'gone', ger: 'going' },
  begin: { past: 'began', part: 'begun', ger: 'beginning' },
  break: { past: 'broke', part: 'broken' },
  bring: { past: 'brought', part: 'brought' },
  broadcast: { past: 'broadcast', part: 'broadcast' },
  build: { past: 'built', part: 'built' },
  buy: { past: 'bought', part: 'bought' },
  catch: { past: 'caught', part: 'caught' },
  choose: { past: 'chose', part: 'chosen', ger: 'choosing' },
  come: { past: 'came', part: 'come', ger: 'coming' },
  overcome: { past: 'overcame', part: 'overcome', ger: 'overcoming' },
  cost: { past: 'cost', part: 'cost' },
  cut: { past: 'cut', part: 'cut', ger: 'cutting' },
  draw: { past: 'drew', part: 'drawn' },
  dream: { past: 'dreamt', part: 'dreamt' },
  drink: { past: 'drank', part: 'drunk' },
  drive: { past: 'drove', part: 'driven', ger: 'driving' },
  eat: { past: 'ate', part: 'eaten' },
  fall: { past: 'fell', part: 'fallen' },
  feel: { past: 'felt', part: 'felt' },
  find: { past: 'found', part: 'found' },
  fly: { pres3: 'flies', past: 'flew', part: 'flown' },
  forecast: { past: 'forecast', part: 'forecast' },
  forget: { past: 'forgot', part: 'forgotten', ger: 'forgetting' },
  forgive: { past: 'forgave', part: 'forgiven', ger: 'forgiving' },
  freeze: { past: 'froze', part: 'frozen', ger: 'freezing' },
  defrost: { past: 'defrosted', part: 'defrosted' },
  get: { past: 'got', part: 'gotten', ger: 'getting' },
  give: { past: 'gave', part: 'given', ger: 'giving' },
  grow: { past: 'grew', part: 'grown' },
  hang: { past: 'hung', part: 'hung' },
  hear: { past: 'heard', part: 'heard' },
  hide: { past: 'hid', part: 'hidden', ger: 'hiding' },
  hold: { past: 'held', part: 'held' },
  know: { past: 'knew', part: 'known' },
  lay: { past: 'laid', part: 'laid' },
  leave: { past: 'left', part: 'left', ger: 'leaving' },
  lie: { past: 'lay', part: 'lain', ger: 'lying' },
  make: { past: 'made', part: 'made', ger: 'making' },
  meet: { past: 'met', part: 'met' },
  pay: { past: 'paid', part: 'paid' },
  proofread: { past: 'proofread', part: 'proofread' },
  put: { past: 'put', part: 'put', ger: 'putting' },
  read: { past: 'read', part: 'read' },
  ring: { past: 'rang', part: 'rung' },
  say: { pres3: 'says', past: 'said', part: 'said' },
  see: { past: 'saw', part: 'seen', ger: 'seeing' },
  sell: { past: 'sold', part: 'sold' },
  send: { past: 'sent', part: 'sent' },
  set: { past: 'set', part: 'set', ger: 'setting' },
  shine: { past: 'shone', part: 'shone', ger: 'shining' },
  show: { past: 'showed', part: 'shown' },
  sing: { past: 'sang', part: 'sung' },
  sit: { past: 'sat', part: 'sat', ger: 'sitting' },
  sleep: { past: 'slept', part: 'slept' },
  sow: { past: 'sowed', part: 'sown' },
  speak: { past: 'spoke', part: 'spoken' },
  spend: { past: 'spent', part: 'spent' },
  stand: { past: 'stood', part: 'stood' },
  understand: { past: 'understood', part: 'understood' },
  sublet: { past: 'sublet', part: 'sublet', ger: 'subletting' },
  sweep: { past: 'swept', part: 'swept' },
  swim: { past: 'swam', part: 'swum', ger: 'swimming' },
  take: { past: 'took', part: 'taken', ger: 'taking' },
  think: { past: 'thought', part: 'thought' },
  throw: { past: 'threw', part: 'thrown' },
  wake: { past: 'woke', part: 'woken', ger: 'waking' },
  wear: { past: 'wore', part: 'worn' },
  write: { past: 'wrote', part: 'written', ger: 'writing' },
};

const EN_DOUBLE_FINAL = new Set([
  'chop', 'drop', 'hug', 'mop', 'nip', 'ship', 'step', 'stir', 'stop', 'plan', 'prefer', 'transfer', 'wrap', 'chat',
]);

function conjugateEnglish(raw) {
  const clean = stripNotes(raw).replace(/^to\s+/i, '').trim();
  const parts = clean.split(' ');
  const base = (parts[0] || clean).toLowerCase();
  const tail = parts.slice(1).join(' ');
  const suf = tail ? ` ${tail}` : '';
  const irr = EN_IRREGULAR[base];

  const pres3 = (() => {
    if (irr?.pres3) return irr.pres3;
    if (/[^aeiou]y$/i.test(base)) return `${base.slice(0, -1)}ies`;
    if (/(s|sh|ch|x|z|o)$/i.test(base)) return `${base}es`;
    return `${base}s`;
  })();

  const past = (() => {
    if (irr?.past) return irr.past;
    if (base.endsWith('e')) return `${base}d`;
    if (/[^aeiou]y$/i.test(base)) return `${base.slice(0, -1)}ied`;
    if (EN_DOUBLE_FINAL.has(base)) return `${base}${base.slice(-1)}ed`;
    return `${base}ed`;
  })();

  const part = irr?.part || past;

  const gerund = (() => {
    if (irr?.ger) return irr.ger;
    if (base.endsWith('ie')) return `${base.slice(0, -2)}ying`;
    if (base.endsWith('e') && !base.endsWith('ee') && !base.endsWith('ye') && !base.endsWith('oe')) {
      return `${base.slice(0, -1)}ing`;
    }
    if (EN_DOUBLE_FINAL.has(base)) return `${base}${base.slice(-1)}ing`;
    return `${base}ing`;
  })();

  const pronouns = ['I', 'you', 'he / she / it', 'we', 'you (pl.)', 'they'];
  const presentRows =
    base === 'be'
      ? [`am${suf}`, `are${suf}`, `is${suf}`, `are${suf}`, `are${suf}`, `are${suf}`]
      : [`${base}${suf}`, `${base}${suf}`, `${pres3}${suf}`, `${base}${suf}`, `${base}${suf}`, `${base}${suf}`];

  const pastRows =
    base === 'be'
      ? [`was${suf}`, `were${suf}`, `was${suf}`, `were${suf}`, `were${suf}`, `were${suf}`]
      : Array(6).fill(`${past}${suf}`);

  const perfRows = [
    `have ${part}${suf}`,
    `have ${part}${suf}`,
    `has ${part}${suf}`,
    `have ${part}${suf}`,
    `have ${part}${suf}`,
    `have ${part}${suf}`,
  ];

  const futRows = Array(6).fill(`will ${base}${suf}`);

  return {
    infinitive: `to ${clean}`,
    principalParts: `${base} · ${base === 'be' ? 'was/were' : past} · ${part} · ${gerund}`,
    tenses: [
      { id: 'present', labelKey: 'present', fallback: 'Present', rows: pronouns.map((p, i) => ({ pronoun: p, form: presentRows[i] })) },
      { id: 'past', labelKey: 'past', fallback: 'Simple Past', rows: pronouns.map((p, i) => ({ pronoun: p, form: pastRows[i] })) },
      { id: 'perfect', labelKey: 'perfect', fallback: 'Present Perfect', rows: pronouns.map((p, i) => ({ pronoun: p, form: perfRows[i] })) },
      { id: 'future', labelKey: 'future', fallback: 'Future', rows: pronouns.map((p, i) => ({ pronoun: p, form: futRows[i] })) },
    ],
  };
}

/* ============================================================================
 * 2. GERMAN (de)
 * ========================================================================== */
const DE_INSEPARABLE_EXACT = new Set([
  'umarmen', 'umgehen', 'umreißen',
  'untergraben', 'untermauern', 'unterscheiden', 'unterschreiben', 'unterstützen',
  'überbrücken', 'übernachten', 'übernehmen', 'überprüfen', 'überqueren',
  'überreden', 'überschatten', 'übersetzen', 'übertragen', 'überweisen', 'überwinden', 'überzeugen',
  'widerlegen', 'widersprechen', 'wiederholen', 'hinterfragen', 'offenbaren', 'vollziehen',
]);

const DE_SEP_PREFIXES = [
  'gegenüber', 'ineinander', 'zusammen', 'herunter', 'heraus', 'hinauf', 'hinaus',
  'weiter', 'zurück', 'vorweg', 'voraus', 'voran', 'unter', 'stumm', 'bereit',
  'gegen', 'offen', 'teil', 'fort', 'fern', 'fest', 'heim', 'hoch', 'nach',
  'über', 'auf', 'aus', 'bei', 'ein', 'her', 'hin', 'mit', 'vor', 'weg', 'ab', 'an', 'um', 'zu',
];

const DE_STRONG = {
  sein: { pres: ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'], pret: ['war', 'warst', 'war', 'waren', 'wart', 'waren'], part: 'gewesen', aux: 'sein' },
  haben: { pres: ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'], pret: ['hatte', 'hattest', 'hatte', 'hatten', 'hattet', 'hatten'], part: 'gehabt' },
  werden: { pres: ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'], pret: ['wurde', 'wurdest', 'wurde', 'wurden', 'wurdet', 'wurden'], part: 'geworden', aux: 'sein' },
  mögen: { pres: ['mag', 'magst', 'mag', 'mögen', 'mögt', 'mögen'], pret: ['mochte', 'mochtest', 'mochte', 'mochten', 'mochtet', 'mochten'], part: 'gemocht' },
  wollen: { pres: ['will', 'willst', 'will', 'wollen', 'wollt', 'wollen'], pret: ['wollte', 'wolltest', 'wollte', 'wollten', 'wolltet', 'wollten'], part: 'gewollt' },
  können: { pres: ['kann', 'kannst', 'kann', 'können', 'könnt', 'können'], pret: ['konnte', 'konntest', 'konnte', 'konnten', 'konntet', 'konnten'], part: 'gekonnt' },
  müssen: { pres: ['muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'], pret: ['musste', 'musstest', 'musste', 'mussten', 'musstet', 'mussten'], part: 'gemusst' },
  sollen: { pres: ['soll', 'sollst', 'soll', 'sollen', 'sollt', 'sollen'], pret: ['sollte', 'solltest', 'sollte', 'sollten', 'solltet', 'sollten'], part: 'gesollt' },
  wissen: { pres: ['weiß', 'weißt', 'weiß', 'wissen', 'wisst', 'wissen'], pret: ['wusste', 'wusstest', 'wusste', 'wussten', 'wusstet', 'wussten'], part: 'gewusst' },
  denken: { pretStem: 'dacht', pretWeak: true, part: 'gedacht' },
  bringen: { pretStem: 'bracht', pretWeak: true, part: 'gebracht' },
  kennen: { pretStem: 'kannt', pretWeak: true, part: 'gekannt' },
  gehen: { pretStem: 'ging', part: 'gegangen', aux: 'sein' },
  stehen: { pretStem: 'stand', part: 'gestanden' },
  sehen: { du: 'siehst', er: 'sieht', pretStem: 'sah', part: 'gesehen' },
  geben: { du: 'gibst', er: 'gibt', pretStem: 'gab', part: 'gegeben' },
  lesen: { du: 'liest', er: 'liest', pretStem: 'las', part: 'gelesen' },
  essen: { du: 'isst', er: 'isst', pretStem: 'aß', part: 'gegessen' },
  vergessen: { du: 'vergisst', er: 'vergisst', pretStem: 'vergaß', part: 'vergessen', noGe: true },
  messen: { du: 'misst', er: 'misst', pretStem: 'maß', part: 'gemessen' },
  treten: { ich: 'trete', du: 'trittst', er: 'tritt', pretStem: 'trat', part: 'getreten', aux: 'sein' },
  sprechen: { du: 'sprichst', er: 'spricht', pretStem: 'sprach', part: 'gesprochen' },
  brechen: { du: 'brichst', er: 'bricht', pretStem: 'brach', part: 'gebrochen' },
  treffen: { du: 'triffst', er: 'trifft', pretStem: 'traf', part: 'getroffen' },
  helfen: { du: 'hilfst', er: 'hilft', pretStem: 'half', part: 'geholfen' },
  werfen: { du: 'wirfst', er: 'wirft', pretStem: 'warf', part: 'geworfen' },
  nehmen: { du: 'nimmst', er: 'nimmt', pretStem: 'nahm', part: 'genommen' },
  empfehlen: { du: 'empfiehlst', er: 'empfiehlt', pretStem: 'empfahl', part: 'empfohlen', noGe: true },
  fahren: { du: 'fährst', er: 'fährt', pretStem: 'fuhr', part: 'gefahren', aux: 'sein' },
  tragen: { du: 'trägst', er: 'trägt', pretStem: 'trug', part: 'getragen' },
  schlagen: { du: 'schlägst', er: 'schlägt', pretStem: 'schlug', part: 'geschlagen' },
  waschen: { du: 'wäschst', er: 'wäscht', pretStem: 'wusch', part: 'gewaschen' },
  wachsen: { du: 'wächst', er: 'wächst', pretStem: 'wuchs', part: 'gewachsen', aux: 'sein' },
  backen: { du: 'bäckst', er: 'bäckt', pretStem: 'backte', pretWeak: true, part: 'gebacken' },
  laden: { du: 'lädst', er: 'lädt', pretStem: 'lud', part: 'geladen' },
  graben: { du: 'gräbst', er: 'gräbt', pretStem: 'grub', part: 'gegraben' },
  schaffen: { pretStem: 'schuf', part: 'geschaffen' },
  schlafen: { du: 'schläfst', er: 'schläft', pretStem: 'schlief', part: 'geschlafen' },
  fallen: { du: 'fällst', er: 'fällt', pretStem: 'fiel', part: 'gefallen', aux: 'sein' },
  halten: { du: 'hältst', er: 'hält', pretStem: 'hielt', part: 'gehalten' },
  lassen: { du: 'lässt', er: 'lässt', pretStem: 'ließ', part: 'gelassen' },
  braten: { du: 'brätst', er: 'brät', pretStem: 'briet', part: 'gebraten' },
  fangen: { du: 'fängst', er: 'fängt', pretStem: 'fing', part: 'gefangen' },
  hängen: { pretStem: 'hing', part: 'gehangen' },
  laufen: { du: 'läufst', er: 'läuft', pretStem: 'lief', part: 'gelaufen', aux: 'sein' },
  rufen: { pretStem: 'rief', part: 'gerufen' },
  kommen: { pretStem: 'kam', part: 'gekommen', aux: 'sein' },
  schwimmen: { pretStem: 'schwamm', part: 'geschwommen', aux: 'sein' },
  beginnen: { pretStem: 'begann', part: 'begonnen', noGe: true },
  singen: { pretStem: 'sang', part: 'gesungen' },
  springen: { pretStem: 'sprang', part: 'gesprungen', aux: 'sein' },
  trinken: { pretStem: 'trank', part: 'getrunken' },
  finden: { pretStem: 'fand', part: 'gefunden' },
  binden: { pretStem: 'band', part: 'gebunden' },
  gelingen: { pretStem: 'gelang', part: 'gelungen', noGe: true, aux: 'sein' },
  sitzen: { du: 'sitzt', er: 'sitzt', pretStem: 'saß', part: 'gesessen' },
  liegen: { pretStem: 'lag', part: 'gelegen' },
  fliegen: { pretStem: 'flog', part: 'geflogen', aux: 'sein' },
  biegen: { pretStem: 'bog', part: 'gebogen', aux: 'sein' },
  wiegen: { pretStem: 'wog', part: 'gewogen' },
  wägen: { pretStem: 'wog', part: 'gewogen' },
  ziehen: { pretStem: 'zog', part: 'gezogen' },
  frieren: { pretStem: 'fror', part: 'gefroren' },
  schließen: { du: 'schließt', er: 'schließt', pretStem: 'schloss', part: 'geschlossen' },
  gießen: { du: 'gießt', er: 'gießt', pretStem: 'goss', part: 'gegossen' },
  heben: { pretStem: 'hob', part: 'gehoben' },
  schmelzen: { du: 'schmilzt', er: 'schmilzt', pretStem: 'schmolz', part: 'geschmolzen', aux: 'sein' },
  bleiben: { pretStem: 'blieb', part: 'geblieben', aux: 'sein' },
  schreiben: { pretStem: 'schrieb', part: 'geschrieben' },
  treiben: { pretStem: 'trieb', part: 'getrieben' },
  reiben: { pretStem: 'rieb', part: 'gerieben' },
  steigen: { pretStem: 'stieg', part: 'gestiegen', aux: 'sein' },
  scheinen: { pretStem: 'schien', part: 'geschienen' },
  leihen: { pretStem: 'lieh', part: 'geliehen' },
  zeihen: { pretStem: 'zieh', part: 'geziehen' },
  schreien: { pretStem: 'schrie', part: 'geschrien' },
  gedeihen: { pretStem: 'gedieh', part: 'gediehen', noGe: true, aux: 'sein' },
  weisen: { du: 'weist', er: 'weist', pretStem: 'wies', part: 'gewiesen' },
  scheiden: { du: 'scheidest', er: 'scheidet', pretStem: 'schied', part: 'geschieden' },
  meiden: { du: 'meidest', er: 'meidet', pretStem: 'mied', part: 'gemieden' },
  schneiden: { du: 'schneidest', er: 'schneidet', pretStem: 'schnitt', part: 'geschnitten' },
  greifen: { pretStem: 'griff', part: 'gegriffen' },
  reißen: { du: 'reißt', er: 'reißt', pretStem: 'riss', part: 'gerissen' },
};

const DE_SEIN_VERBS = new Set([
  'sein', 'bleiben', 'werden', 'gehen', 'kommen', 'fahren', 'fliegen', 'laufen',
  'reisen', 'wandern', 'umherwandern', 'klettern', 'schwimmen', 'springen', 'fallen',
  'steigen', 'wachsen', 'aufwachsen', 'aufwachen', 'einschlafen', 'aufstehen',
  'umziehen', 'einsteigen', 'aussteigen', 'umsteigen', 'abfahren', 'abfliegen',
  'ankommen', 'heimkehren', 'hinausgehen', 'hinaufsteigen', 'auftreten', 'landen',
  'abfliegen', 'gelingen', 'gedeihen', 'wuchern', 'eskalieren', 'verschmelzen', 'zerbrechen',
]);

const DE_INSEP_ROOT_PREFIXES = ['be', 'emp', 'ent', 'er', 'ge', 'miss', 'ver', 'zer', 'wider', 'hinter', 'über', 'unter', 'um'];

function splitGermanVerb(verb) {
  const v = verb.toLowerCase();
  if (DE_INSEPARABLE_EXACT.has(v)) return { sepPrefix: '', core: v };
  for (const p of DE_SEP_PREFIXES) {
    if (v.startsWith(p) && v.length > p.length + 2) {
      const rest = v.slice(p.length);
      if (rest.endsWith('en') || rest.endsWith('ern') || rest.endsWith('eln') || rest === 'tun' || rest === 'sein') {
        return { sepPrefix: p, core: rest };
      }
    }
  }
  return { sepPrefix: '', core: v };
}

function findGermanStrong(core) {
  if (DE_STRONG[core]) return { entry: DE_STRONG[core], insep: '' };
  for (const ip of DE_INSEP_ROOT_PREFIXES) {
    if (core.startsWith(ip)) {
      const root = core.slice(ip.length);
      if (DE_STRONG[root]) {
        return { entry: DE_STRONG[root], insep: ip, root };
      }
    }
  }
  return null;
}

function conjugateGermanCore(core) {
  const strongMatch = findGermanStrong(core);
  if (strongMatch?.entry?.pres && !strongMatch.insep) {
    const e = strongMatch.entry;
    return { pres: e.pres, pret: e.pret, part: e.part, aux: e.aux || 'haben' };
  }

  let stem = core.endsWith('en') ? core.slice(0, -2) : core.slice(0, -1);
  const isEln = core.endsWith('eln');
  const isErn = core.endsWith('ern');
  const isIeren = core.endsWith('ieren');
  const hasInsep = DE_INSEP_ROOT_PREFIXES.some((p) => core.startsWith(p) && core.length > p.length + 2);

  if (strongMatch) {
    const { entry, insep } = strongMatch;
    const baseStem = stem.slice(insep.length);
    const needsE = /(d|t|chn|ffn|tm)$/i.test(baseStem);
    const sib = /(s|ß|z|x)$/i.test(baseStem);

    const ich = entry.ich ? `${insep}${entry.ich}` : `${stem}e`;
    const du = entry.du ? `${insep}${entry.du}` : `${stem}${sib ? 't' : needsE ? 'est' : 'st'}`;
    const er = entry.er ? `${insep}${entry.er}` : `${stem}${needsE ? 'et' : 't'}`;
    const wir = core;
    const ihr = `${stem}${needsE ? 'et' : 't'}`;
    const sie = core;

    const ps = `${insep}${entry.pretStem}`;
    let pret;
    if (entry.pretWeak) {
      pret = [`${ps}e`, `${ps}est`, `${ps}e`, `${ps}en`, `${ps}et`, `${ps}en`];
    } else {
      const pNeedsE = /(d|t)$/i.test(ps);
      const pSib = /(s|ß|z)$/i.test(ps);
      pret = [
        ps,
        `${ps}${pSib ? 'est' : pNeedsE ? 'est' : 'st'}`,
        ps,
        `${ps}${ps.endsWith('e') ? 'n' : 'en'}`,
        `${ps}${pNeedsE ? 'et' : 't'}`,
        `${ps}${ps.endsWith('e') ? 'n' : 'en'}`,
      ];
    }

    const rawPart = entry.part.startsWith('ge') && (insep || entry.noGe) ? entry.part.slice(2) : entry.part;
    const part = `${insep}${rawPart}`;
    return { pres: [ich, du, er, wir, ihr, sie], pret, part, aux: entry.aux || 'haben' };
  }

  // Regular weak German verb
  const needsE = !isEln && !isErn && /(d|t|chn|ffn|dn|gn|tm)$/i.test(stem);
  const sib = /(s|ß|z|x|sch)$/i.test(stem);
  const ich = isEln ? `${stem.slice(0, -2)}le` : `${stem}e`;
  const du = `${stem}${sib && !core.endsWith('schen') ? 't' : needsE ? 'est' : 'st'}`;
  const er = `${stem}${needsE ? 'et' : 't'}`;
  const wir = core;
  const ihr = `${stem}${needsE ? 'et' : 't'}`;
  const sie = core;

  const tStem = `${stem}${needsE ? 'et' : 't'}`;
  const pret = [`${tStem}e`, `${tStem}est`, `${tStem}e`, `${tStem}en`, `${tStem}et`, `${tStem}en`];
  const part = `${hasInsep || isIeren ? '' : 'ge'}${tStem}`;
  return { pres: [ich, du, er, wir, ihr, sie], pret, part, aux: 'haben' };
}

function conjugateGerman(raw) {
  let clean = stripNotes(raw);
  let reflexive = false;
  if (/^sich\s+/i.test(clean)) {
    reflexive = true;
    clean = clean.replace(/^sich\s+/i, '').trim();
  }

  const words = clean.split(' ');
  const trailingPreps = new Set(['auf', 'um', 'an', 'über', 'für', 'mit', 'von', 'vor', 'zu', 'nach', 'gegen']);
  let verbWord = words[words.length - 1];
  let preComplement = words.slice(0, -1).join(' ');
  let postPrep = '';

  if (words.length >= 2 && trailingPreps.has(words[words.length - 1].toLowerCase())) {
    verbWord = words[0];
    postPrep = words.slice(1).join(' ');
    preComplement = '';
  }

  const { sepPrefix, core } = splitGermanVerb(verbWord);
  const c = conjugateGermanCore(core);
  const fullInf = `${sepPrefix}${core}`;
  const fullPart = sepPrefix ? `${sepPrefix}${c.part}` : c.part;
  const useSein = !reflexive && (DE_SEIN_VERBS.has(fullInf) || c.aux === 'sein') && !preComplement;

  const pronouns = ['ich', 'du', 'er / sie / es', 'wir', 'ihr', 'sie / Sie'];
  const reflAcc = ['mich', 'dich', 'sich', 'uns', 'euch', 'sich'];
  const haben = ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'];
  const sein = ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'];
  const werden = ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'];

  const buildMainClause = (verbForms) =>
    pronouns.map((p, i) => {
      const pieces = [verbForms[i]];
      if (reflexive) pieces.push(reflAcc[i]);
      if (preComplement) pieces.push(preComplement);
      if (sepPrefix) pieces.push(sepPrefix);
      if (postPrep) pieces.push(`${postPrep} …`);
      return { pronoun: p, form: pieces.join(' ') };
    });

  const buildAuxClause = (auxForms, endVerb) =>
    pronouns.map((p, i) => {
      const pieces = [auxForms[i]];
      if (reflexive) pieces.push(reflAcc[i]);
      if (preComplement) pieces.push(preComplement);
      if (postPrep) pieces.push(`${postPrep} …`);
      pieces.push(endVerb);
      return { pronoun: p, form: pieces.join(' ') };
    });

  return {
    infinitive: stripNotes(raw),
    principalParts: `${fullInf} · ${c.pret[0]}${sepPrefix ? ` ${sepPrefix}` : ''} · ${useSein ? 'ist' : 'hat'} ${fullPart}`,
    tenses: [
      { id: 'present', labelKey: 'present', fallback: 'Präsens', rows: buildMainClause(c.pres) },
      { id: 'past', labelKey: 'past', fallback: 'Perfekt', rows: buildAuxClause(useSein ? sein : haben, fullPart) },
      { id: 'imperfect', labelKey: 'imperfect', fallback: 'Präteritum', rows: buildMainClause(c.pret) },
      { id: 'future', labelKey: 'future', fallback: 'Futur I', rows: buildAuxClause(werden, fullInf) },
    ],
  };
}

/* ============================================================================
 * 3. FRENCH (fr)
 * ========================================================================== */
const FR_GROUP2 = new Set([
  'finir', 'choisir', 'réussir', 'réfléchir', 'remplir', 'grandir', 'guérir', 'applaudir',
  'approfondir', 'atterrir', 'avertir', 'établir', 'fleurir', 'garnir', 'investir', 'refroidir',
  'réjouir', 'rôtir', 'unir', 'réunir', 'nourrir', 'ralentir', 'agir', 'réagir', 'bâtir', 'garantir',
]);

const FR_ETRE_VERBS = new Set([
  'aller', 'venir', 'devenir', 'revenir', 'arriver', 'partir', 'sortir', 'entrer',
  'rentrer', 'monter', 'remonter', 'descendre', 'tomber', 'rester', 'naître', 'mourir',
]);

const FR_IRREG = {
  être: { pres: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], imp: 'ét', fut: 'ser', part: 'été' },
  avoir: { pres: ['ai', 'as', 'a', 'avons', 'avez', 'ont'], imp: 'av', fut: 'aur', part: 'eu' },
  aller: { pres: ['vais', 'vas', 'va', 'allons', 'allez', 'vont'], imp: 'all', fut: 'ir', part: 'allé' },
  faire: { pres: ['fais', 'fais', 'fait', 'faisons', 'faites', 'font'], imp: 'fais', fut: 'fer', part: 'fait' },
  vouloir: { pres: ['veux', 'veux', 'veut', 'voulons', 'voulez', 'veulent'], imp: 'voul', fut: 'voudr', part: 'voulu' },
  pouvoir: { pres: ['peux', 'peux', 'peut', 'pouvons', 'pouvez', 'peuvent'], imp: 'pouv', fut: 'pourr', part: 'pu' },
  devoir: { pres: ['dois', 'dois', 'doit', 'devons', 'devez', 'doivent'], imp: 'dev', fut: 'devr', part: 'dû' },
  dire: { pres: ['dis', 'dis', 'dit', 'disons', 'dites', 'disent'], imp: 'dis', fut: 'dir', part: 'dit' },
  contredire: { pres: ['contredis', 'contredis', 'contredit', 'contredisons', 'contredisez', 'contredisent'], imp: 'contredis', fut: 'contredir', part: 'contredit' },
  savoir: { pres: ['sais', 'sais', 'sait', 'savons', 'savez', 'savent'], imp: 'sav', fut: 'saur', part: 'su' },
  voir: { pres: ['vois', 'vois', 'voit', 'voyons', 'voyez', 'voient'], imp: 'voy', fut: 'verr', part: 'vu' },
  prévoir: { pres: ['prévois', 'prévois', 'prévoit', 'prévoyons', 'prévoyez', 'prévoient'], imp: 'prévoy', fut: 'prévoir', part: 'prévu' },
  recevoir: { pres: ['reçois', 'reçois', 'reçoit', 'recevons', 'recevez', 'reçoivent'], imp: 'recev', fut: 'recevr', part: 'reçu' },
  percevoir: { pres: ['perçois', 'perçois', 'perçoit', 'percevons', 'percevez', 'perçoivent'], imp: 'percev', fut: 'percevr', part: 'perçu' },
  croire: { pres: ['crois', 'crois', 'croit', 'croyons', 'croyez', 'croient'], imp: 'croy', fut: 'croir', part: 'cru' },
  boire: { pres: ['bois', 'bois', 'boit', 'buvons', 'buvez', 'boivent'], imp: 'buv', fut: 'boir', part: 'bu' },
  lire: { pres: ['lis', 'lis', 'lit', 'lisons', 'lisez', 'lisent'], imp: 'lis', fut: 'lir', part: 'lu' },
  relire: { pres: ['relis', 'relis', 'relit', 'relisons', 'relisez', 'relisent'], imp: 'relis', fut: 'relir', part: 'relu' },
  écrire: { pres: ['écris', 'écris', 'écrit', 'écrivons', 'écrivez', 'écrivent'], imp: 'écriv', fut: 'écrir', part: 'écrit' },
  décrire: { pres: ['décris', 'décris', 'décrit', 'décrivons', 'décrivez', 'décrivent'], imp: 'décriv', fut: 'décrir', part: 'décrit' },
  prendre: { pres: ['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent'], imp: 'pren', fut: 'prendr', part: 'pris' },
  apprendre: { pres: ['apprends', 'apprends', 'apprend', 'apprenons', 'apprenez', 'apprennent'], imp: 'appren', fut: 'apprendr', part: 'appris' },
  comprendre: { pres: ['comprends', 'comprends', 'comprend', 'comprenons', 'comprenez', 'comprennent'], imp: 'compren', fut: 'comprendr', part: 'compris' },
  mettre: { pres: ['mets', 'mets', 'met', 'mettons', 'mettez', 'mettent'], imp: 'mett', fut: 'mettr', part: 'mis' },
  permettre: { pres: ['permets', 'permets', 'permet', 'permettons', 'permettez', 'permettent'], imp: 'permett', fut: 'permettr', part: 'permis' },
  promettre: { pres: ['promets', 'promets', 'promet', 'promettons', 'promettez', 'promettent'], imp: 'promett', fut: 'promettr', part: 'promis' },
  remettre: { pres: ['remets', 'remets', 'remet', 'remettons', 'remettez', 'remettent'], imp: 'remett', fut: 'remettr', part: 'remis' },
  compromettre: { pres: ['compromets', 'compromets', 'compromet', 'compromettons', 'compromettez', 'compromettent'], imp: 'compromett', fut: 'compromettr', part: 'compromis' },
  émettre: { pres: ['émets', 'émets', 'émet', 'émettons', 'émettez', 'émettent'], imp: 'émett', fut: 'émettr', part: 'émis' },
  venir: { pres: ['viens', 'viens', 'vient', 'venons', 'venez', 'viennent'], imp: 'ven', fut: 'viendr', part: 'venu' },
  souvenir: { pres: ['souviens', 'souviens', 'souvient', 'souvenons', 'souvenez', 'souviennent'], imp: 'souven', fut: 'souviendr', part: 'souvenu' },
  tenir: { pres: ['tiens', 'tiens', 'tient', 'tenons', 'tenez', 'tiennent'], imp: 'ten', fut: 'tiendr', part: 'tenu' },
  appartenir: { pres: ['appartiens', 'appartiens', 'appartient', 'appartenons', 'appartenez', 'appartiennent'], imp: 'apparten', fut: 'appartiendr', part: 'appartenu' },
  maintenir: { pres: ['maintiens', 'maintiens', 'maintient', 'maintenons', 'maintenez', 'maintiennent'], imp: 'mainten', fut: 'maintiendr', part: 'maintenu' },
  soutenir: { pres: ['soutiens', 'soutiens', 'soutient', 'soutenons', 'soutenez', 'soutiennent'], imp: 'souten', fut: 'soutiendr', part: 'soutenu' },
  partir: { pres: ['pars', 'pars', 'part', 'partons', 'partez', 'partent'], imp: 'part', fut: 'partir', part: 'parti' },
  sortir: { pres: ['sors', 'sors', 'sort', 'sortons', 'sortez', 'sortent'], imp: 'sort', fut: 'sortir', part: 'sorti' },
  dormir: { pres: ['dors', 'dors', 'dort', 'dormons', 'dormez', 'dorment'], imp: 'dorm', fut: 'dormir', part: 'dormi' },
  endormir: { pres: ['endors', 'endors', 'endort', 'endormons', 'endormez', 'endorment'], imp: 'endorm', fut: 'endormir', part: 'endormi' },
  sentir: { pres: ['sens', 'sens', 'sent', 'sentons', 'sentez', 'sentent'], imp: 'sent', fut: 'sentir', part: 'senti' },
  ressentir: { pres: ['ressens', 'ressens', 'ressent', 'ressentons', 'ressentez', 'ressentent'], imp: 'ressent', fut: 'ressentir', part: 'ressenti' },
  ouvrir: { pres: ['ouvre', 'ouvres', 'ouvre', 'ouvrons', 'ouvrez', 'ouvrent'], imp: 'ouvr', fut: 'ouvrir', part: 'ouvert' },
  découvrir: { pres: ['découvre', 'découvres', 'découvre', 'découvrons', 'découvrez', 'découvrent'], imp: 'découvr', fut: 'découvrir', part: 'découvert' },
  cueillir: { pres: ['cueille', 'cueilles', 'cueille', 'cueillons', 'cueillez', 'cueillent'], imp: 'cueill', fut: 'cueiller', part: 'cueilli' },
  connaître: { pres: ['connais', 'connais', 'connaît', 'connaissons', 'connaissez', 'connaissent'], imp: 'connaiss', fut: 'connaîtr', part: 'connu' },
  vivre: { pres: ['vis', 'vis', 'vit', 'vivons', 'vivez', 'vivent'], imp: 'viv', fut: 'vivr', part: 'vécu' },
  rire: { pres: ['ris', 'ris', 'rit', 'rions', 'riez', 'rient'], imp: 'ri', fut: 'rir', part: 'ri' },
  sourire: { pres: ['souris', 'souris', 'sourit', 'sourions', 'souriez', 'sourient'], imp: 'souri', fut: 'sourir', part: 'souri' },
  asseoir: { pres: ['assieds', 'assieds', 'assied', 'asseyons', 'asseyez', 'asseyent'], imp: 'assey', fut: 'assiér', part: 'assis' },
  résoudre: { pres: ['résous', 'résous', 'résout', 'résolvons', 'résolvez', 'résolvent'], imp: 'résolv', fut: 'résoudr', part: 'résolu' },
  frire: { pres: ['fris', 'fris', 'frit', 'faisons frire', 'faites frire', 'font frire'], imp: 'fais', fut: 'frir', part: 'frit' },
  pleuvoir: { pres: ['—', '—', 'pleut', '—', '—', 'pleuvent'], imp: 'pleuv', fut: 'pleuvr', part: 'plu' },
  abstraire: { pres: ['abstrais', 'abstrais', 'abstrait', 'abstrayons', 'abstrayez', 'abstraient'], imp: 'abstray', fut: 'abstrair', part: 'abstrait' },
  distraire: { pres: ['distrais', 'distrais', 'distrait', 'distrayons', 'distrayez', 'distraient'], imp: 'distray', fut: 'distrair', part: 'distrait' },
};

const FR_STARTS_VOWEL = /^[aàâäeéèêëiîïoôöuùûüyœæh]/i;

function conjugateFrenchCore(base) {
  if (FR_IRREG[base]) {
    const e = FR_IRREG[base];
    const imp =
      base === 'être'
        ? ['étais', 'étais', 'était', 'étions', 'étiez', 'étaient']
        : [`${e.imp}ais`, `${e.imp}ais`, `${e.imp}ait`, `${e.imp}ions`, `${e.imp}iez`, `${e.imp}aient`];
    const fut = [`${e.fut}ai`, `${e.fut}as`, `${e.fut}a`, `${e.fut}ons`, `${e.fut}ez`, `${e.fut}ont`];
    return { pres: e.pres, imp, fut, part: e.part };
  }

  // -uire / -ire (conduire, produire, traduire, construire, déduire, cuire)
  if (base.endsWith('uire')) {
    const s = base.slice(0, -2);
    return {
      pres: [`${s}s`, `${s}s`, `${s}t`, `${s}sons`, `${s}sez`, `${s}sent`],
      imp: [`${s}sais`, `${s}sais`, `${s}sait`, `${s}sions`, `${s}siez`, `${s}saient`],
      fut: [`${s}rai`, `${s}ras`, `${s}ra`, `${s}rons`, `${s}rez`, `${s}ront`],
      part: `${s}t`,
    };
  }

  // -aindre / -eindre / -oindre (plaindre, peindre, éteindre, atteindre, restreindre, joindre)
  if (/(aindre|eindre|oindre)$/.test(base)) {
    const sSing = base.slice(0, -3);
    const sPl = `${base.slice(0, -4)}gn`;
    return {
      pres: [`${sSing}s`, `${sSing}s`, `${sSing}t`, `${sPl}ons`, `${sPl}ez`, `${sPl}ent`],
      imp: [`${sPl}ais`, `${sPl}ais`, `${sPl}ait`, `${sPl}ions`, `${sPl}iez`, `${sPl}aient`],
      fut: [`${base.slice(0, -1)}ai`, `${base.slice(0, -1)}as`, `${base.slice(0, -1)}a`, `${base.slice(0, -1)}ons`, `${base.slice(0, -1)}ez`, `${base.slice(0, -1)}ont`],
      part: `${sSing}t`,
    };
  }

  // Group 2 -ir
  if (FR_GROUP2.has(base)) {
    const s = base.slice(0, -2);
    return {
      pres: [`${s}is`, `${s}is`, `${s}it`, `${s}issons`, `${s}issez`, `${s}issent`],
      imp: [`${s}issais`, `${s}issais`, `${s}issait`, `${s}issions`, `${s}issiez`, `${s}issaient`],
      fut: [`${base}ai`, `${base}as`, `${base}a`, `${base}ons`, `${base}ez`, `${base}ont`],
      part: `${s}i`,
    };
  }

  // Regular -dre (vendre, attendre, entendre, répondre, rendre, descendre, perdre)
  if (base.endsWith('dre')) {
    const s = base.slice(0, -3);
    return {
      pres: [`${s}ds`, `${s}ds`, `${s}d`, `${s}dons`, `${s}dez`, `${s}dent`],
      imp: [`${s}dais`, `${s}dais`, `${s}dait`, `${s}dions`, `${s}diez`, `${s}daient`],
      fut: [`${s}drai`, `${s}dras`, `${s}dra`, `${s}drons`, `${s}drez`, `${s}dront`],
      part: `${s}du`,
    };
  }

  // Group 1 -er
  const s = base.slice(0, -2);
  let singStem = s;
  let nousStem = s;
  let futStem = base;

  if (base === 'appeler' || base === 'rappeler') {
    singStem = `${s}l`;
    futStem = `${s}ler`;
  } else if (base === 'jeter') {
    singStem = `${s}t`;
    futStem = `${s}ter`;
  } else if (base.endsWith('cer')) {
    nousStem = `${s.slice(0, -1)}ç`;
  } else if (base.endsWith('ger')) {
    nousStem = `${s}e`;
  } else if (/(oy|uy)er$/.test(base)) {
    singStem = `${s.slice(0, -1)}i`;
    futStem = `${singStem}er`;
  } else if (base.endsWith('ayer')) {
    singStem = `${s.slice(0, -1)}i`;
    futStem = `${singStem}er`;
  } else if (/e[^aeiouéèê][^aeiouéèê]?er$/.test(base) && !/(ell|ett|ess|err)er$/.test(base)) {
    singStem = s.replace(/e([^e]+)$/, 'è$1');
    futStem = `${singStem}er`;
  } else if (/é[^aeiouéèê]+er$/.test(base)) {
    singStem = s.replace(/é([^é]+)$/, 'è$1');
  }

  const impStem = base.endsWith('ger') ? `${s}e` : base.endsWith('cer') ? `${s.slice(0, -1)}ç` : s;
  return {
    pres: [`${singStem}e`, `${singStem}es`, `${singStem}e`, `${nousStem}ons`, `${s}ez`, `${singStem}ent`],
    imp: [
      `${impStem}ais`,
      `${impStem}ais`,
      `${impStem}ait`,
      `${s}ions`,
      `${s}iez`,
      `${impStem}aient`,
    ],
    fut: [`${futStem}ai`, `${futStem}as`, `${futStem}a`, `${futStem}ons`, `${futStem}ez`, `${futStem}ont`],
    part: `${s}é`,
  };
}

function conjugateFrench(raw) {
  let clean = stripNotes(raw);
  let reflexive = false;
  if (/^(se\s+|s')/i.test(clean)) {
    reflexive = true;
    clean = clean.replace(/^(se\s+|s')/i, '').trim();
  }
  const parts = clean.split(' ');
  const base = parts[0].toLowerCase();
  const tail = parts.slice(1).join(' ');
  const suf = tail ? ` ${tail}` : '';

  const c = conjugateFrenchCore(base);
  const useEtre = reflexive || (!tail && FR_ETRE_VERBS.has(base));
  const refl = ['me', 'te', 'se', 'nous', 'vous', 'se'];
  const reflElid = ["m'", "t'", "s'", 'nous ', 'vous ', "s'"];
  const avoir = ['ai', 'as', 'a', 'avons', 'avez', 'ont'];
  const etre = ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'];
  const subjects = ['je', 'tu', 'il / elle / on', 'nous', 'vous', 'ils / elles'];

  const formatRow = (idx, verbForm) => {
    const vStartsVowel = FR_STARTS_VOWEL.test(verbForm);
    let prefix = '';
    if (reflexive) {
      prefix = vStartsVowel ? reflElid[idx] : `${refl[idx]} `;
    }
    const fullVerb = `${prefix}${verbForm}${suf}`;
    const subj = idx === 0 && FR_STARTS_VOWEL.test(fullVerb) ? "j'" : subjects[idx];
    return { pronoun: subj, form: fullVerb };
  };

  const pcRows = subjects.map((_, i) => {
    const aux = useEtre ? etre[i] : avoir[i];
    const agree = useEtre && i >= 3 ? `${c.part}(e)s` : useEtre ? `${c.part}(e)` : c.part;
    return formatRow(i, `${aux} ${agree}`);
  });

  return {
    infinitive: stripNotes(raw),
    principalParts: `${base} · ${useEtre ? 'être' : 'avoir'} ${c.part}`,
    tenses: [
      { id: 'present', labelKey: 'present', fallback: 'Présent', rows: c.pres.map((f, i) => formatRow(i, f)) },
      { id: 'past', labelKey: 'past', fallback: 'Passé composé', rows: pcRows },
      { id: 'imperfect', labelKey: 'imperfect', fallback: 'Imparfait', rows: c.imp.map((f, i) => formatRow(i, f)) },
      { id: 'future', labelKey: 'future', fallback: 'Futur simple', rows: c.fut.map((f, i) => formatRow(i, f)) },
    ],
  };
}

/* ============================================================================
 * 4. SPANISH (es)
 * ========================================================================== */
const ES_DIPH_IE = new Set([
  'pensar', 'cerrar', 'empezar', 'comenzar', 'despertar', 'sentar', 'calentar', 'precalentar',
  'recomendar', 'nevar', 'regar', 'fregar', 'sembrar', 'negar', 'sopesar', 'querer', 'perder',
  'entender', 'encender', 'defender', 'atender', 'extender', 'ascender', 'descender', 'verter',
  'sentir', 'preferir', 'sugerir', 'transferir', 'referir', 'mentir', 'advertir', 'convertir',
  'divertir', 'invertir', 'requerir', 'discernir', 'herir',
]);
const ES_DIPH_UE = new Set([
  'contar', 'encontrar', 'mostrar', 'demostrar', 'recordar', 'acostar', 'costar', 'probar',
  'comprobar', 'volar', 'soñar', 'sonar', 'almorzar', 'colgar', 'rogar', 'renovar', 'tostar',
  'volver', 'devolver', 'envolver', 'resolver', 'disolver', 'mover', 'remover', 'promover',
  'llover', 'morder', 'torcer', 'cocer', 'soler', 'oler', 'dormir', 'morir',
]);
const ES_VOWEL_I = new Set([
  'pedir', 'medir', 'repetir', 'servir', 'vestir', 'desvestir', 'seguir', 'conseguir',
  'perseguir', 'elegir', 'corregir', 'reír', 'sonreír', 'freír', 'competir', 'impedir',
]);

const ES_IRREG = {
  ser: { pres: ['soy', 'eres', 'es', 'somos', 'sois', 'son'], pret: ['fui', 'fuiste', 'fue', 'fuimos', 'fuisteis', 'fueron'], imp: ['era', 'eras', 'era', 'éramos', 'erais', 'eran'], fut: 'ser', part: 'sido' },
  estar: { pres: ['estoy', 'estás', 'está', 'estamos', 'estáis', 'están'], pret: ['estuve', 'estuviste', 'estuvo', 'estuvimos', 'estuvisteis', 'estuvieron'], imp: ['estaba', 'estabas', 'estaba', 'estábamos', 'estabais', 'estaban'], fut: 'estar', part: 'estado' },
  ir: { pres: ['voy', 'vas', 'va', 'vamos', 'vais', 'van'], pret: ['fui', 'fuiste', 'fue', 'fuimos', 'fuisteis', 'fueron'], imp: ['iba', 'ibas', 'iba', 'íbamos', 'ibais', 'iban'], fut: 'ir', part: 'ido' },
  tener: { pres: ['tengo', 'tienes', 'tiene', 'tenemos', 'tenéis', 'tienen'], pretStem: 'tuv', fut: 'tendr', part: 'tenido' },
  contener: { pres: ['contengo', 'contienes', 'contiene', 'contenemos', 'contenéis', 'contienen'], pretStem: 'contuv', fut: 'contendr', part: 'contenido' },
  mantener: { pres: ['mantengo', 'mantienes', 'mantiene', 'mantenemos', 'mantenéis', 'mantienen'], pretStem: 'mantuv', fut: 'mantendr', part: 'mantenido' },
  sostener: { pres: ['sostengo', 'sostienes', 'sostiene', 'sostenemos', 'sostenéis', 'sostienen'], pretStem: 'sostuv', fut: 'sostendr', part: 'sostenido' },
  venir: { pres: ['vengo', 'vienes', 'viene', 'venimos', 'venís', 'vienen'], pretStem: 'vin', fut: 'vendr', part: 'venido' },
  hacer: { pres: ['hago', 'haces', 'hace', 'hacemos', 'hacéis', 'hacen'], pret: ['hice', 'hiciste', 'hizo', 'hicimos', 'hicisteis', 'hicieron'], fut: 'har', part: 'hecho' },
  decir: { pres: ['digo', 'dices', 'dice', 'decimos', 'decís', 'dicen'], pret: ['dije', 'dijiste', 'dijo', 'dijimos', 'dijisteis', 'dijeron'], fut: 'dir', part: 'dicho' },
  contradecir: { pres: ['contradigo', 'contradices', 'contradice', 'contradecimos', 'contradecís', 'contradicen'], pret: ['contradije', 'contradijiste', 'contradijo', 'contradijimos', 'contradijisteis', 'contradijeron'], fut: 'contradir', part: 'contradicho' },
  poner: { pres: ['pongo', 'pones', 'pone', 'ponemos', 'ponéis', 'ponen'], pretStem: 'pus', fut: 'pondr', part: 'puesto' },
  componer: { pres: ['compongo', 'compones', 'compone', 'componemos', 'componéis', 'componen'], pretStem: 'compus', fut: 'compondr', part: 'compuesto' },
  posponer: { pres: ['pospongo', 'pospones', 'pospone', 'posponemos', 'posponéis', 'posponen'], pretStem: 'pospus', fut: 'pospondr', part: 'pospuesto' },
  suponer: { pres: ['supongo', 'supones', 'supone', 'suponemos', 'suponéis', 'suponen'], pretStem: 'supus', fut: 'supondr', part: 'supuesto' },
  yuxtaponer: { pres: ['yuxtapongo', 'yuxtapones', 'yuxtapone', 'yuxtaponemos', 'yuxtaponéis', 'yuxtaponen'], pretStem: 'yuxtapus', fut: 'yuxtapondr', part: 'yuxtapuesto' },
  querer: { pres: ['quiero', 'quieres', 'quiere', 'queremos', 'queréis', 'quieren'], pretStem: 'quis', fut: 'querr', part: 'querido' },
  poder: { pres: ['puedo', 'puedes', 'puede', 'podemos', 'podéis', 'pueden'], pretStem: 'pud', fut: 'podr', part: 'podido' },
  saber: { pres: ['sé', 'sabes', 'sabe', 'sabemos', 'sabéis', 'saben'], pretStem: 'sup', fut: 'sabr', part: 'sabido' },
  dar: { pres: ['doy', 'das', 'da', 'damos', 'dais', 'dan'], pret: ['di', 'diste', 'dio', 'dimos', 'disteis', 'dieron'], fut: 'dar', part: 'dado' },
  ver: { pres: ['veo', 'ves', 've', 'vemos', 'veis', 'ven'], pret: ['vi', 'viste', 'vio', 'vimos', 'visteis', 'vieron'], imp: ['veía', 'veías', 'veía', 'veíamos', 'veíais', 'veían'], fut: 'ver', part: 'visto' },
  oír: { pres: ['oigo', 'oyes', 'oye', 'oímos', 'oís', 'oyen'], pret: ['oí', 'oíste', 'oyó', 'oímos', 'oísteis', 'oyeron'], fut: 'oir', part: 'oído' },
  salir: { pres: ['salgo', 'sales', 'sale', 'salimos', 'salís', 'salen'], fut: 'saldr', part: 'salido' },
  caer: { pres: ['caigo', 'caes', 'cae', 'caemos', 'caéis', 'caen'], pret: ['caí', 'caíste', 'cayó', 'caímos', 'caísteis', 'cayeron'], fut: 'caer', part: 'caído' },
  traer: { pres: ['traigo', 'traes', 'trae', 'traemos', 'traéis', 'traen'], pret: ['traje', 'trajiste', 'trajo', 'trajimos', 'trajisteis', 'trajeron'], fut: 'traer', part: 'traído' },
  abstraer: { pres: ['abstraigo', 'abstraes', 'abstrae', 'abstraemos', 'abstraéis', 'abstraen'], pret: ['abstraje', 'abstrajiste', 'abstrajo', 'abstrajimos', 'abstrajisteis', 'abstrajeron'], fut: 'abstraer', part: 'abstraído' },
  distraer: { pres: ['distraigo', 'distraes', 'distrae', 'distraemos', 'distraéis', 'distraen'], pret: ['distraje', 'distrajiste', 'distrajo', 'distrajimos', 'distrajisteis', 'distrajeron'], fut: 'distraer', part: 'distraído' },
  jugar: { pres: ['juego', 'juegas', 'juega', 'jugamos', 'jugáis', 'juegan'], pret: ['jugué', 'jugaste', 'jugó', 'jugamos', 'jugasteis', 'jugaron'], fut: 'jugar', part: 'jugado' },
};

const ES_IRREG_PART = {
  abrir: 'abierto', descubrir: 'descubierto', escribir: 'escrito', describir: 'descrito',
  suscribir: 'suscrito', romper: 'roto', volver: 'vuelto', devolver: 'devuelto',
  resolver: 'resuelto', morir: 'muerto', freír: 'frito',
};

function conjugateSpanishCore(base) {
  const ending = base.endsWith('ír') ? 'ir' : base.slice(-2);
  const stem = base.slice(0, -2);
  const irr = ES_IRREG[base];

  const stdImp =
    ending === 'ar'
      ? [`${stem}aba`, `${stem}abas`, `${stem}aba`, `${stem}ábamos`, `${stem}abais`, `${stem}aban`]
      : [`${stem}ía`, `${stem}ías`, `${stem}ía`, `${stem}íamos`, `${stem}íais`, `${stem}ían`];

  const futStem = irr?.fut || base.replace('ír', 'ir');
  const fut = [`${futStem}é`, `${futStem}ás`, `${futStem}á`, `${futStem}emos`, `${futStem}éis`, `${futStem}án`];

  if (irr) {
    const pret = irr.pret
      ? irr.pret
      : irr.pretStem
      ? [`${irr.pretStem}e`, `${irr.pretStem}iste`, `${irr.pretStem}o`, `${irr.pretStem}imos`, `${irr.pretStem}isteis`, `${irr.pretStem}ieron`]
      : ending === 'ar'
      ? [`${stem}é`, `${stem}aste`, `${stem}ó`, `${stem}amos`, `${stem}asteis`, `${stem}aron`]
      : [`${stem}í`, `${stem}iste`, `${stem}ió`, `${stem}imos`, `${stem}isteis`, `${stem}ieron`];
    return { pres: irr.pres, pret, imp: irr.imp || stdImp, fut, part: irr.part };
  }

  // -ducir (conducir, traducir, reducir, deducir, producir)
  if (base.endsWith('ducir')) {
    const s = base.slice(0, -3);
    return {
      pres: [`${s}zco`, `${s}ces`, `${s}ce`, `${s}cimos`, `${s}cís`, `${s}cen`],
      pret: [`${s}je`, `${s}jiste`, `${s}jo`, `${s}jimos`, `${s}jisteis`, `${s}jeron`],
      imp: stdImp,
      fut,
      part: `${s}cido`,
    };
  }

  // -uir (construir, contribuir, incluir, concluir)
  if (base.endsWith('uir') && !base.endsWith('guir')) {
    return {
      pres: [`${stem}yo`, `${stem}yes`, `${stem}ye`, `${stem}imos`, `${stem}ís`, `${stem}yen`],
      pret: [`${stem}í`, `${stem}iste`, `${stem}yó`, `${stem}imos`, `${stem}isteis`, `${stem}yeron`],
      imp: stdImp,
      fut,
      part: `${stem}ido`,
    };
  }

  // Present stem changes
  let bootStem = stem;
  if (ES_DIPH_IE.has(base)) bootStem = stem.replace(/e(?=[^e]*$)/, 'ie');
  else if (ES_DIPH_UE.has(base)) bootStem = stem.replace(/o(?=[^o]*$)/, 'ue');
  else if (ES_VOWEL_I.has(base)) bootStem = stem.replace(/e(?=[^e]*$)/, 'i');

  let yo = `${bootStem}o`;
  if (/(acer|ecer|ocer|ucir)$/.test(base) && base !== 'hacer' && base !== 'cocer') {
    yo = `${stem.slice(0, -1)}zco`;
  } else if (base === 'vencer' || base === 'convencer') {
    yo = `${stem.slice(0, -1)}zo`;
  } else if (base.endsWith('ger') || base.endsWith('gir')) {
    yo = `${bootStem.slice(0, -1)}jo`;
  } else if (base.endsWith('guir')) {
    yo = `${bootStem.slice(0, -2)}go`;
  }

  const pres =
    ending === 'ar'
      ? [yo, `${bootStem}as`, `${bootStem}a`, `${stem}amos`, `${stem}áis`, `${bootStem}an`]
      : ending === 'er'
      ? [yo, `${bootStem}es`, `${bootStem}e`, `${stem}emos`, `${stem}éis`, `${bootStem}en`]
      : [yo, `${bootStem}es`, `${bootStem}e`, `${stem}imos`, `${stem}ís`, `${bootStem}en`];

  // Preterite
  let pretYo = ending === 'ar' ? `${stem}é` : `${stem}í`;
  if (base.endsWith('car')) pretYo = `${stem.slice(0, -1)}qué`;
  else if (base.endsWith('gar')) pretYo = `${stem.slice(0, -1)}gué`;
  else if (base.endsWith('zar')) pretYo = `${stem.slice(0, -1)}cé`;

  let pret3Stem = stem;
  if (ending === 'ir' && (ES_DIPH_IE.has(base) || ES_VOWEL_I.has(base))) {
    pret3Stem = stem.replace(/e(?=[^e]*$)/, 'i');
  } else if (ending === 'ir' && ES_DIPH_UE.has(base)) {
    pret3Stem = stem.replace(/o(?=[^o]*$)/, 'u');
  }

  const yInsert = /(aer|eer|oer)$/.test(base);
  const pret =
    ending === 'ar'
      ? [pretYo, `${stem}aste`, `${stem}ó`, `${stem}amos`, `${stem}asteis`, `${stem}aron`]
      : yInsert
      ? [pretYo, `${stem}íste`, `${stem}yó`, `${stem}ímos`, `${stem}ísteis`, `${stem}yeron`]
      : [pretYo, `${stem}iste`, `${pret3Stem}ió`, `${stem}imos`, `${stem}isteis`, `${pret3Stem}ieron`];

  const part = ES_IRREG_PART[base] || (ending === 'ar' ? `${stem}ado` : yInsert ? `${stem}ído` : `${stem}ido`);
  return { pres, pret, imp: stdImp, fut, part };
}

function conjugateSpanish(raw) {
  const clean = stripNotes(raw);
  const parts = clean.split(' ');
  let first = parts[0].toLowerCase();
  const tail = parts.slice(1).join(' ');
  const suf = tail ? ` ${tail}` : '';

  let reflexive = false;
  if (first.endsWith('se')) {
    reflexive = true;
    first = first.slice(0, -2);
  }

  const c = conjugateSpanishCore(first);
  const pronouns = ['yo', 'tú', 'él / ella / Ud.', 'nosotros', 'vosotros', 'ellos / ellas / Uds.'];
  const refl = ['me ', 'te ', 'se ', 'nos ', 'os ', 'se '];
  const mapRows = (arr) =>
    pronouns.map((p, i) => ({
      pronoun: p,
      form: `${reflexive ? refl[i] : ''}${arr[i]}${suf}`,
    }));

  return {
    infinitive: clean,
    principalParts: `${first}${reflexive ? 'se' : ''} · haber ${c.part}`,
    tenses: [
      { id: 'present', labelKey: 'present', fallback: 'Presente', rows: mapRows(c.pres) },
      { id: 'past', labelKey: 'past', fallback: 'Pretérito indefinido', rows: mapRows(c.pret) },
      { id: 'imperfect', labelKey: 'imperfect', fallback: 'Pretérito imperfecto', rows: mapRows(c.imp) },
      { id: 'future', labelKey: 'future', fallback: 'Futuro simple', rows: mapRows(c.fut) },
    ],
  };
}

/* ============================================================================
 * 5. ITALIAN (it)
 * ========================================================================== */
const IT_ISC = new Set([
  'capire', 'finire', 'pulire', 'preferire', 'costruire', 'chiarire', 'approfondire',
  'contribuire', 'distribuire', 'esaurire', 'fiorire', 'guarire', 'guarnire', 'inserire',
  'restituire', 'sostituire', 'stabilire', 'suggerire', 'trasferire', 'unire',
]);

const IT_ESSERE_VERBS = new Set([
  'essere', 'stare', 'andare', 'venire', 'uscire', 'riuscire', 'partire', 'arrivare',
  'entrare', 'tornare', 'restare', 'rimanere', 'salire', 'scendere', 'cadere', 'nascere',
  'morire', 'crescere', 'diventare', 'atterrare', 'decollare', 'piacere', 'piovere', 'nevicare',
]);

const IT_IRREG = {
  essere: { pres: ['sono', 'sei', 'è', 'siamo', 'siete', 'sono'], imp: ['ero', 'eri', 'era', 'eravamo', 'eravate', 'erano'], fut: 'sar', part: 'stato' },
  avere: { pres: ['ho', 'hai', 'ha', 'abbiamo', 'avete', 'hanno'], impStem: 'ave', fut: 'avr', part: 'avuto' },
  stare: { pres: ['sto', 'stai', 'sta', 'stiamo', 'state', 'stanno'], impStem: 'sta', fut: 'star', part: 'stato' },
  dare: { pres: ['do', 'dai', 'dà', 'diamo', 'date', 'danno'], impStem: 'da', fut: 'dar', part: 'dato' },
  fare: { pres: ['faccio', 'fai', 'fa', 'facciamo', 'fate', 'fanno'], impStem: 'face', fut: 'far', part: 'fatto' },
  andare: { pres: ['vado', 'vai', 'va', 'andiamo', 'andate', 'vanno'], impStem: 'anda', fut: 'andr', part: 'andato' },
  venire: { pres: ['vengo', 'vieni', 'viene', 'veniamo', 'venite', 'vengono'], impStem: 'veni', fut: 'verr', part: 'venuto' },
  uscire: { pres: ['esco', 'esci', 'esce', 'usciamo', 'uscite', 'escono'], impStem: 'usci', fut: 'uscir', part: 'uscito' },
  riuscire: { pres: ['riesco', 'riesci', 'riesce', 'riusciamo', 'riuscite', 'riescono'], impStem: 'riusci', fut: 'riuscir', part: 'riuscito' },
  dire: { pres: ['dico', 'dici', 'dice', 'diciamo', 'dite', 'dicono'], impStem: 'dice', fut: 'dir', part: 'detto' },
  contraddire: { pres: ['contraddico', 'contraddici', 'contraddice', 'contraddiciamo', 'contraddite', 'contraddicono'], impStem: 'contraddice', fut: 'contraddir', part: 'contraddetto' },
  sapere: { pres: ['so', 'sai', 'sa', 'sappiamo', 'sapete', 'sanno'], impStem: 'sape', fut: 'sapr', part: 'saputo' },
  volere: { pres: ['voglio', 'vuoi', 'vuole', 'vogliamo', 'volete', 'vogliono'], impStem: 'vole', fut: 'vorr', part: 'voluto' },
  potere: { pres: ['posso', 'puoi', 'può', 'possiamo', 'potete', 'possono'], impStem: 'pote', fut: 'potr', part: 'potuto' },
  dovere: { pres: ['devo', 'devi', 'deve', 'dobbiamo', 'dovete', 'devono'], impStem: 'dove', fut: 'dovr', part: 'dovuto' },
  bere: { pres: ['bevo', 'bevi', 'beve', 'beviamo', 'bevete', 'bevono'], impStem: 'beve', fut: 'berr', part: 'bevuto' },
  vedere: { pres: ['vedo', 'vedi', 'vede', 'vediamo', 'vedete', 'vedono'], impStem: 'vede', fut: 'vedr', part: 'visto' },
  prevedere: { pres: ['prevedo', 'prevedi', 'prevede', 'prevediamo', 'prevedete', 'prevedono'], impStem: 'prevede', fut: 'prevedr', part: 'previsto' },
  tenere: { pres: ['tengo', 'tieni', 'tiene', 'teniamo', 'tenete', 'tengono'], impStem: 'tene', fut: 'terr', part: 'tenuto' },
  appartenere: { pres: ['appartengo', 'appartieni', 'appartiene', 'apparteniamo', 'appartenete', 'appartengono'], impStem: 'appartene', fut: 'apparterr', part: 'appartenuto' },
  mantenere: { pres: ['mantengo', 'mantieni', 'mantiene', 'manteniamo', 'mantenete', 'mantengono'], impStem: 'mantene', fut: 'manterr', part: 'mantenuto' },
  sostenere: { pres: ['sostengo', 'sostieni', 'sostiene', 'sosteniamo', 'sostenete', 'sostengono'], impStem: 'sostene', fut: 'sosterr', part: 'sostenuto' },
  salire: { pres: ['salgo', 'sali', 'sale', 'saliamo', 'salite', 'salgono'], impStem: 'sali', fut: 'salir', part: 'salito' },
  scegliere: { pres: ['scelgo', 'scegli', 'sceglie', 'scegliamo', 'scegliete', 'scelgono'], impStem: 'sceglie', fut: 'sceglier', part: 'scelto' },
  raccogliere: { pres: ['raccolgo', 'raccogli', 'raccoglie', 'raccogliamo', 'raccogliete', 'raccolgono'], impStem: 'raccoglie', fut: 'raccoglier', part: 'raccolto' },
  spegnere: { pres: ['spengo', 'spegni', 'spegne', 'spegniamo', 'spegnete', 'spengono'], impStem: 'spegne', fut: 'spegner', part: 'spento' },
  piacere: { pres: ['piaccio', 'piaci', 'piace', 'piacciamo', 'piacete', 'piacciono'], impStem: 'piace', fut: 'piacer', part: 'piaciuto' },
  sedere: { pres: ['siedo', 'siedi', 'siede', 'sediamo', 'sedete', 'siedono'], impStem: 'sede', fut: 'seder', part: 'seduto' },
};

const IT_IRREG_PART = {
  aprire: 'aperto', scoprire: 'scoperto', offrire: 'offerto', leggere: 'letto',
  scrivere: 'scritto', descrivere: 'descritto', chiudere: 'chiuso', decidere: 'deciso',
  ridere: 'riso', sorridere: 'sorriso', condividere: 'condiviso', chiedere: 'chiesto',
  richiedere: 'richiesto', rispondere: 'risposto', nascondere: 'nascosto', prendere: 'preso',
  comprendere: 'compreso', accendere: 'acceso', scendere: 'sceso', spendere: 'speso',
  appendere: 'appeso', mettere: 'messo', permettere: 'permesso', promettere: 'promesso',
  compromettere: 'compromesso', dimettere: 'dimesso', trasmettere: 'trasmesso',
  rompere: 'rotto', perdere: 'perso', vivere: 'vissuto', crescere: 'cresciuto',
  conoscere: 'conosciuto', muovere: 'mosso', promuovere: 'promosso', dirigere: 'diretto',
  dipingere: 'dipinto', spingere: 'spinto', stringere: 'stretto', raggiungere: 'raggiunto',
  piangere: 'pianto', friggere: 'fritto', proteggere: 'protetto', correggere: 'corretto',
  risolvere: 'risolto', discutere: 'discusso', persuadere: 'persuaso', fondere: 'fuso',
  distinguere: 'distinto', assumere: 'assunto', riassumere: 'riassunto', esprimere: 'espresso',
  cuocere: 'cotto',
};

function conjugateItalianCore(base) {
  if (IT_IRREG[base]) {
    const e = IT_IRREG[base];
    const imp = e.imp || [`${e.impStem}vo`, `${e.impStem}vi`, `${e.impStem}va`, `${e.impStem}vamo`, `${e.impStem}vate`, `${e.impStem}vano`];
    const fut = [`${e.fut}ò`, `${e.fut}ai`, `${e.fut}à`, `${e.fut}emo`, `${e.fut}ete`, `${e.fut}anno`];
    return { pres: e.pres, imp, fut, part: e.part };
  }

  // -urre (tradurre, produrre, ridurre, dedurre)
  if (base.endsWith('urre')) {
    const s = base.slice(0, -4);
    return {
      pres: [`${s}uco`, `${s}uci`, `${s}uce`, `${s}uciamo`, `${s}ucete`, `${s}ucono`],
      imp: [`${s}ucevo`, `${s}ucevi`, `${s}uceva`, `${s}ucevamo`, `${s}ucevate`, `${s}ucevano`],
      fut: [`${s}urrò`, `${s}urrai`, `${s}urrà`, `${s}urremo`, `${s}urrete`, `${s}urranno`],
      part: `${s}otto`,
    };
  }

  // -porre (comporre, proporre, supporre, giustapporre)
  if (base.endsWith('porre')) {
    const s = base.slice(0, -5);
    return {
      pres: [`${s}pongo`, `${s}poni`, `${s}pone`, `${s}poniamo`, `${s}ponete`, `${s}pongono`],
      imp: [`${s}ponevo`, `${s}ponevi`, `${s}poneva`, `${s}ponevamo`, `${s}ponevate`, `${s}ponevano`],
      fut: [`${s}porrò`, `${s}porrai`, `${s}porrà`, `${s}porremo`, `${s}porrete`, `${s}porranno`],
      part: `${s}posto`,
    };
  }

  // -trarre (astrarre, distrarre)
  if (base.endsWith('trarre')) {
    const s = base.slice(0, -6);
    return {
      pres: [`${s}traggo`, `${s}trai`, `${s}trae`, `${s}traiamo`, `${s}traete`, `${s}traggono`],
      imp: [`${s}traevo`, `${s}traevi`, `${s}traeva`, `${s}traevamo`, `${s}traevate`, `${s}traevano`],
      fut: [`${s}trarrò`, `${s}trarrai`, `${s}trarrà`, `${s}trarremo`, `${s}trarrete`, `${s}trarranno`],
      part: `${s}tratto`,
    };
  }

  const ending = base.slice(-3);
  const stem = base.slice(0, -3);
  const v = ending[0]; // 'a' | 'e' | 'i'
  const imp = [`${stem}${v}vo`, `${stem}${v}vi`, `${stem}${v}va`, `${stem}${v}vamo`, `${stem}${v}vate`, `${stem}${v}vano`];

  if (ending === 'are') {
    const needsH = base.endsWith('care') || base.endsWith('gare');
    const dropI = /(ciare|giare|sciare)$/.test(base);
    const sI = needsH ? `${stem}h` : dropI ? stem.slice(0, -1) : stem;
    const futStem = `${sI}er`;
    return {
      pres: [`${stem}o`, `${sI}i`, `${stem}a`, `${sI}iamo`, `${stem}ate`, `${stem}ano`],
      imp,
      fut: [`${futStem}ò`, `${futStem}ai`, `${futStem}à`, `${futStem}emo`, `${futStem}ete`, `${futStem}anno`],
      part: `${stem}ato`,
    };
  }

  if (ending === 'ire') {
    const isc = IT_ISC.has(base);
    return {
      pres: isc
        ? [`${stem}isco`, `${stem}isci`, `${stem}isce`, `${stem}iamo`, `${stem}ite`, `${stem}iscono`]
        : [`${stem}o`, `${stem}i`, `${stem}e`, `${stem}iamo`, `${stem}ite`, `${stem}ono`],
      imp,
      fut: [`${stem}irò`, `${stem}irai`, `${stem}irà`, `${stem}iremo`, `${stem}irete`, `${stem}iranno`],
      part: IT_IRREG_PART[base] || `${stem}ito`,
    };
  }

  // -ere
  return {
    pres: [`${stem}o`, `${stem}i`, `${stem}e`, `${stem}iamo`, `${stem}ete`, `${stem}ono`],
    imp,
    fut: [`${stem}erò`, `${stem}erai`, `${stem}erà`, `${stem}eremo`, `${stem}erete`, `${stem}eranno`],
    part: IT_IRREG_PART[base] || `${stem}uto`,
  };
}

function conjugateItalian(raw) {
  let clean = stripNotes(raw);
  let negPrefix = '';
  if (/^non\s+/i.test(clean)) {
    negPrefix = 'non ';
    clean = clean.replace(/^non\s+/i, '').trim();
  }

  const parts = clean.split(' ');
  let first = parts[0].toLowerCase();
  const tail = parts.slice(1).join(' ');
  const suf = tail ? ` ${tail}` : '';

  if (first === 'aver') first = 'avere';
  else if (first === 'voler') first = 'volere';
  else if (first === 'lasciar') first = 'lasciare';
  else if (first === 'far') first = 'fare';

  let reflexive = false;
  if (first.endsWith('si')) {
    reflexive = true;
    first = `${first.slice(0, -2)}e`;
  }

  const c = conjugateItalianCore(first);
  const useEssere = reflexive || (!tail && IT_ESSERE_VERBS.has(first));
  const pronouns = ['io', 'tu', 'lui / lei', 'noi', 'voi', 'loro'];
  const refl = ['mi ', 'ti ', 'si ', 'ci ', 'vi ', 'si '];
  const avere = ['ho', 'hai', 'ha', 'abbiamo', 'avete', 'hanno'];
  const essere = ['sono', 'sei', 'è', 'siamo', 'siete', 'sono'];

  const mapRows = (arr) =>
    pronouns.map((p, i) => ({
      pronoun: p,
      form: `${negPrefix}${reflexive ? refl[i] : ''}${arr[i]}${suf}`,
    }));

  const ppRows = pronouns.map((p, i) => {
    const aux = useEssere ? essere[i] : avere[i];
    const partForm =
      useEssere && c.part.endsWith('o')
        ? i >= 3
          ? `${c.part.slice(0, -1)}i/e`
          : `${c.part.slice(0, -1)}o/a`
        : c.part;
    return { pronoun: p, form: `${negPrefix}${reflexive ? refl[i] : ''}${aux} ${partForm}${suf}` };
  });

  return {
    infinitive: stripNotes(raw),
    principalParts: `${first} · ${useEssere ? 'essere' : 'avere'} ${c.part}`,
    tenses: [
      { id: 'present', labelKey: 'present', fallback: 'Presente', rows: mapRows(c.pres) },
      { id: 'past', labelKey: 'past', fallback: 'Passato prossimo', rows: ppRows },
      { id: 'imperfect', labelKey: 'imperfect', fallback: 'Imperfetto', rows: mapRows(c.imp) },
      { id: 'future', labelKey: 'future', fallback: 'Futuro semplice', rows: mapRows(c.fut) },
    ],
  };
}

/* ============================================================================
 * 6. PORTUGUESE (pt)
 * ========================================================================== */
const PT_IRREG = {
  ser: { pres: ['sou', 'és', 'é', 'somos', 'são'], pret: ['fui', 'foste', 'foi', 'fomos', 'foram'], imp: ['era', 'eras', 'era', 'éramos', 'eram'], fut: 'ser', part: 'sido' },
  estar: { pres: ['estou', 'estás', 'está', 'estamos', 'estão'], pret: ['estive', 'estiveste', 'esteve', 'estivemos', 'estiveram'], imp: ['estava', 'estavas', 'estava', 'estávamos', 'estavam'], fut: 'estar', part: 'estado' },
  ter: { pres: ['tenho', 'tens', 'tem', 'temos', 'têm'], pret: ['tive', 'tiveste', 'teve', 'tivemos', 'tiveram'], imp: ['tinha', 'tinhas', 'tinha', 'tínhamos', 'tinham'], fut: 'ter', part: 'tido' },
  conter: { pres: ['contenho', 'conténs', 'contém', 'contemos', 'contêm'], pret: ['contive', 'contiveste', 'conteve', 'contivemos', 'contiveram'], imp: ['continha', 'continhas', 'continha', 'contínhamos', 'continham'], fut: 'conter', part: 'contido' },
  manter: { pres: ['mantenho', 'manténs', 'mantém', 'mantemos', 'mantêm'], pret: ['mantive', 'mantiveste', 'manteve', 'mantivemos', 'mantiveram'], imp: ['mantinha', 'mantinhas', 'mantinha', 'mantínhamos', 'mantinham'], fut: 'manter', part: 'mantido' },
  ir: { pres: ['vou', 'vais', 'vai', 'vamos', 'vão'], pret: ['fui', 'foste', 'foi', 'fomos', 'foram'], imp: ['ia', 'ias', 'ia', 'íamos', 'iam'], fut: 'ir', part: 'ido' },
  vir: { pres: ['venho', 'vens', 'vem', 'vimos', 'vêm'], pret: ['vim', 'vieste', 'veio', 'viemos', 'vieram'], imp: ['vinha', 'vinhas', 'vinha', 'vínhamos', 'vinham'], fut: 'vir', part: 'vindo' },
  fazer: { pres: ['faço', 'fazes', 'faz', 'fazemos', 'fazem'], pret: ['fiz', 'fizeste', 'fez', 'fizemos', 'fizeram'], fut: 'far', part: 'feito' },
  dizer: { pres: ['digo', 'dizes', 'diz', 'dizemos', 'dizem'], pret: ['disse', 'disseste', 'disse', 'dissemos', 'disseram'], fut: 'dir', part: 'dito' },
  contradizer: { pres: ['contradigo', 'contradizes', 'contradiz', 'contradizemos', 'contradizem'], pret: ['contradisse', 'contradisseste', 'contradisse', 'contradissemos', 'contradisseram'], fut: 'contradir', part: 'contradito' },
  trazer: { pres: ['trago', 'trazes', 'traz', 'trazemos', 'trazem'], pret: ['trouxe', 'trouxeste', 'trouxe', 'trouxemos', 'trouxeram'], fut: 'trar', part: 'trazido' },
  poder: { pres: ['posso', 'podes', 'pode', 'podemos', 'podem'], pret: ['pude', 'pudeste', 'pôde', 'pudemos', 'puderam'], fut: 'poder', part: 'podido' },
  querer: { pres: ['quero', 'queres', 'quer', 'queremos', 'querem'], pret: ['quis', 'quiseste', 'quis', 'quisemos', 'quiseram'], fut: 'querer', part: 'querido' },
  saber: { pres: ['sei', 'sabes', 'sabe', 'sabemos', 'sabem'], pret: ['soube', 'soubeste', 'soube', 'soubemos', 'souberam'], fut: 'saber', part: 'sabido' },
  dar: { pres: ['dou', 'dás', 'dá', 'damos', 'dão'], pret: ['dei', 'deste', 'deu', 'demos', 'deram'], fut: 'dar', part: 'dado' },
  ver: { pres: ['vejo', 'vês', 'vê', 'vemos', 'veem'], pret: ['vi', 'viste', 'viu', 'vimos', 'viram'], fut: 'ver', part: 'visto' },
  prever: { pres: ['prevejo', 'prevês', 'prevê', 'prevemos', 'preveem'], pret: ['previ', 'previste', 'previu', 'previmos', 'previram'], fut: 'prever', part: 'previsto' },
  ler: { pres: ['leio', 'lês', 'lê', 'lemos', 'leem'], pret: ['li', 'leste', 'leu', 'lemos', 'leram'], fut: 'ler', part: 'lido' },
  pôr: { pres: ['ponho', 'pões', 'põe', 'pomos', 'põem'], pret: ['pus', 'puseste', 'pôs', 'pusemos', 'puseram'], imp: ['punha', 'punhas', 'punha', 'púnhamos', 'punham'], fut: 'por', part: 'posto' },
  compor: { pres: ['componho', 'compões', 'compõe', 'compomos', 'compõem'], pret: ['compus', 'compuseste', 'compôs', 'compusemos', 'compuseram'], imp: ['compunha', 'compunhas', 'compunha', 'compúnhamos', 'compunham'], fut: 'compor', part: 'composto' },
  justapor: { pres: ['justaponho', 'justapões', 'justapõe', 'justapomos', 'justapõem'], pret: ['justapus', 'justapuseste', 'justapôs', 'justapusemos', 'justapuseram'], imp: ['justapunha', 'justapunhas', 'justapunha', 'justapúnhamos', 'justapunham'], fut: 'justapor', part: 'justaposto' },
  sair: { pres: ['saio', 'sais', 'sai', 'saímos', 'saem'], pret: ['saí', 'saíste', 'saiu', 'saímos', 'saíram'], fut: 'sair', part: 'saído' },
  cair: { pres: ['caio', 'cais', 'cai', 'caímos', 'caem'], pret: ['caí', 'caíste', 'caiu', 'caímos', 'caíram'], fut: 'cair', part: 'caído' },
  rir: { pres: ['rio', 'ris', 'ri', 'rimos', 'riem'], pret: ['ri', 'riste', 'riu', 'rimos', 'riram'], fut: 'rir', part: 'rido' },
  sorrir: { pres: ['sorrio', 'sorris', 'sorri', 'sorrimos', 'sorriem'], pret: ['sorri', 'sorriste', 'sorriu', 'sorrimos', 'sorriram'], fut: 'sorrir', part: 'sorrido' },
  ouvir: { pres: ['ouço', 'ouves', 'ouve', 'ouvimos', 'ouvem'], fut: 'ouvir', part: 'ouvido' },
  pedir: { pres: ['peço', 'pedes', 'pede', 'pedimos', 'pedem'], fut: 'pedir', part: 'pedido' },
  medir: { pres: ['meço', 'medes', 'mede', 'medimos', 'medem'], fut: 'medir', part: 'medido' },
  perder: { pres: ['perco', 'perdes', 'perde', 'perdemos', 'perdem'], fut: 'perder', part: 'perdido' },
};

const PT_IRREG_PART = {
  abrir: 'aberto', descobrir: 'descoberto', cobrir: 'coberto', escrever: 'escrito', descrever: 'descrito',
};

function conjugatePortugueseCore(base) {
  const ending = base.endsWith('ôr') ? 'or' : base.slice(-2);
  const stem = base.slice(0, -2);
  const irr = PT_IRREG[base];

  const stdImp =
    ending === 'ar'
      ? [`${stem}ava`, `${stem}avas`, `${stem}ava`, `${stem}ávamos`, `${stem}avam`]
      : [`${stem}ia`, `${stem}ias`, `${stem}ia`, `${stem}íamos`, `${stem}iam`];

  const futStem = irr?.fut || base;
  const fut = [`${futStem}ei`, `${futStem}ás`, `${futStem}á`, `${futStem}emos`, `${futStem}ão`];

  if (irr) {
    const pret = irr.pret
      ? irr.pret
      : ending === 'ar'
      ? [`${stem}ei`, `${stem}aste`, `${stem}ou`, `${stem}amos`, `${stem}aram`]
      : [`${stem}i`, `${stem}este`, `${stem}eu`, `${stem}emos`, `${stem}eram`];
    return { pres: irr.pres, pret, imp: irr.imp || stdImp, fut, part: irr.part };
  }

  // -air (abstrair, distrair)
  if (base.endsWith('air')) {
    const s = base.slice(0, -3);
    return {
      pres: [`${s}aio`, `${s}ais`, `${s}ai`, `${s}aímos`, `${s}aem`],
      pret: [`${s}aí`, `${s}aíste`, `${s}aiu`, `${s}aímos`, `${s}aíram`],
      imp: [`${s}aía`, `${s}aías`, `${s}aía`, `${s}aíamos`, `${s}aíam`],
      fut,
      part: `${s}aído`,
    };
  }

  if (ending === 'ar') {
    let pretEu = `${stem}ei`;
    if (base.endsWith('car')) pretEu = `${stem.slice(0, -1)}quei`;
    else if (base.endsWith('gar')) pretEu = `${stem.slice(0, -1)}guei`;
    else if (base.endsWith('çar')) pretEu = `${stem.slice(0, -1)}cei`;

    const isEar = base.endsWith('ear');
    const isMario = base === 'mediar' || base === 'ansiar';
    const boot = isEar ? `${stem}i` : isMario ? `${stem.slice(0, -1)}ei` : stem;

    return {
      pres: [`${boot}o`, `${boot}as`, `${boot}a`, `${stem}amos`, `${boot}am`],
      pret: [pretEu, `${stem}aste`, `${stem}ou`, `${stem}amos`, `${stem}aram`],
      imp: stdImp,
      fut,
      part: `${stem}ado`,
    };
  }

  let eu = `${stem}o`;
  if (base.endsWith('cer')) eu = `${stem.slice(0, -1)}ço`;
  else if (base.endsWith('ger') || base.endsWith('gir')) eu = `${stem.slice(0, -1)}jo`;
  else if (base.endsWith('guir')) eu = `${stem.slice(0, -2)}go`;
  else if (base === 'dormir') eu = 'durmo';
  else if (/(servir|vestir|despir|seguir|conseguir|sentir|mentir|preferir|sugerir|repetir|refletir|transferir)$/.test(base)) {
    eu = `${stem.replace(/e(?=[^e]*$)/, 'i')}o`;
  } else if (/(subir|consumir)$/.test(base)) {
    const oStem = stem.replace(/u(?=[^u]*$)/, 'o');
    return {
      pres: [`${stem}o`, `${oStem}es`, `${oStem}e`, `${stem}imos`, `${oStem}em`],
      pret: [`${stem}i`, `${stem}iste`, `${stem}iu`, `${stem}imos`, `${stem}iram`],
      imp: stdImp,
      fut,
      part: `${stem}ido`,
    };
  }

  if (ending === 'er') {
    return {
      pres: [eu, `${stem}es`, `${stem}e`, `${stem}emos`, `${stem}em`],
      pret: [`${stem}i`, `${stem}este`, `${stem}eu`, `${stem}emos`, `${stem}eram`],
      imp: stdImp,
      fut,
      part: PT_IRREG_PART[base] || `${stem}ido`,
    };
  }

  // -ir
  const isUir = base.endsWith('uir') && !base.endsWith('guir');
  return {
    pres: isUir
      ? [`${stem}o`, base === 'construir' ? 'constróis' : `${stem}is`, base === 'construir' ? 'constrói' : `${stem}i`, `${stem}ímos`, `${stem}em`]
      : [eu, `${stem}es`, `${stem}e`, `${stem}imos`, `${stem}em`],
    pret: isUir
      ? [`${stem}í`, `${stem}íste`, `${stem}iu`, `${stem}ímos`, `${stem}íram`]
      : [`${stem}i`, `${stem}iste`, `${stem}iu`, `${stem}imos`, `${stem}iram`],
    imp: stdImp,
    fut,
    part: PT_IRREG_PART[base] || (isUir ? `${stem}ído` : `${stem}ido`),
  };
}

function conjugatePortuguese(raw) {
  let clean = stripNotes(raw);
  let reflexive = false;
  if (/^se\s+/i.test(clean)) {
    reflexive = true;
    clean = clean.replace(/^se\s+/i, '').trim();
  }
  const parts = clean.split(' ');
  let first = parts[0].toLowerCase();
  const tail = parts.slice(1).join(' ');
  const suf = tail ? ` ${tail}` : '';

  if (first.endsWith('-se')) {
    reflexive = true;
    first = first.slice(0, -3);
  }

  const c = conjugatePortugueseCore(first);
  const pronouns = ['eu', 'tu', 'ele / ela / você', 'nós', 'eles / elas / vocês'];
  const refl = ['me ', 'te ', 'se ', 'nos ', 'se '];
  const mapRows = (arr) =>
    pronouns.map((p, i) => ({
      pronoun: p,
      form: `${reflexive ? refl[i] : ''}${arr[i]}${suf}`,
    }));

  return {
    infinitive: stripNotes(raw),
    principalParts: `${first}${reflexive ? '-se' : ''} · ter ${c.part}`,
    tenses: [
      { id: 'present', labelKey: 'present', fallback: 'Presente', rows: mapRows(c.pres) },
      { id: 'past', labelKey: 'past', fallback: 'Pretérito perfeito', rows: mapRows(c.pret) },
      { id: 'imperfect', labelKey: 'imperfect', fallback: 'Pretérito imperfeito', rows: mapRows(c.imp) },
      { id: 'future', labelKey: 'future', fallback: 'Futuro', rows: mapRows(c.fut) },
    ],
  };
}

/* ============================================================================
 * JAPANESE VERB CONJUGATION (Godan, Ichidan, Irregular する / 来る / 行く)
 * ========================================================================== */
const JA_GODAN_RU = new Set([
  '帰る', 'かえる', '走る', 'はしる', '入る', 'はいる', '切る', 'きる', '知る', 'しる',
  '要る', 'いる', '減る', 'へる', '蹴る', 'ける', '滑る', 'すべる', '握る', 'にぎる',
  '練る', 'ねる', '参る', 'まいる', '混ぜる', '焦る', 'あせる', '限る', 'かぎる',
  '喋る', 'しゃべる', '散る', 'ちる', '照る', 'てる', '誇る', 'ほこる', '守る', 'まもる',
]);

const JA_ICHIDAN_ENDINGS = /[えけせてねへめれげぜでべぺいきしちにひみりぎじぢびぴ]る$/;

const JA_GODAN_TABLE = {
  う: { i: 'い', a: 'わ', e: 'え', o: 'お', te: 'って', ta: 'った' },
  く: { i: 'き', a: 'か', e: 'け', o: 'こ', te: 'いて', ta: 'いた' },
  ぐ: { i: 'ぎ', a: 'が', e: 'げ', o: 'ご', te: 'いで', ta: 'いだ' },
  す: { i: 'し', a: 'さ', e: 'せ', o: 'そ', te: 'して', ta: 'した' },
  つ: { i: 'ち', a: 'た', e: 'て', o: 'と', te: 'って', ta: 'った' },
  ぬ: { i: 'に', a: 'な', e: 'ね', o: 'の', te: 'んで', ta: 'んだ' },
  ぶ: { i: 'び', a: 'ば', e: 'べ', o: 'ぼ', te: 'んで', ta: 'んだ' },
  む: { i: 'み', a: 'ま', e: 'め', o: 'も', te: 'んで', ta: 'んだ' },
  る: { i: 'り', a: 'ら', e: 'れ', o: 'ろ', te: 'って', ta: 'った' },
};

function conjugateJapanese(raw) {
  const dict = stripNotes(raw).split(/[/・,、]/)[0].trim();
  if (!dict) return null;

  let polite, neg, politeNeg, past, politePast, pastNeg, politePastNeg, te, potential, politePot, volitional, politeVol;

  if (dict === 'する' || dict.endsWith('する')) {
    const stem = dict.slice(0, -2);
    polite = `${stem}します`;
    neg = `${stem}しない`;
    politeNeg = `${stem}しません`;
    past = `${stem}した`;
    politePast = `${stem}しました`;
    pastNeg = `${stem}しなかった`;
    politePastNeg = `${stem}しませんでした`;
    te = `${stem}して`;
    potential = `${stem}できる`;
    politePot = `${stem}できます`;
    volitional = `${stem}しよう`;
    politeVol = `${stem}しましょう`;
  } else if (
    dict === '来る' ||
    dict === 'くる' ||
    dict.endsWith('来る') ||
    dict.endsWith('てくる') ||
    dict.endsWith('でくる')
  ) {
    const isKanjiKuru = dict.endsWith('来る');
    const prefix = isKanjiKuru || dict.endsWith('くる') ? dict.slice(0, -2) : '';
    const k = isKanjiKuru ? '来' : 'く';
    polite = `${prefix}${k === '来' ? '来ます' : 'きます'}`;
    neg = `${prefix}${k === '来' ? '来ない' : 'こない'}`;
    politeNeg = `${prefix}${k === '来' ? '来ません' : 'きません'}`;
    past = `${prefix}${k === '来' ? '来た' : 'きた'}`;
    politePast = `${prefix}${k === '来' ? '来ました' : 'きました'}`;
    pastNeg = `${prefix}${k === '来' ? '来なかった' : 'こなかった'}`;
    politePastNeg = `${prefix}${k === '来' ? '来ませんでした' : 'きませんでした'}`;
    te = `${prefix}${k === '来' ? '来て' : 'きて'}`;
    potential = `${prefix}${k === '来' ? '来られる' : 'こられる'}`;
    politePot = `${prefix}${k === '来' ? '来られます' : 'こられます'}`;
    volitional = `${prefix}${k === '来' ? '来よう' : 'こよう'}`;
    politeVol = `${prefix}${k === '来' ? '来ましょう' : 'きましょう'}`;
  } else {
    const last = dict.slice(-1);
    const stem = dict.slice(0, -1);
    const isIku = dict === '行く' || dict === 'いく' || dict.endsWith('行く');
    const isAru = dict === 'ある' || dict === '有る';
    const isIchidan =
      last === 'る' &&
      !JA_GODAN_RU.has(dict) &&
      (JA_ICHIDAN_ENDINGS.test(dict) || dict === '見る' || dict === '寝る' || dict === '出る' || dict === '着る' || dict === '居る' || dict === '似る' || dict === '煮る');

    if (isIchidan) {
      polite = `${stem}ます`;
      neg = `${stem}ない`;
      politeNeg = `${stem}ません`;
      past = `${stem}た`;
      politePast = `${stem}ました`;
      pastNeg = `${stem}なかった`;
      politePastNeg = `${stem}ませんでした`;
      te = `${stem}て`;
      potential = `${stem}られる`;
      politePot = `${stem}られます`;
      volitional = `${stem}よう`;
      politeVol = `${stem}ましょう`;
    } else if (JA_GODAN_TABLE[last]) {
      const g = JA_GODAN_TABLE[last];
      polite = `${stem}${g.i}ます`;
      neg = isAru ? 'ない' : `${stem}${g.a}ない`;
      politeNeg = `${stem}${g.i}ません`;
      past = isIku ? `${stem}った` : `${stem}${g.ta}`;
      politePast = `${stem}${g.i}ました`;
      pastNeg = isAru ? 'なかった' : `${stem}${g.a}なかった`;
      politePastNeg = `${stem}${g.i}ませんでした`;
      te = isIku ? `${stem}って` : `${stem}${g.te}`;
      potential = `${stem}${g.e}る`;
      politePot = `${stem}${g.e}ます`;
      volitional = `${stem}${g.o}う`;
      politeVol = `${stem}${g.i}ましょう`;
    } else {
      return null;
    }
  }

  return {
    infinitive: dict,
    principalParts: `${dict} · ${polite} · ${te}`,
    tenses: [
      {
        id: 'present',
        labelKey: 'present',
        fallback: 'Non-past',
        rows: [
          { pronoun: 'Plain', form: dict },
          { pronoun: 'Polite', form: polite },
          { pronoun: 'Plain Neg.', form: neg },
          { pronoun: 'Polite Neg.', form: politeNeg },
        ],
      },
      {
        id: 'past',
        labelKey: 'past',
        fallback: 'Past',
        rows: [
          { pronoun: 'Plain Past', form: past },
          { pronoun: 'Polite Past', form: politePast },
          { pronoun: 'Past Neg.', form: pastNeg },
          { pronoun: 'Polite Past Neg.', form: politePastNeg },
        ],
      },
      {
        id: 'imperfect',
        labelKey: 'imperfect',
        fallback: 'Te / Ongoing',
        rows: [
          { pronoun: 'Te-form', form: te },
          { pronoun: 'Ongoing', form: `${te}いる` },
          { pronoun: 'Polite Ongoing', form: `${te}います` },
          { pronoun: 'Please…', form: `${te}ください` },
        ],
      },
      {
        id: 'future',
        labelKey: 'future',
        fallback: 'Potential / Let’s',
        rows: [
          { pronoun: 'Can (Plain)', form: potential },
          { pronoun: 'Can (Polite)', form: politePot },
          { pronoun: 'Let’s (Plain)', form: volitional },
          { pronoun: 'Let’s (Polite)', form: politeVol },
        ],
      },
    ],
  };
}

/* ============================================================================
 * PUBLIC API
 * ========================================================================== */
export function getVerbConjugation(verbText, languageCode = 'de') {
  if (!verbText) return null;
  switch (languageCode) {
    case 'en':
      return conjugateEnglish(verbText);
    case 'de':
      return conjugateGerman(verbText);
    case 'fr':
      return conjugateFrench(verbText);
    case 'es':
      return conjugateSpanish(verbText);
    case 'it':
      return conjugateItalian(verbText);
    case 'pt':
      return conjugatePortuguese(verbText);
    case 'ja':
      return conjugateJapanese(verbText);
    default:
      return conjugateEnglish(verbText);
  }
}
