# Hangul — Korean Learning App

A small, friendly web app for learning Hangul and basic Korean vocabulary. No build step, no frameworks, no account: open it in a browser and start learning.

**Live:** https://alexanderdeus68-sudo.github.io/korean-learning-app/

## What's inside

- **Hangul alphabet** — all 14 basic consonants and 10 basic vowels, with a pronunciation tip, an example word, and text-to-speech playback. Mark letters as learned.
- **Vocabulary flashcards** — 30 words across 5 categories (greetings, people, food & drink, around town, numbers), flip cards, category filters, and a "known" tracker.
- **Mixed quiz** — 8 questions per round combining letter sounds, word meanings, and word recognition. Instant feedback and a best score.
- **Progress that stays put** — learned letters, known words, quiz history, and a study streak are saved in `localStorage`. No server or login required.
- **Responsive** — works on phone, tablet, and desktop, with keyboard support (arrow keys turn flashcards, `Esc` closes the letter dialog).

## Run it locally

Any static file server works:

```bash
cd korean-learning-app
python3 -m http.server 8000
```

Then open http://localhost:8000

You can also just open `index.html` directly in a browser; everything is plain HTML, CSS, and JavaScript.

## Deploy on GitHub Pages

The site is live at https://alexanderdeus68-sudo.github.io/korean-learning-app/
(deploy source: `main` branch, `/ (root)`).

To redeploy, push to `main` — GitHub Pages builds automatically. If you ever
need to switch it on again: **Settings → Pages → Source → Deploy from a
branch → `main` / `/` → Save**.

## Project structure

```
.
├── index.html          # app shell and script includes
├── css/
│   └── styles.css      # all styling
├── js/
│   ├── data.js         # letters, vocabulary, categories (edit me)
│   ├── storage.js      # localStorage progress + helpers
│   ├── app.js          # navigation, modal, dashboard, toasts
│   ├── hangul.js       # alphabet lesson view
│   ├── vocab.js        # flashcard view
│   └── quiz.js         # quiz logic and question builder
└── README.md
```

## Add your own words

Open `js/data.js` and add an object to the `VOCAB` array:

```js
{
  id: "food-7",
  korean: "차",
  roman: "cha",
  meaning: "tea",
  category: "Food & drink",
  example: {
    ko: "차를 마실래요?",
    en: "Do you want to drink tea?",
  },
},
```

The quiz picks words automatically, so new words appear in quizzes and flashcards without any other changes. Keep IDs unique.

Add letters the same way in `HANGUL_CONSONANTS` or `HANGUL_VOWELS`. Each letter needs `id`, `char`, `name`, `sound`, `tip`, and an `example` with `ko`, `roman`, and `meaning`.

## Notes

- **Audio** uses the browser's built-in speech synthesis (`speechSynthesis`). A Korean voice needs to be installed on the device/browser; if none is available, playback may sound different or silent.
- **Progress is local.** Clearing browser data resets it. Nothing is sent to a server.
- The quiz has 8 questions per round and draws from the full word list each time.

## Tech

Vanilla HTML, CSS, and JavaScript. ES2015+ features (template literals, arrow-free plain functions, `localStorage`). No dependencies, no build step, no trackers.

## Roadmap ideas

- Compound consonants and vowels (ㄲ, ㄸ, ㅆ, ㅕ contractions, etc.)
- Syllable-block builder and typing practice
- Sentence drills and simple grammar lessons
- Offline install (PWA) and downloadable study sheets

## License

MIT — see [LICENSE](LICENSE).