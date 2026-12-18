/* Flashcard packs: built-in presets and user-created packs. */

const packState = {
  manage: false,
  newPackOpen: false,
  showAdd: false,
  error: "",
};

function vocabPacks() {
  return {
    custom: getAllCustomPacks(),
    presets: presetPacks(),
  };
}

function packChip(pack, activeId) {
  const active = pack.id === activeId;
  return `<button class="pack-chip ${active ? "is-active" : ""}" data-action="pack-select"
    data-pack="${escapeHtml(pack.id)}" aria-pressed="${active}">
    ${escapeHtml(pack.name)} <span>${pack.words.length}</span>
  </button>`;
}

function packBarMarkup() {
  const { custom, presets } = vocabPacks();
  const active = getActivePack();

  return `
    <div class="pack-bar">
      <div class="pack-groups">
        <div class="pack-group">
          <p class="pack-group-label">Your packs</p>
          <div class="pack-chips">
            ${custom.length
              ? custom.map((pack) => packChip(pack, active ? active.id : null)).join("")
              : '<span class="pack-empty-hint">No custom packs yet.</span>'}
          </div>
        </div>
        <div class="pack-group">
          <p class="pack-group-label">Presets</p>
          <div class="pack-chips">${presets.map((pack) => packChip(pack, active ? active.id : null)).join("")}</div>
        </div>
      </div>
      <div class="pack-actions">
        <button class="btn ghost small" type="button" data-action="pack-new">＋ New pack</button>
        <button class="btn ghost small" type="button" data-action="pack-manage">${packState.manage ? "Done" : "Manage"}</button>
      </div>
    </div>
  `;
}

function newPackMarkup() {
  return `
    <section class="card pack-form" aria-labelledby="pack-new-title">
      <h2 class="card-title" id="pack-new-title">New pack</h2>
      <label class="pack-field">
        Pack name
        <input id="pack-name" type="text" maxlength="40" placeholder="e.g. Travel" autocomplete="off">
      </label>
      <div class="pack-form-row">
        <button class="btn primary small" type="button" data-action="pack-create">Create pack</button>
        <button class="btn ghost small" type="button" data-action="pack-cancel">Cancel</button>
      </div>
    </section>
  `;
}

function managerMarkup(pack) {
  return `
    <section class="card pack-manager" aria-labelledby="pack-manager-title">
      <div class="card-head">
        <div>
          <h2 class="card-title" id="pack-manager-title">${escapeHtml(pack.name)}</h2>
          <p class="hint">${pack.custom
            ? "Your pack. Remove words or delete the whole pack."
            : "Preset pack. Copy it to make it editable."}</p>
        </div>
        <div class="pack-form-row">
          ${pack.custom
            ? `<button class="btn ghost small" type="button" data-action="pack-delete" data-pack="${escapeHtml(pack.id)}">Delete pack</button>`
            : `<button class="btn ghost small" type="button" data-action="pack-copy" data-pack="${escapeHtml(pack.id)}">Save as my pack</button>`}
          <button class="btn primary small" type="button" data-action="pack-add">Add a word</button>
        </div>
      </div>

      <div class="pack-word-list">
        ${pack.words.length
          ? pack.words.map((word) => `
            <div class="pack-word">
              <div class="pack-word-main">
                <strong>${escapeHtml(word.korean)}</strong>
                <span>${escapeHtml(word.roman || "—")} · ${escapeHtml(word.meaning)}</span>
              </div>
              ${pack.custom
                ? `<button class="btn ghost small" type="button" data-action="pack-remove" data-id="${escapeHtml(word.id)}">Remove</button>`
                : ""}
            </div>
          `).join("")
          : '<p class="hint">No words in this pack yet.</p>'}
      </div>
    </section>
  `;
}

function addWordMarkup(pack) {
  return `
    <section class="card pack-form" aria-labelledby="add-word-title">
      <h2 class="card-title" id="add-word-title">Add a word to ${escapeHtml(pack.name)}</h2>
      <div class="pack-form-grid">
        <label class="pack-field">Korean
          <input id="word-ko" type="text" maxlength="60" placeholder="학교" autocomplete="off">
        </label>
        <label class="pack-field">Romanization
          <input id="word-roman" type="text" maxlength="80" placeholder="auto-generated if blank" autocomplete="off">
        </label>
        <label class="pack-field">Meaning
          <input id="word-meaning" type="text" maxlength="120" placeholder="school" autocomplete="off">
        </label>
        <label class="pack-field">Example Korean
          <input id="word-ex-ko" type="text" maxlength="120" placeholder="나는 학교에 가요." autocomplete="off">
        </label>
        <label class="pack-field">Example English
          <input id="word-ex-en" type="text" maxlength="160" placeholder="I go to school." autocomplete="off">
        </label>
      </div>
      <p class="hint">Leave romanization blank to generate it automatically. Examples are optional.</p>
      ${packState.error ? `<p class="pack-error" role="alert">${escapeHtml(packState.error)}</p>` : ""}
      <div class="pack-form-row">
        <button class="btn primary small" type="button" data-action="pack-submit">Add to pack</button>
        <button class="btn ghost small" type="button" data-action="pack-cancel-add">Cancel</button>
      </div>
    </section>
  `;
}

