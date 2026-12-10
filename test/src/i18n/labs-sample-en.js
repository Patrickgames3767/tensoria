// Sampling Lab texts (English): every control, panel and status of the instrument,
// plus the small story its bigram model is estimated from
export const LABS_SAMPLE_EN = {
  tool: {
    name: "Sampling Lab",
    blurb: "Temperature, top-k and nucleus sampling on a real distribution: a tiny language model picks its next word bar by bar — see what each setting cuts away."
  },
  sample: {
    corpus: "Every evening the keeper climbed the stairs and lit the lamp. The lamp burned all night and the light fell on the sea. In the morning the keeper watched the sea and the sea was calm. When the wind came from the sea the rain fell on the roof. The keeper made tea and sat by the old stove. He thought of the town below the lighthouse and of the people in the town. When the fog came in from the sea the keeper lit the lamp early. The lamp burned through the fog and the light reached the town. The fishermen saw the light and found the way home. Below the lighthouse the children played on the stones and the gulls flew over the water. Every evening the keeper lit the lamp and every morning he watched the sea. The lighthouse never slept and the town felt safe.",
    dec: ".",
    // ---- aside ----
    generate: "Generate", pause: "Pause", stepBtn: "Step", reset: "Reset",
    modelNote: (n) => "Bigram model estimated from a " + n + "-word story: each bar is P(next word | current word).",
    temperature: "Temperature", topK: "Top-k", topP: "Top-p (nucleus)", speed: "Speed",
    greedyTag: "greedy", offTag: "off",
    // ---- KPI row ----
    kWords: "Words", kDistinct: "Distinct words", kEntropy: "Entropy", kCut: "Cut by top-k / top-p",
    // ---- next-word distribution ----
    distTitle: "Next word", after: (w) => "after “" + w + "”", afterStart: "first word of the text",
    raw: "raw", final: "final", cut: "cut", chosen: "chosen", cutK: "top-k", cutP: "top-p",
    readKept: (w, a, b) => w + " — raw " + a + " → final " + b,
    readCut: (w, a, why) => w + " — raw " + a + " → cut by " + why,
    more: (n, share) => "+" + n + " more · " + share + " of the mass",
    moreShort: (n) => "+" + n + " more",                // the footer of a narrow chart: no room for the share
    endTok: "⟨end⟩",
    deadTitle: "Dead end", deadBody: "⟨end⟩ closes the sentence — nothing follows it.",
    // ---- generated text ----
    textTitle: "Generated text", textHint: "click a word to continue from it",
    textEmpty: "Nothing generated yet — press Generate or Step.",
    // ---- history ----
    histTitle: "Entropy per step", hRaw: "model", hFinal: "sampling", step: "step", bits: "bits",
    withBits: (s) => s + "\u00A0" + (parseFloat(s) === 1 ? "bit" : "bits"),   // a formatted number + the unit, never split by a line break
    histRead: (i, a, b) => "step " + i + " · sampling " + a + " · model " + b,
    // ---- status line ----
    stReady: "Ready — the first word comes from the start distribution",
    stIdle: (n, w, h) => n + " · after “" + w + "” · entropy " + h,
    stRunning: (n, w, h) => "Generating — " + n + " · after “" + w + "” · " + h,
    stLimit: (w, h) => "Stopped at the limit of 40 words · after “" + w + "” · " + h,
    stDead(n) { return "Dead end — ⟨end⟩ was chosen after " + this.words(n) + ". Click any word to continue from it."; },
    stBranch: (i, n, rest) => "Branch from word\u00A0" + i + "\u00A0of\u00A0" + n + " — Step replaces the " + (rest === 1 ? "word" : "words") + " after it",
    words: (n) => n + "\u00A0" + (n === 1 ? "word" : "words")
  }
};
