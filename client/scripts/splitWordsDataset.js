#!/usr/bin/env node
/**
 * Splits client/src/data/words.json into:
 *   - client/src/data/split/core.json      (compact metadata for all words; ~25 kB gzipped)
 *   - client/src/data/split/lang-<code>.json (one chunk per language; ~90-110 kB gzipped each)
 *
 * Run automatically via npm prestart / prebuild so words.json remains the single source of truth.
 */
const fs = require('fs');
const path = require('path');

const LANGUAGES = ['en', 'de', 'fr', 'es', 'it', 'pt', 'ja'];
const SRC_PATH = path.resolve(__dirname, '../src/data/words.json');
const OUT_DIR = path.resolve(__dirname, '../src/data/split');

const rawWords = JSON.parse(fs.readFileSync(SRC_PATH, 'utf8'));
fs.mkdirSync(OUT_DIR, { recursive: true });

const core = [];
const byLang = Object.fromEntries(LANGUAGES.map((code) => [code, {}]));

for (const w of rawWords) {
  const entry = {
    id: w.word_id,
    l: w.level,
    p: w.part_of_speech,
    f: w.frequency_score ?? 50,
  };
  if (w.themes?.length) entry.th = w.themes;
  if (w.cluster) entry.c = w.cluster;
  if (w.related_ids?.length) entry.rel = w.related_ids;
  core.push(entry);

  for (const tr of w.words_translations || []) {
    const bucket = byLang[tr.language_code];
    if (!bucket || !tr.translation) continue;
    const item = { t: tr.translation };
    if (tr.reading) item.rd = tr.reading;
    if (tr.romaji) item.rm = tr.romaji;
    if (tr.literal_translation) item.lit = tr.literal_translation;
    if (tr.example) item.ex = tr.example;
    if (tr.gender) item.g = tr.gender;
    if (tr.translation_rank && tr.translation_rank !== 1) item.r = tr.translation_rank;
    bucket[w.word_id] = item;
  }
}

fs.writeFileSync(path.join(OUT_DIR, 'core.json'), JSON.stringify(core));
for (const code of LANGUAGES) {
  fs.writeFileSync(path.join(OUT_DIR, `lang-${code}.json`), JSON.stringify(byLang[code]));
}

console.log(
  `Split ${rawWords.length} words -> core.json + ${LANGUAGES.length} language chunks in src/data/split/`
);
