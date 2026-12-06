// Classical ML on two-feature data: logistic regression, k-NN, decision tree, linear SVM, k-means and Gaussian NB.
// Pure math only — no DOM, no i18n — so every algorithm can be unit-tested in Node.
import { rng } from "./math.js?v=31";

export const ALGOS = ["logit", "knn", "tree", "svm", "kmeans", "nb"].map((id) => ({ id }));
export const FEATS = ["lin", "poly2", "poly3"];

export function defaultParams(id) {
  return {
    logit: { lr: 0.05, l2: 0.001, feats: "poly3", epochs: 300 }, knn: { k: 5, weight: "uniform" }, tree: { depth: 6, minLeaf: 2 },
    svm: { c: 1, lr: 0.1, feats: "poly3", epochs: 200 }, kmeans: { k: 2, seed: 1 }, nb: { smooth: 1e-3 }
  }[id];
}

// feature map: "lin" → [1, x, y]; "poly2" adds the degree-2 monomials, "poly3" the degree-3 ones as well
export function features(a, b, mode) {
  if (mode === "poly2") return [1, a, b, a * a, a * b, b * b];
  if (mode === "poly3") return [1, a, b, a * a, a * b, b * b, a * a * a, a * a * b, a * b * b, b * b * b];
  return [1, a, b];
}
export const FEAT_NAMES = { lin: ["1", "x", "y"], poly2: ["1", "x", "y", "x²", "x·y", "y²"], poly3: ["1", "x", "y", "x²", "x·y", "y²", "x³", "x²·y", "x·y²", "y³"] };

const mlDot = (w, r) => { let s = 0; for (let j = 0; j < w.length; j++) s += w[j] * r[j]; return s; };
const mlProb = (z) => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))));
// mean / standard deviation of every non-constant column (the bias column at 0 is left alone)
function mlScaler(rows) {
  const nf = rows[0].length, mu = new Float64Array(nf), sd = new Float64Array(nf).fill(1);
  for (let j = 1; j < nf; j++) {
    let m = 0, v = 0;
    for (const r of rows) m += r[j];
    m /= rows.length;
    for (const r of rows) v += (r[j] - m) ** 2;
    mu[j] = m; sd[j] = Math.sqrt(v / rows.length) + 1e-9;
  }
  return { mu, sd };
}

// ---- logistic regression ----
// per-sample loss and gradient on one row (bias first); L2 skips the bias
export function logitLoss(w, x, y, l2) {
  const s = mlProb(mlDot(w, x));
  let r = 0;
  for (let j = 1; j < w.length; j++) r += w[j] * w[j];
  return -(y ? Math.log(Math.max(s, 1e-12)) : Math.log(Math.max(1 - s, 1e-12))) + 0.5 * l2 * r;
}
export function logitGrad(w, x, y, l2) {
  const e = mlProb(mlDot(w, x)) - y, g = new Array(w.length);
  for (let j = 0; j < w.length; j++) g[j] = e * x[j] + (j ? l2 * w[j] : 0);
  return g;
}
// one full-batch Adam step over standardised rows; st = logitState(width) is the optimiser state
export const logitState = (nf) => ({ m: new Float64Array(nf), v: new Float64Array(nf), t: 0 });
export function logitEpoch(w, rows, y, idx, p, st) {
  const g = new Float64Array(w.length);
  for (const i of idx) {
    const row = rows[i], e = mlProb(mlDot(w, row)) - y[i];
    for (let j = 0; j < w.length; j++) g[j] += e * row[j];
  }
  st.t++;
  const b1 = p.b1 || 0.9, b2 = p.b2 || 0.999;
  for (let j = 0; j < w.length; j++) {
    const gj = g[j] / idx.length + (j ? p.l2 * w[j] : 0);
    st.m[j] = b1 * st.m[j] + (1 - b1) * gj;
    st.v[j] = b2 * st.v[j] + (1 - b2) * gj * gj;
    w[j] -= p.lr * st.m[j] / (1 - b1 ** st.t) / (Math.sqrt(st.v[j] / (1 - b2 ** st.t)) + 1e-8);
  }
}
// mean cross-entropy (+ L2) of a model on a set of points
export function logitDataLoss(m, x, y, idx) {
  let s = 0;
  for (const i of idx) s += logitLoss(m.w, mlZRow(m, x[i * 2], x[i * 2 + 1]), y[i], m.l2);
  return s / idx.length;
}
function mlZRow(m, a, b) {
  const f = features(a, b, m.mode);
  for (let j = 1; j < f.length; j++) f[j] = (f[j] - m.sc.mu[j]) / m.sc.sd[j];
  return f;
}

