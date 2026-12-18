/* ---------------------------------------------------------------
   App shell, navigation, progress, and the letter detail modal.
   Views live in hangul.js, vocab.js, and quiz.js.
   --------------------------------------------------------------- */

const state = {
  view: "dashboard",
  hangulTab: "consonants",
  vocabCategory: "All",
  cardIndex: 0,
  flipped: false,
  quiz: null,
  talk: null,
};

let progress = touchStudyDate(loadProgress());

const appEl = document.getElementById("app");
const modalEl = document.getElementById("modal");
const modalContent = modalEl.querySelector(".modal");
const toastEl = document.getElementById("toast");
const streakEl = document.getElementById("streak");

let toastTimer = null;
let koVoice = null;
let enVoice = null;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

function init() {
  if (typeof initTalkSettings === "function") initTalkSettings();
  document.addEventListener("click", handleClick);
  document.addEventListener("keydown", handleKeydown);
  modalEl.addEventListener("click", (event) => {
    if (event.target === modalEl) closeModal();
  });
  loadVoices();
  render();
}

function render() {
  updateTabs();
  renderStreak();

  if (state.view === "dashboard") appEl.innerHTML = dashboardView();
  else if (state.view === "hangul") appEl.innerHTML = hangulView();
  else if (state.view === "vocab") appEl.innerHTML = vocabView();
  else if (state.view === "dictionary") {
    appEl.innerHTML =
      typeof dictionaryView === "function"
        ? dictionaryView()
        : '<div class="view-head"><div><p class="eyebrow">Reference</p><h1>Dictionary</h1><p class="view-sub">The dictionary view could not be loaded. Please refresh the page.</p></div></div>';
  }
  else if (state.view === "quiz") appEl.innerHTML = quizView();
  else if (state.view === "talk") appEl.innerHTML = talkView();

  if (state.view === "talk") {
    const transcript = document.getElementById("talk-transcript");
    if (transcript) transcript.scrollTop = transcript.scrollHeight;
  }
}

function updateTabs() {
  document.querySelectorAll(".tab").forEach((tab) => {
    const active = tab.dataset.view === state.view;
    tab.classList.toggle("is-active", active);
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  });
}

function renderStreak() {
  const days = progress.streak || 0;
  streakEl.innerHTML = `<span aria-hidden="true">🔥</span> ${days} day${days === 1 ? "" : "s"}`;
}

