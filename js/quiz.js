/* Mixed quiz: Hangul letter sounds plus vocabulary meaning/recognition. */

function quizView() {
  if (!state.quiz) return quizStartView();
  if (state.quiz.index >= state.quiz.questions.length) return quizResultView();
  return quizQuestionView();
}

function quizStartView() {
  const best = bestQuiz();
  const taken = (progress.quizzes || []).length;

  return `
    <div class="view-head">
      <div>
        <p class="eyebrow">Check yourself</p>
        <h1>Quiz time</h1>
        <p class="view-sub">Eight quick questions mixing Hangul sounds and words from every pack. Choose an answer and get instant feedback.</p>
      </div>
      <div class="card quiz-start-card">
        <p class="quiz-start-label">Best score</p>
        <p class="quiz-start-score">${best ? `${best.score} / ${best.total}` : "—"}</p>
        <p class="quiz-start-meta">${taken} ${taken === 1 ? "quiz" : "quizzes"} taken · ${totalStudyWords()} words across all packs</p>
        <button class="btn primary wide" data-action="start-quiz">Start quiz</button>
      </div>
    </div>
  `;
}

function quizQuestionView() {
  const total = state.quiz.questions.length;
  const question = state.quiz.questions[state.quiz.index];
  const correctCount = state.quiz.questions.filter(
    (item) => item.answered && item.choice === item.correct
  ).length;
  const answered = question.answered;
  const progressPct = (state.quiz.index / total) * 100;

  return `
    <div class="view-head compact">
      <div>
        <p class="eyebrow">Question ${state.quiz.index + 1} of ${total}</p>
        <h1>Quick check</h1>
      </div>
      <div class="quiz-score-pill">${correctCount} correct so far</div>
    </div>

    <div class="progress quiz-progress"><span style="width:${progressPct}%"></span></div>

    <div class="quiz-card card">
      ${question.type === "letter" ? `<div class="quiz-letter" aria-hidden="true">${question.char}</div>` : ""}
      <p class="quiz-prompt">${escapeHtml(question.prompt)}</p>
      ${question.sub ? `<p class="quiz-sub">${escapeHtml(question.sub)}</p>` : ""}
      ${question.word ? `<p class="quiz-link-row">${naverLink(question.word, "Naver", "quiz-naverb")}</p>` : ""}

      <div class="quiz-options">
        ${question.options
          .map(
            (option, index) => {
              let className = "quiz-option";
              if (answered) {
                if (index === question.correct) className += " is-correct";
                else if (index === question.choice) className += " is-incorrect";
              }
              return `
                <button class="${className}" data-action="answer-quiz" data-index="${index}" ${answered ? "disabled" : ""}>
                  <span class="option-key">${String.fromCharCode(65 + index)}</span>
                  <span class="option-text">${escapeHtml(option)}</span>
                </button>
              `;
            }
          )
          .join("")}
      </div>

      ${answered ? feedbackMarkup(question) : ""}
    </div>
  `;
}

function feedbackMarkup(question) {
  const correct = question.choice === question.correct;
  const isLast = state.quiz.index === state.quiz.questions.length - 1;

  return `
    <div class="quiz-feedback ${correct ? "is-correct" : "is-incorrect"}">
      <strong>${correct ? "✓ Correct" : "Not quite"}</strong>
      <p>${escapeHtml(question.note)}</p>
      ${(question.answerWord || question.word)
        ? `<p>${naverLink(question.answerWord || question.word, "Look up in Naver", "naver-inline")}</p>`
        : ""}
    </div>
    <div class="quiz-next-row">
      <button class="btn primary" data-action="next-question">${isLast ? "See results" : "Next question"}</button>
    </div>
  `;
}

function quizResultView() {
  const questions = state.quiz.questions;
  const score = questions.filter((question) => question.answered && question.choice === question.correct).length;
  const total = questions.length;
  const pct = Math.round((score / total) * 100);
  const best = bestQuiz();

  let message = "Keep going. The flashcards are a good place to review.";
  if (score === total) message = "Perfect score! You're on a roll.";
  else if (pct >= 75) message = "Nice work — that's a solid score.";
  else if (pct >= 50) message = "Good start. Review the cards and try again.";

  return `
    <div class="view-head compact">
      <div>
        <p class="eyebrow">Quiz complete</p>
        <h1>Results</h1>
      </div>
      <div class="quiz-score-pill">${best ? `Best: ${best.score}/${best.total}` : "Take it again"}</div>
    </div>

    <div class="quiz-result card">
      <div class="score-ring" style="--pct:${pct}">
        <div class="score-ring-inner">
          <span class="score-number">${score}</span>
          <span class="score-total">/ ${total}</span>
        </div>
      </div>
      <h2>${message}</h2>
      <p class="view-sub">${score} of ${total} answers correct.${best && best.score === score && best.score > 0 ? " That's your best score." : ""}</p>
      <div class="result-actions">
        <button class="btn primary" data-action="retry-quiz">Try again</button>
        <button class="btn ghost" data-action="go-view" data-view="dashboard">Back to home</button>
      </div>
    </div>
  `;
}

