import { words } from "./vocabulary.js";

const english = "בחרו את התשובה באנגלית.";
export const grades = {
  vocabulary: ["Vocabulary", "אוצר מילים"],
  questions: ["Question Words", "מילות שאלה"],
  listening: ["Listening", "הבנת הנשמע"],
  reading: ["Reading", "הבנת הנקרא"],
  writing: ["Writing", "כתיבה"],
};

export const passages = {
  partyCall: {
    audio: "./assets/case.mp3",
    text: "The party is at one o’clock. It is in the classroom.",
  },
  schoolCall: {
    audio: "./assets/school.mp3",
    text: "I eat lunch at one o’clock. I go to school in Kfar Saba.",
  },
  giftNote: {
    text: "Leo looked at the gift table. A cup was on its side, and the table was wet. Maya moved the present next to the piano to keep it dry.",
  },
  marketNote: {
    text: "Ben went to the market with his sister. She wanted flour for a cake. Ben bought a pretty card for their teacher.",
  },
};

function tap(id, skill, prompt, answer, distractors, hint, extra = {}) {
  const options = [...distractors];
  const offset = Array.from(id).reduce((sum, character) => sum + character.charCodeAt(0), 0);
  options.splice(offset % (options.length + 1), 0, answer);
  return { id, skill, type: "tap", prompt, answer, options, hint, instruction: english, ...extra };
}

const pictures = {
  sofa: ["An illustration of a long padded seat with arms", "piano", "toilet"],
  piano: ["An instrument with a row of black and white keys", "guitar", "sofa"],
  guitar: ["A string instrument with a long neck", "piano", "card"],
  flower: ["A plant with pink petals and a green stem", "candy", "flour"],
  candy: ["A small sweet in a colorful wrapper", "flower", "card"],
  present: ["A box tied with a ribbon", "candy", "card"],
};

const frames = {
  hobby: ["My favorite ____ is playing the guitar.", "subject", "classroom"],
  teach: ["The students want me to ____ them English.", "study", "hear"],
  classroom: ["Where would you find a board and desks for students?", "dining room", "village"],
  flour: ["We need ____ to bake a cake.", "candy", "flowers"],
  sweet: ["Candy tastes ____.", "ready", "far"],
  wait: ["The bus is coming soon. Please ____ here.", "teach", "sell"],
  trip: ["We are going on a class ____ to the market.", "song", "card"],
  kick: ["Use your foot to ____ the ball.", "throw", "give"],
  song: ["The children sing a ____.", "subject", "classroom"],
  market: ["Where can we buy fruit from different sellers?", "classroom", "bathroom"],
  goal: ["What do we score in a game of football?", "trip", "card"],
  "dining room": ["Where do we usually sit down to eat dinner at home?", "bathroom", "classroom"],
  card: ["What can you write “Happy Birthday” on?", "flour", "sofa"],
  outside: ["If you go out of the building, where are you?", "classroom", "inside"],
};

const vocabulary = words.map(([word, hebrew], index) => {
  const id = "word-" + index;
  const distractors = [words[(index + 11) % words.length][0], words[(index + 27) % words.length][0]];
  if (Object.hasOwn(pictures, word)) {
    const [alt, ...choices] = pictures[word];
    return tap(id, "vocabulary", "Which word matches the picture?", word, choices, "פירוש המילה הוא " + hebrew + ".", {
      image: "./assets/" + (word === "present" ? "gift" : word) + ".png",
      alt,
      instruction: "התאימו את המילה לתמונה.",
    });
  }
  if (Object.hasOwn(frames, word)) {
    const [prompt, ...choices] = frames[word];
    const instruction = prompt.includes("____") ? "השלימו את המשפט." : "התאימו את התשובה לשאלה.";
    return tap(id, "vocabulary", prompt, word, choices, "חפשו את המילה שפירושה " + hebrew + ".", { instruction });
  }
  return tap(id, "vocabulary", hebrew, word, distractors, "קראו שוב את הפירוש ובדקו את האפשרויות שנותרו.", {
    promptLang: "he",
    instruction: "בחרו את המילה באנגלית שמתאימה לפירוש.",
  });
});
const questionWords = [
  ["When", "At two o’clock.", "חפשו מילת שאלה על זמן."],
  ["Where", "Next to the piano.", "חפשו מילת שאלה על מקום."],
  ["How", "By bus.", "חפשו מילת שאלה על הדרך שבה מגיעים."],
  ["What", "A birthday card.", "חפשו מילת שאלה על חפץ."],
  ["Who", "Maya.", "חפשו מילת שאלה על אדם."],
  ["Why", "Because the table was wet.", "חפשו מילת שאלה על סיבה."],
  ["How many", "Three presents.", "חפשו מילת שאלה על כמות."],
  ["How old", "Eleven years old.", "חפשו מילת שאלה על גיל."],
];
const questions = questionWords.map(([answer, prompt, hint], index) =>
  tap("question-" + index, "questions", prompt, answer, [
    questionWords[(index + 3) % questionWords.length][0],
    questionWords[(index + 6) % questionWords.length][0],
  ], hint, { instruction: "בחרו מילת שאלה שמתאימה לתשובה." })
);