function setView(view) {
  if (view !== "talk" && tutorState.phase !== "idle") tutorPause();

  if (view !== "quiz" && state.view === "quiz" && state.quiz && state.quiz.finished) {
    state.quiz = null;
  }

  state.view = view;
  if (view === "vocab") {
    const deck = currentDeck();
    state.cardIndex = Math.min(state.cardIndex, Math.max(deck.length - 1, 0));
    state.flipped = false;
  }
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function countLearnedLetters() {
  return progress.learnedLetters.filter((id) => HANGUL_LETTERS.some((letter) => letter.id === id)).length;
}

function countKnownWords() {
  const knownIds = new Set(getAllStudyWords().map((word) => word.id));
  return progress.knownWords.filter((id) => knownIds.has(id)).length;
}

function tutorQuickMeta() {
  const tutor = progress.tutor || { sessions: 0, correct: 0, total: 0 };
  const sessions = tutor.sessions || 0;
  if (!sessions) return "No voice lessons yet";
  const correct = tutor.correct || 0;
  const total = tutor.total || 0;
  return `${correct} / ${total} correct · ${sessions} session${sessions === 1 ? "" : "s"}`;
}

function currentDeck() {
  const pack = getActivePack();
  return pack ? pack.words : [];
}

/* ---------------------------------------------------------------
   Click handling
   --------------------------------------------------------------- */

function handleClick(event) {
  const trigger = event.target.closest("[data-action]");
  if (!trigger) return;

  switch (trigger.dataset.action) {
    case "go-view":
      setView(trigger.dataset.view);
      break;
    case "open-letter":
      openLetter(trigger.dataset.id);
      break;
    case "close-modal":
      closeModal();
      break;
    case "mark-letter":
      markLetter(trigger.dataset.id);
      break;
    case "listen":
      speak(trigger.dataset.text);
      break;
    case "listen-word":
      speak(trigger.dataset.ko);
      break;
    case "flip-card":
      if (event.target.closest("a")) return;
      state.flipped = !state.flipped;
      render();
      break;
    case "prev-card":
      goPreviousCard();
      break;
    case "next-card":
      goNextCard();
      break;
    case "set-category":
      state.vocabCategory = trigger.dataset.category;
      state.cardIndex = 0;
      state.flipped = false;
      render();
      break;
    case "know-word":
      knowWord(trigger.dataset.id);
      break;
    case "review-word":
      goNextCard();
      break;
    case "set-hangul-tab":
      state.hangulTab = trigger.dataset.tab;
      render();
      break;
    case "dict-open-word":
      openDictionaryWord(trigger.dataset.word);
      break;
    case "dict-close":
      closeDictionaryDetail();
      break;
    case "dict-known":
      toggleDictionaryStatus(trigger.dataset.word, "known");
      break;
    case "dict-review":
      toggleDictionaryStatus(trigger.dataset.word, "review");
      break;
    case "dict-random":
      randomDictionaryWord();
      break;
    case "dict-clear":
      clearDictionarySearch();
      break;
    case "dict-retry":
      retryDictionaryLoad();
      break;
    case "dict-listen":
      speak(trigger.dataset.text, "ko-KR");
      break;
    case "start-quiz":
      startQuiz();
      break;
    case "answer-quiz":
      answerQuiz(Number(trigger.dataset.index));
      break;
    case "next-question":
      nextQuestion();
      break;
    case "retry-quiz":
      startQuiz();
      break;
    case "reset-progress":
      resetProgress();
      break;
    case "tutor-mode":
      tutorSetMode(trigger.dataset.mode);
      break;
    case "tutor-mute":
      tutorToggleMute();
      break;
    case "tutor-scenario":
      tutorStart(trigger.dataset.id);
      break;
    case "tutor-mic":
      tutorMic();
      break;
    case "tutor-send":
      tutorSend();
      break;
    case "tutor-replay":
      tutorReplay(trigger.dataset.speech);
      break;
    case "tutor-free":
      tutorState.freeMode = true;
      render();
      break;
    case "tutor-lesson":
      tutorState.freeMode = false;
      render();
      break;
    case "free-to-lesson":
      tutorState.freeMode = false;
      render();
      break;
    case "free-start":
      startTalk();
      break;
    case "free-send": {
      const input = document.getElementById("talk-input");
      submitTalk(input ? input.value : "", true);
      break;
    }
    case "free-mic":
      toggleListening();
      break;
    case "free-set-lang":
      getTalk().tutorLang = trigger.dataset.lang;
      saveTalkSettings(getTalk());
      render();
      break;
    case "free-set-mic":
      getTalk().micLang = trigger.dataset.lang;
      saveTalkSettings(getTalk());
      render();
      break;
    case "free-toggle": {
      const talk = getTalk();
      const key = trigger.dataset.toggle;
      talk[key] = !talk[key];
      saveTalkSettings(talk);
      trigger.setAttribute("aria-pressed", String(talk[key]));
      const mark = trigger.querySelector("span[aria-hidden]");
      if (mark) mark.textContent = talk[key] ? "✓" : "○";
      if (!talk[key] && "speechSynthesis" in window) window.speechSynthesis.cancel();
      break;
    }
    case "free-use-prompt":
      useTalkPrompt(trigger.dataset.prompt);
      break;
    case "free-replay":
      speakTutorReply({ ko: trigger.dataset.ko, en: trigger.dataset.en }, true);
      break;
    default:
      break;
  }
}

function handleKeydown(event) {
  if (event.key === "Escape" && !modalEl.hidden) {
    closeModal();
    return;
  }

  if (event.key === "Escape" && tutorState.phase === "listening") {
    tutorStopListening();
    return;
  }

  if (event.target && event.target.id === "talk-input") {
    if (event.key === "Enter") {
      event.preventDefault();
      if (tutorState.freeMode) submitTalk(event.target.value, true);
      else tutorSend();
    }
    return;
  }

  if (state.view !== "vocab") return;
  if (event.target.closest("button, a, input, textarea, select")) return;

  if (event.key === " " || event.key === "Enter") {
    const card = document.querySelector(".flashcard");
    if (card && card.contains(event.target)) {
      event.preventDefault();
      state.flipped = !state.flipped;
      render();
    }
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    goNextCard();
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    goPreviousCard();
  }
}

/* ---------------------------------------------------------------
   Letter modal
   --------------------------------------------------------------- */

function openLetter(id) {
  const letter = HANGUL_LETTERS.find((item) => item.id === id);
  if (!letter) return;

  const learned = progress.learnedLetters.includes(id);

  modalContent.innerHTML = `
    <button class="modal-close" data-action="close-modal" aria-label="Close dialog">×</button>
    <p class="eyebrow">Hangul letter</p>
    <div class="letter-hero" aria-hidden="true">${letter.char}</div>
    <h2 id="modal-title">${escapeHtml(letter.name)}</h2>
    <p class="letter-sound">${escapeHtml(letter.sound)}</p>
    <p class="letter-tip">${escapeHtml(letter.tip)}</p>
    <div class="example-card">
      <div class="example-ko">${escapeHtml(letter.example.ko)}</div>
      <div class="example-roman">${escapeHtml(letter.example.roman)}</div>
      <div class="example-meaning">${escapeHtml(letter.example.meaning)}</div>
    </div>
    <div class="modal-actions">
      <button class="btn ghost" data-action="listen" data-text="${escapeHtml(letter.example.ko)}">🔊 Listen</button>
      <a class="btn ghost small" href="${naverUrl(letter.example.ko)}" target="_blank" rel="noopener noreferrer">Naver</a>
      ${learned
        ? '<span class="learned-badge">✓ Learned</span>'
        : `<button class="btn primary" data-action="mark-letter" data-id="${letter.id}">Mark as learned</button>`}
    </div>
  `;

  modalEl.hidden = false;
  document.body.classList.add("modal-open");
  const closeButton = modalContent.querySelector(".modal-close");
  if (closeButton) closeButton.focus();
}

function closeModal() {
  modalEl.hidden = true;
  modalContent.innerHTML = "";
  document.body.classList.remove("modal-open");
}

function markLetter(id) {
  if (!progress.learnedLetters.includes(id)) {
    progress.learnedLetters.push(id);
    saveProgress(progress);
  }
  closeModal();
  render();
  toast("Letter added to your progress.");
}

/* ---------------------------------------------------------------
   Flashcard actions
   --------------------------------------------------------------- */

function goNextCard() {
  const deck = currentDeck();
  if (!deck.length) return;
  state.cardIndex = (state.cardIndex + 1) % deck.length;
  state.flipped = false;
  render();
}

function goPreviousCard() {
  const deck = currentDeck();
  if (!deck.length) return;
  state.cardIndex = (state.cardIndex - 1 + deck.length) % deck.length;
  state.flipped = false;
  render();
}

function knowWord(id) {
  const word = findStudyWord(id);
  if (!word) return;

  if (!progress.knownWords.includes(id)) {
    progress.knownWords.push(id);
    saveProgress(progress);
  }
  goNextCard();
  toast(`“${word.meaning}” marked as known.`);
}

/* ---------------------------------------------------------------
   Toast + speech
   --------------------------------------------------------------- */

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove("is-visible"), 2400);
}

