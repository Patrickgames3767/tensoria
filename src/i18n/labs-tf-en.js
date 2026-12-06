// Transformer Playground texts (English): the tool card and every control and read-out of the instrument
export const LABS_TF_EN = {
  tool: {
    name: "Transformer Playground",
    blurb: "A tiny real transformer learns to predict the next character of your own text — watch the loss fall and look inside its attention, head by head."
  },
  tf: {
    defaultText: "the cat sat on the mat and the dog sat on the log. the cat saw the dog and the dog saw the cat. the sun was hot and the sea was cool. the dog ran in the sun and the cat ran in the rain. the rain fell on the mat.",
    text: "Training text",
    meta: (n, v, cap) => n + " characters · " + v + " distinct, " + cap + " at most",
    windows: (w) => w + " windows",
    tooMany: (v, cap) => v + " distinct characters — shorten the text to " + cap + " at most",
    tooShort: "Add more text: at least 16 characters",
    ctx: "Context", dim: "Model dim", heads: "Heads", lr: "Learning rate", speed: "Speed",
    train: "Train", pause: "Pause", resume: "Resume", stepBtn: "Step", restart: "Restart",
    kStep: "Step", kLoss: "Loss", kAcc: "Top-1 accuracy", kPpl: "Perplexity",
    lossTitle: "Loss curve", accTitle: "Accuracy", log: "log", lin: "lin", axisStep: "step", axisLoss: "loss", axisAcc: "acc",
    preds: "Predictions", predsOk: "next character predicted",
    top5Hint: "Hover a character to see the five most likely ones after it",
    after: (s) => "after “" + s + "”", inText: "as in the text",
    attention: "Attention", head: "head", attWin: (n) => "window " + n, attMasked: "masked",
    attRead: (a, b, v) => a + " → " + b + " : " + v,
    generate: "Generate", prompt: "Prompt", length: "Length", temperature: "Temperature", greedy: "greedy", genBtn: "Generate",
    genAt: (n) => "weights at step " + n, genNone: "not generated yet",
    genEmpty: "Press Generate: the model continues the prompt one character at a time.",
    stRunning: (n) => "Training — step " + n,
    stPaused: "Paused — Resume continues this model",
    stReady: "Ready — press Train or Step",
    stNewText: "Text changed — the model restarted from step 0",
    stNewArch: "Architecture changed — the model restarted from step 0"
  }
};
