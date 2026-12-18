/* ---------------------------------------------------------------
   Talk mode: spoken conversation practice.

   The tutor is a small rule-based conversation partner, so this all
   runs locally in the browser — no server and no API keys. Speech
   input uses the Web Speech API where the browser supports it; typed
   input always works. Replies are spoken with the speech synthesis
   API in Korean and/or English.
   --------------------------------------------------------------- */

const TALK_SETTINGS_KEY = "hangul-talk-settings-v1";

const TALK_PHRASES = [
  { ko: "안녕하세요", roman: "annyeonghaseyo", en: "Hello" },
  { ko: "고마워요", roman: "gomawoyo", en: "Thank you" },
  { ko: "죄송해요", roman: "joesonghaeyo", en: "Sorry" },
  { ko: "네", roman: "ne", en: "Yes" },
  { ko: "아니요", roman: "aniyo", en: "No" },
  { ko: "물 한 잔 주세요", roman: "mul han jan juseyo", en: "A glass of water, please" },
  { ko: "커피 한 잔 주세요", roman: "keopi han jan juseyo", en: "A cup of coffee, please" },
  { ko: "이거 얼마예요?", roman: "igeo eolmayeyo?", en: "How much is this?" },
  { ko: "저는 학생이에요", roman: "jeoneun haksaeng-ieyo", en: "I am a student" },
  { ko: "제 이름은 민수예요", roman: "je ireumeun Minsu-yeyo", en: "My name is Minsu" },
  { ko: "맛있어요", roman: "masisseoyo", en: "It's delicious" },
  { ko: "잘 가요", roman: "jal gayo", en: "Goodbye" },
];

const REPLIES = {
  greeting: {
    ko: "안녕하세요! 만나서 반가워요. 같이 한국어 연습해 볼까요?",
    en: "Hello! Nice to meet you. Shall we practice Korean together?",
    phrase: { ko: "안녕하세요", roman: "annyeonghaseyo", en: "Hello" },
    prompt: "안녕하세요",
  },
  thanks: {
    ko: "천만에요! 언제든지 다시 물어보세요.",
    en: "You're welcome! Ask me anything anytime.",
    prompt: "네",
  },
  apology: {
    ko: "괜찮아요! 신경 쓰지 마세요.",
    en: "It's okay! Don't worry about it.",
    prompt: "아니요",
  },
  yes: {
    ko: "좋아요! 더 이야기해 볼까요?",
    en: "Great! Let's keep talking.",
    prompt: "저는 학생이에요",
  },
  no: {
    ko: "알겠어요. 그럼 다른 걸 말해 볼까요?",
    en: "Got it. Let's try something else.",
    prompt: "커피",
  },
  howMuch: {
    ko: "'얼마예요?'는 'How much is it?'이라는 뜻이에요. 물건을 사는 상황을 생각해 볼까요? '이거 얼마예요?'",
    en: "'Eolmayeyo?' means 'How much is it?' Let's imagine shopping: 'How much is this?'",
    phrase: { ko: "이거 얼마예요?", roman: "igeo eolmayeyo?", en: "How much is this?" },
    prompt: "이거 얼마예요?",
  },
  numbers: {
    ko: "숫자는 하나, 둘, 셋, 넷, 다섯, 여섯, 일곱, 여덟, 아홉, 열이에요. 하나부터 세어 볼까요?",
    en: "The numbers are one, two, three, four, five, six, seven, eight, nine, ten. Shall we count from one?",
    phrase: { ko: "하나, 둘, 셋", roman: "hana, dul, set", en: "one, two, three" },
    prompt: "하나, 둘, 셋",
  },
  intro: {
    ko: "저는 AI 튜터예요. 이름이 뭐예요? '제 이름은 민수예요'처럼 말해 볼까요?",
    en: "I'm an AI tutor. What's your name? You can say 'My name is Minsu.'",
    phrase: { ko: "제 이름은 민수예요", roman: "je ireumeun Minsu-yeyo", en: "My name is Minsu" },
    prompt: "제 이름은 민수예요",
  },
  dontKnow: {
    ko: "괜찮아요. 모르는 건 괜찮아요. 같이 배워요.",
    en: "No problem! It's okay not to know. Let's learn together.",
    prompt: "네",
  },
  goodbye: {
    ko: "잘 가요! 다음에 또 연습해요. 안녕!",
    en: "Goodbye! Practice again next time. Bye!",
    done: true,
  },
};

