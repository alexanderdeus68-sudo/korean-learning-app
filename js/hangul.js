/* Hangul alphabet lesson: consonants, vowels, and syllable building. */

const sylState = {
  initial: 'ㄱ',
  vowel: 'ㅏ',
  final: '',
  quiz: null,
};

const SYLLABLE_INITIALS = [
  { char: 'ㄱ', roman: 'g', name: 'Giyeok' },
  { char: 'ㄲ', roman: 'kk', name: 'Ssanggiyeok' },
  { char: 'ㄴ', roman: 'n', name: 'Nieun' },
  { char: 'ㄷ', roman: 'd', name: 'Digeut' },
  { char: 'ㄸ', roman: 'tt', name: 'Ssangdigeut' },
  { char: 'ㄹ', roman: 'r', name: 'Rieul' },
  { char: 'ㅁ', roman: 'm', name: 'Mieum' },
  { char: 'ㅂ', roman: 'b', name: 'Bieup' },
  { char: 'ㅃ', roman: 'pp', name: 'Ssangbieup' },
  { char: 'ㅅ', roman: 's', name: 'Siot' },
  { char: 'ㅆ', roman: 'ss', name: 'Ssangsiot' },
  { char: 'ㅇ', roman: '', name: 'Ieung' },
  { char: 'ㅈ', roman: 'j', name: 'Jieut' },
  { char: 'ㅉ', roman: 'jj', name: 'Ssangjieut' },
  { char: 'ㅊ', roman: 'ch', name: 'Chieuc' },
  { char: 'ㅋ', roman: 'k', name: 'Kieuk' },
  { char: 'ㅌ', roman: 't', name: 'Tieut' },
  { char: 'ㅍ', roman: 'p', name: 'Pieup' },
  { char: 'ㅎ', roman: 'h', name: 'Hieut' },
];

const SYLLABLE_VOWELS = [
  { char: 'ㅏ', roman: 'a', name: 'A' },
  { char: 'ㅐ', roman: 'ae', name: 'Ae' },
  { char: 'ㅑ', roman: 'ya', name: 'Ya' },
  { char: 'ㅒ', roman: 'yae', name: 'Yae' },
  { char: 'ㅓ', roman: 'eo', name: 'Eo' },
  { char: 'ㅔ', roman: 'e', name: 'E' },
  { char: 'ㅕ', roman: 'yeo', name: 'Yeo' },
  { char: 'ㅖ', roman: 'ye', name: 'Ye' },
  { char: 'ㅗ', roman: 'o', name: 'O' },
  { char: 'ㅘ', roman: 'wa', name: 'Wa' },
  { char: 'ㅙ', roman: 'wae', name: 'Wae' },
  { char: 'ㅚ', roman: 'oe', name: 'Oe' },
  { char: 'ㅛ', roman: 'yo', name: 'Yo' },
  { char: 'ㅜ', roman: 'u', name: 'U' },
  { char: 'ㅝ', roman: 'wo', name: 'Wo' },
  { char: 'ㅞ', roman: 'we', name: 'We' },
  { char: 'ㅟ', roman: 'wi', name: 'Wi' },
  { char: 'ㅠ', roman: 'yu', name: 'Yu' },
  { char: 'ㅡ', roman: 'eu', name: 'Eu' },
  { char: 'ㅢ', roman: 'ui', name: 'Ui' },
  { char: 'ㅣ', roman: 'i', name: 'I' },
];

