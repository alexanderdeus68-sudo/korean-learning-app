/* Vocabulary flashcards with category filters and flip cards. */

function vocabView() {
  const deck = currentDeck();

  if (!deck.length) {
    return `
      <div class="view-head">
        <div>
          <p class="eyebrow">Vocabulary</p>
          <h1>Flashcards</h1>
          <p class="view-sub">No words in this category yet.</p>
        </div>
      </div>
    `;
  }

  const index = Math.min(state.cardIndex, deck.length - 1);
  const word = deck[index];
  const isKnown = progress.knownWords.includes(word.id);
  const knownCount = countKnownWords();

  return `
    <div class="view-head">
      <div>
        <p class="eyebrow">Vocabulary</p>
        <h1>Flashcards</h1>
        <p class="view-sub">Go through the deck, flip each card, and mark the words you know. Progress is saved in this browser.</p>
      </div>
      <div class="quiz-score-pill">${knownCount} / ${TOTAL_WORDS} known</div>
    </div>

    <div class="chips" role="group" aria-label="Filter words by category">
      ${VOCAB_CATEGORIES.map(
        (category) => `
          <button class="chip ${state.vocabCategory === category ? "is-active" : ""}"
            data-action="set-category" data-category="${escapeHtml(category)}"
            aria-pressed="${state.vocabCategory === category}">${escapeHtml(category)}</button>
        `
      ).join("")}
    </div>

    <div class="flashcard-stage">
      <div class="flashcard ${state.flipped ? "is-flipped" : ""}" data-action="flip-card" title="Click to flip">
        <div class="flashcard-inner">
          <div class="flashcard-face flashcard-front">
            <div class="flashcard-top">
              <span class="chip small">${escapeHtml(word.category)}</span>
              <span class="flashcard-count">${index + 1} / ${deck.length}</span>
            </div>
            <div class="flashcard-ko">${escapeHtml(word.korean)}</div>
            <div class="flashcard-hint">Click the card to reveal the meaning</div>
            <button class="listen-btn" data-action="listen-word" data-ko="${escapeHtml(word.korean)}">🔊 Listen</button>
          </div>

          <div class="flashcard-face flashcard-back">
            <div class="flashcard-top">
              <span class="chip small light">${escapeHtml(word.category)}</span>
              <span class="flashcard-count">${index + 1} / ${deck.length}</span>
            </div>
            <div class="flashcard-roman">${escapeHtml(word.roman)}</div>
            <div class="flashcard-meaning">${escapeHtml(word.meaning)}</div>
            <div class="flashcard-example">
              <div class="example-ko">${escapeHtml(word.example.ko)}</div>
              <div class="example-en">${escapeHtml(word.example.en)}</div>
            </div>
            <div class="flashcard-back-actions">
              ${isKnown ? '<span class="learned-badge light">✓ Known</span>' : ""}
              <button class="listen-btn light" data-action="listen-word" data-ko="${escapeHtml(word.korean)}">🔊 Listen</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card-controls">
      <button class="btn ghost small" data-action="prev-card">← Previous</button>
      <button class="btn ghost small" data-action="flip-card">${state.flipped ? "Show front" : "Flip card"}</button>
      <button class="btn ghost small" data-action="next-card">Next →</button>
    </div>

    <div class="card-actions">
      <button class="btn ghost" data-action="review-word" data-id="${word.id}">Still learning</button>
      <button class="btn primary" data-action="know-word" data-id="${word.id}">${isKnown ? "✓ Known" : "Got it ✓"}</button>
    </div>

    <div class="deck-progress">
      <div class="progress"><span style="width: ${(knownCount / TOTAL_WORDS) * 100}%"></span></div>
      <p class="hint">${knownCount} of ${TOTAL_WORDS} words marked as known.</p>
    </div>
  `;
}