function loadVoices() {
  if (!("speechSynthesis" in window)) return;

  const updateVoice = () => {
    const voices = window.speechSynthesis.getVoices();
    koVoice = voices.find((voice) => /^ko/i.test(voice.lang)) || null;
    enVoice = voices.find((voice) => /^en/i.test(voice.lang)) || null;
  };

  updateVoice();
  window.speechSynthesis.addEventListener("voiceschanged", updateVoice);
}

function voiceFor(lang) {
  const prefix = String(lang || "ko").slice(0, 2).toLowerCase();
  if (prefix === "en") return enVoice;
  return koVoice;
}

function speakParts(parts) {
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance !== "function") return;
  if (!parts || !parts.length) return;

  window.speechSynthesis.cancel();
  parts.forEach((part) => {
    const lang = part.lang || "ko-KR";
    const utterance = new SpeechSynthesisUtterance(part.text);
    utterance.lang = lang;
    utterance.rate = part.rate || 0.92;
    const voice = voiceFor(lang);
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  });
}

function speak(text, lang) {
  if (!text || !("speechSynthesis" in window)) return;
  speakParts([{ text, lang: lang || "ko-KR" }]);
}

/* ---------------------------------------------------------------
   Dashboard
   --------------------------------------------------------------- */

function dashboardView() {
  const learnedCount = countLearnedLetters();
  const knownCount = countKnownWords();
  const quizzes = progress.quizzes || [];
  const best = quizzes.length
    ? quizzes.reduce((top, quiz) => (quiz.score > top.score ? quiz : top), quizzes[0])
    : null;

  return `
    <section class="hero">
      <div class="hero-text">
        <p class="eyebrow light">Korean learning, made simple</p>
        <h1>한국어, <em>조금씩.</em></h1>
        <p class="hero-sub">Get to grips with Hangul, grow your vocabulary one card at a time, and check what you remember with a quick quiz.</p>
        <div class="hero-actions">
          <button class="btn primary-light" data-action="go-view" data-view="hangul">Start with Hangul</button>
          <button class="btn ghost-light" data-action="go-view" data-view="vocab">Study flashcards</button>
          <button class="btn ghost-light" data-action="go-view" data-view="talk">Talk to the tutor</button>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="hero-syllable">한글</div>
        <div class="hero-tag">han-geul · the Korean alphabet</div>
      </div>
    </section>

    <section class="stats" aria-label="Progress summary">
      <div class="stat">
        <span class="stat-number">${learnedCount}<span class="stat-total">/${TOTAL_LETTERS}</span></span>
        <span class="stat-label">Hangul letters</span>
      </div>
      <div class="stat">
        <span class="stat-number">${knownCount}<span class="stat-total">/${totalStudyWords()}</span></span>
        <span class="stat-label">Words known</span>
      </div>
      <div class="stat">
        <span class="stat-number">${quizzes.length}</span>
        <span class="stat-label">Quizzes taken</span>
      </div>
      <div class="stat">
        <span class="stat-number">${progress.streak || 0}</span>
        <span class="stat-label">Day streak</span>
      </div>
    </section>

    <section class="dash-grid">
      <div class="card">
        <div class="card-head">
          <h2 class="card-title">Continue learning</h2>
          <span class="pill">${best ? `Best ${best.score}/${best.total}` : "No quizzes yet"}</span>
        </div>

        <div class="quick-row">
          <div class="quick-text">
            <p class="quick-title">Talk to the tutor</p>
            <p class="quick-meta">${tutorQuickMeta()}</p>
          </div>
          <button class="btn ghost small" data-action="go-view" data-view="talk">Open</button>
        </div>

        <div class="quick-row">
          <div class="quick-text">
            <p class="quick-title">Hangul alphabet</p>
            <p class="quick-meta">${learnedCount} of ${TOTAL_LETTERS} letters learned</p>
          </div>
          <button class="btn ghost small" data-action="go-view" data-view="hangul">Open</button>
        </div>

        <div class="quick-row">
          <div class="quick-text">
            <p class="quick-title">Vocabulary flashcards</p>
            <p class="quick-meta">${knownCount} of ${totalStudyWords()} words known</p>
          </div>
          <button class="btn ghost small" data-action="go-view" data-view="vocab">Open</button>
        </div>

        <div class="quick-row">
          <div class="quick-text">
            <p class="quick-title">Dictionary</p>
            <p class="quick-meta">Search 70,000+ entries by Korean, English, or romanization</p>
          </div>
          <button class="btn ghost small" data-action="go-view" data-view="dictionary">Open</button>
        </div>

        <div class="quick-row">
          <div class="quick-text">
            <p class="quick-title">Mixed quiz</p>
            <p class="quick-meta">${best ? `Last best: ${best.score} out of ${best.total}` : "8 questions on letters and words"}</p>
          </div>
          <button class="btn ghost small" data-action="go-view" data-view="quiz">Open</button>
        </div>
      </div>

      <aside class="card tip-card">
        <p class="eyebrow">Did you know?</p>
        <p class="tip-text">Hangul is a featural alphabet — the shapes of the letters hint at how the sounds are made. Most Korean syllables are built from an initial consonant, a vowel, and sometimes a final consonant, stacked into one block.</p>
        <div class="tip-art" aria-hidden="true">한</div>
        <p class="tip-example">한 = ㅎ + ㅏ + ㄴ<span>h an · “han”</span></p>
      </aside>
    </section>

    <div class="dashboard-foot">
      <button class="link-button" data-action="reset-progress">Reset all progress</button>
      <p>Progress is saved in this browser only.</p>
    </div>
  `;
}

function resetProgress() {
  const confirmed = window.confirm(
    "Reset all progress? This clears learned letters, known words, quiz history, and voice tutor progress."
  );
  if (!confirmed) return;

  progress = defaultProgress();
  saveProgress(progress);
  state.quiz = null;
  state.cardIndex = 0;
  state.flipped = false;
  if (typeof resetTutorState === "function") resetTutorState();
  if (typeof resetFreeTalk === "function") resetFreeTalk();
  closeModal();
  render();
  toast("Progress reset. Starting fresh!");
}