const FEEL_REPLIES = [
  {
    test: /hungry|배고/,
    ko: "배고파요. 뭐 먹고 싶어요?",
    en: "I'm hungry. What do you want to eat?",
    prompt: "밥 하나 주세요",
  },
  {
    test: /thirsty|목말/,
    ko: "목말라요. 물을 마실래요?",
    en: "I'm thirsty. Want to drink some water?",
    prompt: "물 한 잔 주세요",
  },
  {
    test: /tired|피곤/,
    ko: "피곤해요. 조금 쉬어야겠어요.",
    en: "I'm tired. I should rest a bit.",
    prompt: "잠깐 쉬어도 돼요",
  },
  {
    test: /happy|행복/,
    ko: "기뻐요! 좋은 일이 있었어요?",
    en: "I'm happy! Did something good happen?",
    prompt: "네, 좋은 일이 있어요",
  },
  {
    test: /sad|슬프/,
    ko: "속상해요. 괜찮아요, 이야기해 주세요.",
    en: "You seem upset. It's okay, tell me.",
    prompt: "그래도 괜찮아요",
  },
  {
    test: /기분/,
    ko: "기분이 어때요? 좋아요, 그래요, 아니면 속상해요?",
    en: "How are you feeling? Good, bad, or upset?",
    prompt: "저는 좋아요",
  },
];

const FOLLOW_UPS = {
  "Food & drink": { ko: "이거 좋아해요?", en: "Do you like it?" },
  "People": { ko: "가족이 몇 명이에요?", en: "How many people are in your family?" },
  "Around town": { ko: "거기 가 본 적 있어요?", en: "Have you been there?" },
  "Numbers": { ko: "몇 개 있어요?", en: "How many are there?" },
  Greetings: { ko: "더 말해 볼까요?", en: "Tell me more." },
};

