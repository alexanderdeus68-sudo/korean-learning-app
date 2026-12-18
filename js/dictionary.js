/* Dictionary: lazy-loading lookup over data/dictionary.json.
   The 24 MB dataset is fetched only when the Dictionary view is opened,
   and the parsed entries are cached in memory for the rest of the session. */

const DICTIONARY_DATA_URL = "data/dictionary.json";
const DICTIONARY_STORAGE_KEY = "hangul-dictionary-v1";
const DICTIONARY_RESULT_LIMIT = 100;

const DICTIONARY_CONTENT_POS = new Set(["명사", "동사", "형용사"]);

const dictionaryState = {
  entries: null,
  romanizations: null,
  suggestions: [],
  candidates: null,
  loading: false,
  error: "",
  query: "",
  detailWord: null,
  lastSearch: { total: 0, entries: [] },
};

let dictionaryMemoryCache = null;
let dictionarySearchTimer = null;

/* ---------------------------------------------------------------
   Revised Romanization (algorithmic, lookup-oriented)
   --------------------------------------------------------------- */

const RH_INITIAL = [
  "g",
  "kk",
  "n",
  "d",
  "tt",
  "r",
  "m",
  "b",
  "pp",
  "s",
  "ss",
  "",
  "j",
  "jj",
  "ch",
  "k",
  "t",
  "p",
  "h",
];

const RH_MEDIAL = [
  "a",
  "ae",
  "ya",
  "yae",
  "eo",
  "e",
  "yeo",
  "ye",
  "o",
  "wa",
  "wae",
  "oe",
  "yo",
  "u",
  "wo",
  "we",
  "wi",
  "yu",
  "eu",
  "ui",
  "i",
];

const RH_FINAL = [
  "",
  "k",
  "kk",
  "ks",
  "n",
  "nj",
  "nh",
  "t",
  "l",
  "lk",
  "lm",
  "lb",
  "ls",
  "lt",
  "lp",
  "lh",
  "m",
  "p",
  "ps",
  "t",
  "t",
  "ng",
  "t",
  "t",
  "k",
  "t",
  "p",
  "t",
];

const RH_VOICED = { k: "g", t: "d", p: "b" };

function romanize(text) {
  if (!text) return "";

  const tokens = [];
  let literal = "";

  for (const char of Array.from(String(text))) {
    const code = char.charCodeAt(0);

    if (code >= 0xac00 && code <= 0xd7a3) {
      if (literal) {
        tokens.push({ type: "text", value: literal });
        literal = "";
      }

      const offset = code - 0xac00;
      tokens.push({
        type: "syllable",
        initial: Math.floor(offset / 588),
        medial: Math.floor((offset % 588) / 28),
        final: offset % 28,
      });
    } else {
      literal += char;
    }
  }

  if (literal) tokens.push({ type: "text", value: literal });

  let output = "";
  let pendingLiaison = null;

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];

    if (token.type === "text") {
      output += token.value;
      pendingLiaison = null;
      continue;
    }

    const nextToken = tokens[index + 1];
    const nextStartsWithVowel =
      nextToken && nextToken.type === "syllable" && nextToken.initial === 11;

    let initial = RH_INITIAL[token.initial];
    let final = RH_FINAL[token.final];

    if (pendingLiaison !== null) {
      initial = pendingLiaison;
      pendingLiaison = null;
    } else if (token.final === 27 && nextStartsWithVowel) {
      // Final ㅎ is silent before a vowel: 좋아 -> joa.
      final = "";
    } else if (
      token.final !== 27 &&
      final !== "" &&
      final !== "ng" &&
      nextStartsWithVowel
    ) {
      // Move a resyllabifiable final onto the next syllable: 먹어 -> meogeо.
      pendingLiaison = final;
      final = "";
    }

    if (/[aeiou]$/.test(output) && RH_VOICED[initial]) {
      initial = RH_VOICED[initial];
    }

    output += initial + RH_MEDIAL[token.medial] + final;
  }

  return output;
}

/* ---------------------------------------------------------------
   Data loading
   --------------------------------------------------------------- */

