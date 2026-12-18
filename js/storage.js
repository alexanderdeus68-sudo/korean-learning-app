/* Storage helpers and tiny DOM/HTML utilities. */

const STORAGE_KEY = "hangul-learning-progress-v1";

function defaultProgress() {
  return {
    learnedLetters: [],
    knownWords: [],
    quizzes: [],
    tutor: { sessions: 0, correct: 0, total: 0, lastScenario: null },
    lastStudyDate: null,
    streak: 0,
  };
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    const parsed = JSON.parse(raw);
    const merged = { ...defaultProgress(), ...parsed };
    merged.tutor = {
      ...defaultProgress().tutor,
      ...(parsed.tutor && typeof parsed.tutor === "object" && !Array.isArray(parsed.tutor)
        ? parsed.tutor
        : {}),
    };
    return merged;
  } catch (error) {
    return defaultProgress();
  }
}

function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch (error) {
    return false;
  }
}

function todayString() {
  return new Date().toDateString();
}

function touchStudyDate(progress) {
  const today = todayString();
  if (progress.lastStudyDate === today) return progress;

  const yesterday = new Date(Date.now() - 86400000).toDateString();
  progress.streak = progress.lastStudyDate === yesterday ? (progress.streak || 0) + 1 : 1;
  progress.lastStudyDate = today;
  saveProgress(progress);
  return progress;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}