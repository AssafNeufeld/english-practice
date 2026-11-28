import { caseLength, caseScored, grades, makeCase, passages, practice } from "./content.js";

const screen = document.querySelector("#screen");
const track = document.querySelector("#track");
const marks = document.querySelector("#marks");
const counter = document.querySelector("#counter");
const score = document.querySelector("#score");
const trackName = document.querySelector("#track-name");
const announcement = document.querySelector("#announcement");
const sound = document.querySelector("#sound");
const progressKey = "gift-run-vocabulary-v1";
const caseKey = "gift-run-case-v1";
let round;
let audio;
let soundContext;

const escape = (text) => String(text)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function readProgress() {
  try {
    const stored = Number(localStorage.getItem(progressKey));
    if (Number.isInteger(stored) && stored >= 0 && stored <= practice.vocabulary.length) return stored;
  } catch {
    // Practice remains available when storage is blocked.
  }
  return 0;
}

let vocabularySet = readProgress();
const caseHistory = readCaseHistory();

function readCaseHistory() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(caseKey));
  } catch {
    // The case remains playable if storage is blocked or unreadable.
  }
  const isScore = (value) => Number.isInteger(value) && value >= 0 && value <= caseScored;
  return {
    words: Array.isArray(saved?.words) ? saved.words : [],
    last: isScore(saved?.last) ? saved.last : null,
    best: isScore(saved?.best) ? saved.best : null,
  };
}

function saveCaseHistory() {
  try {
    localStorage.setItem(caseKey, JSON.stringify(caseHistory));
  } catch {
    // Keep score history in memory for this visit.
  }
}

function saveProgress(index) {
  vocabularySet = index;
  try {
    localStorage.setItem(progressKey, String(index));
  } catch {
    // Keep progress in memory for this visit.
  }
}

