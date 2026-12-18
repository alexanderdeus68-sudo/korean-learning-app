/* ---------------------------------------------------------------
   Voice tutor — a spoken conversation partner for Korean practice.
   The browser's speech synthesis speaks the tutor and speech
   recognition listens for the learner's answer. Typing works too,
   so the lesson is usable where the microphone isn't.
   --------------------------------------------------------------- */

const TUTOR_SCENARIOS = [
  {
    id: "greetings",
    title: "Hello & thank you",
    emoji: "👋",
    turns: [
      { wordId: "greet-1", kind: "produce" },
      { wordId: "greet-3", kind: "produce" },
      { wordId: "greet-4", kind: "produce" },
      { wordId: "greet-5", kind: "meaning" },
      { wordId: "greet-6", kind: "meaning" },
    ],
  },
  {
    id: "numbers",
    title: "Numbers 1–5",
    emoji: "🔢",
    turns: [
      { wordId: "num-1", kind: "produce" },
      { wordId: "num-2", kind: "produce" },
      { wordId: "num-3", kind: "produce" },
      { wordId: "num-4", kind: "produce" },
      { wordId: "num-5", kind: "produce" },
    ],
  },
  {
    id: "food",
    title: "Food & drink",
    emoji: "🍜",
    turns: [
      { wordId: "food-1", kind: "meaning" },
      { wordId: "food-6", kind: "produce" },
      { wordId: "food-2", kind: "produce" },
      { wordId: "food-3", kind: "meaning" },
      { wordId: "food-5", kind: "produce" },
    ],
  },
  {
    id: "people",
    title: "People",
    emoji: "🙂",
    turns: [
      { wordId: "people-1", kind: "produce" },
      { wordId: "people-4", kind: "produce" },
      { wordId: "people-6", kind: "meaning" },
      { wordId: "people-3", kind: "produce" },
      { wordId: "people-7", kind: "meaning" },
    ],
  },
  {
    id: "town",
    title: "Around town",
    emoji: "🏫",
    turns: [
      { wordId: "town-1", kind: "produce" },
      { wordId: "town-2", kind: "meaning" },
      { wordId: "town-3", kind: "produce" },
      { wordId: "town-4", kind: "meaning" },
      { wordId: "town-5", kind: "produce" },
    ],
  },
];

/* Extra answer spellings a learner may reasonably use. */
const TUTOR_ALIASES = {
  "food-2": ["meal", "rice"],
  "town-5": ["road"],
  "people-5": ["sibling"],
};

const tutorState = {
  phase: "idle", // idle | speaking | listening | processing | ready | done
  scenarioId: TUTOR_SCENARIOS[0].id,
  turns: [],
  turn: 0,
  correct: 0,
  resolved: 0,
  attempts: 0,
  transcript: [],
  mode: "en", // en | ko
  freeMode: true, // true = open conversation by default; false = structured lesson
  muted: false,
  recognition: null,
  recognitionSupported: false,
  speechSupported: false,
  speakTimer: null,
  answerTimer: null,
  speechToken: 0,
};

tutorRefreshCapabilities();

/* ---------------------------------------------------------------
   Lesson content
   --------------------------------------------------------------- */

function tutorGreeting() {
  return tutorState.mode === "ko"
    ? "안녕하세요! 저는 한국어 말하기 선생님이에요. 수업을 고르고, 큰 소리로 대답해 보세요. 제가 듣고 대답할게요."
    : "Hi! I’m your Korean speaking tutor. Pick a lesson, then answer out loud — I’ll listen and reply.";
}

function tutorPrompt(turn) {
  const word = turn.word;
  if (turn.kind === "meaning") {
    return tutorState.mode === "ko"
      ? `“${word.korean}”(${word.roman})는 무슨 뜻이에요?`
      : `What does “${word.korean}” (${word.roman}) mean?`;
  }
  const shortMeaning = tutorPrimaryMeaning(word);
  return tutorState.mode === "ko"
    ? `“${shortMeaning}”를 한국어로 어떻게 말해요?`
    : `How do you say “${shortMeaning}” in Korean?`;
}

