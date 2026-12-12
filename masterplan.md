# Wayword — Project Masterplan

*(Formerly **Word Wanderer** — rebranded to **Wayword** with automatic `wordWanderer_*` → `wayword_*` `localStorage` migration and GitHub URL redirects.)*

## Goals
1. Create an interactive, joyful language learning tool focused on spatial vocabulary acquisition and active sentence building
2. Provide a visual representation of words, semantic neighborhoods, and cross-language connections
3. Allow users to personalize their learning experience (highlights, emoji & SVG doodle stickers, 1-line memory hooks, saved constellations, spaced repetition)
4. Support multiple languages, proficiency levels (CEFR A1–C2), and real-world situational themes
5. Encourage regular, low-friction engagement and long-term retention—with zero account wall and zero data lock-in

## Core Concepts
1. **Word Map**: Unified **Archipelago Path** of 1–10-word mini-islands flowing straight down from the Trailhead before gently swaying left and right, linked by faint constellation threads within and between nearby islands
2. **Sentence Stream (`/stream`)**: Interactive multi-row drifting river for building grammatically accurate sentences across 12 CEFR blueprints (`A1–B2+`) with live verb conjugation, case/gender inflection, and smooth collapse-to-single-row stepping stones
3. **Interactive Words**: Clickable/tappable pills with bouncy map pins, noun gender tints, dual visual stickers (emojis or hand-drawn multi-color SVG doodles), highlights, 1-line memory hooks, and instant audio
4. **Spaced Repetition**: Built-in review scheduling (`1d → 3d → 7d → 14d → 30d → 60d`) that gently pulses due words on the map
5. **Multi-language Support**: Instant switching across 7 languages (English, German, French, Spanish, Italian, Portuguese, Japanese) with 7-language polyglot comparison, kana readings, and Hepburn romaji
6. **Browsing Modes**: Filter by **CEFR Levels (A1–C2 × 5 POS incl. Connectors)**, **21 Situational Themes**, or **Saved / Due Words**

## Tech Specs
1. **Frontend (Production — 100% Static, \$0 Hosting)**:
   - React 18 + React Router (`HashRouter`)
   - Context API (`AppContext`, `AuthContext`, `WordMapContext`, `NotificationContext`)
   - Tailwind CSS v3 for styling
   - `i18next` for 7-language UI internationalization (`en`, `de`, `fr`, `es`, `it`, `pt`, `ja`)
   - `@use-gesture/react` for 120Hz direct-DOM pan, wheel zoom, trackpad gestures, and touch pinch-to-zoom
   - Studio Neural TTS MP3 audio (`utils/speech.js` + `Wayword-Audio` GitHub Pages CDN: 39,032 clips covering every word & example sentence across all 7 languages, `0.72×` slow playback, iPhone Silent-Mode Playback bypass, offline `AUDIO_CACHE` in `sw.js`, and Web Speech API fallback)
   - Client-side `localStorage` persistence (`wayword_*` keys with automatic one-time migration from legacy `wordWanderer_*` keys via `utils/storageMigration.js`) + QR/URL cross-device sync + JSON backup/restore + Flashcards CSV export
   - Static curated dataset (`client/src/data/words.json`): 2,788 words, 19,516 translations, and 19,516 contextual example sentences, automatically split at build time (`scripts/splitWordsDataset.js`) into compact `core.json` + 7 lazy per-language chunks
   - Single-source versioning (`client/src/version.js` `APP_VERSION`), imported by `About.js` and automatically synced into `client/public/sw.js` (`APP_CACHE`) on `prestart` / `prebuild` via `client/scripts/syncVersion.js`
2. **Deployment (Live)**:
   - App: GitHub Pages via `gh-pages` — https://spekachu.github.io/Wayword/
   - Audio CDN: GitHub Pages (`main` `/`) — https://spekachu.github.io/Wayword-Audio/
3. **Legacy / Optional Backend (`server/`)**:
   - Node.js + Express.js + Prisma ORM + PostgreSQL + JWT auth (retained in repo if optional cross-device cloud sync is re-enabled later)

