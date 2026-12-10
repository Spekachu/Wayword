# Wayword

**Live App:** [https://spekachu.github.io/Wayword/](https://spekachu.github.io/Wayword/)

**Wayword** *(formerly **Word Wanderer**)* is an interactive spatial vocabulary atlas and memory palace for exploring words, literal compound breakdowns, and semantic neighborhoods across **7 languages** (**English, German, French, Spanish, Italian, Portuguese, and Japanese**).

Instead of drilling flat flashcard tables, learners wander visually along a swaying **Archipelago Path** of cozy semantic mini-islands, personalize words with pastel highlights, emoji or hand-drawn SVG doodle stickers, and 1-line memory hooks, listen to studio Neural TTS audio, and retain vocabulary with built-in spaced repetition — with **zero account wall**, **offline PWA support**, and **\$0 static hosting**.

---

## Key Features

- **2,760 Curated Words & Expressions (19,320 Translations & Examples):** Spanning **CEFR A1–C2** across **Verbs, Nouns, Adjectives, Phrases, and Connectors** in all 7 languages, including **kana readings, Hepburn romaji, and literal kanji breakdowns** for Japanese.
- **21 Situational Themes in 4 Categories:** Browse by grammatical level (`A1–C2 × POS`), by 21 everyday themes (*Everyday Life*, *People & Work*, *Nature & Outdoors*, *Places & Leisure* — including **🌈 Colors**) with CEFR tier filters, or in your personal **⭐ Saved / Due / Mastered** constellation.
- **Archipelago Path & Compact Summary View:**
  - **Archipelago Path:** 1–10-word semantic mini-islands chained by cluster & theme, with a hiking Trailhead signpost, animated Continue flag, and 3-column cartographic margin illustrations built from your chosen emojis and doodles.
  - **Compact View:** 1-tap bird's-eye summary layout packing the list around the centered signpost for reviewing or screenshotting progress.
- **Personal Memory Palace:** Pastel highlighter swipes, **dual visual stickers** (emoji keyboard, built-in picker, or **multi-color hand-drawn SVG doodles**), **1-line Memory Hooks**, noun gender tints, carried-over vs. explored visual state across languages, and a **Quick Verb Conjugation** modal (including Japanese godan/ichidan/irregular verbs).
- **Sentence Stream (`🌊 Stream`):** Interactive multi-row drifting river for building real sentences across **12 CEFR blueprints (`A1–B2+`)** in all 7 languages — powered by a live rule-based grammar engine (auto-conjugation, German V2 / *Satzklammer* / separable-verb prefix splitting / Accusative & Dative cases, Romance feminine adjective agreement, and Japanese SOV particles & `na`-adjectives) with your personal mnemonics floating by.
- **Studio Neural TTS Audio (38,640 Clips):** Pre-generated Microsoft Neural TTS MP3s for every word and example sentence across all 7 languages hosted on [Wayword-Audio](https://github.com/Spekachu/Wayword-Audio), with `0.72×` slow playback, iPhone Silent-Mode bypass, offline Service Worker caching, and automatic Web Speech fallback.
- **Unified 3-Mode Practice & True Spaced Repetition:**
  - **Choice · Flip · Type Meaning** — automatically selects the best challenge per word based on SRS reps (with 1-tap switching anytime and forgiving article, accent, and kana/romaji grading).
  - **Review Due (`1d → 3d → 7d → 14d → 30d → 60d`)** — auto-launches active recall with post-recall **Again / Good / Easy** rating; early quizzing never inflates future review intervals.
- **7-Language Polyglot Drawer & Instant Search:** Search across target words, native meanings, kana/romaji readings, and literal breakdowns, and compare any word across all 7 languages with audio.
- **Offline PWA, Fast Split Bundles & Data Portability:** Build-time dataset splitting (`core.json` + 7 lazy per-language chunks, `main.js` ~231 kB gzip), no-account **QR/URL cross-device sync**, JSON backup/restore, and **Anki/Quizlet Flashcards CSV** export.

---

## Local Development

```bash
cd client
npm install
npm start
```

*(Running `npm start` or `npm run build` automatically splits `client/src/data/words.json` into `core.json` and 7 lazy per-language chunks via `client/scripts/splitWordsDataset.js`.)*

### Production Build & GitHub Pages Deployment

```bash
cd client
npm run build
npm run deploy
```

See [masterplan.md](./masterplan.md) for the full architecture, roadmap, and workflow for adding new themes, words, and Neural TTS audio clips.