async function ensureDictionaryLoaded() {
  if (dictionaryState.entries) return true;
  if (dictionaryState.loading) return false;

  dictionaryState.loading = true;
  dictionaryState.error = "";
  renderDictionaryPanel();

  try {
    const response = await fetch(DICTIONARY_DATA_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("Unexpected data format");
    if (!data.length) throw new Error("The dictionary is empty");

    dictionaryState.entries = data;
    dictionaryState.romanizations = data.map(
      (entry) => romanize(entry && entry.w ? entry.w : "")
    );
    dictionaryState.candidates = buildCandidateEntries(data);
    dictionaryState.suggestions = buildSuggestions(data);
    dictionaryState.lastSearch = searchDictionary(dictionaryState.query);
    dictionaryState.loading = false;
    renderDictionaryPanel();
    return true;
  } catch (error) {
    dictionaryState.loading = false;
    dictionaryState.error = error && error.message ? error.message : "Unknown error";
    renderDictionaryPanel();
    return false;
  }
}

function buildCandidateEntries(data) {
  return data.filter((entry) => {
    const word = entry && entry.w ? String(entry.w) : "";
    if (word.length < 2 || word.length > 12) return false;
    if (word.charAt(0) === "-") return false;
    if (!/^[가-힣]/.test(word)) return false;
    return DICTIONARY_CONTENT_POS.has(entry.pos);
  });
}

function buildSuggestions(data) {
  const picked = [];
  const seen = new Set();

  for (const entry of data) {
    if (picked.length >= 12) break;
    if (!entry || !DICTIONARY_CONTENT_POS.has(entry.pos)) continue;
    if (entry.lvl !== "초급") continue;

    const word = entry.w ? String(entry.w) : "";
    if (word.length < 2 || word.length > 8) continue;
    if (word.charAt(0) === "-") continue;
    if (seen.has(word)) continue;

    seen.add(word);
    picked.push(entry);
  }

  return picked;
}

/* ---------------------------------------------------------------
   Search
   --------------------------------------------------------------- */

function searchDictionary(query) {
  const normalized = String(query || "").trim().toLowerCase();
  if (!normalized || !dictionaryState.entries) {
    return { total: 0, entries: [] };
  }

  const hasLatin = /[a-z]/.test(normalized);
  const romanizations = dictionaryState.romanizations;
  const scored = [];

  for (let index = 0; index < dictionaryState.entries.length; index += 1) {
    const entry = dictionaryState.entries[index];
    const word = entry.w ? String(entry.w) : "";
    const wordLower = word.toLowerCase();
    let score = 0;

    if (wordLower.startsWith(normalized)) score = 1000;
    else if (wordLower.indexOf(normalized) !== -1) score = 600;

    if (hasLatin) {
      const definition = entry.en ? String(entry.en) : "";
      if (definition.toLowerCase().indexOf(normalized) !== -1) {
        score = Math.max(score, 350);
      }

      const roman = romanizations ? romanizations[index] || "" : "";
      const romanLower = roman.toLowerCase();
      if (romanLower === normalized) score = Math.max(score, 1200);
      else if (romanLower.indexOf(normalized) === 0) score = Math.max(score, 850);
      else if (romanLower.indexOf(normalized) !== -1) {
        score = Math.max(score, 250);
      }
    }

    if (score) scored.push({ entry, roman: romanizations ? romanizations[index] || "" : "", score });
  }

  scored.sort((a, b) => b.score - a.score || a.entry.w.localeCompare(b.entry.w, "ko"));

  return {
    total: scored.length,
    entries: scored.slice(0, DICTIONARY_RESULT_LIMIT).map((item) => ({
      entry: item.entry,
      roman: item.roman,
    })),
  };
}

function findDictionaryEntries(word) {
  if (!dictionaryState.entries) return [];
  return dictionaryState.entries.filter((entry) => (entry.w ? String(entry.w) : "") === word);
}

/* ---------------------------------------------------------------
   Learner storage (separate key; does not touch the main progress)
   --------------------------------------------------------------- */

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function dictionaryMemory() {
  if (dictionaryMemoryCache) return dictionaryMemoryCache;

  let memory = { known: {}, review: {}, count: 0 };

  try {
    const raw = window.localStorage.getItem(DICTIONARY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isPlainObject(parsed)) {
        memory.known = isPlainObject(parsed.known) ? parsed.known : {};
        memory.review = isPlainObject(parsed.review) ? parsed.review : {};
        memory.count = Number(parsed.count) || 0;
      }
    }
  } catch (error) {
    memory = { known: {}, review: {}, count: 0 };
  }

  dictionaryMemoryCache = memory;
  return memory;
}