const SYLLABLE_FINALS = [
  { char: '', roman: '', name: 'None' },
  { char: 'ㄱ', roman: 'k', name: 'Giot' },
  { char: 'ㄲ', roman: 'kk', name: 'Ssanggiot' },
  { char: 'ㄳ', roman: 'k', name: 'Ssanggiot (giot)' },
  { char: 'ㄴ', roman: 'n', name: 'Nieun' },
  { char: 'ㄵ', roman: 'nj', name: 'Ssangnieun (jieut)' },
  { char: 'ㄶ', roman: 'ngh', name: 'Ssangnieun (hieut)' },
  { char: 'ㄷ', roman: 't', name: 'Digeut' },
  { char: 'ㄹ', roman: 'l', name: 'Rieul' },
  { char: 'ㄺ', roman: 'lg', name: 'Rieul (giot)' },
  { char: 'ㄻ', roman: 'lm', name: 'Rieul (mieum)' },
  { char: 'ㄼ', roman: 'lp', name: 'Rieul (bieup)' },
  { char: 'ㄽ', roman: 'ls', name: 'Rieul (siot)' },
  { char: 'ㄾ', roman: 'lt', name: 'Rieul (tieut)' },
  { char: 'ㄿ', roman: 'lp', name: 'Rieul (pieup)' },
  { char: 'ㅀ', roman: 'lh', name: 'Rieul (hieut)' },
  { char: 'ㅁ', roman: 'm', name: 'Mieum' },
  { char: 'ㅂ', roman: 'p', name: 'Bieup' },
  { char: 'ㅄ', roman: 'ps', name: 'Ssangbieup (siot)' },
  { char: 'ㅅ', roman: 's', name: 'Siot' },
  { char: 'ㅆ', roman: 'ss', name: 'Ssangsiot' },
  { char: 'ㅇ', roman: 'ng', name: 'Ieung' },
  { char: 'ㅈ', roman: 'j', name: 'Jieut' },
  { char: 'ㅊ', roman: 'ch', name: 'Chieuc' },
  { char: 'ㅋ', roman: 'k', name: 'Kieuk' },
  { char: 'ㅌ', roman: 't', name: 'Tieut' },
  { char: 'ㅍ', roman: 'p', name: 'Pieup' },
  { char: 'ㅎ', roman: 'h', name: 'Hieut' },
];

function hangulView() {
  if (state.hangulTab === 'syllables') return syllableView();

  const isConsonants = state.hangulTab === 'consonants';
  const letters = isConsonants ? HANGUL_CONSONANTS : HANGUL_VOWELS;
  const learnedCount = progress.learnedLetters.filter((id) => letters.some((letter) => letter.id === id)).length;

  return `
    <div class="view-head">
      <div>
        <p class="eyebrow">Lesson 1</p>
        <h1>The Hangul alphabet</h1>
        <p class="view-sub">Hangul has ${HANGUL_CONSONANTS.length} consonants and ${HANGUL_VOWELS.length} vowels. Tap a letter to hear it, see an example word, and mark it as learned.</p>
      </div>
      ${hangulTabs(state.hangulTab)}
    </div>

    <div class="letter-grid">
      ${letters.map(letterButton).join('')}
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
    <button class="letter ${learned ? 'is-learned' : ''}" data-action="open-letter" data-id="${escapeHtml(letter.id)}"
      aria-label="${escapeHtml(letter.name)}, ${escapeHtml(letter.sound)}${learned ? ', learned' : ''}">
      <span class="letter-char" aria-hidden="true">${escapeHtml(letter.char)}</span>
      <span class="letter-name">${escapeHtml(letter.name)}</span>
      <span class="letter-sound">${escapeHtml(letter.sound)}</span>
      ${learned ? '<span class="letter-check" aria-hidden="true">✓</span>' : ''}
    </button>
  `;
}

function hangulTabs(activeTab) {
  return `
    <div class="seg" role="group" aria-label="Choose consonants, vowels, or syllables">
      <button class="seg-btn ${activeTab === 'consonants' ? 'is-active' : ''}" data-action="set-hangul-tab" data-tab="consonants" aria-pressed="${activeTab === 'consonants'}">Consonants <span>${HANGUL_CONSONANTS.length}</span></button>
      <button class="seg-btn ${activeTab === 'vowels' ? 'is-active' : ''}" data-action="set-hangul-tab" data-tab="vowels" aria-pressed="${activeTab === 'vowels'}">Vowels <span>${HANGUL_VOWELS.length}</span></button>
      <button class="seg-btn ${activeTab === 'syllables' ? 'is-active' : ''}" data-action="syl-tab" data-tab="syllables" aria-pressed="${activeTab === 'syllables'}">Syllables <span>${sylFormatCount(syllableTotal())}</span></button>
    </div>
  `;
}

