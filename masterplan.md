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
5. **Multi-language Support**: Instant switching across 6 languages (English, German, French, Spanish, Italian, Portuguese) with 6-language polyglot comparison
6. **Browsing Modes**: Filter by **CEFR Levels (A1–C2 × POS)**, **10 Situational Themes**, or **Saved / Due Words**

## Tech Specs
1. **Frontend (Production — 100% Static, \$0 Hosting)**:
   - React 18 + React Router (`HashRouter`)
   - Context API (`AppContext`, `AuthContext`, `WordMapContext`, `NotificationContext`)
   - Tailwind CSS v3 for styling
   - `i18next` for 6-language UI internationalization
   - `@use-gesture/react` for pan, wheel zoom, trackpad gestures, and touch pinch-to-zoom
   - Web Speech API for word, slow (`0.7x`), and example-sentence pronunciation
   - Client-side `localStorage` persistence + QR/URL cross-device sync + JSON backup/restore + Flashcards CSV export
   - Static curated dataset (`client/src/data/words.json`): 2,531 words, 15,186 translations, and 15,186 contextual example sentences (`related_ids` retained in schema for potential future curated lexical links)
2. **Deployment (Live)**:
   - GitHub Pages via `gh-pages`: https://spekachu.github.io/Word-Wanderer/
3. **Legacy / Optional Backend (`server/`)**:
   - Node.js + Express.js + Prisma ORM + PostgreSQL + JWT auth (retained in repo if optional cross-device cloud sync is re-enabled later)

---

## Feature Roadmap

### Implemented Features
#### Core Map & Spatial UX
- [x] Interactive Word Map with pan, wheel zoom, Apple Pencil/trackpad gestures, and mobile pinch-to-zoom
- [x] **Unified Archipelago Path**: 1–10-word semantic mini-islands (ordered by cluster & themes) with soft radial nebula halos, straight-down start before gentle sway, and unified faint constellation threads within and between nearby mini-islands
- [x] Directional arrow-key hopping (`←↑↓→`) across words and full keyboard shortcuts (`Space`, `Shift+Space`, `1–4`, `Enter`, `Esc`)
- [x] Bouncy map pins (`MapPin` & `HoverMapPin`) with smooth drop-in on first hover, in-place fade-in on select, lift-out on deselect, and relaxed auto-pan after pin landing
- [x] Responsive mobile UX: single-row header with tap-to-open constellation drawer, unified compact bottom sheet (swipe down to close, no redundant More/Less split), and native scrolling on Atlas/cards
- [x] **Progressive Web App (PWA) & Full Offline Mode**: manifest + service worker so Word Wanderer installs like a native app on iOS/Android/Desktop and works offline

#### Content & Discovery
- [x] **2,531 curated words & expressions** (15,186 translations) across 6 languages (`EN, DE, FR, ES, IT, PT`)
- [x] **CEFR Levels (`A1–C2`) × 4 Parts of Speech** (`Verbs, Nouns, Adjectives, Phrases`)
- [x] **10 Situational Themes** (`Kitchen, Travel, Home, Office, Tech, Shopping, Family, Nature, Feelings, Ideas`) with level-tier filters
- [x] **Contextual example sentences** for every word in all 6 languages, with sentence audio playback
- [x] **Noun gender tints** and **Quick Verb Conjugation** modal
- [x] **Literal compound breakdowns** & collapsible **6-language polyglot comparison** drawer
- [x] **Instant global search** across target words, native translations, and literal meanings
- [x] **Web Speech pronunciation** (normal speed, slow `0.7x` turtle mode, and full example sentences)
- [x] Duplicate target translations automatically combined with alternate meanings

