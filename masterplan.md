# Word Wanderer — Project Masterplan

## Goals
1. Create an interactive, joyful language learning tool focused on spatial vocabulary acquisition
2. Provide a visual representation of words, semantic neighborhoods, and cross-language connections
3. Allow users to personalize their learning experience (highlights, stickers, saved constellations, spaced repetition)
4. Support multiple languages, proficiency levels (CEFR A1–C2), and real-world situational themes
5. Encourage regular, low-friction engagement and long-term retention—with zero account wall and zero data lock-in

## Core Concepts
1. **Word Map**: Unified **Archipelago Path** of 1–10-word mini-islands flowing straight down from the Trailhead before gently swaying left and right, linked by faint constellation threads within and between nearby islands
2. **Interactive Words**: Clickable/tappable pills with bouncy map pins, noun gender tints, dual emoji stickers, highlights, and instant audio
3. **Personalization**: User-specific highlights, dual emoji stickers, mastery checkmarks, and a dedicated **Saved (`⭐`)** constellation
4. **Spaced Repetition**: Built-in review scheduling (`1d → 3d → 7d → 14d → 30d → 60d`) that gently pulses due words on the map
5. **Multi-language Support**: Instant switching across 7 languages (English, German, French, Spanish, Italian, Portuguese, Japanese) with 7-language polyglot comparison, kana readings, and Hepburn romaji
6. **Browsing Modes**: Filter by **CEFR Levels (A1–C2 × POS)**, **20 Situational Themes**, or **Saved / Due Words**

## Tech Specs
1. **Frontend (Production — 100% Static, \$0 Hosting)**:
   - React 18 + React Router (`HashRouter`)
   - Context API (`AppContext`, `AuthContext`, `WordMapContext`, `NotificationContext`)
   - Tailwind CSS v3 for styling
   - `i18next` for 7-language UI internationalization (`en`, `de`, `fr`, `es`, `it`, `pt`, `ja`)
   - `@use-gesture/react` for pan, wheel zoom, trackpad gestures, and touch pinch-to-zoom
   - Studio Neural TTS MP3 audio (`utils/speech.js` + `Word-Wanderer-Audio` GitHub Pages CDN: 36,092 clips covering every word & example sentence across all 7 languages, `0.72×` slow playback, iPhone Silent-Mode Playback bypass, offline `AUDIO_CACHE` in `sw.js`, and Web Speech API fallback)
   - Client-side `localStorage` persistence + QR/URL cross-device sync + JSON backup/restore + Flashcards CSV export
   - Static curated dataset (`client/src/data/words.json`): 2,578 words, 18,046 translations, and 18,046 contextual example sentences, automatically split at build time (`scripts/splitWordsDataset.js`) into compact `core.json` (~45 kB gzip) + 7 lazy per-language chunks (`main.js` ~231 kB gzip)
2. **Deployment (Live)**:
   - App: GitHub Pages via `gh-pages` — https://spekachu.github.io/Word-Wanderer/
   - Audio CDN: GitHub Pages (`main` `/`) — https://spekachu.github.io/Word-Wanderer-Audio/
3. **Legacy / Optional Backend (`server/`)**:
   - Node.js + Express.js + Prisma ORM + PostgreSQL + JWT auth (retained in repo if optional cross-device cloud sync is re-enabled later)

---

## Feature Roadmap

### Implemented Features
#### Core Map & Spatial UX
- [x] Interactive Word Map with pan, wheel zoom, Apple Pencil/trackpad gestures, and mobile pinch-to-zoom
- [x] **Unified Archipelago Path**: 1–10-word semantic mini-islands (ordered by cluster & themes) with soft radial nebula halos, straight-down start before gentle sway, hiking trailhead signpost, animated top-layer Continue flag (scoped to words explored in the active language), 3-column staggered cartographic margin illustrations, and unified faint constellation threads
- [x] **Compact Bird's-Eye Summary View**: 1-tap toggle that packs the list into tight uniform rows around the centered trailhead signpost and smoothly zooms out to frame the whole list
- [x] **Carried-Over vs. Explored Pill State**: mnemonics carried over from another language render with a dashed highlight-tinted border and softened stickers until tapped in the current language; 3-letter minimum pill width with centered text for 1-kanji Japanese words
- [x] Directional arrow-key hopping (`←↑↓→`) across words and full keyboard shortcuts (`Space`, `Shift+Space`, `1–4`, `Enter`, `Esc`)
- [x] Bouncy map pins (`MapPin` & `HoverMapPin`) with smooth drop-in on first hover, in-place fade-in on select, lift-out on deselect, and relaxed auto-pan after pin landing
- [x] Responsive mobile UX: single-row header with categorized 4-group Themes drawer, unified compact bottom sheet (swipe down to close, `visualViewport` keyboard lift for stickers), and native scrolling on Atlas/cards
- [x] **Progressive Web App (PWA) & Full Offline Mode**: manifest + service worker (`APP_CACHE`, `FONT_CACHE`, `AUDIO_CACHE`) so Word Wanderer installs like a native app and caches played MP3s offline
- [x] **Dynamic Dataset & Route Splitting**: `core.json` + 7 lazy per-language chunks, on-demand 7-language polyglot loading, and lazy-loaded `EmojiPicker` & secondary routes (`main.js` ~231 kB gzip)