const TALK_RULES = [
  {
    test: (text) => /(^|\s)(hi|hello|hey|yo|good morning|good afternoon|good evening)(\s|$)/i.test(text) || /(안녕|하이|헬로)/.test(text),
    reply: () => REPLIES.greeting,
  },
  {
    test: (text) => /\b(thank you|thanks|thank)\b/i.test(text) || /(고마워|고마워요|고맙|감사)/.test(text),
    reply: () => REPLIES.thanks,
  },
  {
    test: (text) => /\b(sorry|excuse me)\b/i.test(text) || /(죄송|미안)/.test(text),
    reply: () => REPLIES.apology,
  },
  {
    test: (text) => /^(yes|yeah|yep|yup|sure|ok|okay|that'?s right)\.?$/i.test(text.trim()) || /^(네|응|어|예)(\s|,|$)/.test(text.trim()),
    reply: () => REPLIES.yes,
  },
  {
    test: (text) => /^(no|nope|nah)\.?$/i.test(text.trim()) || /^(아니요|아니|노)(\s|,|$)/.test(text.trim()),
    reply: () => REPLIES.no,
  },
  {
    test: (text) => /\b(don'?t understand|do not understand|repeat|what did you say|huh|come again)\b/i.test(text) || /(다시|뭐라고|못 알아)/.test(text),
    reply: () => repeatReply(),
  },
  {
    test: (text) => /\b(how much|price|cost)\b/i.test(text) || /얼마/.test(text),
    reply: () => REPLIES.howMuch,
  },
  {
    test: (text) => /\b(one|two|three|four|five|six|seven|eight|nine|ten|count|numbers?)\b/i.test(text) || /(하나|둘|셋|넷|다섯|여섯|일곱|여덟|아홉|열)/.test(text),
    reply: () => REPLIES.numbers,
  },
  {
    test: (text) => /\b(water|bread|apple|kimchi|coffee|rice|meal|food|eat|drink|tea|juice|milk)\b/i.test(text) || talkHasKorean(text, ["물", "빵", "사과", "김치", "커피", "밥", "주스", "우유"]),
    reply: (text) => vocabReply(findTalkWord("Food & drink", text) || pickTalkWord("Food & drink")),
  },
  {
    test: (text) => /\b(mom|dad|family|friend|teacher|sibling|brother|sister|love|people)\b/i.test(text) || talkHasKorean(text, ["엄마", "아빠", "가족", "친구", "선생님", "동생", "사랑", "사람"]),
    reply: (text) => vocabReply(findTalkWord("People", text) || pickTalkWord("People")),
  },
  {
    test: (text) => /\b(school|home|Seoul|market|street|city|place)\b/i.test(text) || talkHasKorean(text, ["학교", "집", "서울", "시장", "길", "동네"]),
    reply: (text) => vocabReply(findTalkWord("Around town", text) || pickTalkWord("Around town")),
  },
  {
    test: (text) => /\b(hungry|thirsty|tired|happy|sad|bored)\b/i.test(text) || /(배고|목말|피곤|행복|슬프|기분)/.test(text),
    reply: (text) => feelReply(text),
  },
  {
    test: (text) => /\b(my name|i'?m|i am|call myself)\b/i.test(text) || /(저는|나는|이름)/.test(text),
    reply: () => REPLIES.intro,
  },
  {
    test: (text) => /\b(bye|goodbye|see you|later)\b/i.test(text) || /(잘 가|안녕히|나중에 봐)/.test(text),
    reply: () => REPLIES.goodbye,
  },
];

function getTalk() {
  if (!state.talk) {
    state.talk = {
      messages: [],
      tutorLang: "ko",
      micLang: "en",
      voice: true,
      translate: true,
      prompt: null,
      lastKo: "",
      lastEn: "",
      done: false,
      usedWords: new Set(),
    };
  }
  return state.talk;
}

function initTalkSettings() {
  const talk = getTalk();
  const settings = loadTalkSettings();
  if (settings.tutorLang === "ko" || settings.tutorLang === "en") talk.tutorLang = settings.tutorLang;
  if (settings.micLang === "ko" || settings.micLang === "en") talk.micLang = settings.micLang;
  if (typeof settings.voice === "boolean") talk.voice = settings.voice;
  if (typeof settings.translate === "boolean") talk.translate = settings.translate;
}

function loadTalkSettings() {
  try {
    return JSON.parse(localStorage.getItem(TALK_SETTINGS_KEY) || "{}");
  } catch (error) {
    return {};
  }
}

function talkDetectLang(text) {
  return /[\u3131-\u318E\uAC00-\uD7A3]/.test(text) ? "ko" : "en";
}

const TALK_EN_KEYWORDS = {
  "food-1": ["water"],
  "food-2": ["rice", "meal"],
  "food-3": ["bread"],
  "food-4": ["apple"],
  "food-5": ["kimchi"],
  "food-6": ["coffee"],
  "people-1": ["mom", "mother"],
  "people-2": ["dad", "father"],
  "people-3": ["family"],
  "people-4": ["friend"],
  "people-5": ["sibling", "brother", "sister"],
  "people-6": ["teacher"],
  "people-7": ["love"],
  "town-1": ["school"],
  "town-2": ["home"],
  "town-3": ["seoul"],
  "town-4": ["market"],
  "town-5": ["street", "road"],
};

function isHangulChar(char) {
  return /[\u3131-\u318E\uAC00-\uD7A3]/.test(char);
}

function hasKoreanWord(text, word) {
  if (!word) return false;
  const index = text.indexOf(word);
  if (index === -1) return false;
  if (word.length > 1) return true;
  const before = index > 0 ? text[index - 1] : "";
  const after = index + word.length < text.length ? text[index + word.length] : "";
  return !isHangulChar(before) && !isHangulChar(after);
}

function talkHasKorean(text, words) {
  return words.some((word) => hasKoreanWord(text, word));
}

function findTalkWord(category, text) {
  const words = VOCAB.filter((word) => word.category === category);
  const normalized = String(text || "").toLowerCase();

  const byKorean = words.find((word) => hasKoreanWord(normalized, word.korean));
  if (byKorean) return byKorean;

  return words.find((word) =>
    (TALK_EN_KEYWORDS[word.id] || []).some((key) => new RegExp(`\\b${key}\\b`, "i").test(normalized))
  ) || null;
}

function pickTalkWord(category) {
  const talk = getTalk();
  const pool = VOCAB.filter((word) => word.category === category && !talk.usedWords.has(word.id));
  const source = pool.length ? pool : VOCAB.filter((word) => word.category === category);
  const word = source[Math.floor(Math.random() * source.length)];
  if (word) talk.usedWords.add(word.id);
  return word;
}

function vocabReply(word) {
  const follow = FOLLOW_UPS[word.category] || { ko: "더 말해 볼까요?", en: "Tell me more." };
  return {
    ko: `"${word.korean}"라는 말은 "${word.meaning}"라는 뜻이에요. ${word.example.ko} — ${word.example.en}. ${follow.ko}`,
    en: `${word.korean} (${word.roman}) means ${word.meaning}. Example: ${word.example.ko} — ${word.example.en}. ${follow.en}`,
    phrase: { ko: word.korean, roman: word.roman, en: word.meaning },
    prompt: word.example.ko,
  };
}

function feelReply(text) {
  return FEEL_REPLIES.find((reply) => reply.test.test(text)) || FEEL_REPLIES[FEEL_REPLIES.length - 1];
}

function repeatReply() {
  const talk = getTalk();
  const ko = talk.lastKo ? `물론이에요. 다시 물어볼게요. ${talk.lastKo}` : "물론이에요. 다시 물어볼게요.";
  const en = talk.lastEn ? `Of course. Let me ask again: ${talk.lastEn}` : "Of course. Let me ask again.";
  return {
    ko,
    en,
    prompt: talk.prompt || "다시 말해 줄래요?",
  };
}

function fallbackReply() {
  const talk = getTalk();
  const phrase = TALK_PHRASES[talk.messages.length % TALK_PHRASES.length];
  return {
    ko: "아직 잘 못 알아들었어요. 아래 표현 중 하나를 골라 말해 볼까요? 영어로 답해도 괜찮아요.",
    en: "Sorry, I didn't quite catch that. Try one of the suggested phrases — or answer in English.",
    phrase: { ko: phrase.ko, roman: phrase.roman, en: phrase.en },
    prompt: phrase.ko,
  };
}

function buildTalkReply(userText) {
  const text = String(userText || "").trim();
  if (!text) return null;
  const rule = TALK_RULES.find((entry) => entry.test(text));
  return rule ? rule.reply(text) : fallbackReply();
}

/* ---------------------------------------------------------------
   Rendering
   --------------------------------------------------------------- */

function freeTalkView() {
  const talk = getTalk();
  const supported = talkRecognitionSupported();

  return `
    <div class="view-head">
      <div>
        <p class="eyebrow">Free talk</p>
        <h1>Just chat with your tutor.</h1>
        <p class="view-sub">Have an open conversation in Korean or English. The tutor understands both, answers out loud, and helps you learn from whatever you say.</p>
      </div>
      <div class="quiz-score-pill">${supported ? "🎙 Microphone ready" : "⌨ Type your answers"}</div>
    </div>

    <div class="talk-layout">
      <section class="card talk-card talk-free" aria-label="Free conversation">
        <div class="talk-chat-head">
          <div class="talk-avatar" aria-hidden="true">ㅎ</div>
          <div class="talk-chat-title">
            <strong>Free talk</strong>
            <span id="talk-status" aria-live="polite">${talk.messages.length ? "Tap the mic to speak, or type your answer." : "Tap start to begin"}</span>
          </div>
          <button class="btn ghost small" data-action="go-view" data-view="dictionary">Dictionary</button>
          <button class="btn ghost small" data-action="free-to-lesson">Lessons</button>
          <button class="btn ghost small" data-action="free-start">New chat</button>
        </div>

        ${
          talk.messages.length
            ? ""
            : `<div class="talk-start-card">
                 <div>
                   <strong>Start a conversation</strong>
                   <p class="hint">The tutor will greet you and ask the first question. Answer in Korean or English — typing works even without a microphone.</p>
                 </div>
                 <button class="btn primary" data-action="free-start">Start talking</button>
               </div>`
        }

        <div class="talk-transcript" id="talk-transcript">
          ${talkTranscriptHtml(talk.messages)}
        </div>

        <div class="talk-prompt-bar" id="talk-prompt">
          ${talkPromptHtml(talk)}
        </div>

        <div class="talk-composer">
          <button class="talk-mic-btn" id="talk-mic" data-action="free-mic" aria-label="Speak your answer" aria-pressed="false" ${supported ? "" : "disabled"} ${talk.done ? "disabled" : ""}>
            <span aria-hidden="true">🎤</span>
          </button>
          <input id="talk-input" type="text" placeholder="${supported ? "Type or speak your answer…" : "Type your answer…"}" autocomplete="off" maxlength="300" ${talk.done ? "disabled" : ""}>
          <button class="btn primary" data-action="free-send" ${talk.done ? "disabled" : ""}>Send</button>
        </div>

        <details class="talk-settings">
          <summary>Conversation settings</summary>
          <div class="talk-settings-grid">
            <label class="talk-field">
              <span>Tutor leads with</span>
              <span class="seg seg-small" role="group" aria-label="Tutor language">
                <button class="seg-btn ${talk.tutorLang === "ko" ? "is-active" : ""}" data-action="free-set-lang" data-lang="ko">한국어</button>
                <button class="seg-btn ${talk.tutorLang === "en" ? "is-active" : ""}" data-action="free-set-lang" data-lang="en">English</button>
              </span>
            </label>
            <label class="talk-field">
              <span>Listen for</span>
              <span class="seg seg-small" role="group" aria-label="Microphone language">
                <button class="seg-btn ${talk.micLang === "en" ? "is-active" : ""}" data-action="free-set-mic" data-lang="en">English</button>
                <button class="seg-btn ${talk.micLang === "ko" ? "is-active" : ""}" data-action="free-set-mic" data-lang="ko">한국어</button>
              </span>
            </label>
            <button type="button" class="talk-toggle" data-action="free-toggle" data-toggle="voice" aria-pressed="${talk.voice}">
              <span aria-hidden="true">${talk.voice ? "✓" : "○"}</span> Speak replies aloud
            </button>
            <button type="button" class="talk-toggle" data-action="free-toggle" data-toggle="translate" aria-pressed="${talk.translate}">
              <span aria-hidden="true">${talk.translate ? "✓" : "○"}</span> Show English translations
            </button>
          </div>
          <p class="hint">${supported ? "Use the microphone button or type your answer. Tap a phrase to try it." : "This browser doesn't support speech recognition, so type your answers. Korean input still works."}</p>
        </details>
      </section>

      <aside class="card talk-free-aside">
        <h2 class="card-title">Quick phrases</h2>
        <p class="hint">Tap one to put it in the input box.</p>
        <div class="talk-quick-list">
          ${TALK_PHRASES.map(
            (phrase) => `
            <div class="talk-quick-item">
              <button class="talk-quick" data-action="free-use-prompt" data-prompt="${escapeHtml(phrase.ko)}">
                <strong>${escapeHtml(phrase.ko)}</strong>
                <span>${escapeHtml(phrase.roman)}</span>
                <em>${escapeHtml(phrase.en)}</em>
              </button>
              <a class="talk-quick-naver" href="${naverUrl(phrase.ko)}" target="_blank" rel="noopener noreferrer">Naver</a>
            </div>
            `
          ).join("")}
        </div>
        <div class="talk-tip">
          <p class="eyebrow">Tip</p>
          <p>You can answer in either language. If the tutor doesn't understand, it will suggest a phrase — try that one next.</p>
        </div>
      </aside>
    </div>
  `;
}

function talkTranscriptHtml(messages) {
  if (!messages.length) {
    return `<div class="talk-empty"><div class="talk-empty-art" aria-hidden="true">ㅎ</div><p>No conversation yet.</p></div>`;
  }
  return messages.map(talkMessageHtml).join("");
}

function talkMessageHtml(message) {
  if (message.role === "user") {
    return `<div class="talk-row talk-row-user"><div class="talk-bubble user"><span class="talk-speaker">You</span>${escapeHtml(message.text)}</div></div>`;
  }

  const talk = getTalk();
  const koBlock = `<p class="talk-ko">${escapeHtml(message.ko)}</p>`;
  const showEnglish = talk.translate || talk.tutorLang === "en";
  const enBlock = showEnglish ? `<p class="talk-en">${escapeHtml(message.en)}</p>` : "";
  const body = talk.tutorLang === "en" ? enBlock + koBlock : koBlock + enBlock;
  const phrase = message.phrase
    ? `<div class="talk-phrase"><strong>${escapeHtml(message.phrase.ko)}</strong><span class="talk-roman">${escapeHtml(message.phrase.roman)}</span>${showEnglish ? `<em>${escapeHtml(message.phrase.en)}</em>` : ""}</div>`
    : "";

  return `
    <div class="talk-row">
      <div class="talk-bubble tutor">
        <div class="talk-bubble-head">
          <span class="talk-avatar-sm" aria-hidden="true">ㅎ</span>
          <span>Tutor</span>
          <button class="talk-replay" data-action="free-replay" data-ko="${escapeHtml(message.ko)}" data-en="${escapeHtml(message.en)}" aria-label="Replay this reply aloud">🔊 Listen</button>
        </div>
        ${body}
        ${phrase}
      </div>
    </div>
  `;
}

function talkPromptHtml(talk) {
  if (talk.done) {
    return `<span class="talk-prompt-text">Conversation complete.</span><button class="talk-prompt-use" data-action="free-start">Talk again</button>`;
  }
  if (talk.prompt) {
    return `<span class="talk-prompt-text">Try saying</span><button class="talk-prompt-use" data-action="free-use-prompt">${escapeHtml(talk.prompt)}</button>`;
  }
  return `<span class="talk-prompt-text">Answer in Korean or English — either is fine.</span>`;
}

function renderTalkDynamic(focusInput) {
  const talk = getTalk();
  const transcript = document.getElementById("talk-transcript");
  if (transcript) {
    transcript.innerHTML = talkTranscriptHtml(talk.messages);
    transcript.scrollTop = transcript.scrollHeight;
  }

  const promptBar = document.getElementById("talk-prompt");
  if (promptBar) promptBar.innerHTML = talkPromptHtml(talk);

  const status = document.getElementById("talk-status");
  if (status) {
    status.textContent = talk.done
      ? "Conversation finished"
      : "Tap the mic to speak, or type your answer.";
  }

  const input = document.getElementById("talk-input");
  if (input) {
    input.value = "";
    if (!talk.done && focusInput !== false) input.focus();
  }

  const send = document.querySelector('[data-action="send-talk"]');
  if (send) send.disabled = talk.done;
  const mic = document.getElementById("talk-mic");
  if (mic) mic.disabled = talk.done;
}

function useTalkPrompt(prompt) {
  const input = document.getElementById("talk-input");
  if (!input) return;
  input.value = prompt || getTalk().prompt || "";
  input.focus();
  if (typeof input.select === "function") input.select();
}

/* ---------------------------------------------------------------
   Speech
   --------------------------------------------------------------- */

function speakTutorReply(message, forceSpeech) {
  const talk = getTalk();
  if (!talk.voice && !forceSpeech) return;
  const parts = [];
  if (talk.tutorLang === "ko") {
    if (message.ko) parts.push({ text: message.ko, lang: "ko-KR" });
    if (message.en) parts.push({ text: message.en, lang: "en-US" });
  } else {
    if (message.en) parts.push({ text: message.en, lang: "en-US" });
    if (message.ko) parts.push({ text: message.ko, lang: "ko-KR" });
  }
  speakParts(parts);
}

function talkRecognitionSupported() {
  return typeof window !== "undefined" && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

/* ---------------------------------------------------------------
   Conversation actions
   --------------------------------------------------------------- */

function startTalk() {
  const talk = getTalk();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();

  const greeting = REPLIES.greeting;
  talk.messages = [{ role: "tutor", ko: greeting.ko, en: greeting.en, phrase: greeting.phrase }];
  talk.lastKo = greeting.ko;
  talk.lastEn = greeting.en;
  talk.prompt = greeting.prompt;
  talk.done = false;
  talk.usedWords = new Set();

  render();
  const transcript = document.getElementById("talk-transcript");
  if (transcript) transcript.scrollTop = transcript.scrollHeight;
  if (talk.voice) speakTutorReply(talk.messages[0]);
  toast("Conversation started. Answer in Korean or English!");
}

function submitTalk(raw, focusInput) {
  const talk = getTalk();
  if (talk.done) return;
  const text = String(raw || "").trim();
  if (!text) return;

  const reply = buildTalkReply(text);
  if (!reply) return;

  talk.messages.push({ role: "user", text });
  talk.messages.push({
    role: "tutor",
    ko: reply.ko,
    en: reply.en,
    phrase: reply.phrase || null,
  });
  talk.lastKo = reply.ko;
  talk.lastEn = reply.en;
  talk.prompt = reply.prompt || null;
  talk.done = Boolean(reply.done);

  renderTalkDynamic(focusInput);
  if (talk.voice) speakTutorReply(talk.messages[talk.messages.length - 1]);
}

function toggleListening() {
  const talk = getTalk();
  if (talk.done) return;
  if (talkListening) {
    stopTalkListening();
    return;
  }
  if (!talkRecognitionSupported()) {
    toast("Speech recognition isn't supported here. Type your answer instead.");
    return;
  }
  startTalkListening();
}

let talkRecognition = null;
let talkListening = false;
let talkFinalized = false;

function startTalkListening() {
  const talk = getTalk();
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return;

  try {
    talkRecognition = new SpeechRecognition();
  } catch (error) {
    toast("Couldn't start the microphone. Try typing instead.");
    return;
  }

  talkFinalized = false;
  talkListening = true;
  talkRecognition.lang = talk.micLang === "ko" ? "ko-KR" : "en-US";
  talkRecognition.interimResults = true;
  talkRecognition.continuous = false;
  talkRecognition.maxAlternatives = 1;

  talkRecognition.onstart = () => {
    setTalkListening(true);
    setTalkStatus("Listening… speak now.");
  };

  talkRecognition.onresult = (event) => {
    let interim = "";
    let final = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) final += transcript;
      else interim += transcript;
    }
    if (interim) setTalkStatus(`Heard: “${interim}”`);
    if (final.trim()) {
      talkFinalized = true;
      const text = final.trim();
      stopTalkListening();
      submitTalk(text, false);
    }
  };

  talkRecognition.onerror = (event) => {
    const messages = {
      "not-allowed": "Microphone access was denied. Allow it in your browser settings, or type your answer.",
      "service-not-allowed": "Microphone access was denied. Allow it in your browser settings, or type your answer.",
      "no-speech": "Didn't catch that. Try again or type your answer.",
      "audio-capture": "No microphone found. You can still type your answer.",
      network: "Microphone network error. Check your connection or type your answer.",
    };
    talkFinalized = true;
    stopTalkListening();
    setTalkStatus(messages[event.error] || "Microphone trouble. You can still type your answer.");
  };

  talkRecognition.onend = () => {
    if (talkFinalized) {
      talkFinalized = false;
      return;
    }
    setTalkListening(false);
    setTalkStatus("Tap the mic to speak again, or type your answer.");
  };

  try {
    talkRecognition.start();
  } catch (error) {
    stopTalkListening();
    setTalkStatus("Couldn't start the microphone. Type your answer instead.");
  }
}

function stopTalkListening() {
  talkListening = false;
  if (talkRecognition) {
    try {
      talkRecognition.stop();
    } catch (error) {
      /* Ignore: the recognition session may already be over. */
    }
  }
  setTalkListening(false);
}

function setTalkListening(isListening) {
  talkListening = isListening;
  const mic = document.getElementById("talk-mic");
  if (mic) {
    mic.classList.toggle("is-listening", isListening);
    mic.setAttribute("aria-pressed", String(isListening));
    mic.innerHTML = `<span aria-hidden="true">${isListening ? "■" : "🎤"}</span>`;
  }
}

function setTalkStatus(message) {
  const status = document.getElementById("talk-status");
  if (status) status.textContent = message;
}

function saveTalkSettings(talk) {
  try {
    localStorage.setItem(
      TALK_SETTINGS_KEY,
      JSON.stringify({
        tutorLang: talk.tutorLang,
        micLang: talk.micLang,
        voice: talk.voice,
        translate: talk.translate,
      })
    );
  } catch (error) {
    /* Storage can be unavailable; settings still work for this session. */
  }
}

function resetFreeTalk() {
  const talk = getTalk();
  talk.messages = [];
  talk.prompt = null;
  talk.lastKo = "";
  talk.lastEn = "";
  talk.done = false;
  talk.usedWords = new Set();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}