const listen = (id, passage, prompt, answer, distractors, hint) =>
  tap(id, "listening", prompt, answer, distractors, hint, { passage, instruction: "קראו את השאלה, הקשיבו ובחרו תשובה." });
const read = (id, passage, prompt, answer, distractors, hint) =>
  tap(id, "reading", prompt, answer, distractors, hint, { passage, instruction: "קראו את הקטע ובחרו תשובה." });

const party = [
  listen("party-time", "partyCall", "When is the party?", "One o’clock", ["Two o’clock", "Four o’clock"], "הקשיבו לשעה במשפט הראשון."),
  listen("party-place", "partyCall", "Where is the party?", "In the classroom", ["In the market", "In the dining room"], "הקשיבו למקום במשפט השני."),
];
const school = [
  listen("school-time", "schoolCall", "When do you eat lunch?", "One o’clock", ["Two o’clock", "Four o’clock"], "הקשיבו לשעה במשפט הראשון."),
  listen("school-place", "schoolCall", "Where do you go to school?", "In Kfar Saba", ["In the market", "In the village"], "הקשיבו לשם העיר במשפט השני."),
];
const gift = [
  read("gift-location", "giftNote", "Where is the present?", "Next to the piano", ["On the gift table", "Under the sofa"], "חפשו בקטע לאן מאיה העבירה את המתנה."),
  read("gift-reason", "giftNote", "Why did Maya move the present?", "To keep it dry", ["To play the piano", "To give it to Leo"], "חפשו את הסיבה בסוף המשפט האחרון."),
];
const market = [
  read("market-item", "marketNote", "What did Ben’s sister want?", "Flour", ["A card", "Candy"], "חפשו בקטע מה היא רצתה בשביל העוגה."),
  read("market-card", "marketNote", "Who is the card for?", "Their teacher", ["Ben", "Ben’s sister"], "חפשו למי בן קנה את הכרטיס במשפט האחרון."),
];

const report = {
  skill: "writing",
  type: "writing",
  image: "./assets/witness.png",
  alt: "A smiling girl holds a card. Two boys in party hats stand near a sofa, with a small dog beside it.",
};
const affirmative = {
  ...report,
  id: "witness-affirmative",
  prompt: "Write one positive sentence.",
  instruction: "כתבו משפט אחד בחיוב על התמונה בעזרת is או are.",
  example: "The girl is happy.",
};
const negative = {
  ...report,
  id: "witness-negative",
  prompt: "Write one negative sentence.",
  instruction: "כתבו משפט אחד בשלילה על התמונה בעזרת isn’t או aren’t.",
  example: "The boys aren’t sitting.",
};
const writing = [
  tap("am", "writing", "I ____ at the party.", "am", ["is", "are"], "עם I משתמשים ב־am."),
  tap("am-not", "writing", "I ____ late. I am ready!", "am not", ["isn’t", "aren’t"], "כדי לכתוב משפט שלילי עם I, משתמשים ב־am not."),
  affirmative,
  negative,
];

const vocabularySets = Array.from({ length: Math.ceil(vocabulary.length / 8) }, (_, index) =>
  vocabulary.slice(index * 8, (index + 1) * 8)
);
export const practice = {
  vocabulary: vocabularySets,
  questions: [questions],
  listening: [[...school, ...party]],
  reading: [[...market, ...gift]],
  writing: [writing],
};
const caseClues = [questions[1], questions[7], ...party, ...gift, affirmative, negative];
const caseVocabularyCount = 8;
export const caseLength = caseVocabularyCount + caseClues.length;
export const caseScored = caseVocabularyCount + caseClues.filter((prompt) => prompt.type === "tap").length;

function draw(pool, count, previous) {
  const candidates = pool.filter((prompt) => !previous.includes(prompt.id));
  const available = candidates.length >= count ? candidates : [...pool];
  return Array.from({ length: count }, () =>
    available.splice(Math.floor(Math.random() * available.length), 1)[0]
  );
}

export function makeCase(previous) {
  const pictureWords = vocabulary.filter((prompt) => prompt.image);
  const contextWords = vocabulary.filter((prompt) => !prompt.image && !prompt.promptLang);
  const meaningWords = vocabulary.filter((prompt) => prompt.promptLang === "he");
  const rotating = [
    ...draw(pictureWords, 2, previous),
    ...draw(contextWords, 3, previous),
    ...draw(meaningWords, 3, previous),
  ];
  return [...draw(rotating, caseVocabularyCount, []), ...caseClues];
}
