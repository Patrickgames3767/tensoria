// Text Vector Lab math engine: tokenization, TF/TF-IDF vectorization, cosine similarity, and 2D PCA.
const vecSTOPS = new Set([
  "the", "and", "for", "with", "from", "into", "that", "this", "are", "was", "were", "in", "on", "of", "to", "a", "an", "by", "as", "at", "or", "is",
  "и", "в", "во", "на", "с", "со", "по", "к", "из", "у", "о", "об", "от", "до", "для", "при", "через", "не", "что", "как", "это", "а", "но"
]);

export function vecTokenize(text, dropStop) {
  const raw = (text || "").toLowerCase().match(/[a-zа-яё0-9]+/gi) || [];
  return dropStop ? raw.filter((w) => w.length > 1 && !vecSTOPS.has(w)) : raw;
}

export function vecBuild(docs, query, opts) {
  const allTexts = [query, ...docs];
  const tokLists = allTexts.map((t) => vecTokenize(t, opts.stop));
  const vocabMap = new Map();
  tokLists.forEach((toks) => toks.forEach((t) => { if (!vocabMap.has(t)) vocabMap.set(t, vocabMap.size); }));
  const vocab = Array.from(vocabMap.keys());
  const V = vocab.length, M = allTexts.length;

  const df = new Float64Array(V);
  tokLists.forEach((toks, i) => {
    if (i === 0) return; // IDF over corpus documents
    const seen = new Set(toks);
    seen.forEach((t) => { df[vocabMap.get(t)] += 1; });
  });

  const N = Math.max(1, docs.length);
  const vecs = tokLists.map((toks) => {
    const v = new Float64Array(V);
    const len = toks.length || 1;
    toks.forEach((t) => { v[vocabMap.get(t)] += 1; });
    for (let j = 0; j < V; j++) {
      if (!v[j]) continue;
      if (opts.mode === "tfidf") {
        const tf = v[j] / len;
        const idf = Math.log((N + 1) / (df[j] + 1)) + 1;
        v[j] = tf * idf;
      }
    }
    if (opts.norm) {
      let s = 0;
      for (let j = 0; j < V; j++) s += v[j] * v[j];
      const nrm = Math.sqrt(s);
      if (nrm > 1e-9) for (let j = 0; j < V; j++) v[j] /= nrm;
    }
    return v;
  });

  const sim = Array.from({ length: M }, () => new Float64Array(M));
  for (let i = 0; i < M; i++) {
    for (let j = i; j < M; j++) {
      let dot = 0, ni = 0, nj = 0;
      for (let k = 0; k < V; k++) {
        dot += vecs[i][k] * vecs[j][k];
        ni += vecs[i][k] * vecs[i][k];
        nj += vecs[j][k] * vecs[j][k];
      }
      const c = (ni > 1e-9 && nj > 1e-9) ? dot / (Math.sqrt(ni) * Math.sqrt(nj)) : 0;
      sim[i][j] = sim[j][i] = c;
    }
  }

  // 2D PCA via top-2 power-iteration eigenvectors of centered covariance
  const pts = vecProject2D(vecs, V);
  return { vocab, vecs, sim, pts };
}

function vecProject2D(vecs, V) {
  const M = vecs.length;
  if (!M || !V) return vecs.map(() => [0, 0]);
  const mean = new Float64Array(V);
  vecs.forEach((v) => { for (let j = 0; j < V; j++) mean[j] += v[j] / M; });
  const centered = vecs.map((v) => {
    const c = new Float64Array(V);
    for (let j = 0; j < V; j++) c[j] = v[j] - mean[j];
    return c;
  });

  const pc = (deflate) => {
    let w = new Float64Array(V);
    for (let j = 0; j < V; j++) w[j] = Math.sin(j * 1.7 + (deflate ? 2.3 : 0.7));
    const norm = (a) => {
      let s = 0; for (let j = 0; j < a.length; j++) s += a[j] * a[j];
      const n = Math.sqrt(s) || 1; for (let j = 0; j < a.length; j++) a[j] /= n;
    };
    norm(w);
    for (let it = 0; it < 18; it++) {
      const next = new Float64Array(V);
      for (let i = 0; i < M; i++) {
        let d = 0; for (let j = 0; j < V; j++) d += centered[i][j] * w[j];
        for (let j = 0; j < V; j++) next[j] += d * centered[i][j];
      }
      if (deflate) {
        let d = 0; for (let j = 0; j < V; j++) d += next[j] * deflate[j];
        for (let j = 0; j < V; j++) next[j] -= d * deflate[j];
      }
      w = next; norm(w);
    }
    return w;
  };

  const w1 = pc(null), w2 = pc(w1);
  return centered.map((c) => {
    let x = 0, y = 0;
    for (let j = 0; j < V; j++) { x += c[j] * w1[j]; y += c[j] * w2[j]; }
    return [x, y];
  });
}

export function vecTopTokens(vec, vocab, limit = 8) {
  const arr = [];
  for (let j = 0; j < vocab.length; j++) {
    if (vec[j] > 1e-6) arr.push({ term: vocab[j], weight: vec[j] });
  }
  arr.sort((a, b) => b.weight - a.weight);
  return arr.slice(0, limit);
}