function syllableView() {
  return `
    <div class="view-head">
      <div>
        <p class="eyebrow">Lesson 1</p>
        <h1>Building syllables</h1>
        <p class="view-sub">Hangul syllables are blocks: an initial consonant, a vowel, and sometimes a final consonant. Mix and match to read new words.</p>
      </div>
      ${hangulTabs('syllables')}
    </div>

    <section class="card">
      <h2 class="card-title">Build a syllable</h2>
      <div class="card-controls">
        <label class="talk-field">Initial
          <select data-action="syl-initial" style="padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink);font:inherit;font-size:14px;font-weight:700;min-width:160px;">
            ${sylInitialOptions().map((letter) => `<option value="${escapeHtml(letter.char)}"${letter.char === sylState.initial ? ' selected' : ''}>${escapeHtml(letter.char)} ${escapeHtml(letter.name)}</option>`).join('')}
          </select>
        </label>
        <label class="talk-field">Vowel
          <select data-action="syl-vowel" style="padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink);font:inherit;font-size:14px;font-weight:700;min-width:160px;">
            ${sylVowelOptions().map((letter) => `<option value="${escapeHtml(letter.char)}"${letter.char === sylState.vowel ? ' selected' : ''}>${escapeHtml(letter.char)} ${escapeHtml(letter.name)}</option>`).join('')}
          </select>
        </label>
        <label class="talk-field">Final consonant
          <select data-action="syl-final" style="padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink);font:inherit;font-size:14px;font-weight:700;min-width:190px;">
            ${SYLLABLE_FINALS.map((final) => `<option value="${escapeHtml(final.char)}"${final.char === sylState.final ? ' selected' : ''}>${final.char ? `${escapeHtml(final.char)} ${escapeHtml(final.name)}` : '— None'}</option>`).join('')}
          </select>
        </label>
      </div>
      <div id="syl-output">${sylOutputMarkup()}</div>
    </section>

    <section class="card">
      <h2 class="card-title">Syllable quiz</h2>
      <div id="syl-quiz">${sylQuizMarkup()}</div>
    </section>

    <div class="view-foot">
      <p class="hint">A syllable block is an initial + a vowel + sometimes a final consonant. Romanization is letter-by-letter (ㅇ is silent at the start). Try ㄴ as a final in “한”, or none in “가”.</p>
      <p class="hint">Tip: the initial ㅇ is silent at the start of a syllable, so “아” is just “a”.</p>
    </div>
  `;
}

function sylInitialOptions() {
  return sylSortLetters(HANGUL_CONSONANTS, SYLLABLE_INITIALS);
}

function sylVowelOptions() {
  return sylSortLetters(HANGUL_VOWELS, SYLLABLE_VOWELS);
}

function sylSortLetters(letters, order) {
  return letters.slice().sort((a, b) => {
    const aIndex = order.findIndex((item) => item.char === a.char);
    const bIndex = order.findIndex((item) => item.char === b.char);
    return (aIndex < 0 ? 999 : aIndex) - (bIndex < 0 ? 999 : bIndex);
  });
}

function sylInfo(char, list) {
  return list.find((item) => item.char === char) || { char, roman: '', name: char };
}

function sylCompose(initialChar, vowelChar, finalChar) {
  const initialIndex = SYLLABLE_INITIALS.findIndex((item) => item.char === initialChar);
  const vowelIndex = SYLLABLE_VOWELS.findIndex((item) => item.char === vowelChar);
  const finalIndex = finalChar ? SYLLABLE_FINALS.findIndex((item) => item.char === finalChar) : 0;
  if (initialIndex < 0 || vowelIndex < 0 || finalIndex < 0) return '';
  return String.fromCharCode(0xac00 + initialIndex * 588 + vowelIndex * 28 + finalIndex);
}

function sylRomanize(initialChar, vowelChar, finalChar) {
  const initial = sylInfo(initialChar, SYLLABLE_INITIALS);
  const vowel = sylInfo(vowelChar, SYLLABLE_VOWELS);
  const final = finalChar ? sylInfo(finalChar, SYLLABLE_FINALS) : { roman: '' };
  return `${initial.roman}${vowel.roman}${final.roman}`;
}