function arcadesound() {
  if (sound.getAttribute("aria-pressed") !== "true" || soundContext?.state !== "running") return;
  const note = soundContext.createOscillator();
  const gain = soundContext.createGain();
  const now = soundContext.currentTime;
  note.type = "square";
  note.frequency.setValueAtTime(466, now);
  note.frequency.setValueAtTime(622, now + 0.055);
  gain.gain.setValueAtTime(0.028, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  note.connect(gain).connect(soundContext.destination);
  note.start(now);
  note.stop(now + 0.13);
}

sound.addEventListener("click", async () => {
  const enable = sound.getAttribute("aria-pressed") === "false";
  if (!enable) {
    sound.setAttribute("aria-pressed", "false");
    return;
  }
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  try {
    soundContext ??= new Context();
    await soundContext.resume();
    sound.setAttribute("aria-pressed", "true");
    arcadesound();
  } catch {
    announcement.lang = "en";
    announcement.textContent = "Arcade effects are unavailable.";
  }
});

function updateTrack() {
  const total = round?.deck.length ?? caseLength;
  const completed = round?.completed ?? 0;
  const won = round?.mode === "case" && completed === total;
  track.style.setProperty("--progress", `${completed / total * 100}%`);
  track.classList.toggle("won", won);
  trackName.textContent = round?.name ?? "The Missing Birthday Present";
  counter.textContent = round ? `${completed} / ${total}` : "";
  score.textContent = round?.scored ? `Score ${round.firstTry} / ${round.scored}` : "";
  track.setAttribute("aria-label", `Progress: ${completed} of ${total} completed`);
  marks.replaceChildren(...Array.from({ length: total + 1 }, (_, index) => {
    const mark = document.createElement("span");
    mark.classList.toggle("reached", index <= completed);
    return mark;
  }));
}

function replaceScreen(markup, focus = true) {
  audio?.pause();
  audio = undefined;
  announcement.textContent = "";
  screen.innerHTML = markup;
  if (focus) {
    window.scrollTo(0, 0);
    screen.querySelector("h1").focus({ preventScroll: true });
  }
  updateTrack();
}

function home(focus = true) {
  round = undefined;
  replaceScreen(`
    <div class="home">
      <h1 tabindex="-1">The present is missing.</h1>
      <p class="help" lang="he" dir="rtl">פתרו רמזים באנגלית והובילו את הבלש אל המתנה.</p>
      <div class="actions">
        <button class="primary" data-action="case">Play Case</button>
        <button data-action="practice">Practice All</button>
      </div>
      ${caseHistory.best === null ? "" : `<p class="help">Best case score ${caseHistory.best} / ${caseScored}</p>`}
    </div>`, focus);
}

function practiceMenu() {
  round = undefined;
  const vocabularyFinished = vocabularySet === practice.vocabulary.length;
  const first = vocabularyFinished
    ? "כל שמונת הסבבים הושלמו."
    : `סבב ${vocabularySet + 1} מתוך ${practice.vocabulary.length}`;
  replaceScreen(`
    <h1 tabindex="-1">Practice All</h1>
    <p class="help" dir="rtl" lang="he">בחרו מה לתרגל.</p>
    <div class="actions">
      ${Object.entries(grades).map(([skill, [label, hebrew]]) => `
        <button class="deck-button" data-action="skill" data-skill="${skill}">
          <span>${skill === "vocabulary" && vocabularyFinished ? "Restart Vocabulary" : label}</span>
          <span class="deck-hint" lang="he" dir="rtl">${skill === "vocabulary" ? first : hebrew}</span>
        </button>`).join("")}
      ${vocabularySet > 0 && !vocabularyFinished ? '<button data-action="restart-vocabulary">Start Vocabulary Over</button>' : ""}
      <button data-action="home">Back to Menu</button>
    </div>`);
}

function startRound(deck, mode, name, skill) {
  round = {
    deck, mode, name, skill, index: 0, completed: 0, firstTry: 0,
    scored: deck.filter((prompt) => prompt.type === "tap").length,
    misses: [], heard: new Set(), missedCurrent: false,
  };
  showPrompt();
}

function showPrompt() {
  const prompt = round.deck[round.index];
  const passage = passages[prompt.passage];
  const image = prompt.image ? `<figure class="${prompt.type === "writing" ? "" : "item"}">
    <img src="${escape(prompt.image)}" alt="${escape(prompt.alt)}">
  </figure>` : "";
  const clue = !passage ? "" : passage.audio ? `<div class="clue">
    <button id="play-audio" class="primary" type="button">Play audio</button>
    <p id="playback-status" class="playback-status" role="status" lang="he" dir="rtl"></p>
    <audio src="${escape(passage.audio)}" preload="auto"></audio>
  </div>` : `<blockquote class="clue" lang="en">${escape(passage.text)}</blockquote>`;
  const promptLang = prompt.promptLang === "he" ? 'lang="he" dir="rtl"' : 'lang="en"';
  replaceScreen(`
    <div class="prompt-bar">
      <p>${grades[prompt.skill][0]}</p>
      <button data-action="exit" type="button">Exit</button>
    </div>
    <h1 tabindex="-1" ${promptLang}>${escape(prompt.prompt)}</h1>
    <p class="help" lang="he" dir="rtl">${escape(prompt.instruction)}</p>
    ${clue}
    ${image}
    ${prompt.type === "writing" ? writingForm() : `<div class="choices">
      ${prompt.options.map((option, index) => `
        <button type="button" lang="en" data-action="answer" data-option="${index}"
          ${passage?.audio && !round.heard.has(prompt.passage) ? "disabled" : ""}>
          ${escape(option)}
        </button>`).join("")}
    </div>`}
    <p id="feedback" class="feedback" dir="rtl" lang="he" hidden></p>
    <div id="follow-up" hidden></div>`);
  if (passage?.audio) bindAudio(prompt);
  if (prompt.type === "writing") bindWriting(prompt);
}

function writingForm() {
  return `<form id="report">
      <div class="writing">
        <label>Your sentence<textarea required rows="2" maxlength="180" lang="en"></textarea></label>
      </div>
      <div class="actions"><button class="primary" type="submit">See Sample Answer</button></div>
    </form>`;
}

function bindWriting(prompt) {
  const form = screen.querySelector("#report");
  const field = form.querySelector("textarea");
  field.addEventListener("input", () => field.setCustomValidity(""));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!field.value.trim()) {
      field.setCustomValidity("Type a sentence here.");
      field.reportValidity();
      return;
    }
    field.readOnly = true;
    form.querySelector("button").disabled = true;
    const followUp = screen.querySelector("#follow-up");
    followUp.innerHTML = `<div class="clue example">
      <h2 tabindex="-1">Sample Answer</h2>
      <p lang="en">${escape(prompt.example)}</p>
      <p lang="he" dir="rtl">בדקו את הפועל, הכתיב, האות הגדולה בתחילת המשפט והנקודה בסוף.</p>
    </div><button class="primary next" data-action="done">${round.index + 1 < round.deck.length ? "Next" : "See Results"}</button>`;
    followUp.hidden = false;
    followUp.querySelector("h2").focus();
  });
}