function tutorCorrectFeedback(turn) {
  const word = turn.word;
  return tutorState.mode === "ko"
    ? `정확해요! ${word.korean}(${word.roman})는 “${word.meaning}”라는 뜻이에요.`
    : `Exactly! ${word.korean} (${word.roman}) means “${word.meaning}.”`;
}

function tutorTryAgain(turn) {
  const word = turn.word;
  return tutorState.mode === "ko"
    ? `아직이에요. ${word.korean}(${word.roman})예요. 다시 한 번 말해 볼까요?`
    : `Not quite — it’s ${word.korean} (${word.roman}). Try again!`;
}

function tutorReveal(turn) {
  const word = turn.word;
  return tutorState.mode === "ko"
    ? `괜찮아요. 답은 ${word.korean}(${word.roman})이고, 뜻은 “${word.meaning}”예요. 다음 질문으로 갈게요.`
    : `No worries — the answer is ${word.korean} (${word.roman}), meaning “${word.meaning}.” Let’s keep going.`;
}

function tutorNoSpeechLine() {
  return tutorState.mode === "ko"
    ? "못 들었어요. 다시 말해 주세요."
    : "I didn’t catch that. Try again.";
}

function buildTutorTurns(scenario) {
  return scenario.turns
    .map((entry) => {
      const word = VOCAB.find((item) => item.id === entry.wordId);
      return word ? { word, kind: entry.kind } : null;
    })
    .filter(Boolean);
}

function tutorLanguage() {
  return tutorState.mode === "ko" ? "ko-KR" : "en-US";
}

/* ---------------------------------------------------------------
   Answer checking
   --------------------------------------------------------------- */

/* Words learners often pepper around an answer; they don't change it. */
const TUTOR_NOISE_WORDS = new Set([
  "um", "uh", "uhm", "er", "erm", "ah", "oh", "hmm", "well", "like", "actually",
  "the", "a", "an", "korean", "word", "words", "it", "is", "are", "i", "me", "my",
  "think", "means", "mean", "say", "says", "saying", "answer", "to", "for",
]);