function cardMarkup(pack, word, index, total, knownCount) {
  const known = progress.knownWords.includes(word.id);

  return `
    <div class="flashcard-stage">
      <div class="flashcard ${state.flipped ? "is-flipped" : ""}" data-action="flip-card" title="Click to flip">
        <div class="flashcard-inner">
          <div class="flashcard-face flashcard-front">
            <div class="flashcard-top">
              <span class="chip small">${escapeHtml(pack.name)}</span>
              <span class="flashcard-count">${index + 1} / ${total}</span>
            </div>
            <div class="flashcard-ko">
              ${escapeHtml(word.korean)}
              <a class="naver-inline" href="${naverUrl(word.korean)}" target="_blank" rel="noopener noreferrer">Naver</a>
            </div>
            <div class="flashcard-hint">Click the card to reveal the meaning</div>
            <button class="listen-btn" data-action="listen-word" data-ko="${escapeHtml(word.korean)}">🔊 Listen</button>
          </div>

          <div class="flashcard-face flashcard-back">
            <div class="flashcard-top">
              <span class="chip small light">${escapeHtml(pack.name)}</span>
              <span class="flashcard-count">${index + 1} / ${total}</span>
            </div>
            <div class="flashcard-roman">
              ${escapeHtml(word.roman || "—")}
              <a class="naver-inline light" href="${naverUrl(word.korean)}" target="_blank" rel="noopener noreferrer">Naver</a>
            </div>
            <div class="flashcard-meaning">${escapeHtml(word.meaning)}</div>
            <div class="flashcard-example">
              ${word.example && word.example.ko
                ? `<div class="example-ko">${escapeHtml(word.example.ko)} <a class="naver-inline light" href="${naverUrl(word.example.ko)}" target="_blank" rel="noopener noreferrer">Naver</a></div>
                   <div class="example-en">${escapeHtml(word.example.en || "")}</div>`
                : '<p class="hint">No example yet. Add one in Manage.</p>'}
            </div>
            <div class="flashcard-back-actions">
              ${known ? '<span class="learned-badge light">✓ Known</span>' : ""}
              <button class="listen-btn light" data-action="listen-word" data-ko="${escapeHtml(word.korean)}">🔊 Listen</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card-controls">
      <button class="btn ghost small" type="button" data-action="prev-card">← Previous</button>
      <button class="btn ghost small" type="button" data-action="flip-card">${state.flipped ? "Show front" : "Flip card"}</button>
      <button class="btn ghost small" type="button" data-action="next-card">Next →</button>
    </div>

    <div class="card-actions">
      <button class="btn ghost" type="button" data-action="review-word">Still learning</button>
      <button class="btn primary" type="button" data-action="know-word" data-id="${escapeHtml(word.id)}">${known ? "✓ Known" : "Got it ✓"}</button>
    </div>

    <div class="deck-progress">
      <div class="progress"><span style="width: ${(knownCount / total) * 100}%"></span></div>
      <p class="hint">${knownCount} of ${total} words in this pack marked as known.</p>
    </div>
  `;
}

function emptyPackMarkup(pack) {
  return `
    <div class="card empty-pack">
      <h2>This pack is empty</h2>
      <p class="hint">Add a word to get started, or switch to another pack.</p>
      <div class="pack-form-row">
        <button class="btn primary" type="button" data-action="pack-add">Add a word</button>
        <button class="btn ghost" type="button" data-action="pack-manage">Manage packs</button>
      </div>
    </div>
  `;
}

function vocabView() {
  const packs = getAllPacks();
  const pack = getActivePack() || packs[0];
  if (!pack) return '<div class="view-head"><div><h1>Flashcards</h1><p class="view-sub">No packs available.</p></div></div>';

  const words = pack.words;
  const index = Math.min(state.cardIndex, Math.max(words.length - 1, 0));
  const word = words[index] || null;
  const knownCount = words.filter((item) => progress.knownWords.includes(item.id)).length;

  return `
    <div class="view-head">
      <div>
        <p class="eyebrow">Vocabulary</p>
        <h1>Flashcards</h1>
        <p class="view-sub">Choose a pack, flip each card, and mark the words you know. Create your own packs and add any words.</p>
      </div>
      <div class="quiz-score-pill">${word ? `${knownCount} / ${words.length} known` : "Empty pack"}</div>
    </div>

    ${packBarMarkup()}
    ${packState.newPackOpen ? newPackMarkup() : ""}
    ${packState.manage ? managerMarkup(pack) : ""}
    ${packState.showAdd ? addWordMarkup(pack) : ""}

    ${word ? cardMarkup(pack, word, index, words.length, knownCount) : emptyPackMarkup(pack)}
  `;
}