function bindAudio(prompt) {
  const player = screen.querySelector("audio");
  audio = player;
  const play = screen.querySelector("#play-audio");
  const status = screen.querySelector("#playback-status");
  const restart = (message) => {
    play.disabled = false;
    play.textContent = "Replay audio";
    status.textContent = message;
  };
  const failed = () => restart("לא הצלחנו לנגן את ההקלטה. נסו שוב.");
  player.addEventListener("ended", () => {
    if (audio !== player) return;
    round.heard.add(prompt.passage);
    restart("אפשר לשמוע שוב או לבחור תשובה.");
    if (!screen.querySelector("#follow-up").hidden) return;
    screen.querySelectorAll(".choices button").forEach((choice) => {
      choice.disabled = choice.classList.contains("wrong");
    });
  });
  player.addEventListener("error", failed);
  play.addEventListener("click", async () => {
    status.textContent = "ההקלטה מתנגנת…";
    play.disabled = true;
    try {
      if (player.error) player.load();
      player.currentTime = 0;
      await player.play();
    } catch {
      failed();
    }
  });
}

function showFeedback(text, correct) {
  const feedback = screen.querySelector("#feedback");
  feedback.textContent = text;
  feedback.classList.toggle("success", correct);
  feedback.hidden = false;
  announcement.lang = "he";
  announcement.textContent = text;
}

function answer(button) {
  const prompt = round.deck[round.index];
  const correct = prompt.options[Number(button.dataset.option)] === prompt.answer;
  button.classList.add(correct ? "correct" : "wrong");
  if (!correct) {
    if (!round.missedCurrent) round.misses.push(prompt);
    round.missedCurrent = true;
    button.disabled = true;
    showFeedback("נסו שוב. " + prompt.hint, false);
    screen.querySelector(".choices button:not(:disabled)")?.focus({ preventScroll: true });
    return;
  }
  round.firstTry += Number(!round.missedCurrent);
  round.completed += 1;
  screen.querySelectorAll(".choices button").forEach((choice) => { choice.disabled = true; });
  updateTrack();
  arcadesound();
  showFeedback("נכון! הבלש התקדם.", true);
  const next = round.deck[round.index + 1];
  const passage = passages[prompt.passage];
  const transcript = passage?.audio && next?.passage !== prompt.passage
    ? `<details class="clue"><summary>Show Transcript</summary><p lang="en">${escape(passage.text)}</p></details>` : "";
  const followUp = screen.querySelector("#follow-up");
  followUp.innerHTML = `${transcript}<button class="primary next" data-action="next">
    ${next ? "Next" : "See Results"}
  </button>`;
  followUp.hidden = false;
  followUp.querySelector(transcript ? "summary" : "button").focus();
}