---

## Feature Roadmap

### Implemented Features
#### Core Map & Spatial UX
- [x] Interactive Word Map with 120Hz direct-DOM pan, wheel zoom, Apple Pencil/trackpad gestures, and mobile pinch-to-zoom
- [x] **Unified Archipelago Path**: 1–10-word semantic mini-islands (domain-first + gentle CEFR progression on Theme trails; frequency + cluster chaining on CEFR lists) with soft radial nebula halos, straight-down start before gentle sway, hiking trailhead signpost, dual animated top-layer Continue flags (earliest unexplored + earliest unexplored after the last explored word, with Recenter cycling between both), 3-column staggered cartographic margin illustrations, and unified faint constellation threads
- [x] **Compact Bird's-Eye Summary View**: 1-tap toggle that packs the list into tight uniform rows around the centered trailhead signpost and smoothly zooms out to frame the whole list
- [x] **Carried-Over vs. Explored Pill State**: mnemonics carried over from another language render with a dashed highlight-tinted border and softened stickers until tapped in the current language; 3-letter minimum pill width with centered text for 1-kanji Japanese words
- [x] Directional arrow-key hopping (`←↑↓→`) across words and full keyboard shortcuts (`Space`, `Shift+Space`, `1–4`, `Enter`, `Esc`)
- [x] Bouncy map pins (`MapPin` & `HoverMapPin` via imperative `hoverPinRef`) with smooth drop-in on first hover, in-place fade-in on select, lift-out on deselect, and relaxed auto-pan after pin landing
- [x] Responsive desktop inspector (vertically centered right-side card on large monitors with ultrawide stage clamping; bottom-right on compact/iPad Mini landscape) and mobile bottom sheet (swipe down to close, `visualViewport` keyboard lift)
- [x] **Progressive Web App (PWA) & Full Offline Mode**: manifest + service worker (`wayword-app-*`, `wayword-fonts-v1`, `wayword-audio-v1`) so Wayword installs like a native app and caches played MP3s offline
- [x] **Dynamic Dataset & Route Splitting**: `core.json` + 7 lazy per-language chunks, on-demand 7-language polyglot loading, and lazy-loaded `EmojiPicker` & secondary routes (`page-stream`, `page-atlas`, `page-about`, `page-sync`)

#### Content & Discovery
- [x] **2,788 curated words & expressions** (19,516 translations) across 7 languages (`EN, DE, FR, ES, IT, PT, JA`) with kana readings & Hepburn romaji for Japanese (and crisp non-italic Japanese examples)
- [x] **CEFR Levels (`A1–C2`) × 5 Parts of Speech** (`Verbs, Nouns, Adjectives, Phrases, Connectors`) — including Connectors, personal pronouns, modal verbs, and A1 essentials (possessives, numbers, days of week, states of being)
- [x] **21 Situational Themes** across 4 categories (Everyday Life, People & Work, Nature & Outdoors, Places & Leisure — including **🌈 Colors**) with level-tier filters, domain-first sorting, and gentle CEFR trail progression
- [x] **Contextual example sentences** for every word in all 7 languages, with studio Neural TTS sentence audio
- [x] **Noun gender tints** and **Quick Verb Conjugation** modal (including German/French/Spanish/Italian/Portuguese irregular & modal verbs and Japanese godan/ichidan/irregular verbs)
- [x] **Literal compound breakdowns** & collapsible **7-language polyglot comparison** drawer
- [x] **Instant global search** across target words, native translations, kana/romaji readings, and literal meanings
- [x] **Studio Neural TTS Audio**: 39,032 pre-generated Microsoft Neural MP3s (all 7 languages, words + examples) hosted on `Wayword-Audio`, with `0.72×` slow turtle mode, iPhone Silent-Mode bypass, offline `AUDIO_CACHE`, and Web Speech fallback
- [x] Duplicate target translations automatically combined with alternate meanings

