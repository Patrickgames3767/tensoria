// Sampling Lab engine: a tiny bigram language model estimated from a corpus, and the three classic ways of
// turning its distribution into a choice — temperature, top-k and nucleus (top-p).
// Pure math only — no DOM, no i18n — so it is unit-tested in Node.

export const smpSTART = "<s>";      // virtual context of the first word of a text
export const smpEND = "</s>";       // end-of-sentence token: a candidate like any other, a dead end as a context
export const smpK = 0.01;           // add-k smoothing
export const smpMAX = 40;           // generation limit, words

// words of one sentence: lowercase letter runs (digits, inner apostrophes and hyphens are kept)
export function smpTokenize(sentence) {
  return String(sentence).toLowerCase().match(/[a-zа-яё0-9]+(?:['’\-][a-zа-яё0-9]+)*/g) || [];
}
// the corpus split into sentences, each an array of tokens; a sentence ends at . ! ? or …
export function smpSplit(text) {
  return String(text).replace(/[.!?…]+[»”"')]*\s+/g, "$&\u0001").split("\u0001").map(smpTokenize).filter((s) => s.length > 0);
}

// Estimates P(next | word) for every word of the corpus (and for the start of a text) with add-k smoothing:
//   P(w' | w) = (C(w, w') + k) / (C(w) + k·V),  V = words + the end token.
// Every sentence contributes START → w₁ → … → wₙ → END. END is terminal: nothing follows it.
export function smpBuild(corpus, k = smpK) {
  const sents = smpSplit(corpus), index = new Map(), vocab = [];
  const ids = sents.map((s) => s.map((w) => {
    let i = index.get(w);
    if (i === undefined) { i = vocab.length; index.set(w, i); vocab.push(w); }
    return i;
  }));
  const endId = vocab.length, V = endId + 1, startId = V, rows = V + 1;   // context rows: words, END, START
  const counts = new Int32Array(rows * V), ctxCount = new Int32Array(rows), uni = new Int32Array(V);
  let nTokens = 0;
  ids.forEach((s) => {
    let ctx = startId;
    for (const w of s) { counts[ctx * V + w]++; ctxCount[ctx]++; uni[w]++; nTokens++; ctx = w; }
    counts[ctx * V + endId]++; ctxCount[ctx]++;
  });
  uni[endId] = sents.length;
  // per context: candidates sorted by probability (unseen ones by overall frequency), with their raw probabilities
  const order = new Array(rows).fill(null), raw = new Array(rows).fill(null);
  for (let c = 0; c < rows; c++) {
    if (!ctxCount[c]) continue;
    const row = counts.subarray(c * V, (c + 1) * V), den = ctxCount[c] + k * V, p = new Float64Array(V);
    const idx = Array.from({ length: V }, (_, i) => i);
    for (let i = 0; i < V; i++) p[i] = (row[i] + k) / den;
    if (c === startId) {                                              // the end token cannot open a text
      p[endId] = 0;
      let s = 0;
      for (let i = 0; i < V; i++) s += p[i];
      for (let i = 0; i < V; i++) p[i] /= s;
    }
    idx.sort((a, b) => p[b] - p[a] || uni[b] - uni[a] || a - b);
    order[c] = Int32Array.from(idx); raw[c] = p;
  }
  return { vocab, index, k, V, endId, startId, counts, ctxCount, uni, order, raw, nTokens, nSent: sents.length };
}

// the smoothed distribution after `word`, most probable first: { words, raw, n }. A missing / null word means the
// start of a text; the end token (or an unknown word) is a dead end and gives an empty distribution.
export function smpDist(model, word) {
  const c = word === null || word === undefined || word === smpSTART ? model.startId
    : typeof word === "number" ? word : model.index.has(word) ? model.index.get(word) : -1;
  const o = c < 0 ? null : model.order[c];
  if (!o) return { words: [], raw: [], n: 0, ctx: c };
  return { words: Array.from(o, (i) => (i === model.endId ? smpEND : model.vocab[i])), raw: Array.from(o, (i) => model.raw[c][i]), n: o.length, ctx: c };
}

// Applies temperature, then top-k, then top-p to a distribution { words, raw }.
//   temperature 0 → greedy (the most probable word gets 1); topK 0 = off; topP 1 = off.
// Returns { words, raw (the model's own probabilities, passed through), probs (after temperature, sum 1),
//           kept, final (kept probs renormalised, 0 elsewhere), why (0 kept, 1 cut by top-k, 2 cut by top-p) }.
export function smpApply(dist, o = {}) {
  const temp = o.temperature === undefined ? 1 : +o.temperature, topK = o.topK || 0, topP = o.topP === undefined ? 1 : +o.topP;
  const n = dist.raw.length, probs = new Array(n).fill(0), kept = new Array(n).fill(true), why = new Array(n).fill(0), final = new Array(n).fill(0);
  if (!n) return { words: dist.words, raw: dist.raw, probs, kept, final, why, n: 0 };
  if (temp <= 0) {
    let am = 0;
    for (let i = 1; i < n; i++) if (dist.raw[i] > dist.raw[am]) am = i;
    probs[am] = 1;
  } else if (temp === 1) {
    for (let i = 0; i < n; i++) probs[i] = dist.raw[i];
  } else {                                                            // p^(1/T) in log space, then renormalise
    const lg = new Array(n);
    let mx = -Infinity, s = 0;
    for (let i = 0; i < n; i++) { lg[i] = dist.raw[i] > 0 ? Math.log(dist.raw[i]) / temp : -Infinity; if (lg[i] > mx) mx = lg[i]; }
    for (let i = 0; i < n; i++) { probs[i] = lg[i] === -Infinity ? 0 : Math.exp(lg[i] - mx); s += probs[i]; }
    if (s > 0) for (let i = 0; i < n; i++) probs[i] /= s;
  }
  // ranking by current probability, so the truncation is right for any input order
  const rank = Array.from({ length: n }, (_, i) => i).sort((a, b) => probs[b] - probs[a] || a - b);
  if (topK > 0) for (let j = topK; j < n; j++) { kept[rank[j]] = false; why[rank[j]] = 1; }
  let s = 0;
  for (let i = 0; i < n; i++) if (kept[i]) s += probs[i];
  if (topP < 1 && s > 0) {                                            // nucleus: the smallest prefix of the kept set with mass ≥ p
    let cum = 0, m = 0;
    for (let j = 0; j < n; j++) {
      if (!kept[rank[j]]) continue;
      cum += probs[rank[j]] / s; m = j;
      if (cum >= topP - 1e-12) break;
    }
    for (let j = m + 1; j < n; j++) if (kept[rank[j]]) { kept[rank[j]] = false; why[rank[j]] = 2; }
  }
  s = 0;
  for (let i = 0; i < n; i++) if (kept[i]) s += probs[i];
  if (s > 0) for (let i = 0; i < n; i++) final[i] = kept[i] ? probs[i] / s : 0;
  return { words: dist.words, raw: dist.raw, probs, kept, final, why, n };
}

// inverse-CDF draw: r ∈ [0, 1) picks an index of `probs` with probability probs[index]; −1 for an empty array
export function smpSample(probs, r) {
  let acc = 0;
  for (let i = 0; i < probs.length; i++) { acc += probs[i]; if (r < acc) return i; }
  for (let i = probs.length - 1; i >= 0; i--) if (probs[i] > 0) return i;   // rounding left r just above the total
  return -1;
}

// Shannon entropy in bits of a distribution (not renormalised: the values are expected to sum to 1)
export function smpEntropy(probs) {
  let h = 0;
  for (let i = 0; i < probs.length; i++) if (probs[i] > 0) h -= probs[i] * Math.log2(probs[i]);
  return h;
}
export const smpPerplexity = (probs) => 2 ** smpEntropy(probs);

// the share of probability mass the filters removed, counted on the temperature-scaled distribution
export function smpCutMass(applied) {
  let s = 0;
  for (let i = 0; i < applied.n; i++) if (!applied.kept[i]) s += applied.probs[i];
  return s;
}

// the word of the corpus with the widest (highest-entropy) distribution; null for an empty model
export function smpWidest(model) {
  let best = -1, h = -1;
  for (let c = 0; c < model.endId; c++) {
    if (!model.order[c]) continue;
    const e = smpEntropy(model.raw[c]);
    if (e > h) { h = e; best = c; }
  }
  return best < 0 ? null : model.vocab[best];
}