function tutorNormalize(value) {
  return String(value)
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tutorCoreWords(answer) {
  return tutorNormalize(answer)
    .split(" ")
    .filter((word) => word && !TUTOR_NOISE_WORDS.has(word))
    .join(" ");
}

function tutorCompact(value) {
  return tutorNormalize(value).replace(/\s/g, "");
}

function tutorPrimaryMeaning(word) {
  return word.meaning
    .split(" / ")[0]
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function tutorAcceptedAnswers(turn) {
  const word = turn.word;
  const aliases = TUTOR_ALIASES[word.id] || [];
  const primary = tutorPrimaryMeaning(word);
  if (turn.kind === "meaning") return [primary, ...aliases];
  return [word.korean, word.roman, primary, ...aliases];
}

function tutorIsCorrect(answer, turn) {
  const candidates = new Set([tutorCompact(answer), tutorCompact(tutorCoreWords(answer))]);
  if (!candidates.size) return false;
  return tutorAcceptedAnswers(turn).some((item) => {
    const target = tutorCompact(item);
    return Boolean(target) && candidates.has(target);
  });
}

/* ---------------------------------------------------------------
   Speech
   --------------------------------------------------------------- */

function tutorRefreshCapabilities() {
  tutorState.speechSupported = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  tutorState.recognitionSupported = typeof SpeechRecognition === "function";
}

function tutorPickVoice(lang) {
  if (!tutorState.speechSupported) return null;
  const voices = window.speechSynthesis.getVoices();
  const prefix = lang === "ko-KR" ? "^ko" : "^en";
  return voices.find((voice) => new RegExp(prefix).test(voice.lang)) || null;
}

function tutorSpeak(text, lang, onDone) {
  const finish = () => {
    window.clearTimeout(tutorState.speakTimer);
    if (typeof onDone === "function") onDone();
  };

  if (!text || !tutorState.speechSupported || tutorState.muted) {
    finish();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.92;
    const voice = tutorPickVoice(lang);
    if (voice) utterance.voice = voice;

    let finished = false;
    utterance.onend = () => {
      if (finished) return;
      finished = true;
      finish();
    };
    utterance.onerror = () => {
      if (finished) return;
      finished = true;
      finish();
    };

    window.speechSynthesis.speak(utterance);
    // Some browsers never fire onend; don't leave the learner stuck.
    tutorState.speakTimer = window.setTimeout(finish, 9000);
  } catch (error) {
    finish();
  }
}

function tutorStopSpeech() {
  tutorState.speechToken += 1;
  window.clearTimeout(tutorState.speakTimer);
  if (tutorState.speechSupported) window.speechSynthesis.cancel();
}

/* ---------------------------------------------------------------
   Speech recognition
   --------------------------------------------------------------- */

function tutorEnsureRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  tutorState.recognitionSupported = typeof SpeechRecognition === "function";
  if (!tutorState.recognitionSupported) return false;

  if (!tutorState.recognition) {
    const recognition = new SpeechRecognition();
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;
    recognition.onresult = tutorHandleResult;
    recognition.onerror = tutorHandleError;
    recognition.onend = tutorHandleEnd;
    tutorState.recognition = recognition;
  }
  return true;
}

function tutorStartListening() {
  if (!tutorEnsureRecognition()) return false;

  const recognition = tutorState.recognition;
  recognition.lang = tutorLanguage();

  try {
    recognition.start();
  } catch (error) {
    // Already started (or the browser refuses); stay in the listening state.
    return true;
  }

  tutorState.phase = "listening";
  render();

  window.clearTimeout(tutorState.answerTimer);
  tutorState.answerTimer = window.setTimeout(() => {
    if (tutorState.phase !== "listening") return;
    try {
      recognition.abort();
    } catch (error) {
      /* ignore */
    }
    tutorNoSpeech(tutorNoSpeechLine());
  }, 20000);

  return true;
}

function tutorStopListening() {
  window.clearTimeout(tutorState.answerTimer);
  tutorState.phase = "ready";
  render();
  if (tutorState.recognition) {
    try {
      tutorState.recognition.stop();
    } catch (error) {
      /* ignore */
    }
  }
}

function tutorHandleResult(event) {
  const result = event.results[event.results.length - 1];
  const text = result && result[0] ? result[0].transcript.trim() : "";
  if (!text) return;
  window.clearTimeout(tutorState.answerTimer);
  tutorSubmit(text);
}

function tutorHandleEnd() {
  if (tutorState.phase !== "listening") return;
  window.clearTimeout(tutorState.answerTimer);
  tutorNoSpeech(tutorNoSpeechLine());
}

function tutorHandleError(event) {
  const code = event.error || "";
  window.clearTimeout(tutorState.answerTimer);

  if (code === "not-allowed" || code === "service-not-allowed") {
    tutorState.phase = "ready";
    render();
    toast("Microphone access is blocked. Allow it in your browser’s site settings, or type your answer.");
    return;
  }

  if (code === "no-speech") {
    tutorNoSpeech(tutorNoSpeechLine());
    return;
  }

  if (code === "audio-capture") {
    tutorState.phase = "ready";
    render();
    toast("No microphone was found. Check your device settings, or type your answer.");
    return;
  }

  if (code === "network") {
    tutorState.phase = "ready";
    render();
    toast("Speech recognition needs an internet connection. You can still type your answer.");
    return;
  }

  if (code === "aborted") return;

  if (tutorState.phase === "listening") {
    tutorState.phase = "ready";
    render();
  }
}

function tutorNoSpeech(message) {
  tutorState.phase = "speaking";
  render();
  const token = ++tutorState.speechToken;
  tutorSpeak(message, tutorLanguage(), () => {
    if (tutorState.phase !== "speaking" || tutorState.speechToken !== token) return;
    tutorState.phase = "ready";
    render();
  });
}

/* ---------------------------------------------------------------
   Lesson flow
   --------------------------------------------------------------- */

function tutorStart(scenarioId) {
  const scenario = TUTOR_SCENARIOS.find((item) => item.id === scenarioId) || TUTOR_SCENARIOS[0];

  tutorStopSpeech();
  window.clearTimeout(tutorState.answerTimer);
  tutorState.scenarioId = scenario.id;
  tutorState.turns = buildTutorTurns(scenario);
  tutorState.turn = 0;
  tutorState.correct = 0;
  tutorState.resolved = 0;
  tutorState.attempts = 0;
  tutorState.transcript = [
    { role: "tutor", text: tutorGreeting(), sub: scenario.title },
  ];
  tutorState.phase = "speaking";
  render();

  const token = ++tutorState.speechToken;
  tutorSpeak(tutorGreeting(), tutorLanguage(), () => {
    if (tutorState.phase !== "speaking" || tutorState.speechToken !== token) return;
    tutorAskTurn();
  });
}

function tutorAskTurn() {
  const turn = tutorState.turns[tutorState.turn];
  if (!turn) {
    tutorFinish();
    return;
  }

  const prompt = tutorPrompt(turn);
  tutorState.transcript.push({ role: "tutor", text: prompt });
  tutorState.phase = "speaking";
  render();

  const token = ++tutorState.speechToken;
  tutorSpeak(prompt, tutorLanguage(), () => {
    if (tutorState.phase !== "speaking" || tutorState.speechToken !== token) return;
    tutorState.phase = "ready";
    render();
  });
}

function tutorSubmit(answer) {
  if (tutorState.phase !== "ready") return;

  const turn = tutorState.turns[tutorState.turn];
  if (!turn) return;

  const clean = String(answer || "").trim();
  if (!clean) return;

  tutorState.transcript.push({ role: "user", text: clean });
  tutorState.phase = "processing";
  render();

  if (tutorIsCorrect(clean, turn)) {
    tutorState.correct += 1;
    tutorState.resolved += 1;
    tutorMarkKnown(turn.word.id);
    tutorState.transcript.push({
      role: "tutor",
      text: tutorCorrectFeedback(turn),
      sub: `${turn.word.example.ko} — ${turn.word.example.en}`,
    });
    tutorState.phase = "speaking";
    render();

    const token = ++tutorState.speechToken;
    tutorSpeak(tutorCorrectFeedback(turn), tutorLanguage(), () => {
      if (tutorState.phase !== "speaking" || tutorState.speechToken !== token) return;
      tutorAdvance();
    });
    return;
  }

  tutorState.attempts += 1;
  const lastTry = tutorState.attempts >= 3;
  const message = lastTry ? tutorReveal(turn) : tutorTryAgain(turn);

  tutorState.transcript.push({ role: "tutor", text: message });
  tutorState.phase = "speaking";
  render();

  const token = ++tutorState.speechToken;
  tutorSpeak(message, tutorLanguage(), () => {
    if (tutorState.phase !== "speaking" || tutorState.speechToken !== token) return;
    if (lastTry) {
      tutorState.resolved += 1;
      tutorAdvance();
    } else {
      tutorState.phase = "ready";
      render();
    }
  });
}

function tutorAdvance() {
  if (tutorState.turn >= tutorState.turns.length - 1) {
    tutorFinish();
    return;
  }

  tutorState.turn += 1;
  const turn = tutorState.turns[tutorState.turn];
  const prompt = tutorPrompt(turn);
  tutorState.transcript.push({ role: "tutor", text: prompt });
  tutorState.phase = "speaking";
  render();

  const token = ++tutorState.speechToken;
  tutorSpeak(prompt, tutorLanguage(), () => {
    if (tutorState.phase !== "speaking" || tutorState.speechToken !== token) return;
    tutorState.phase = "ready";
    render();
  });
}

function tutorFinish() {
  tutorState.phase = "done";
  tutorState.transcript.push({
    role: "tutor",
    text:
      tutorState.mode === "ko"
        ? `수업 끝! ${tutorState.correct}개 중 ${tutorState.resolved}개를 맞혔어요. 잘했어요!`
        : `Lesson complete! You got ${tutorState.correct} of ${tutorState.resolved} correct. Nice work!`,
  });

  progress.tutor.sessions += 1;
  progress.tutor.correct += tutorState.correct;
  progress.tutor.total += tutorState.resolved;
  progress.tutor.lastScenario = tutorState.scenarioId;
  saveProgress(progress);
  render();
}

function tutorMarkKnown(wordId) {
  if (!progress.knownWords.includes(wordId)) {
    progress.knownWords.push(wordId);
    saveProgress(progress);
  }
}

/* ---------------------------------------------------------------
   Controls
   --------------------------------------------------------------- */

function tutorMic() {
  if (tutorState.phase === "idle") {
    tutorStart(tutorState.scenarioId);
    return;
  }
  if (tutorState.phase === "done") return;
  if (tutorState.phase === "listening") {
    tutorStopListening();
    return;
  }
  if (tutorState.phase === "ready") {
    if (!tutorStartListening()) {
      const input = document.getElementById("talk-input");
      if (input) input.focus();
      toast("Speech recognition isn’t available in this browser. Type your answer instead.");
    }
  }
}

function tutorSend() {
  const input = document.getElementById("talk-input");
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;

  if (tutorState.phase === "idle") {
    tutorStart(tutorState.scenarioId);
    return;
  }
  if (tutorState.phase !== "ready") return;

  input.value = "";
  tutorSubmit(text);
}

function tutorSetMode(mode) {
  if (mode !== "ko" && mode !== "en") return;
  if (tutorState.mode === mode) return;

  tutorState.mode = mode;
  if (tutorState.phase === "idle" || tutorState.phase === "done") {
    render();
    return;
  }

  // Prompts are language-specific, so restart the lesson in the new language.
  tutorStart(tutorState.scenarioId);
  toast(`Tutor switched to ${mode === "ko" ? "Korean" : "English"}.`);
}

function tutorToggleMute() {
  tutorState.muted = !tutorState.muted;
  render();
  toast(tutorState.muted ? "Tutor voice muted." : "Tutor voice on.");
}

function tutorReplay(text) {
  if (!text) return;
  tutorSpeak(text, tutorLanguage(), null);
}

function tutorPause() {
  tutorStopSpeech();
  window.clearTimeout(tutorState.answerTimer);
  if (tutorState.recognition) {
    try {
      tutorState.recognition.abort();
    } catch (error) {
      /* ignore */
    }
  }
  if (["speaking", "listening", "processing"].includes(tutorState.phase)) {
    tutorState.phase = "ready";
  }
}

function tutorTotals() {
  const tutor = progress.tutor || { sessions: 0, correct: 0, total: 0 };
  return {
    sessions: tutor.sessions || 0,
    correct: tutor.correct || 0,
    total: tutor.total || 0,
  };
}

function resetTutorState() {
  tutorStopSpeech();
  window.clearTimeout(tutorState.answerTimer);
  tutorState.phase = "idle";
  tutorState.scenarioId = TUTOR_SCENARIOS[0].id;
  tutorState.turns = [];
  tutorState.turn = 0;
  tutorState.correct = 0;
  tutorState.resolved = 0;
  tutorState.attempts = 0;
  tutorState.transcript = [];
  tutorState.freeMode = true;
}

/* ---------------------------------------------------------------
   Rendering
   --------------------------------------------------------------- */

function tutorBubble(bubble) {
  if (bubble.role === "user") {
    return `<div class="talk-bubble user"><div class="talk-bubble-text">${escapeHtml(bubble.text)}</div></div>`;
  }
  return `
    <div class="talk-bubble tutor">
      <div class="talk-bubble-text">${escapeHtml(bubble.text)}</div>
      ${bubble.sub ? `<div class="talk-bubble-sub">${escapeHtml(bubble.sub)}</div>` : ""}
      <button class="talk-replay" data-action="tutor-replay" data-speech="${escapeHtml(bubble.text)}"
        aria-label="Replay tutor voice">🔊 Listen</button>
    </div>
  `;
}

function talkView() {
  if (tutorState.freeMode) return freeTalkView();
  if (tutorState.phase === "done") return talkResultView();

  const totals = tutorTotals();
  const listening = tutorState.phase === "listening";
  const busy = ["speaking", "processing"].includes(tutorState.phase);
  const ready = tutorState.phase === "ready";
  const idle = tutorState.phase === "idle";

  let micLabel = "Tap to answer";
  let micIcon = "🎤";
  let micDisabled = busy;

  if (tutorState.phase === "idle") {
    micLabel = "Start talking";
    micIcon = "🎤";
    micDisabled = false;
  } else if (listening) {
    micLabel = "Listening… tap to stop";
    micIcon = "■";
    micDisabled = false;
  } else if (busy) {
    micLabel = tutorState.phase === "processing" ? "Checking…" : "Tutor is speaking…";
    micIcon = tutorState.phase === "processing" ? "⏳" : "🔈";
  } else if (tutorState.phase === "done") {
    micLabel = "Done";
    micIcon = "✓";
    micDisabled = true;
  }

  const inputPlaceholder = idle
    ? "Tap Start talking to begin"
    : "Type your answer, or use the mic";
  const inputDisabled = busy || idle;

  const supportNote = !tutorState.recognitionSupported
    ? "Speech recognition isn’t supported in this browser, so type your answers — the tutor still speaks."
    : "Works best in Chrome or Edge. Allow microphone access when your browser asks.";

  const koVoiceWarning =
    tutorState.mode === "ko" && tutorState.speechSupported && !tutorHasVoice("ko-KR")
      ? " No Korean voice is installed, so Korean may sound like a different language. Add one in your system settings."
      : "";

  return `
    <div class="view-head">
      <div>
        <p class="eyebrow">Voice tutor</p>
        <h1>Just talk to it</h1>
        <p class="view-sub">Pick a lesson, choose Korean or English, and answer out loud. The tutor listens, replies, and speaks back — typing works too.</p>
      </div>
      <div class="quiz-score-pill">${tutorState.mode === "ko" ? "한국어" : "English"} tutor</div>
    </div>

    <div class="talk-layout">
      <section class="card talk-card" aria-label="Voice conversation">
        <div class="talk-toolbar">
          <button class="btn ghost small" data-action="go-view" data-view="dictionary">Dictionary</button>
          <button class="btn ghost small" data-action="tutor-free">Free talk</button>
          <div class="seg" role="group" aria-label="Tutor language">
            <button class="seg-btn ${tutorState.mode === "ko" ? "is-active" : ""}"
              data-action="tutor-mode" data-mode="ko" aria-pressed="${tutorState.mode === "ko"}">한국어</button>
            <button class="seg-btn ${tutorState.mode === "en" ? "is-active" : ""}"
              data-action="tutor-mode" data-mode="en" aria-pressed="${tutorState.mode === "en"}">English</button>
          </div>
          <button class="icon-btn" data-action="tutor-mute" aria-pressed="${tutorState.muted}"
            aria-label="${tutorState.muted ? "Unmute tutor voice" : "Mute tutor voice"}">${tutorState.muted ? "🔇" : "🔊"}</button>
        </div>

        <div class="talk-transcript" id="talk-transcript" role="log" aria-live="polite">
          ${tutorState.transcript.length
            ? tutorState.transcript.map(tutorBubble).join("")
            : `<p class="talk-empty">The tutor will speak here. Tap the microphone and answer out loud.</p>`}
        </div>

        <div class="talk-controls">
          <button class="talk-mic ${listening ? "is-listening" : ""}" data-action="tutor-mic"
            ${micDisabled ? "disabled" : ""}
            aria-label="${micLabel}">
            <span class="talk-mic-icon" aria-hidden="true">${micIcon}</span>
            <span class="talk-mic-label">${micLabel}</span>
          </button>
          <div class="talk-input-row">
            <input id="talk-input" type="text" placeholder="${inputPlaceholder}" value=""
              ${inputDisabled ? "disabled" : ""} autocomplete="off" enterkeyhint="send">
            <button class="btn primary" data-action="tutor-send" ${inputDisabled ? "disabled" : ""}>Send</button>
          </div>
        </div>

        <p class="hint talk-hint">${supportNote}${koVoiceWarning} You can also tap 🔊 on any tutor bubble to hear it again.</p>
      </section>

      <aside class="talk-side">
        <div class="card">
          <div class="card-head">
            <h2 class="card-title">Lessons</h2>
          </div>
          <div class="talk-lessons">
            ${TUTOR_SCENARIOS.map((scenario) => `
              <button class="talk-lesson ${tutorState.scenarioId === scenario.id ? "is-active" : ""}"
                data-action="tutor-scenario" data-id="${scenario.id}">
                <span class="talk-lesson-emoji" aria-hidden="true">${scenario.emoji}</span>
                <span class="talk-lesson-text">
                  <span class="talk-lesson-title">${escapeHtml(scenario.title)}</span>
                  <span class="talk-lesson-meta">${scenario.turns.length} answers</span>
                </span>
              </button>
            `).join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <h2 class="card-title">Your progress</h2>
            <span class="pill">${totals.sessions} session${totals.sessions === 1 ? "" : "s"}</span>
          </div>
          <p class="talk-stat-line"><strong>${totals.correct}</strong> / ${totals.total} correct in voice lessons</p>
          <p class="talk-stat-meta">
            ${tutorState.phase !== "idle" && tutorState.phase !== "done"
              ? `This lesson: ${tutorState.correct} / ${tutorState.turns.length}`
              : "Start a lesson to see your score here."}
          </p>
        </div>

        <div class="card tip-card">
          <p class="eyebrow">Good to know</p>
          <p class="tip-text">Speak a little slower than you think you need to, and pause at the end of your answer. If the tutor misses you, tap the mic again or type the answer.</p>
          <p class="talk-privacy">Audio is handled by your browser’s speech service. This app doesn’t send audio to its own server.</p>
        </div>
      </aside>
    </div>
  `;
}

function tutorHasVoice(lang) {
  if (!tutorState.speechSupported) return false;
  const prefix = lang === "ko-KR" ? "^ko" : "^en";
  return window.speechSynthesis.getVoices().some((voice) => new RegExp(prefix).test(voice.lang));
}

function talkResultView() {
  const scenario = TUTOR_SCENARIOS.find((item) => item.id === tutorState.scenarioId) || TUTOR_SCENARIOS[0];
  const total = Math.max(tutorState.turns.length, 1);
  const score = tutorState.correct;
  const pct = Math.round((score / total) * 100);
  const totals = tutorTotals();
  const nextIndex = (TUTOR_SCENARIOS.findIndex((item) => item.id === scenario.id) + 1) % TUTOR_SCENARIOS.length;
  const next = TUTOR_SCENARIOS[nextIndex];

  let message = "Good effort. Review the flashcards and try one more time.";
  if (pct >= 60) message = "Good job — one more round and it’ll stick.";
  if (pct === 100) message = "Perfect score — you sound natural!";

  return `
    <div class="view-head compact">
      <div>
        <p class="eyebrow">Lesson complete</p>
        <h1>Results</h1>
      </div>
      <div class="quiz-score-pill">Overall: ${totals.correct} / ${totals.total}</div>
    </div>

    <section class="card talk-result">
      <div class="score-ring" style="--pct:${pct}">
        <div class="score-ring-inner">
          <span class="score-number">${score}</span>
          <span class="score-total">/ ${total}</span>
        </div>
      </div>
      <h2>${message}</h2>
      <p class="view-sub">${score} of ${total} answers correct in “${escapeHtml(scenario.title)}”. ${totals.sessions} voice lesson${totals.sessions === 1 ? "" : "s"} logged.</p>
      <div class="result-actions">
        <button class="btn primary" data-action="tutor-scenario" data-id="${scenario.id}">Practice again</button>
        <button class="btn ghost" data-action="tutor-scenario" data-id="${next.id}">Next: ${escapeHtml(next.title)}</button>
        <button class="btn ghost" data-action="go-view" data-view="dashboard">Back to home</button>
      </div>
    </section>
  `;
}