#### Sentence Building & Active Grammar
- [x] **Sentence Stream (`/stream`)**: Top-level practice studio with **12 CEFR sentence blueprints (`A1–B2+`)** across all 7 languages, multi-row alternating-direction drifting word currents that smoothly collapse to a single frozen stepping-stone row upon selection, semantic verb–noun & adjective–noun matching, per-step definite/indefinite article toggles (`the/a`, `der/ein`, `le/un`, `el/un`, `il/un`, `o/um`), live verb conjugation & case/gender inflection, exact sentence-order steps with live dependent re-inflection, German separable-verb prefix splitting, Romance feminine adjective agreement, Japanese `na`-adjective `だ`-insertion, **Inspect Word** cards for open-class words + closed-class verbs & pronouns, rotating `Saved First` + `Fresh Words` pool blending, Challenge Mode (hide hints), and a lined-paper **Session Story** journal

#### Personalization, Retention & Portability
- [x] **Personal Memory Palace**: [`HighlightPicker`](client/src/components/HighlightPicker.js), [`StickerPicker`](client/src/components/StickerPicker.js) with **dual visual stickers** (emoji keyboard, built-in picker, or **slot-aware multi-color SVG Doodles** via [`DoodlePad.js`](client/src/components/DoodlePad.js) + [`DoodleSvg.js`](client/src/components/DoodleSvg.js)), **1-line Memory Hooks** (`updateWordNote`), and **Mastered** checkmarks
- [x] **Unified 3-Mode Practice / Quiz Engine** (`PracticePanel.js`): **Choice · Flip · Type Meaning** — automatically selects the best challenge per word from SRS reps (`0` → Choice, `1` → Flip, `2+` → Type Meaning with forgiving article, parenthetical, accent, and kana/romaji grading), with 1-tap switching anytime
- [x] **True Spaced Repetition (“Review Due Stars”)**: per-language SRS ladder (`1d → 3d → 7d → 14d → 30d → 60d`), pulsing amber halos on due stars, `⏰ Review due (X)` auto-launching Practice mode, post-recall **Again / Good / Easy** rating (`SrsRatingBar`, shown only on due words), and non-stacking early quizzes (first pass enrolls at `1d`; only due-word reviews promote up the ladder)
- [x] **“My Marked Words” (`⭐ Saved`)** constellation view (`My words · Due · Mastered`)
- [x] **Atlas & Progress** dashboard (`/atlas`) with explored/mastered/streak stats, theme & CEFR progress bars, and personal wordbook
- [x] **No-Account Cross-Device Sync** (`/sync`): QR code + shareable sync link with safe non-destructive merge across all 7 languages
- [x] **Progress Backup & Flashcards Export**: Export/Import JSON (safe non-destructive merge) + Flashcards CSV export (compatible with Anki, Quizlet, Excel, and Google Sheets)
- [x] Deployed to GitHub Pages (https://spekachu.github.io/Wayword/)

#### Evaluated & Dropped
- [-] **Related-word map arcs, `✦` pill sparkles & “Wander Next” chips**: removed as visually distracting and redundant with themed lists + semantic mini-island clustering. Schema hooks (`related_ids` / `resolveRelatedSummary`) remain in place if we later pivot to curated card-only lexical links.
- [-] **Ephemeral wandering footsteps**: removed to keep the map calm and uncluttered.
- [-] **Mobile popup More/Less split**: removed since the compact sheet already shows the example sentence and the 7-language comparison row has its own Show/Hide toggle.
- [-] **Map-visible Cloze & Listening quiz modes**: dropped from inline map card because the visible target-language pills spoil hidden-target prompts; reserved for a future full-screen practice modal.
- [-] Unsplash API for word images (inconsistent results for abstract words & verbs)

---

### Planned Features

#### Active Recall & Quiz Upgrades
- [ ] **Full-Screen Listening / Cloze Practice (Future)**: dedicated full-screen practice modal (covering the map) for ear-training and fill-in-the-blank target-word recall

#### Grammar & Richer Word Cards
- [ ] **Curated Lexical Links (Optional Pivot)**: high-signal word families, collocations, and opposites inside the word card only (no map lines), replacing coarse cluster-based `related_ids`

#### Engagement
- [ ] **Daily Wander Goal & Calendar Streak**: lightweight daily target (e.g., 10 words explored or reviewed) with a gentle streak calendar on the Atlas page
- [ ] **Guided Micro-Journeys**: curated 10–15 word mini-trails for specific real-life scenarios (e.g., "Ordering at a Café", "At the Train Station")

#### Content & Performance Scaling
- [ ] **Additional Languages**: expand beyond the current 7 languages (e.g., Korean, Mandarin, Dutch, or Polish)

#### Integrations & Sharing
- [ ] **External Dictionary Quick-Links**: 1-click deep links from word cards to Wiktionary, Linguee, Reverso Context, Jisho, or Forvo
- [ ] **Shareable Custom Word Lists / Maps**: export/share a themed mini-constellation via URL hash or compact JSON link

---

### Long-term Features

#### Optional Cloud Sync & Accounts
- [ ] **Cross-Device Cloud Sync**: optional sign-in to sync `userWordAssociations`, SRS schedules, and quiz streaks across phone and desktop (reconnecting the Express + Prisma + PostgreSQL backend or a lightweight serverless DB)
- [ ] **User Profile & Preferences Sync**: persist language pair, layout mode, and account settings in the cloud

#### Native Mobile & Social
- [ ] **Native Mobile Wrapper (Capacitor / React Native)**: App Store & Play Store distribution if PWA adoption warrants it
- [ ] **Community Constellations**: allow learners and teachers to publish and fork curated thematic word maps

---

## Content Architecture: Themes, Multi-List Membership & Connections

### 1. How a Word Belongs to Multiple Lists
Every word in `client/src/data/words.json` (mirrored in `server/data/words.json`) is stored **once** by a unique `word_id` and automatically appears in multiple constellations without duplicating user progress (`userWordAssociations` is keyed by `word_id`, so a sticker/highlight/doodle/note/mastery earned in one list carries over everywhere):
- **Grammar Constellations (`browseMode = 'grammar'`)**: Filtered by `level` (`a1`–`c2`) + `part_of_speech` (`verb`, `noun`, `adjective`, `phrase`, `connector`).
- **Situational Theme Constellations (`browseMode = 'theme'`)**: Filtered by `themes.includes(selectedTheme)` (plus optional CEFR tier `starter` = A1–A2, `mid` = B1–B2, `advanced` = C1–C2). A single word can have **multiple themes** (e.g., `"tomato"` belongs to `["kitchen", "farming", "gardening"]`).
- **My Words (`browseMode = 'marked'`)**: Dynamically built from `userWordAssociations` (`all` marked, `due` for SRS review, or `mastered`).
- **Pagination**: Any list larger than `PAGE_SIZE = 120` words is automatically split into pages so canvas rendering stays 60 FPS.

### 2. How Words Are Ordered & Connected on the Map
- **Semantic Chain Ordering (`orderBySemanticChain` in `client/src/api/fetchWords.js`)**: Within each page, words are greedily chained by shared `cluster` (+55), shared `themes` (+18 each), same `level` (+8), and `frequency_score` (*0.08).
- **Mini-Island Partitioning (`partitionIntoMiniIslands` in `client/src/utils/wordMapCalculations.js`)**: Words are grouped into 1–10-word mini-islands along the downward Archipelago Path, breaking naturally into a new island whenever `cluster` changes (once an island has ≥3 words).
- **Constellation Lines**: Drawn purely from spatial proximity — each word connects to its 2 nearest neighbors inside its mini-island, consecutive islands share a guaranteed bridge, and nearby words across different mini-islands (`≤ 260px`, max 2 inter-island links per word) receive faint matching threads.
- **Compact View (`calculateCompactWordPositions`)**: Packs all words into tight uniform centered rows around the central Trailhead Signpost and auto-zooms out to fit the whole page for summary/screenshot viewing.
- **`related_ids` (Reserved Schema Hook)**: Kept in `words.json` and `resolveRelatedSummary()` as a future hook if we later pivot to curated card-only lexical links (word families, collocations, opposites); it is intentionally **not** used for map lines or trail ordering.

### 3. Step-by-Step: How to Add a New Theme
1. **Register the theme** in `THEMES` (with its `group` from `THEME_GROUPS`) and add its core clusters to `THEME_CORE_CLUSTERS` inside `client/src/api/fetchWords.js`:
   ```js
   { id: 'gardening', icon: '🌱', group: 'nature', accent: 'from-emerald-400 to-green-500' }
   ```
   *(All theme pickers in `MainMenu.js`, `Home.js`, `SentenceStream.js`, `ContentWindow.js`, and `WordMap.js` read dynamically from `THEMES`. `THEME_CORE_CLUSTERS` tells `getThemeLeadScore` which semantic clusters should lead the trail ahead of cross-domain words.)*
2. **Add 7-language UI labels** under `themes.<id>` in `client/src/locales/*.json` (`en`, `de`, `fr`, `es`, `it`, `pt`, `ja`).
3. **Tag existing words (and/or add new words)** in `client/src/data/words.json` (and mirror to `server/data/words.json`):
   - Place the word's **primary domain first** in `themes` (`themes[0]` receives a domain-focus boost in `getThemeLeadScore`).
   - **Never auto-tag from example sentences or naive substrings** — avoid figurative idioms (e.g., *"to jump to conclusions"* or *"hit the nail on the head"* in `sports`/`health`), unrelated homonyms (*"power bank"* in `city`, *"mouse (computer)"* in `animals`, *"dropdown menu"* in `dining`), or calendar days leaking into concrete domains.
   - If adding brand-new words, follow Section 4 below (including all 7 languages, semantic tables, and Neural TTS MP3s).
4. **Update counts & version**: Update theme count copy in `client/src/pages/About.js`, `client/public/site.webmanifest`, and `masterplan.md`, bump `APP_VERSION` in `client/src/version.js` (auto-syncs `APP_CACHE` in `client/public/sw.js` via `scripts/syncVersion.js`), build, and deploy to `gh-pages`.

### 4. Adding New Words: Translation, Semantics, Clusters, Audio & Quality Check
All words live in `client/src/data/words.json` (and must be mirrored identically to `server/data/words.json`). At build time, `client/scripts/splitWordsDataset.js` automatically splits `words.json` into `core.json` + 7 lazy per-language chunks. When adding new words, follow this pipeline end-to-end and set `"qa": 1` only after passing every check:

1. **ID, Themes & Cluster Hygiene**:
   - Assign the next sequential `word_id` (`max(word_id) + 1`, never reuse deleted IDs so user `localStorage` mnemonics/SRS schedules and `Wayword-Audio` filenames never collide).
   - Set `part_of_speech` (`"noun" | "verb" | "adjective" | "phrase" | "connector"`), `level` (`"a1"–"c2"`), and `frequency_score` (`1–100`, higher = more common; governs list ordering within each tier).
   - **Themes (`themes`)**: Assign only genuinely on-topic IDs from `THEMES`, with the **primary domain first** (`themes[0]`). Pure grammatical function words (personal pronouns, conjunctions/connectors, modal/auxiliary verbs like `to be`/`to have`/`can`/`must`, generic intensifiers like `very`/`quite`/`so`) should use `themes: []` so they live in their CEFR/POS lists without polluting situational themes. For thematic words, prefer 1–2 tight themes over broad multi-theme tagging; `getThemeLeadScore` + `orderBySemanticChain(..., { gentleCefr: true })` in `fetchWords.js` use `themes[0]`, theme specificity, `THEME_CORE_CLUSTERS`, and CEFR level so Theme trails always start with classic, concrete A1/A2 domain words and gently progress to harder/more abstract vocabulary.
   - **Cluster (`cluster`)**: Assign an accurate, domain-aligned semantic sub-group (e.g., `"animals"`, `"colors"`, `"clothes"`, `"outdoors"`, `"plants"`, `"produce"`, `"weather"`, `"health"`, `"pronouns"`, `"daily"`) that matches `THEME_CORE_CLUSTERS` in `fetchWords.js`. Never leave an animal in `"weather"` or a basic color in `"qualities"` — `cluster` governs both Archipelago mini-island grouping and CEFR list semantic chaining.
   - Include `related_ids: []` (kept for schema compatibility).

2. **7-Language Translation Conventions (`words_translations`)**:
   - Every word must include all 7 language entries (`en`, `de`, `fr`, `es`, `it`, `pt`, `ja`) with `translation_rank: 1`.
   - **Nouns**:
     - Include the definite article in gendered European languages (`de`: `der/die/das`, `fr`: `le/la/l'`, `es`: `el/la`, `it`: `il/lo/la/l'`, `pt`: `o/a`) and set `"gender": "m" | "f" | "n"` (omit/`null` on English, Japanese, or plural-only entries).
     - English nouns omit `"the"` (e.g., `"greenhouse"`, not `"the greenhouse"`).
   - **Verbs**:
     - English verbs use `"to ..."` (e.g., `"to sow"`); European languages use the infinitive (`"säen"`, `"semer"`, `"sembrar"`, `"seminare"`, `"semear"`); Japanese uses the dictionary form (`"食べる"`, `"勉強する"`).
     - Verify compatibility with `client/src/utils/verbConjugator.js` — if the verb is irregular (or modal/separable) in `de`/`fr`/`es`/`it`/`pt`/`ja`, add it to the corresponding irregular table (`DE_STRONG`, `FR_IRREG`, `ES_IRREG`, etc.).
   - **Japanese (`ja`) Reading & Romaji**:
     - Include `"reading"` (full hiragana/katakana reading) whenever `translation` contains kanji (set `null` if pure kana).
     - Include `"romaji"` (standard Hepburn romaji) on every Japanese entry so learners can read and search via kanji, kana, or romaji.
   - **Literal translations (`literal_translation`)**:
     - Provide a concise literal breakdown when insightful (especially German compounds like `das Gewächshaus` → `"the growth-house"`, Japanese kanji compounds like `花火` → `"fire + flower"`, or idioms/phrases); otherwise set `null`.

3. **Draft Engine Semantics & Closed-Class Links**:
   - **Open-class verbs, nouns & adjectives**: Check `client/src/utils/streamGrammarData.js` so new words participate cleanly in Draft sentence generation:
     - **Verbs**: Add the English base lemma to `TRANSITIVE_VERBS_EN` or `INTRANSITIVE_VERBS_EN`, and map its compatible object domains in `VERB_TO_DOMAINS` if it takes specific object categories (food, drinks, media, places, people, etc.).
     - **Nouns**: Add relevant keywords to `NOUN_DOMAIN_KEYWORDS` (and `PLACE_NOUNS_EN` for locations) so semantic verb–noun and adjective–noun filtering matches naturally.
     - **Adjectives**: Add applicable English lemmas to `ADJECTIVE_DOMAINS` (and `FR_FEM_ADJ_IRREG` / `JA_NA_ADJ_I_EXCEPTIONS` if irregular).
   - **Closed-class Draft words**: If adding a word that also appears in Draft's closed-class tables (`PRONOUNS`, `HAVE_NEED_VERBS`, `PLACE_VERBS`, `LINKING_VERBS_3S`, `MODALS`), register its `word_id` in `PRONOUN_WORD_IDS` or `CLOSED_VERB_WORD_IDS` inside `client/src/utils/sentenceStreamEngine.js` so users can open its full **Inspect word** card directly from Drafts.

4. **Contextual Example Sentences (`example`)**:
   - Write one natural, idiomatic, everyday sentence in **each of the 7 languages** (not robotic word-for-word translations).
   - Every sentence should clearly illustrate the target word's meaning in context, use the target word naturally (inflected/conjugated as a native speaker would), stay concise (~8–16 words), match the word's CEFR level, and end with proper punctuation (`。`/`？`/`！` for Japanese).

5. **Quality Check, Audio Generation & Marking `"qa": 1`**:
   - **Schema & completeness**: Verify unique `word_id`, valid `part_of_speech`/`level`/`themes`/`cluster`, all 7 `language_code`s present, non-empty `translation` and `example` in all 7 languages, valid `reading` + `romaji` on Japanese entries, and valid `gender` (`"m" | "f" | "n"`) on gendered nouns.
   - **Duplicate & trail-order check**: Confirm the new word does not unintentionally duplicate an existing `(part_of_speech, target translation)` entry unless intended as an alternate translation, and spot-check affected Theme trails to verify classic A1/A2 domain words still lead cleanly.
   - **Linguistic review**: Check article/gender agreement, natural phrasing, diacritics/accents, kana readings, and punctuation in every example sentence.
   - **Generate Neural TTS MP3s**: Run in `Spekachu/Wayword-Audio` (automatically skips existing clips and generates only the new word + example MP3s across all 7 languages):
     ```bash
     python3 generate_audio.py \
       --words /home/antigravity/Spekachu/Wayword/client/src/data/words.json \
       --out /home/antigravity/Spekachu/Wayword-Audio \
       --langs ja de en fr es it pt --concurrency 24
     ```
     Then commit & push to `Wayword-Audio` `main`.
   - **Mark, version & deploy**: Set `"qa": 1` on every verified entry, mirror `client/src/data/words.json` to `server/data/words.json`, update total word/clip counts in `masterplan.md`, bump `APP_VERSION` in `client/src/version.js` (running `npm --prefix client run sync-version` or `build` auto-syncs `APP_CACHE` in `client/public/sw.js` and `About.js` reads `APP_VERSION` directly), commit & push `master`, and deploy (`npm --prefix client run deploy`).

---

### 5. Sentence Stream Architecture & Live Rule-Based Grammar Engine
Sentence Stream (`/stream`) is a lazy-loaded practice studio (`page-stream` chunk) with **zero `localStorage` writes** and **zero extra metadata added to `words.json`**. All grammatical inflections, word-order transformations, and semantic filters are computed **live at runtime** from the existing split dataset:

- **Module Layout**:
  - `client/src/pages/SentenceStream.js`: Sticky live Sentence Composer Bar (`NotebookSheet`), multi-row alternating-direction drifting river (`2–3` rows for open-class pools, `1` centered row for closed-class sets) that smoothly collapses to a single frozen stepping-stone bar via CSS Grid row interpolation (`stream-collapse` in `App.css`), per-step definite/indefinite article toggles, **Inspect Word** modal (`ContentWindow`), theme/CEFR/blueprint controls, mnemonic display (`highlightColor`, `emoji`/`emoji2`, `DoodleSvg`), and lined-paper **Session Story** journal (`SessionJournal`).
  - `client/src/utils/streamGrammarData.js`: Static definitions for all **12 CEFR blueprints (`A1–B2+`)**, closed-class tables across all 7 languages (pronouns, linking verbs, intensifiers, modals, question words, time adverbials, place verbs, conditionals, opinion openers, hypotheticals), semantic anchor & domain pairing tables (`TRANSITIVE_VERBS_EN`, `INTRANSITIVE_VERBS_EN`, `PLACE_NOUNS_EN`, `VERB_TO_DOMAINS`, `NOUN_DOMAIN_KEYWORDS`, `ADJECTIVE_DOMAINS`, `MANNER_ADVERBS`), and compact exception tables (`FR_FEM_ADJ_IRREG`, `JA_NA_ADJ_I_EXCEPTIONS`).
  - `client/src/utils/sentenceStreamEngine.js`: Live inflection (including definite/indefinite article switching), rotating pool sampling, sentence-order step builders, closed-class `wordId` linking (`CLOSED_VERB_WORD_IDS`, `PRONOUN_WORD_IDS`), dependent re-inflection, and sentence assembly.

- **How Live Grammar Processing Works (No Dataset Bloat)**:
  1. **Noun Gender, Case & Definite/Indefinite Toggle (`detectNounGender`, `inflectNoun`)**: Derived live from the definite article already stored on nouns (`der/die/das`, `le/la/l'`, `el/la`, `il/lo/la/l'`, `o/a`). Deterministically computes both definite and indefinite forms across German Nominative/Accusative (`der → den / einen / keinen`), German two-way prepositions (`in den / in die / ins` ↔ `in einen / in eine / in ein` for motion; `im / in der` ↔ `in einem / in einer` for static location), Romance contractions (`au`/`à un`, `al`/`a un`, `nel`/`in un`, `ao`/`a um`, `no`/`num`), English `the`/`a`/`an`, and Japanese particles (`は`, `を`, `が`, `に`, `で`).
  2. **Verb Conjugation & German Separable Prefix Splitting (`conjugateVerbForPerson`)**: Reuses `getVerbConjugation` (`client/src/utils/verbConjugator.js`), where `splitGermanVerb` detects separable prefixes (`ab-`, `an-`, `auf-`, `aus-`, `ein-`, `mit-`, `vor-`, `zu-`, etc.) minus `DE_INSEPARABLE_EXACT`. When a German present-tense conjugation splits into two tokens (e.g., `"kaufe ein"`), the engine separates `text: "kaufe"` (Position 2) and `sepPrefix: "ein"` (placed at the end of the clause by `assembleSentence`).
  3. **Exact Sentence-Order Steps + Live Dependent Re-Inflection (`reconcileDependentPicks`)**: Steps always appear top-to-bottom in the target language's true left-to-right sentence order (e.g., German V2 `Heute → [Verb Pos. 2] → [Subject Pos. 3] → [Object]`, Japanese SOV `Subjectは → Placeに/で → Verb`). Picking a downstream dependency (`subject`, `placeVerb`, or `subjectNoun`) or toggling definite/indefinite articles automatically re-conjugates or re-inflects the frozen step in place.
  4. **Romance Gender Agreement & Japanese `na`-Adjectives**: `agreeRomanceAdjective` inflects regular and common irregular adjectives (`FR_FEM_ADJ_IRREG`) to match feminine subject nouns in `FR/ES/IT/PT`. `isJapaneseNaAdjective` distinguishes `i`-adjectives from `na`-adjectives (accounting for `JA_NA_ADJ_I_EXCEPTIONS` like `きれい`, `有名`, `嫌い`) to insert `だ` before `から` and `と`.
  5. **Semantic Role & Domain Filtering**: `TRANSITIVE_VERBS_EN`, `INTRANSITIVE_VERBS_EN`, `PLACE_NOUNS_EN`, `VERB_TO_DOMAINS`, `NOUN_DOMAIN_KEYWORDS`, and `ADJECTIVE_DOMAINS` filter and pair verbs, nouns, and adjectives via the English anchor gloss (`getAllWordsForStream` loads `en` alongside the active language pair), ensuring one semantic rule set covers all 7 languages.
  6. **Weighted Rotating Pool Sampler (`samplePool`)**: When `⭐ Saved first` is active, blends ~40% saved words + ~60% fresh general/theme words (with SRS due-word boosting and theme affinity) using a deterministic rotating window (`takeRotating`) keyed by per-lane shuffle count so **Fresh words** always deals genuinely new vocabulary.
  7. **Smart Audio Routing & Word Inspection**: Tapping an uninflected dictionary word pill plays its studio Neural TTS MP3 (`Wayword-Audio`); tapping an inflected pill (e.g., `trinke`, `einen Kaffee`, `im Park`) or playing the full assembled sentence uses `window.speechSynthesis` so audio always matches the exact inflected text on screen. Both open-class words and linked closed-class verbs/pronouns expose **Inspect word** (visible on mobile & desktop) to open the full `ContentWindow` card.