#### Content & Discovery
- [x] **2,578 curated words & expressions** (18,046 translations) across 7 languages (`EN, DE, FR, ES, IT, PT, JA`) with kana readings & Hepburn romaji for Japanese (and crisp non-italic Japanese examples)
- [x] **CEFR Levels (`A1–C2`) × 4 Parts of Speech** (`Verbs, Nouns, Adjectives, Phrases`)
- [x] **20 Situational Themes** across 4 categories (Everyday Life, People & Work, Nature & Outdoors, Places & Leisure) with level-tier filters
- [x] **Contextual example sentences** for every word in all 7 languages, with studio Neural TTS sentence audio
- [x] **Noun gender tints** and **Quick Verb Conjugation** modal (including Japanese godan/ichidan/irregular verbs)
- [x] **Literal compound breakdowns** & collapsible **7-language polyglot comparison** drawer
- [x] **Instant global search** across target words, native translations, kana/romaji readings, and literal meanings
- [x] **Studio Neural TTS Audio**: 36,092 pre-generated Microsoft Neural MP3s (all 7 languages, words + examples) hosted on `Word-Wanderer-Audio`, with `0.72×` slow turtle mode, iPhone Silent-Mode bypass, offline `AUDIO_CACHE`, and Web Speech fallback
- [x] Duplicate target translations automatically combined with alternate meanings

