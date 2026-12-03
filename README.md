# Word Wanderer

**Live App:** [https://spekachu.github.io/Word-Wanderer/](https://spekachu.github.io/Word-Wanderer/)

**Word Wanderer** is an interactive spatial vocabulary atlas for discovering words, literal compound breakdowns, and semantic connections across **6 languages** (**English, German, French, Spanish, Italian, and Portuguese**).

Instead of drilling flat flashcards, learners wander visually from word to connected word across celestial islands or meandering semantic trails.

---

## Key Features

- **2,530+ Curated Words & Expressions (15,180+ Translations):** Spanning **CEFR A1–C2** across **Verbs, Nouns, Adjectives, and Everyday Phrases**, covering ~90% of everyday conversational & written comprehension.
- **10 Situational & Themed Worlds:** Browse either by grammatical level (`A1–C2 × POS`) or by real-life context (`🍳 Kitchen`, `✈️ Travel`, `🏠 Home`, `💼 Office`, `💻 Tech`, `🛍️ Shopping`, `👨‍👩‍👦 Family`, `🌲 Nature`, `💬 Feelings`, `🧠 Ideas`) with tier filters (`All`, `A1–A2`, `B1–B2`, `C1–C2`).
- **Dual Constellation Layouts (`✦ Island` & `〰️ Path`):**
  - **Island Mode:** Tight, collision-free elliptical golden-angle clusters.
  - **Path Mode:** Swaying serpentine constellation trails ordered by greedy **semantic nearest-neighbor chaining**, so adjacent stepping stones naturally connect related concepts.
- **“Wander Next” Semantic Discovery Graph:** Selecting any word illuminates glowing golden arcs to related words on the map and surfaces clickable **Wander Next** chips that hop across parts of speech and constellations.
- **Contextual Example Sentences & Literal Breakdowns:** Every word includes a natural contextual sentence across all 6 languages with normal & slow (`0.7x 🐢`) Web Speech API pronunciation, plus 450+ literal compound breakdowns (e.g., *der Flughafen* → *“the flight-harbor”*, *das Bauchgefühl* → *“the belly-feeling”*).
- **Full Keyboard Navigation & Quiz Mode:**
  - `←` `↑` `↓` `→` directional arrow-key hopping from word to word across the map
  - `Space` / `Shift+Space` to play word or example sentence pronunciation
  - `1`–`4` & `Enter` in **Quiz Mode** with streak tracking, custom highlight swatches, and emoji memory stickers persisted locally

---

## Local Development

```bash
cd client
npm install
npm start
```

### Production Build & GitHub Pages Deployment

```bash
cd client
npm run build
npm run deploy
```
