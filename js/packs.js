/* Flashcard packs: built-in presets plus user-created packs.
   Presets are derived from VOCAB so new preset words appear automatically.
   Custom packs live in localStorage under CUSTOM_PACKS_KEY. */

const CUSTOM_PACKS_KEY = "hangul-custom-packs-v1";
const SELECTED_PACK_KEY = "hangul-selected-pack-v1";

let selectedPackId = null;
try {
  selectedPackId = localStorage.getItem(SELECTED_PACK_KEY);
} catch (error) {
  selectedPackId = null;
}

function normalizeCustomWord(word) {
  return {
    id: String(word.id),
    korean: String(word.korean || ""),
    roman: String(word.roman || ""),
    meaning: String(word.meaning || ""),
    category: String(word.category || "Custom"),
    example: {
      ko: String((word.example && word.example.ko) || ""),
      en: String((word.example && word.example.en) || ""),
    },
  };
}

function loadCustomPacks() {
  try {
    const raw = localStorage.getItem(CUSTOM_PACKS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((pack) => pack && pack.id && Array.isArray(pack.words))
      .map((pack) => ({
        id: String(pack.id),
        name: String(pack.name || "My pack"),
        custom: true,
        createdAt: pack.createdAt || Date.now(),
        words: pack.words
          .filter((word) => word && word.id && word.korean && word.meaning)
          .map(normalizeCustomWord),
      }));
  } catch (error) {
    return [];
  }
}

function saveCustomPacks(packs) {
  try {
    localStorage.setItem(CUSTOM_PACKS_KEY, JSON.stringify(packs));
  } catch (error) {
    /* Storage may be unavailable; the pack still works for this session. */
  }
}

function presetPacks() {
  const categories = [];
  VOCAB.forEach((word) => {
    if (!categories.includes(word.category)) categories.push(word.category);
  });

  const packs = categories.map((category) => ({
    id: `preset-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name: category,
    custom: false,
    words: VOCAB.filter((word) => word.category === category),
  }));

  packs.push({ id: "preset-mixed", name: "Mixed basics", custom: false, words: VOCAB.slice() });
  return packs;
}

function getAllPacks() {
  return [...presetPacks(), ...loadCustomPacks()];
}

function getAllCustomPacks() {
  return loadCustomPacks();
}

function getPack(id) {
  return getAllPacks().find((pack) => pack.id === id) || null;
}

function getActivePack() {
  const packs = getAllPacks();
  if (selectedPackId) {
    const selected = packs.find((pack) => pack.id === selectedPackId);
    if (selected) return selected;
  }

  const fallback = packs.find((pack) => pack.id === "preset-mixed") || packs[0];
  if (fallback) selectPack(fallback.id, false);
  return fallback;
}

function selectPack(id, persist = true) {
  selectedPackId = id;
  if (persist) {
    try {
      localStorage.setItem(SELECTED_PACK_KEY, id);
    } catch (error) {
      /* Ignore storage failures; selection works for this session. */
    }
  }
}

function uniquePackName(name) {
  const packs = loadCustomPacks();
  const base = String(name || "My pack").trim() || "My pack";
  const exists = (pack) => pack.name.toLowerCase() === base.toLowerCase();
  if (!packs.some(exists)) return base;

  let index = 2;
  while (packs.some((pack) => pack.name.toLowerCase() === `${base} ${index}`)) index += 1;
  return `${base} ${index}`;
}

function createCustomPack(name, words = []) {
  const packs = loadCustomPacks();
  const pack = {
    id: `cp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: uniquePackName(name),
    custom: true,
    createdAt: Date.now(),
    words: words.map(normalizeCustomWord),
  };
  packs.push(pack);
  saveCustomPacks(packs);
  selectPack(pack.id);
  return pack;
}

function deleteCustomPack(id) {
  const packs = loadCustomPacks().filter((pack) => pack.id !== id);
  saveCustomPacks(packs);
  if (selectedPackId === id) {
    const remaining = [...presetPacks(), ...packs];
    selectPack(remaining[0] ? remaining[0].id : null, false);
  }
}

function addWordToPack(packId, word) {
  const packs = loadCustomPacks();
  const pack = packs.find((item) => item.id === packId);
  if (!pack) return null;

  pack.words.push(normalizeCustomWord(word));
  saveCustomPacks(packs);
  return pack;
}

function removeWordFromPack(packId, wordId) {
  const packs = loadCustomPacks();
  const pack = packs.find((item) => item.id === packId);
  if (!pack) return null;

  pack.words = pack.words.filter((word) => word.id !== wordId);
  saveCustomPacks(packs);
  return pack;
}

function copyPackToCustom(packId) {
  const source = getPack(packId);
  if (!source) return null;

  const copy = createCustomPack(
    source.custom ? `${source.name} copy` : `${source.name} (mine)`,
    source.words
  );
  return copy;
}

function getAllStudyWords() {
  const map = new Map();
  getAllPacks().forEach((pack) => {
    pack.words.forEach((word) => {
      if (!map.has(word.id)) map.set(word.id, word);
    });
  });
  return Array.from(map.values());
}

function totalStudyWords() {
  return getAllStudyWords().length;
}

function findStudyWord(id) {
  return getAllStudyWords().find((word) => word.id === id) || null;
}