#### Personalization, Retention & Portability
- [x] Extracted [`HighlightPicker`](client/src/components/HighlightPicker.js) & [`StickerPicker`](client/src/components/StickerPicker.js) (dual emoji stickers with native keyboard + tall lazy visual picker + auto-close when both filled) and **Mastered** checkmarks
- [x] **Unified 3-Mode Practice / Quiz Engine** (`PracticePanel.js`): **Choice · Flip · Type Meaning** — automatically selects the best challenge per word from SRS reps (`0` → Choice, `1` → Flip, `2+` → Type Meaning with forgiving article, parenthetical, accent, and kana/romaji grading), with 1-tap switching anytime
- [x] **True Spaced Repetition (“Review Due Stars”)**: per-language SRS ladder (`1d → 3d → 7d → 14d → 30d → 60d`), pulsing amber halos on due stars, `⏰ Review due (X)` auto-launching Practice mode, post-recall **Again / Good / Easy** rating (`SrsRatingBar`, shown only on due words), and non-stacking early quizzes (first pass enrolls at `1d`; only due-word reviews promote up the ladder)
- [x] **“My Marked Words” (`⭐ Saved`)** constellation view (`My words · Due · Mastered`)
- [x] **Atlas & Progress** dashboard (`/atlas`) with explored/mastered/streak stats, theme & CEFR progress bars, and personal wordbook
- [x] **No-Account Cross-Device Sync** (`/sync`): QR code + shareable sync link with safe non-destructive merge across all 7 languages
- [x] **Progress Backup & Flashcards Export**: Export/Import JSON (safe non-destructive merge) + Flashcards CSV export (compatible with Anki, Quizlet, Excel, and Google Sheets)
- [x] Deployed to GitHub Pages (https://spekachu.github.io/Word-Wanderer/)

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
- [ ] **Personal Mnemonic Notes**: short user note field on each word card (saved locally and included in JSON/CSV exports)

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
Every word in `client/src/data/words.json` (mirrored in `server/data/words.json`) is stored **once** by a unique `word_id` and automatically appears in multiple constellations without duplicating user progress (`userWordAssociations` is keyed by `word_id`, so a sticker/highlight/mastery earned in one list carries over everywhere):
- **Grammar Constellations (`browseMode = 'grammar'`)**: Filtered by `level` (`a1`–`c2`) + `part_of_speech` (`verb`, `noun`, `adjective`, `phrase`).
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
1. **Register the theme** in `THEMES` (with its `group` from `THEME_GROUPS`) inside `client/src/api/fetchWords.js`:
   ```js
   { id: 'gardening', icon: '🌱', group: 'nature', accent: 'from-emerald-400 to-green-500' }
   ```
   *(All theme pickers in `MainMenu.js`, `Home.js`, `ContentWindow.js`, and `WordMap.js` read dynamically from `THEMES`.)*
2. **Add 7-language UI labels** under `themes.<id>` in `client/src/i18n.js` (`en`, `de`, `fr`, `es`, `it`, `pt`, `ja`).
3. **Tag existing words (and/or add new words)** in `client/src/data/words.json` (and mirror to `server/data/words.json`):
   - Append the new theme id to each relevant word's `themes` array (avoid figurative idioms or unrelated homonyms).
   - If adding brand-new words, follow Section 4 below (including all 7 languages and generating Neural TTS MP3s).
4. **Update counts & cache**: Update theme count copy in `client/src/pages/About.js`, `client/public/site.webmanifest`, and `masterplan.md`, bump `APP_CACHE` in `client/public/sw.js`, build, and deploy to `gh-pages`.

### 4. Adding New Words: Translation, Example Sentences, Audio & Quality Check
All words live in `client/src/data/words.json` (and must be mirrored identically to `server/data/words.json`). At build time, `client/scripts/splitWordsDataset.js` automatically splits `words.json` into `core.json` + 7 lazy per-language chunks. When adding new words, follow this pipeline end-to-end and set `"qa": 1` only after passing every check:

1. **ID & Metadata**:
   - Assign the next sequential `word_id` (`max(word_id) + 1`, never reuse deleted IDs so user `localStorage` mnemonics/SRS schedules and `Word-Wanderer-Audio` filenames never collide).
   - Set `part_of_speech` (`"noun" | "verb" | "adjective" | "phrase"`), `level` (`"a1"–"c2"`), `frequency_score` (`1–100`, higher = more common; governs list ordering), `themes` (one or more valid IDs from `THEMES`), and `cluster` (a tight semantic sub-group like `"plants"`, `"animals"`, `"produce"`, `"weather"`, `"tools"` so mini-islands group cohesively).
   - Optionally include `related_ids: []` (kept for schema compatibility).

2. **7-Language Translation Conventions (`words_translations`)**:
   - Every word must include all 7 language entries (`en`, `de`, `fr`, `es`, `it`, `pt`, `ja`) with `translation_rank: 1`.
   - **Nouns**:
     - Include the definite article in gendered European languages (`de`: `der/die/das`, `fr`: `le/la/l'`, `es`: `el/la`, `it`: `il/lo/la/l'`, `pt`: `o/a`) and set `"gender": "m" | "f" | "n"` (omit/`null` on English, Japanese, or plural-only entries).
     - English nouns omit `"the"` (e.g., `"greenhouse"`, not `"the greenhouse"`).
   - **Verbs**:
     - English verbs use `"to ..."` (e.g., `"to sow"`); European languages use the infinitive (`"säen"`, `"semer"`, `"sembrar"`, `"seminare"`, `"semear"`); Japanese uses the dictionary form (`"食べる"`, `"勉強する"`).
     - Verify compatibility with `client/src/utils/verbConjugator.js` if the verb is irregular.
   - **Japanese (`ja`) Reading & Romaji**:
     - Include `"reading"` (full hiragana/katakana reading) whenever `translation` contains kanji (set `null` if pure kana).
     - Include `"romaji"` (standard Hepburn romaji) on every Japanese entry so learners can read and search via kanji, kana, or romaji.
   - **Literal translations (`literal_translation`)**:
     - Provide a concise literal breakdown when insightful (especially German compounds like `das Gewächshaus` → `"the growth-house"`, Japanese kanji compounds like `花火` → `"fire + flower"`, or idioms/phrases); otherwise set `null`.

3. **Contextual Example Sentences (`example`)**:
   - Write one natural, idiomatic, everyday sentence in **each of the 7 languages** (not robotic word-for-word translations).
   - Every sentence should clearly illustrate the target word's meaning in context, use the target word naturally (inflected/conjugated as a native speaker would), stay concise (~8–16 words), match the word's CEFR level, and end with proper punctuation (`。`/`？`/`！` for Japanese).

4. **Quality Check, Audio Generation & Marking `"qa": 1`**:
   - **Schema & completeness**: Verify unique `word_id`, valid `part_of_speech`/`level`/`themes`, all 7 `language_code`s present, non-empty `translation` and `example` in all 7 languages, valid `reading` + `romaji` on Japanese entries, and valid `gender` (`"m" | "f" | "n"`) on gendered nouns.
   - **Duplicate check**: Confirm the new word does not unintentionally duplicate an existing `(part_of_speech, target translation)` entry unless intended as an alternate translation.
   - **Linguistic review**: Check article/gender agreement, natural phrasing, diacritics/accents, kana readings, and punctuation in every example sentence.
   - **Generate Neural TTS MP3s**: Run `python3 generate_audio.py` in `Spekachu/Word-Wanderer-Audio` (automatically skips existing clips and generates only the new word + example MP3s across all 7 languages), then commit & push to `Word-Wanderer-Audio` `main`.
   - **Mark & deploy**: Set `"qa": 1` on every verified entry, mirror `client/src/data/words.json` to `server/data/words.json`, update total word counts if needed, bump `APP_CACHE` in `client/public/sw.js`, build (`npm --prefix client run build`), and deploy to `gh-pages`.
