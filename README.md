# Hangul — Korean Learning App

A small, friendly web app for learning Hangul and basic Korean vocabulary, with a spoken tutor for conversation practice. No build step, no frameworks, no account: open it in a browser and start learning.

**Live:** https://alexanderdeus68-sudo.github.io/korean-learning-app/

## What's inside

- **Hangul alphabet** — all 14 basic consonants and 10 basic vowels, with a pronunciation tip, an example word, and text-to-speech playback. Mark letters as learned.
- **Vocabulary flashcards** — 30 words across 5 categories, now organized into preset packs with flip cards and a "known" tracker.
- **Dictionary** — 70,000+ dictionary senses (45,900 headwords) from the Korean Basic Dictionary, searchable by Korean, English, or romanization, with example sentences, level badges, and one-click links to Naver and the National Institute of Korean Language.
- **Flashcard packs** — six preset packs plus your own: create packs, copy presets, add and remove words, and study them with Naver links on every card and example.
- **Mixed quiz** — 8 questions per round combining letter sounds, word meanings, and word recognition. Instant feedback and a best score.
- **Voice tutor** — a Talk tab with guided voice lessons and open free conversation. Speak or type in Korean or English; the tutor replies out loud, teaches the words you use, and tracks lesson scores.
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

## Look up words in the dictionary

The **Dictionary** tab bundles the Korean Basic Dictionary (한국어기초사전): 70,067 senses across 45,900 headwords, each with an English definition, part of speech, level (when the dictionary assigns one), Korean definition, and up to three example sentences.

Search a Korean word, an English keyword, or a romanization (for example `학교`, `school`, or `hakgyo`). The full 24 MB dictionary downloads the first time you open the tab and is cached in memory for the session; the rest of the app loads immediately. You can mark a word as **Know it** or **Review it** — those marks are stored separately in `localStorage` under `hangul-dictionary-v1`.

Every entry has **Naver Dictionary** and **국립국어원 한국어기초사전** links, so you can open the same word in Naver's dictionary or the official institute's site. This is the full Korean Basic Dictionary — 70,067 senses and 45,900 headwords — not literally every word that exists in Korean.

The dictionary is a static JSON file, so it must be served over HTTP (GitHub Pages does this). If you open `index.html` directly from disk, the browser blocks the fetch and the tab shows instructions for running a local server.

## Flashcard packs and custom words

The Flashcards tab has preset packs — **Greetings**, **People**, **Food & drink**, **Around town**, **Numbers**, and **Mixed basics** — built from the app's vocabulary, so they stay in sync if you edit `VOCAB` in `js/data.js`.

You can also make your own packs:

1. Click **＋ New pack**, give it a name, and create it.
2. Open **Manage** → **Add a word**, then enter the Korean word, meaning, and optionally the romanization and an example. Leave romanization blank to generate it automatically.
3. Switch between packs with the chips, or use **Manage** to remove words or delete a pack.

Any preset can be edited with **Save as my pack**, which creates a copy you can change without altering the preset. Custom packs and your selected pack are stored in `localStorage` under `hangul-custom-packs-v1` and `hangul-selected-pack-v1`; clearing browser data removes them.

The quiz draws from **all** packs (presets and custom), so words you add are quizzed too. Every flashcard, quiz prompt/feedback, Hangul example, syllable, and Talk quick phrase has a Naver Dictionary link that opens in a new tab.

## Talk to the tutor

The **Talk** tab turns the app into a speaking partner. Free talk opens by default; press **Lessons** in the chat header to try a guided scenario. You can practice two ways:

- **Lessons** — five guided voice scenarios (greetings, numbers 1–5, food & drink, people, around town). The tutor asks, you answer out loud or type, and it gives feedback, reveals the answer after three tries, and logs your score.
- **Free talk** — an open conversation. Say or type anything in Korean or English; the tutor recognizes the words, teaches the word or phrase you used, asks follow-up questions, and suggests a phrase when it's unsure.

Both modes are voiced. Use the microphone button (or type), and the tutor replies with the browser's text-to-speech in Korean and English. Choose **Tutor leads with** (Korean or English) and **Listen for** (English or Korean) in Conversation settings. You can replay any reply, and quick-phrase cards fill the input for beginners.

How it works:

- Speech input uses the Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`); speech output uses `speechSynthesis`. Everything runs in the browser — the app itself doesn't send audio or text to a server.
- Microphone access needs HTTPS or `localhost` (GitHub Pages qualifies) plus browser/OS permission. Chrome and Edge work best; support in Safari and Firefox varies.
- Speech recognition isn't available in every browser. When it isn't, the mic is disabled and you can type — the tutor still speaks.
- A Korean (and English) voice must be installed in the OS/browser for natural playback. If none is found, the app says so and typing still works.
- Free chat is unscored practice. Lessons log correct answers to `localStorage`, alongside the rest of your progress.
- Some browsers' speech recognition services need an internet connection, even though this app hosts no server.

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
├── data/
│   └── dictionary.json # 70k+ Korean Basic Dictionary senses (loaded on demand)
├── js/
│   ├── data.js         # letters, vocabulary, categories (edit me)
│   ├── storage.js      # localStorage progress + helpers
│   ├── packs.js        # preset + custom flashcard packs
│   ├── naver.js        # shared Naver Dictionary link helper
│   ├── app.js          # navigation, modal, dashboard, toasts
│   ├── dictionary.js   # lazy dictionary loader, search, detail, learner marks
│   ├── hangul.js       # alphabet lesson view + syllable builder/quiz
│   ├── vocab.js        # flashcard view
│   ├── quiz.js         # quiz logic and question builder
│   ├── tutor.js        # structured voice lessons + lesson flow
│   └── talk.js         # free-conversation engine, speech input/output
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
- **Speech input** uses the browser's Web Speech API. Support, language packs, and whether the service needs a connection vary by browser and OS; typing always works as a fallback.
- **Progress is local.** Clearing browser data resets it. There is no account or app backend; the only requests are for the app's own files and the on-demand dictionary file.
- **Dictionary data** comes from the National Institute of Korean Language's Korean Basic Dictionary (한국어기초사전), via the `hac541309/basic_korean_dict` dataset. The dictionary data is CC BY-SA 3.0 (the source dictionary uses CC BY-SA 2.0); the app code is MIT. Credit: National Institute of Korean Language.
- The quiz has 8 questions per round and draws from every pack (preset and custom) each time.

## Tech

Vanilla HTML, CSS, and JavaScript. ES2015+ features (template literals, arrow-free plain functions, `localStorage`). No dependencies, no build step, no trackers.

## Roadmap ideas

- Sentence drills and simple grammar lessons
- Offline install (PWA) and downloadable study sheets

## License

MIT — see [LICENSE](LICENSE).