function nextPrompt() {
  round.index += 1;
  round.missedCurrent = false;
  if (round.index < round.deck.length) showPrompt();
  else results();
}

function results() {
  if (round.mode === "practice" && round.skill === "vocabulary") {
    saveProgress(Math.min(vocabularySet + 1, practice.vocabulary.length));
  }
  const isCase = round.mode === "case";
  const previous = caseHistory.last;
  const personalBest = isCase && (caseHistory.best === null || round.firstTry > caseHistory.best);
  if (isCase) {
    caseHistory.last = round.firstTry;
    if (personalBest) caseHistory.best = round.firstTry;
    saveCaseHistory();
  }
  let heading = "Practice Complete";
  if (isCase) heading = "CASE SOLVED";
  else if (round.mode === "retry") heading = "Retry Complete";
  else if (round.skill === "vocabulary" && vocabularySet < practice.vocabulary.length) heading = "Vocabulary Set Complete";
  replaceScreen(`
    <div class="home">
      <h1 tabindex="-1">${heading}</h1>
      ${isCase ? '<p lang="en">The present is safe and dry.</p>' : ""}
      ${round.scored ? `<p>${round.firstTry} of ${round.scored} correct on the first try.</p>` : ""}
      ${isCase && previous !== null ? `<p>Previous run ${previous} / ${caseScored}</p>` : ""}
      ${isCase ? `<p>${personalBest ? "New personal best" : "Personal best"} ${caseHistory.best} / ${caseScored}</p>` : ""}
      ${round.deck.some((prompt) => prompt.type === "writing") ? '<p lang="he" dir="rtl">דוח הבלש הושלם.</p>' : ""}
      <div class="actions">
        ${round.misses.length ? '<button class="primary" data-action="retry">Retry Missed</button>' : ""}
        ${isCase ? '<button data-action="case">Play Again</button>' : ""}
        ${round.skill === "vocabulary" && vocabularySet < practice.vocabulary.length
          ? '<button data-action="skill" data-skill="vocabulary">Next Vocabulary Set</button>' : ""}
        ${round.skill === "vocabulary" && vocabularySet === practice.vocabulary.length
          ? '<button data-action="restart-vocabulary">Start Vocabulary Over</button>' : ""}
        ${round.mode !== "case" ? '<button data-action="practice">Practice All</button>' : ""}
        <button data-action="home">Back to Menu</button>
      </div>
    </div>`);
}

screen.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button || button.disabled) return;
  switch (button.dataset.action) {
    case "case": {
      const deck = makeCase(caseHistory.words);
      caseHistory.words = deck.filter((prompt) => prompt.skill === "vocabulary").map((prompt) => prompt.id);
      saveCaseHistory();
      startRound(deck, "case", "The Missing Birthday Present");
      break;
    }
    case "home":
      home();
      break;
    case "exit":
      if (round.mode === "practice") practiceMenu();
      else home();
      break;
    case "practice":
      practiceMenu();
      break;
    case "skill": {
      const skill = button.dataset.skill;
      const index = skill === "vocabulary" ? vocabularySet : 0;
      if (practice[skill][index]) startRound(practice[skill][index], "practice", grades[skill][0], skill);
      else {
        saveProgress(0);
        startRound(practice.vocabulary[0], "practice", grades.vocabulary[0], "vocabulary");
      }
      break;
    }
    case "restart-vocabulary":
      saveProgress(0);
      startRound(practice.vocabulary[0], "practice", grades.vocabulary[0], "vocabulary");
      break;
    case "answer":
      answer(button);
      break;
    case "next":
      nextPrompt();
      break;
    case "done":
      round.completed += 1;
      arcadesound();
      nextPrompt();
      break;
    case "retry":
      startRound(round.misses, "retry", "Retry Missed", round.skill);
      break;
  }
});

home(false);