function saveDictionaryMemory() {
  try {
    window.localStorage.setItem(
      DICTIONARY_STORAGE_KEY,
      JSON.stringify(dictionaryMemoryCache)
    );
  } catch (error) {
    /* Storage may be unavailable (private mode or file://); the in-memory
       cache keeps the panel working for this session. */
  }
}

/* ---------------------------------------------------------------
   Actions
   --------------------------------------------------------------- */

function openDictionaryWord(word) {
  if (!dictionaryState.entries || !word) return;

  window.clearTimeout(dictionarySearchTimer);
  dictionaryState.detailWord = word;

  const memory = dictionaryMemory();
  memory.count += 1;
  saveDictionaryMemory();

  renderDictionaryPanel();

  const heading = document.getElementById("dict-detail-title");
  if (heading) {
    heading.setAttribute("tabindex", "-1");
    heading.focus();
  }
}

function closeDictionaryDetail() {
  if (!dictionaryState.detailWord) return;
  dictionaryState.detailWord = null;
  renderDictionaryPanel();

  const input = document.getElementById("dict-search");
  if (input) input.focus();
}

function toggleDictionaryStatus(word, status) {
  if (!dictionaryState.entries || !word) return;

  const memory = dictionaryMemory();
  const timestamp = Date.now();

  if (status === "known") {
    if (memory.known[word]) {
      delete memory.known[word];
    } else {
      memory.known[word] = timestamp;
      delete memory.review[word];
    }
  } else {
    if (memory.review[word]) {
      delete memory.review[word];
    } else {
      memory.review[word] = timestamp;
      delete memory.known[word];
    }
  }

  saveDictionaryMemory();
  renderDictionaryPanel();

  const nowKnown = Boolean(memory.known[word]);
  const nowReviewed = Boolean(memory.review[word]);
  const message = nowKnown
    ? `“${word}” marked as known.`
    : nowReviewed
      ? `“${word}” added to review.`
      : `“${word}” removed from your list.`;

  if (typeof toast === "function") toast(message);
}