function createPackFromInput() {
  const input = document.getElementById("pack-name");
  const name = (input && input.value ? input.value : "").trim();
  if (!name) {
    packState.error = "Enter a name for the pack.";
    render();
    return;
  }

  const pack = createCustomPack(name, []);
  packState.newPackOpen = false;
  packState.manage = true;
  packState.showAdd = false;
  packState.error = "";
  state.cardIndex = 0;
  state.flipped = false;
  render();
  toast(`Pack “${pack.name}” created.`);
}

function submitPackWord() {
  const pack = getActivePack();
  if (!pack) return;

  const ko = (document.getElementById("word-ko")?.value || "").trim();
  const meaning = (document.getElementById("word-meaning")?.value || "").trim();

  if (!ko || !meaning) {
    packState.error = "Enter the Korean word and its meaning.";
    render();
    return;
  }

  let target = pack;
  if (!target.custom) {
    target = copyPackToCustom(target.id);
    toast(`Saved a copy of “${pack.name}” so you can add to it.`);
  }

  const romanInput = (document.getElementById("word-roman")?.value || "").trim();
  const roman = romanInput || (typeof romanize === "function" ? romanize(ko) : "");
  const example = {
    ko: (document.getElementById("word-ex-ko")?.value || "").trim(),
    en: (document.getElementById("word-ex-en")?.value || "").trim(),
  };

  const word = {
    id: `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    korean: ko,
    roman,
    meaning,
    category: target.name,
    example,
  };

  addWordToPack(target.id, word);
  packState.showAdd = false;
  packState.manage = true;
  packState.error = "";
  state.cardIndex = 0;
  state.flipped = false;
  render();
  toast(`Added “${ko}” to ${target.name}.`);
}

function removePackWord(id) {
  const pack = getActivePack();
  if (!pack || !pack.custom) return;

  removeWordFromPack(pack.id, id);
  state.cardIndex = Math.min(state.cardIndex, Math.max(pack.words.length - 1, 0));
  state.flipped = false;
  render();
}

function handlePackAction(action, trigger) {
  switch (action) {
    case "pack-select":
      selectPack(trigger.dataset.pack);
      packState.manage = false;
      packState.newPackOpen = false;
      packState.showAdd = false;
      packState.error = "";
      state.cardIndex = 0;
      state.flipped = false;
      render();
      break;

    case "pack-new":
      packState.newPackOpen = !packState.newPackOpen;
      packState.manage = false;
      packState.showAdd = false;
      packState.error = "";
      render();
      break;

    case "pack-cancel":
      packState.newPackOpen = false;
      packState.showAdd = false;
      packState.error = "";
      render();
      break;

    case "pack-create":
      createPackFromInput();
      break;

    case "pack-manage":
      packState.manage = !packState.manage;
      packState.newPackOpen = false;
      packState.showAdd = false;
      packState.error = "";
      render();
      break;

    case "pack-copy": {
      const copy = copyPackToCustom(trigger.dataset.pack);
      if (copy) {
        packState.manage = true;
        packState.showAdd = false;
        packState.newPackOpen = false;
        packState.error = "";
        render();
        toast(`Saved “${copy.name}” as your pack.`);
      }
      break;
    }

    case "pack-delete": {
      const pack = getPack(trigger.dataset.pack);
      if (!pack || !pack.custom) break;
      if (!window.confirm(`Delete “${pack.name}” and its ${pack.words.length} words? This cannot be undone.`)) break;

      deleteCustomPack(pack.id);
      packState.manage = true;
      packState.newPackOpen = false;
      packState.showAdd = false;
      packState.error = "";
      state.cardIndex = 0;
      state.flipped = false;
      render();
      toast("Pack deleted.");
      break;
    }

    case "pack-add": {
      const pack = getActivePack();
      if (!pack) break;

      if (!pack.custom) {
        copyPackToCustom(pack.id);
        toast(`Saved a copy of “${pack.name}” so you can edit it.`);
      }

      packState.manage = true;
      packState.showAdd = !packState.showAdd;
      packState.newPackOpen = false;
      packState.error = "";
      render();
      break;
    }

    case "pack-submit":
      submitPackWord();
      break;

    case "pack-cancel-add":
      packState.showAdd = false;
      packState.error = "";
      render();
      break;

    case "pack-remove":
      removePackWord(trigger.dataset.id);
      break;

    default:
      break;
  }
}

document.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-action]");
  if (!trigger) return;

  const action = trigger.dataset.action;
  if (!action || !action.startsWith("pack-")) return;

  handlePackAction(action, trigger);
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  const id = event.target && event.target.id;
  if (id === "pack-name") {
    event.preventDefault();
    createPackFromInput();
  } else if (id === "word-ko" || id === "word-meaning") {
    event.preventDefault();
    submitPackWord();
  }
});