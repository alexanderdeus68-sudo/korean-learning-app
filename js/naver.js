/* Shared Naver Dictionary links. */

function naverUrl(word) {
  const value = String(word || "").trim();
  if (!value) return "https://dictionary.naver.com/";
  return `https://search.naver.com/search.naver?where=dictionary&q=${encodeURIComponent(value)}`;
}

function naverLink(word, label = "Naver", className = "naver-inline") {
  if (!word || !String(word).trim()) return "";
  return `<a class="${className}" href="${naverUrl(word)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}