function sylOutputMarkup() {
  const initial = sylInfo(sylState.initial, SYLLABLE_INITIALS);
  const vowel = sylInfo(sylState.vowel, SYLLABLE_VOWELS);
  const final = sylInfo(sylState.final, SYLLABLE_FINALS);
  const syllable = sylCompose(sylState.initial, sylState.vowel, sylState.final);
  const roman = sylRomanize(sylState.initial, sylState.vowel, sylState.final);
  const parts = [initial.char, vowel.char];
  if (final.char) parts.push(final.char);
  const breakdown = parts.join(' + ');

  return `
    <div class="syl-output" style="display:grid;justify-items:center;gap:10px;padding:24px 18px;border:1px solid var(--line);border-radius:18px;background:#fbf7ee;">
      <div class="syl-syllable" style="font-size:4.2rem;line-height:1;font-weight:900;color:var(--green-dark);">${escapeHtml(syllable)}</div>
      <div class="syl-roman-wrap">
        <div class="syl-roman" style="font-size:1.35rem;font-weight:900;">${escapeHtml(roman)}</div>
        <a class="naver-inline" href="${naverUrl(syllable)}" target="_blank" rel="noopener noreferrer">Naver</a>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
        <button class="btn ghost small" data-action="syl-speak" data-syl="${escapeHtml(syllable)}">🔊 Hear it</button>
        <button class="btn ghost small" data-action="syl-surprise">🎲 Surprise me</button>
      </div>
      <p class="hint" style="margin:0;text-align:center;">${escapeHtml(breakdown)} → <strong>${escapeHtml(syllable)}</strong> · ${escapeHtml(roman)}</p>
    </div>
  `;
}

function sylQuizMarkup() {
  if (!sylState.quiz) {
    return `
      <p class="quiz-sub">Read the syllable, then pick its Revised Romanization. Four choices, one correct.</p>
      <button class="btn primary" data-action="syl-start-quiz">Start a question</button>
    `;
  }

  const quiz = sylState.quiz;
  if (quiz.answered) return sylQuizResultMarkup(quiz);

  return `
    <p class="quiz-prompt">${escapeHtml(quiz.syllable)}</p>
    <p class="quiz-sub">How do you read this syllable?</p>
    <div class="quiz-options">
      ${quiz.choices.map((choice, index) => `
        <button class="quiz-option" data-action="syl-answer" data-index="${index}">
          <span class="option-key">${String.fromCharCode(65 + index)}</span>
          <span class="option-text">${escapeHtml(choice)}</span>
        </button>
      `).join('')}
    </div>
  `;
}

function sylQuizResultMarkup(quiz) {
  const correct = quiz.picked === quiz.roman;
  const finalChar = quiz.final.char || '—';
  const breakdown = `${quiz.initial.char} + ${quiz.vowel.char} + ${finalChar}`;
  const pickedLine = correct ? '' : `<p>You picked ${escapeHtml(quiz.picked)}.</p>`;

  return `
    <div class="quiz-feedback ${correct ? 'is-correct' : 'is-incorrect'}">
      <strong>${correct ? '✓ Correct' : 'Not quite'}</strong>
      <p>${escapeHtml(quiz.syllable)} is <strong>${escapeHtml(quiz.roman)}</strong>.</p>
      <p>Breakdown: ${escapeHtml(breakdown)} → ${escapeHtml(quiz.syllable)} · ${escapeHtml(quiz.roman)}</p>
      ${pickedLine}
    </div>
    <div class="quiz-next-row">
      <button class="btn primary" data-action="syl-next-quiz">Next question</button>
    </div>
  `;
}

function sylNewQuiz() {
  const initials = sylInitialOptions();
  const vowels = sylVowelOptions();
  const initial = initials[sylRandomIndex(initials)];
  const vowel = vowels[sylRandomIndex(vowels)];
  const final = SYLLABLE_FINALS[sylRandomIndex(SYLLABLE_FINALS)];
  const syllable = sylCompose(initial.char, vowel.char, final.char);
  const roman = sylRomanize(initial.char, vowel.char, final.char);
  const choices = sylBuildChoices(roman, initial, vowel, final);

  return { syllable, roman, initial, vowel, final, choices, answered: false, picked: null };
}