#### Personalization, Retention & Portability
- [x] Highlight color swatches, **dual emoji stickers** (1-tap native emoji keyboard + visual picker), and **Mastered** checkmarks
- [x] **Quiz Mode**: 4-choice sequential active recall with streak tracking, keyboard shortcuts (`1–4`, `Enter`), and wrong-answer meaning hints
- [x] **Spaced Repetition (“Review Due Stars”)**: per-language SRS intervals (`1d → 3d → 7d → 14d → 30d → 60d`), pulsing amber halos on due stars, `⏰ Review due (X)` quick-launch pill, and 1-tap **Again / Good / Easy** ratings
- [x] **“My Marked Words” (`⭐ Saved`)** constellation view (`My words · Due · Mastered`)
- [x] **Atlas & Progress** dashboard (`/atlas`) with explored/mastered/streak stats, theme & CEFR progress bars, and personal wordbook
- [x] **No-Account Cross-Device Sync** (`/sync`): QR code + shareable sync link with safe non-destructive merge
- [x] **Progress Backup & Flashcards Export**: Export/Import JSON (safe non-destructive merge) + Flashcards CSV export (compatible with Anki, Quizlet, Excel, and Google Sheets)
- [x] Deployed to GitHub Pages (https://spekachu.github.io/Word-Wanderer/)

#### Evaluated & Dropped
- [-] **Related-word map arcs, `✦` pill sparkles & “Wander Next” chips**: removed as visually distracting and redundant with themed lists + semantic mini-island clustering (noisy cluster-generated `related_ids` also produced false links). Schema hooks (`related_ids` / `resolveRelatedSummary`) remain in place if we later pivot to curated **lexical links** (word families, collocations, opposites) inside the word card only.
- [-] **Ephemeral wandering footsteps**: removed to keep the map calm and uncluttered.
- [-] **Mobile popup More/Less split**: removed since the compact sheet already shows the example sentence and the 6-language comparison row has its own Show/Hide toggle.
- [-] Caching external TTS audio (not needed with Web Speech API; revisit only if switching to neural TTS)
- [-] Unsplash API for word images (inconsistent results for abstract words & verbs)

---

### Planned Features

#### Active Recall & Quiz Upgrades
- [ ] **Typing / Spelling Recall Mode**: type the target word from meaning/example with forgiving accent & article checks
- [ ] **Listening-First Audio Quiz**: play the spoken word or sentence first, then pick or type the meaning (ear training)
- [ ] **Cloze / Fill-in-the-Blank Sentence Quizzes**: hide the target word inside its contextual example sentence for real-context recall

#### Grammar & Richer Word Cards
- [ ] **Curated Lexical Links (Optional Pivot)**: high-signal word families, collocations, and opposites inside the word card only (no map lines), replacing coarse cluster-based `related_ids`
- [ ] **Personal Mnemonic Notes**: short user note field on each word card (saved locally and included in JSON/CSV exports)
- [ ] **Natural / Neural Audio Upgrade**: optional higher-quality pre-generated or neural TTS audio packs beyond browser Web Speech

#### Engagement
- [ ] **Daily Wander Goal & Calendar Streak**: lightweight daily target (e.g., 10 words explored or reviewed) with a gentle streak calendar on the Atlas page
- [ ] **Guided Micro-Journeys**: curated 10–15 word mini-trails for specific real-life scenarios (e.g., "Ordering at a Café", "At the Train Station")

#### Content & Performance Scaling
- [ ] **Dynamic Dataset Splitting**: split `words.json` by language pair or CEFR tier when growing past 3,500–5,000+ words so initial load stays ultra-fast
- [ ] **Additional Languages**: expand beyond the core 6 languages (e.g., Dutch, Japanese, Korean, or Polish)

#### Integrations & Sharing
- [ ] **External Dictionary Quick-Links**: 1-click deep links from word cards to Wiktionary, Linguee, Reverso Context, or Forvo
- [ ] **Shareable Custom Word Lists / Maps**: export/share a themed mini-constellation via URL hash or compact JSON link

---

### Long-term Features

#### Optional Cloud Sync & Accounts
- [ ] **Cross-Device Cloud Sync**: optional sign-in to sync `userWordAssociations`, SRS schedules, and quiz streaks across phone and desktop (reconnecting the Express + Prisma + PostgreSQL backend or a lightweight serverless DB)
- [ ] **User Profile & Preferences Sync**: persist language pair, layout mode, and account settings in the cloud

#### Native Mobile & Social
- [ ] **Native Mobile Wrapper (Capacitor / React Native)**: App Store & Play Store distribution if PWA adoption warrants it
- [ ] **Community Constellations**: allow learners and teachers to publish and fork curated thematic word maps
