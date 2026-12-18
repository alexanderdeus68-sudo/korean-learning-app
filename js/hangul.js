/* Hangul alphabet lesson: consonants and vowels. */

function hangulView() {
  const isConsonants = state.hangulTab === "consonants";
  const letters = isConsonants ? HANGUL_CONSONANTS : HANGUL_VOWELS;
  const learnedCount = progress.learnedLetters.filter((id) => letters.some((letter) => letter.id === id)).length;

  return `
    <div class="view-head">
      <div>
        <p class="eyebrow">Lesson 1</p>
        <h1>The Hangul alphabet</h1>
        <p class="view-sub">Hangul has 14 basic consonants and 10 basic vowels. Tap a letter to hear it, see an example word, and mark it as learned.</p>
      </div>
      <div class="seg" role="group" aria-label="Choose consonants or vowels">
        <button class="seg-btn ${isConsonants ? "is-active" : ""}" data-action="set-hangul-tab" data-tab="consonants" aria-pressed="${isConsonants}">Consonants <span>14</span></button>
        <button class="seg-btn ${!isConsonants ? "is-active" : ""}" data-action="set-hangul-tab" data-tab="vowels" aria-pressed="${!isConsonants}">Vowels <span>10</span></button>
      </div>
    </div>

    <div class="letter-grid">
      ${letters.map(letterButton).join("")}
    </div>

    <div class="view-foot">
      <p class="hint">${learnedCount} of ${letters.length} letters in this group marked as learned.</p>
      <p class="hint">Tip: a syllable usually combines an initial consonant, a vowel, and sometimes a final consonant — like a little block.</p>
    </div>
  `;
}

function letterButton(letter) {
  const learned = progress.learnedLetters.includes(letter.id);

  return `
    <button class="letter ${learned ? "is-learned" : ""}" data-action="open-letter" data-id="${letter.id}"
      aria-label="${escapeHtml(letter.name)}, ${escapeHtml(letter.sound)}${learned ? ", learned" : ""}">
      <span class="letter-char" aria-hidden="true">${letter.char}</span>
      <span class="letter-name">${escapeHtml(letter.name)}</span>
      <span class="letter-sound">${escapeHtml(letter.sound)}</span>
      ${learned ? '<span class="letter-check" aria-hidden="true">✓</span>' : ""}
    </button>
  `;
}