function randomDictionaryWord() {
  if (!dictionaryState.entries) {
    if (!dictionaryState.loading) ensureDictionaryLoaded();
    return;
  }

  const candidates = dictionaryState.candidates;
  if (!candidates || !candidates.length) return;

  const entry = candidates[Math.floor(Math.random() * candidates.length)];
  dictionaryState.detailWord = entry.w;
  renderDictionaryPanel();

  const panel = document.getElementById("dict-results");
  if (panel) panel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function clearDictionarySearch() {
  const input = document.getElementById("dict-search");
  window.clearTimeout(dictionarySearchTimer);
  dictionaryState.query = "";
  if (input) input.value = "";
  renderDictionaryPanel();
  if (input) input.focus();
}

function retryDictionaryLoad() {
  dictionaryState.error = "";
  dictionaryState.loading = false;
  ensureDictionaryLoaded();
}

function handleDictionaryInput(event) {
  const input = event.target;
  if (!input || input.id !== "dict-search") return;

  window.clearTimeout(dictionarySearchTimer);
  dictionaryState.query = input.value;
  if (dictionaryState.detailWord) dictionaryState.detailWord = null;

  dictionarySearchTimer = window.setTimeout(() => {
    dictionaryState.query = input.value;
    renderDictionaryPanel();
  }, 120);
}

function handleDictionaryKeydown(event) {
  if (event.key !== "Escape") return;

  const modal = document.getElementById("modal");
  if (modal && !modal.hidden) return;

  if (event.target && event.target.id === "dict-search") {
    if (dictionaryState.query) {
      event.preventDefault();
      clearDictionarySearch();
    }
    return;
  }

  if (dictionaryState.detailWord) {
    event.preventDefault();
    closeDictionaryDetail();
  }
}

/* ---------------------------------------------------------------
   Rendering
   --------------------------------------------------------------- */

function dictionaryView() {
  if (dictionaryState.entries && !dictionaryState.detailWord) {
    dictionaryState.lastSearch = searchDictionary(dictionaryState.query);
  }

  ensureDictionaryLoaded();

  return `
    <div class="view-head">
      <div>
        <p class="eyebrow">Reference</p>
        <h1>Dictionary</h1>
        <p class="view-sub">Look up Korean words, English keywords, or romanizations. The full dictionary loads the first time you open this tab.</p>
      </div>
      <span class="quiz-score-pill">70,000+ entries</span>
    </div>

    <section class="card dict-toolbar" aria-labelledby="dict-toolbar-title">
      <h2 class="card-title" id="dict-toolbar-title">Find a word</h2>
      <div class="dict-toolbar-top">
        <div class="dict-search-field">
          <label class="dict-search-label" for="dict-search">Search the dictionary</label>
          <input
            id="dict-search"
            class="dict-search"
            type="search"
            value="${escapeHtml(dictionaryState.query)}"
            placeholder="한국어, English, or romanization"
            autocomplete="off"
            spellcheck="false"
            aria-describedby="dict-search-hint"
          >
        </div>
        <div class="dict-toolbar-actions">
          <button class="btn ghost small" type="button" data-action="dict-clear">Clear</button>
          <button class="btn primary small" type="button" data-action="dict-random">🎲 Random word</button>
        </div>
      </div>
      <div class="dict-toolbar-footer">
        <p class="hint" id="dict-search-hint">Up to ${DICTIONARY_RESULT_LIMIT} results shown. Searches are case-insensitive.</p>
        ${dictionaryStatsMarkup()}
      </div>
    </section>

    <section id="dict-results" class="dict-results">
      ${dictionaryPanelMarkup()}
    </section>
  `;
}

function dictionaryPanelMarkup() {
  if (dictionaryState.loading) return dictionaryLoadingMarkup();
  if (dictionaryState.error) return dictionaryErrorMarkup();
  if (dictionaryState.detailWord) return dictionaryDetailMarkup();
  return dictionaryResultsMarkup();
}

function dictionaryStatsMarkup() {
  const memory = dictionaryMemory();
  const known = Object.keys(memory.known).length;
  return `<p class="dict-stats" id="dict-stats" aria-live="polite">${known} known / ${memory.count} looked up</p>`;
}

function updateDictionaryStats() {
  const stats = document.getElementById("dict-stats");
  if (!stats) return;

  const memory = dictionaryMemory();
  stats.textContent = `${Object.keys(memory.known).length} known / ${memory.count} looked up`;
}

function renderDictionaryPanel() {
  if (!dictionaryState.detailWord) {
    dictionaryState.lastSearch = searchDictionary(dictionaryState.query);
  }

  updateDictionaryStats();

  const container = document.getElementById("dict-results");
  if (container) container.innerHTML = dictionaryPanelMarkup();
}

function dictionaryLoadingMarkup() {
  return `
    <div class="dict-loading" role="status" aria-live="polite">
      <span class="dict-spinner" aria-hidden="true"></span>
      <h3>Loading the dictionary…</h3>
      <p class="hint">Fetching more than 70,000 entries for the first time. This happens once per visit and is then cached in memory.</p>
    </div>
  `;
}

function dictionaryErrorMarkup() {
  const detail =
    dictionaryState.error && /^HTTP \d+$/.test(dictionaryState.error)
      ? ` (HTTP ${dictionaryState.error.replace("HTTP ", "")})`
      : "";

  return `
    <div class="dict-error" role="alert">
      <h3>Couldn’t load the dictionary</h3>
      <p>The dictionary file couldn’t be downloaded${escapeHtml(detail)}. If you opened this page directly from disk (<code>file://</code>), browsers block that request.</p>
      <div class="dict-error-steps">
        <p>Serve this folder over HTTP instead:</p>
        <pre><code>python3 -m http.server 8000</code></pre>
        <p>Then open <code>http://localhost:8000/</code> and choose <strong>Dictionary</strong>.</p>
      </div>
      <button class="btn primary small" type="button" data-action="dict-retry">Try again</button>
    </div>
  `;
}

function dictionaryResultsMarkup() {
  const query = dictionaryState.query.trim();

  if (!query) return dictionaryBrowseMarkup();

  const search = dictionaryState.lastSearch || { total: 0, entries: [] };
  if (!search.total) return dictionaryNoResultsMarkup(query);

  const capNote =
    search.total > DICTIONARY_RESULT_LIMIT
      ? `Showing first ${DICTIONARY_RESULT_LIMIT} of ${search.total}.`
      : `${search.total} result${search.total === 1 ? "" : "s"}.`;

  return `
    <div class="dict-results-meta" role="status" aria-live="polite">
      <p class="hint">${escapeHtml(capNote)}</p>
    </div>
    <ul class="dict-list" aria-label="Dictionary results">
      ${search.entries.map((item) => dictionaryResultMarkup(item)).join("")}
    </ul>
  `;
}

function dictionaryResultMarkup(item) {
  const entry = item.entry;
  const roman = item.roman || romanize(entry.w);

  return `
    <li>
      <button class="dict-item" type="button" data-action="dict-open-word" data-word="${escapeHtml(entry.w)}">
        <span class="dict-item-top">
          <span class="dict-item-ko">${escapeHtml(entry.w)}</span>
          <span class="dict-item-roman">${escapeHtml(roman)}</span>
        </span>
        <span class="dict-item-meta">
          <span class="chip small">${escapeHtml(entry.pos || "—")}</span>
          ${levelBadge(entry.lvl)}
        </span>
        <span class="dict-item-en">${escapeHtml(entry.en || "")}</span>
        <span class="dict-item-arrow" aria-hidden="true">→</span>
      </button>
    </li>
  `;
}

function dictionaryBrowseMarkup() {
  const suggestions = dictionaryState.suggestions || [];

  return `
    <div class="dict-browse">
      <div class="dict-browse-text">
        <h3>Start with a word</h3>
        <p class="hint">Type a Korean word, an English keyword, or a romanization above. For example, try “학교”, “school”, or “hakgyo”.</p>
      </div>
      <div class="dict-suggestion-grid">
        ${suggestions
          .map(
            (entry) => `
            <button class="dict-suggestion" type="button" data-action="dict-open-word" data-word="${escapeHtml(entry.w)}">
              <span class="dict-suggestion-ko">${escapeHtml(entry.w)}</span>
              <span class="dict-suggestion-roman">${escapeHtml(romanize(entry.w))}</span>
              <span class="dict-suggestion-en">${escapeHtml(entry.en || "")}</span>
            </button>
          `
          )
          .join("")}
      </div>
    </div>
  `;
}

function dictionaryNoResultsMarkup(query) {
  return `
    <div class="dict-empty" role="status">
      <p class="dict-empty-icon" aria-hidden="true">🔍</p>
      <h3>No words found</h3>
      <p>Nothing matches “${escapeHtml(query)}”. Try a shorter Korean word, an English keyword, or a romanization.</p>
      <button class="btn ghost small" type="button" data-action="dict-clear">Clear search</button>
    </div>
  `;
}

function dictionaryDetailMarkup() {
  const word = dictionaryState.detailWord;
  const entries = findDictionaryEntries(word);

  if (!entries.length) return dictionaryNoResultsMarkup(word);

  const memory = dictionaryMemory();
  const isKnown = Object.prototype.hasOwnProperty.call(memory.known, word);
  const isReview = Object.prototype.hasOwnProperty.call(memory.review, word);

  const naverUrl = `https://search.naver.com/search.naver?where=dictionary&q=${encodeURIComponent(word)}`;
  const krdictUrl = "https://krdict.korean.go.kr";

  return `
    <article class="card dict-detail" aria-labelledby="dict-detail-title">
      <button class="dict-back" type="button" data-action="dict-close">← Back to results</button>

      <div class="dict-detail-head">
        <div class="dict-detail-title">
          <p class="eyebrow">Dictionary entry</p>
          <h2 id="dict-detail-title">${escapeHtml(word)}</h2>
          <p class="dict-detail-roman">${escapeHtml(romanize(word))}</p>
        </div>
        <div class="dict-detail-actions">
          <button class="btn ghost small" type="button" data-action="dict-listen" data-text="${escapeHtml(word)}">🔊 Pronounce</button>
          <a class="btn ghost small" href="${escapeHtml(naverUrl)}" target="_blank" rel="noopener noreferrer">Naver Dictionary</a>
          <a class="btn ghost small" href="${escapeHtml(krdictUrl)}" target="_blank" rel="noopener noreferrer">국립국어원 한국어기초사전</a>
        </div>
      </div>

      <div class="dict-detail-meta">
        <span class="chip small">${entries.length} sense${entries.length === 1 ? "" : "s"}</span>
        ${isKnown ? '<span class="learned-badge">✓ Known</span>' : ""}
        ${isReview ? '<span class="chip small">In review</span>' : ""}
      </div>

      <div class="dict-senses">
        ${entries.map((entry, index) => dictionarySenseMarkup(entry, index + 1, entries.length)).join("")}
      </div>

      <div class="dict-detail-track">
        <button class="btn primary" type="button" data-action="dict-known" data-word="${escapeHtml(word)}" aria-pressed="${isKnown}">
          ${isKnown ? "✓ Known" : "Know it"}
        </button>
        <button class="btn ghost" type="button" data-action="dict-review" data-word="${escapeHtml(word)}" aria-pressed="${isReview}">
          ${isReview ? "✓ In review" : "Review it"}
        </button>
        <span class="hint">Saved in this browser on this device.</span>
      </div>
    </article>
  `;
}

function dictionarySenseMarkup(entry, index, total) {
  const examples = Array.isArray(entry.ex) ? entry.ex.slice(0, 3) : [];

  return `
    <div class="dict-sense">
      <div class="dict-sense-head">
        <span class="dict-sense-num" aria-hidden="true">${index}</span>
        <h3>Sense ${index}${total > 1 ? ` of ${total}` : ""}</h3>
        <div class="dict-sense-badges">
          <span class="chip small">${escapeHtml(entry.pos || "Unknown")}</span>
          ${levelBadge(entry.lvl)}
        </div>
      </div>

      <p class="dict-sense-pron">
        <span class="dict-label">Pronunciation</span> ${escapeHtml(entry.p || "")}
      </p>
      <p class="dict-sense-en">${escapeHtml(entry.en || "")}</p>

      ${entry.kd ? `<p class="dict-sense-kd"><span class="dict-label">Korean</span>${escapeHtml(entry.kd)}</p>` : ""}

      ${
        examples.length
          ? `<ol class="dict-examples">
              ${examples
                .map(
                  (example) => `
                <li>
                  <span class="dict-example-ko">${escapeHtml(example)}</span>
                  <button class="dict-example-speak" type="button" data-action="dict-listen" data-text="${escapeHtml(example)}" aria-label="Listen to example: ${escapeHtml(example)}">🔊</button>
                </li>
              `
                )
                .join("")}
            </ol>`
          : '<p class="hint">No example sentences for this entry.</p>'
      }
    </div>
  `;
}

function levelBadge(level) {
  const normalized = String(level || "").trim();

  if (normalized === "초급") return '<span class="dict-level dict-level-beginner">초급 · Beginner</span>';
  if (normalized === "중급") return '<span class="dict-level dict-level-intermediate">중급 · Intermediate</span>';
  if (normalized === "고급") return '<span class="dict-level dict-level-advanced">고급 · Advanced</span>';

  return "";
}

/* ---------------------------------------------------------------
   Events
   --------------------------------------------------------------- */

document.addEventListener("input", handleDictionaryInput);
document.addEventListener("keydown", handleDictionaryKeydown);