function sylBuildChoices(correctRoman, initial, vowel, final) {
  const choices = new Set([correctRoman]);
  const pools = [SYLLABLE_INITIALS, SYLLABLE_VOWELS, SYLLABLE_FINALS];
  let guard = 0;

  while (choices.size < 4 && guard < 200) {
    guard += 1;
    const pool = pools[sylRandomIndex(pools)];
    const item = pool[sylRandomIndex(pool)];
    const nextInitial = pool === SYLLABLE_INITIALS ? item.char : initial.char;
    const nextVowel = pool === SYLLABLE_VOWELS ? item.char : vowel.char;
    const nextFinal = pool === SYLLABLE_FINALS ? item.char : final.char;
    const candidate = sylRomanize(nextInitial, nextVowel, nextFinal);
    if (candidate && candidate !== correctRoman) choices.add(candidate);
  }

  let fallback = 0;
  while (choices.size < 4 && fallback < 500) {
    fallback += 1;
    const nextInitial = SYLLABLE_INITIALS[sylRandomIndex(SYLLABLE_INITIALS)];
    const nextVowel = SYLLABLE_VOWELS[sylRandomIndex(SYLLABLE_VOWELS)];
    const nextFinal = SYLLABLE_FINALS[sylRandomIndex(SYLLABLE_FINALS)];
    const candidate = sylRomanize(nextInitial.char, nextVowel.char, nextFinal.char);
    if (candidate && candidate !== correctRoman) choices.add(candidate);
  }

  return sylShuffle(Array.from(choices)).slice(0, 4);
}

function sylShuffle(items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function sylRandomIndex(items) {
  return Math.floor(Math.random() * items.length);
}

function sylRenderOutput() {
  const output = document.getElementById('syl-output');
  if (output) output.innerHTML = sylOutputMarkup();
}

function sylRenderQuiz() {
  const quiz = document.getElementById('syl-quiz');
  if (quiz) quiz.innerHTML = sylQuizMarkup();
}

function sylSurprise() {
  const initials = sylInitialOptions();
  const vowels = sylVowelOptions();
  sylState.initial = initials[sylRandomIndex(initials)].char;
  sylState.vowel = vowels[sylRandomIndex(vowels)].char;
  sylState.final = SYLLABLE_FINALS[sylRandomIndex(SYLLABLE_FINALS)].char;
  sylRenderOutput();
}

function sylSpeak(text) {
  if (text) speak(text, 'ko-KR');
}

function sylAnswer(index) {
  const quiz = sylState.quiz;
  if (!quiz || quiz.answered) return;
  if (!quiz.choices[index]) return;
  quiz.answered = true;
  quiz.picked = quiz.choices[index];
  sylRenderQuiz();
}

function sylNextQuestion() {
  sylState.quiz = sylNewQuiz();
  sylRenderQuiz();
}

function sylFormatCount(count) {
  return count.toLocaleString('en-US');
}

function syllableTotal() {
  return HANGUL_CONSONANTS.length * HANGUL_VOWELS.length * SYLLABLE_FINALS.length;
}

function sylHandleClick(event) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const trigger = target.closest('[data-action]');
  if (!trigger) return;

  const action = trigger.dataset.action;
  if (!action || !action.startsWith('syl-')) return;

  switch (action) {
    case 'syl-tab':
      state.hangulTab = trigger.dataset.tab;
      render();
      break;
    case 'syl-speak':
      sylSpeak(trigger.dataset.syl);
      break;
    case 'syl-surprise':
      sylSurprise();
      break;
    case 'syl-start-quiz':
      sylState.quiz = sylNewQuiz();
      sylRenderQuiz();
      break;
    case 'syl-answer':
      sylAnswer(Number(trigger.dataset.index));
      break;
    case 'syl-next-quiz':
      sylNextQuestion();
      break;
    default:
      break;
  }
}

function sylHandleChange(event) {
  const select = event.target;
  if (!select || select.tagName !== 'SELECT') return;
  const action = select.dataset.action;
  if (!action || !action.startsWith('syl-')) return;

  if (action === 'syl-initial') sylState.initial = select.value;
  else if (action === 'syl-vowel') sylState.vowel = select.value;
  else if (action === 'syl-final') sylState.final = select.value;
  else return;

  sylRenderOutput();
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', sylHandleClick);
  document.addEventListener('change', sylHandleChange);
}