function bestQuiz() {
  const quizzes = progress.quizzes || [];
  if (!quizzes.length) return null;
  return quizzes.reduce((best, quiz) => (quiz.score > best.score ? quiz : best), quizzes[0]);
}

function startQuiz() {
  state.quiz = {
    questions: buildQuiz(8),
    index: 0,
  };
  setView("quiz");
}

function answerQuiz(index) {
  const question = state.quiz.questions[state.quiz.index];
  if (!question || question.answered) return;

  question.answered = true;
  question.choice = index;

  if (state.quiz.index === state.quiz.questions.length - 1) finishQuiz();
  render();
}

function finishQuiz() {
  const score = state.quiz.questions.filter(
    (question) => question.answered && question.choice === question.correct
  ).length;

  progress.quizzes.push({
    date: new Date().toISOString(),
    score,
    total: state.quiz.questions.length,
  });
  state.quiz.finished = true;
  saveProgress(progress);
}

function nextQuestion() {
  if (!state.quiz) return;
  state.quiz.index += 1;
  render();
}

function shuffle(array) {
  const copy = array.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuiz(count = 8) {
  const questions = [];
  const usedWords = new Set();
  const studyWords = getAllStudyWords();
  const shuffledWords = shuffle(studyWords);

  // Three questions: what does this Korean word mean?
  shuffledWords.filter((word) => !usedWords.has(word.id)).slice(0, 3).forEach((word) => {
    usedWords.add(word.id);
    const wrong = shuffle(studyWords.filter((item) => item.id !== word.id))
      .map((item) => item.meaning)
      .filter((meaning, index, array) => array.indexOf(meaning) === index && meaning !== word.meaning)
      .slice(0, 3);

    const options = shuffle([word.meaning, ...wrong]);
    questions.push({
      type: "meaning",
      prompt: word.korean,
      sub: word.roman,
      word: word.korean,
      options,
      correct: options.indexOf(word.meaning),
      note: `${word.korean} (${word.roman}) means ${word.meaning}.`,
      answered: false,
      choice: null,
    });
  });

  // Two questions: which Korean word matches this English meaning?
  shuffledWords.filter((word) => !usedWords.has(word.id)).slice(0, 2).forEach((word) => {
    usedWords.add(word.id);
    const wrong = shuffle(studyWords.filter((item) => item.id !== word.id))
      .map((item) => item.korean)
      .filter((korean, index, array) => array.indexOf(korean) === index && korean !== word.korean)
      .slice(0, 3);

    const options = shuffle([word.korean, ...wrong]);
    questions.push({
      type: "identify",
      prompt: `What is the Korean word for “${word.meaning}”?`,
      sub: "",
      answerWord: word.korean,
      options,
      correct: options.indexOf(word.korean),
      note: `“${word.meaning}” is ${word.korean} (${word.roman}).`,
      answered: false,
      choice: null,
    });
  });

  // Three questions: what sound does this Hangul letter make?
  const soundPool = shuffle(HANGUL_LETTERS.map((letter) => letter.sound))
    .filter((sound, index, array) => array.indexOf(sound) === index);

  shuffle(HANGUL_LETTERS).slice(0, 3).forEach((letter) => {
    const wrong = shuffle(soundPool.filter((sound) => sound !== letter.sound)).slice(0, 3);
    const options = shuffle([letter.sound, ...wrong]);
    questions.push({
      type: "letter",
      char: letter.char,
      prompt: "What sound does this letter make?",
      sub: letter.name,
      options,
      correct: options.indexOf(letter.sound),
      note: `${letter.char} is ${letter.name}. Its sound is ${letter.sound}.`,
      answered: false,
      choice: null,
    });
  });

  return shuffle(questions).slice(0, count);
}