// ---- linear SVM (hinge loss, SGD) ----
// λ = 1 / (C · n): a small C makes the margin wide and soft, a large C chases every training point.
// t is the 1-based epoch number: the step decays as lr / (1 + decay · (t − 1)), so the boundary settles instead of jittering
export function svmEpoch(w, rows, y, idx, p, t) {
  const r = rng(1013 + t * 7919), lam = 1 / (p.c * idx.length), lr = p.lr / (1 + (p.decay ?? 0.02) * (t - 1)), order = idx.slice();
  for (let i = order.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  for (const i of order) {
    const row = rows[i], tt = y[i] ? 1 : -1, ok = tt * mlDot(w, row) >= 1;
    for (let j = 0; j < w.length; j++) w[j] -= lr * ((j ? lam * w[j] : 0) + (ok ? 0 : -tt * row[j]));
  }
}
// mean hinge loss (+ regulariser) on a set of points
export function svmDataLoss(m, x, y, idx) {
  let s = 0, n2 = 0;
  for (let j = 1; j < m.w.length; j++) n2 += m.w[j] * m.w[j];
  for (const i of idx) s += Math.max(0, 1 - (y[i] ? 1 : -1) * mlDot(m.w, mlZRow(m, x[i * 2], x[i * 2 + 1])));
  return s / idx.length + n2 / (2 * m.c * idx.length);
}

// ---- k-nearest neighbours ----
function knnProba(m, a, b) {
  const kd = new Float64Array(m.k).fill(Infinity), kc = new Uint8Array(m.k);
  for (const i of m.train) {
    const dx = m.x[i * 2] - a, dy = m.x[i * 2 + 1] - b, d = dx * dx + dy * dy;
    let far = 0;
    for (let j = 1; j < m.k; j++) if (kd[j] > kd[far]) far = j;
    if (d < kd[far]) { kd[far] = d; kc[far] = m.y[i]; }
  }
  let s = 0, ws = 0;
  for (let j = 0; j < m.k; j++) {
    if (kd[j] === Infinity) continue;
    const w = m.weight === "dist" ? 1 / (kd[j] + 1e-6) : 1;
    s += w * kc[j]; ws += w;
  }
  return ws ? s / ws : 0.5;
}

// ---- decision tree (CART, Gini) ----
// nodes: { f, t, l, r, p, n, d }; a leaf has f = -1 and the class-1 share of its points in p
export function growTree(x, y, idx, maxDepth, minLeaf) {
  const nodes = [];
  const build = (ids, depth) => {
    let n1 = 0;
    for (const i of ids) n1 += y[i];
    const me = nodes.length, p = n1 / ids.length, gini = 2 * p * (1 - p);
    nodes.push({ f: -1, t: 0, l: -1, r: -1, p, n: ids.length, d: depth });
    if (depth >= maxDepth || ids.length < 2 * minLeaf || gini < 1e-12) return me;
    let best = null;
    for (let f = 0; f < 2; f++) {
      const s = ids.slice().sort((u, v) => x[u * 2 + f] - x[v * 2 + f]);
      let l1 = 0, ln = 0;
      for (let j = 0; j < s.length - 1; j++) {
        l1 += y[s[j]]; ln++;
        if (x[s[j] * 2 + f] === x[s[j + 1] * 2 + f] || ln < minLeaf || s.length - ln < minLeaf) continue;
        const lp = l1 / ln, rp = (n1 - l1) / (s.length - ln);
        const gain = gini - (ln * 2 * lp * (1 - lp) + (s.length - ln) * 2 * rp * (1 - rp)) / s.length;
        if (gain > 1e-12 && (!best || gain > best.gain)) best = { gain, f, t: (x[s[j] * 2 + f] + x[s[j + 1] * 2 + f]) / 2, split: ln, s };
      }
    }
    if (!best) return me;
    const node = nodes[me];
    node.f = best.f; node.t = best.t;
    node.l = build(best.s.slice(0, best.split), depth + 1);
    node.r = build(best.s.slice(best.split), depth + 1);
    return me;
  };
  build(idx.slice(), 0);
  return nodes;
}
export function treeProba(m, a, b) {
  let i = 0;
  while (m.nodes[i].f >= 0) i = (m.nodes[i].f ? b : a) <= m.nodes[i].t ? m.nodes[i].l : m.nodes[i].r;
  return m.nodes[i].p;
}
// mean Gini impurity of the training points under the leaves they fall into
export function treeImpurity(m, x, y, idx) {
  let s = 0;
  for (const i of idx) { const p = treeProba(m, x[i * 2], x[i * 2 + 1]); s += 2 * p * (1 - p); }
  return s / idx.length;
}

// ---- k-means (labels are not used) ----
export function kmeansInit(x, n, k, seed) {
  const r = rng(seed), pick = [Math.floor(r() * n)];
  while (pick.length < k) {
    const d = new Float64Array(n);
    let s = 0;
    for (let i = 0; i < n; i++) {
      let m = Infinity;
      for (const j of pick) m = Math.min(m, (x[i * 2] - x[j * 2]) ** 2 + (x[i * 2 + 1] - x[j * 2 + 1]) ** 2);
      d[i] = m; s += m;
    }
    let u = r() * s, c = 0;
    for (let i = 0; i < n; i++) { u -= d[i]; if (u <= 0) { c = i; break; } }
    pick.push(c);
  }
  return pick.map((i) => [x[i * 2], x[i * 2 + 1]]);
}
// one Lloyd step: assign every point to the nearest centre, then move each centre to its points' mean
export function kmeansStep(x, n, centers) {
  const assign = new Uint8Array(n), sum = centers.map(() => [0, 0]), cnt = new Float64Array(centers.length);
  let inertia = 0;
  for (let i = 0; i < n; i++) {
    let best = 0, bd = Infinity;
    for (let c = 0; c < centers.length; c++) {
      const d = (x[i * 2] - centers[c][0]) ** 2 + (x[i * 2 + 1] - centers[c][1]) ** 2;
      if (d < bd) { bd = d; best = c; }
    }
    assign[i] = best; inertia += bd; sum[best][0] += x[i * 2]; sum[best][1] += x[i * 2 + 1]; cnt[best]++;
  }
  return { assign, inertia, centers: centers.map((ce, c) => (cnt[c] ? [sum[c][0] / cnt[c], sum[c][1] / cnt[c]] : ce.slice())) };
}
export function kmeansCluster(m, a, b) {
  let best = 0, bd = Infinity;
  m.centers.forEach(([cx, cy], c) => { const d = (a - cx) ** 2 + (b - cy) ** 2; if (d < bd) { bd = d; best = c; } });
  return best;
}
// each cluster votes with the majority class of its training points, so accuracy means something
export function kmeansMap(m, idx) {
  const n1 = new Float64Array(m.centers.length), nt = new Float64Array(m.centers.length);
  for (const i of idx) { nt[m.assign[i]]++; n1[m.assign[i]] += m.y[i]; }
  return Array.from(nt, (t, c) => (t ? n1[c] / t : 0.5));
}

// ---- Gaussian Naive Bayes ----
export function fitNB(x, y, idx, smooth) {
  const st = { mu: [[0, 0], [0, 0]], vr: [[1, 1], [1, 1]], prior: [0.5, 0.5] };
  let vmax = 0;
  for (let c = 0; c < 2; c++) {
    const ids = idx.filter((i) => y[i] === c);
    st.prior[c] = ids.length / idx.length;
    if (!ids.length) continue;
    for (let d = 0; d < 2; d++) {
      let s = 0;
      for (const i of ids) s += x[i * 2 + d];
      const mu = s / ids.length;
      let v = 0;
      for (const i of ids) v += (x[i * 2 + d] - mu) ** 2;
      st.mu[c][d] = mu; st.vr[c][d] = v / ids.length; vmax = Math.max(vmax, st.vr[c][d]);
    }
  }
  for (let c = 0; c < 2; c++) for (let d = 0; d < 2; d++) st.vr[c][d] += vmax * smooth;
  return st;
}
export function nbProba(m, a, b) {
  const ll = [0, 0];
  for (let c = 0; c < 2; c++) {
    ll[c] = Math.log(Math.max(m.prior[c], 1e-12));
    for (let d = 0; d < 2; d++) {
      const v = m.vr[c][d], e = ((d ? b : a) - m.mu[c][d]) ** 2 / v;
      ll[c] -= 0.5 * (Math.log(2 * Math.PI * v) + e);
    }
  }
  return mlProb(ll[1] - ll[0]);
}

// ---- common interface ----
// fit(id, x, y, trainIdx, params) → model; predict(id, model, x) → P(class 1) for every point
export function fit(id, x, y, idx, p = defaultParams(id)) {
  const n = y.length;
  if (id === "logit" || id === "svm") {
    const mode = p.feats || "lin", rows = Array.from({ length: n }, (_, i) => features(x[i * 2], x[i * 2 + 1], mode));
    const sc = mlScaler(idx.map((i) => rows[i])), z = rows.map((r) => r.map((v, j) => (j ? (v - sc.mu[j]) / sc.sd[j] : 1)));
    const w = new Float64Array(z[0].length), st = logitState(z[0].length), m = { id, n, w, sc, st, mode, l2: p.l2, c: p.c };
    if (id === "logit") for (let e = 0; e < p.epochs; e++) logitEpoch(w, z, y, idx, p, st);
    else for (let e = 0; e < p.epochs; e++) svmEpoch(w, z, y, idx, p, e + 1);
    m.rows = z;
    return m;
  }
  if (id === "knn") return { id, n, x, y, train: idx.slice(), k: Math.max(1, Math.min(p.k, idx.length)), weight: p.weight };
  if (id === "tree") return { id, n, nodes: growTree(x, y, idx, p.depth, p.minLeaf) };
  if (id === "kmeans") return { id, n, x, y, centers: kmeansInit(x, n, p.k, p.seed || 1), assign: null, map: null, inertia: 0 };
  return { id, n, ...fitNB(x, y, idx, p.smooth) };
}
export function predict(id, m, x) {
  const out = new Float64Array(m.n);
  for (let i = 0; i < m.n; i++) {
    const a = x[i * 2], b = x[i * 2 + 1];
    if (id === "logit") out[i] = mlProb(mlDot(m.w, mlZRow(m, a, b)));
    else if (id === "svm") out[i] = mlProb(2 * mlDot(m.w, mlZRow(m, a, b)));
    else if (id === "knn") out[i] = knnProba(m, a, b);
    else if (id === "tree") out[i] = treeProba(m, a, b);
    else if (id === "kmeans") out[i] = m.map ? m.map[kmeansCluster(m, a, b)] : 0.5;
    else out[i] = nbProba(m, a, b);
  }
  return out;
}
// P(class 1) at one point — used for the decision map
export function probaAt(id, m, a, b) {
  if (id === "logit") return mlProb(mlDot(m.w, mlZRow(m, a, b)));
  if (id === "svm") return mlProb(2 * mlDot(m.w, mlZRow(m, a, b)));
  if (id === "knn") return knnProba(m, a, b);
  if (id === "tree") return treeProba(m, a, b);
  if (id === "kmeans") return m.map ? m.map[kmeansCluster(m, a, b)] : 0.5;
  return nbProba(m, a, b);
}
export const lossOf = { logit: logitDataLoss, svm: svmDataLoss, tree: treeImpurity };
