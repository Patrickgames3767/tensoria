// Transformer Playground engine: a character-level transformer with one block of causal multi-head
// self-attention, trained by full-batch Adam with hand-written backpropagation.
// Pure math — no DOM, no i18n — so the model and its gradients can be unit-tested in Node.
//
//   x[i] = tok[char i] + pos[i]  →  Q, K, V  →  heads: softmax(Q·Kᵀ / √(dim/heads), only j ≤ i)  →  O  →  residual  →  logits
// Position i never sees j > i (its own position included), so its prediction depends on the prefix only.
import { rng, gauss, clamp } from "./math.js?v=32";

export const tfMaxChars = 60;         // vocabulary cap; above it the UI asks for a shorter text
export const tfMaxWindows = 600;      // all sliding windows of ctx + 1 characters, evenly thinned above this
export const tfMinLen = 16;               // shortest text that is worth a model
const tfNames = ["tok", "pos", "wq", "wk", "wv", "wo", "wout", "bout"];   // the learned parameters, in order
const tfAdam = { b1: 0.9, b2: 0.999, eps: 1e-8 };
const tfInit = { emb: 0.08, w: 0.1, out: 0.1 };
const tfNow = typeof performance !== "undefined" && performance.now ? () => performance.now() : () => Date.now();

function tfFail(code, msg) { const e = new Error(msg); e.code = code; return e; }

// every run of whitespace (line breaks included) becomes one space
export function tfNormalize(text) { return String(text == null ? "" : text).replace(/\s+/g, " ").trim(); }

// starts of the training windows: all of them, or `cap` of them spread evenly over the text
export function tfWindowStarts(count, cap) {
  const n = Math.max(0, count | 0), out = new Int32Array(Math.min(n, cap));
  for (let i = 0; i < out.length; i++) out[i] = out.length === n ? i : Math.floor(i * n / out.length);
  return out;
}

// Builds the model for a text. o = { ctx: 4|8|12, dim: 16|32|64, heads: 1|2|4, seed }.
// Throws (error.code) "TF_VOCAB" above tfMaxChars distinct characters, "TF_SHORT" for a text under tfMinLen
// (or not longer than ctx), "TF_SHAPE" when dim is not a multiple of heads.
// The returned model starts a measuring pass at once: until it is finished m.last is null (see tfPump / tfTick).
export function tfBuild(text, o = {}) {
  const ctx = o.ctx === undefined ? 8 : o.ctx | 0, dim = o.dim === undefined ? 32 : o.dim | 0, heads = o.heads === undefined ? 4 : o.heads | 0;
  const chars = Array.from(tfNormalize(text)), stoi = new Map(), vocab = [];
  chars.forEach((ch) => { if (!stoi.has(ch)) { stoi.set(ch, vocab.length); vocab.push(ch); } });
  if (vocab.length > tfMaxChars) throw tfFail("TF_VOCAB", "tf: " + vocab.length + " distinct characters, at most " + tfMaxChars + " fit the vocabulary");
  if (chars.length < tfMinLen || vocab.length < 2 || chars.length <= ctx) throw tfFail("TF_SHORT", "tf: the text needs at least " + tfMinLen + " characters");
  if (ctx < 1 || heads < 1 || dim % heads) throw tfFail("TF_SHAPE", "tf: dim must be a multiple of heads");
  const V = vocab.length, D = dim, H = heads, C = ctx, n = chars.length;
  const ids = new Int16Array(n), win = tfWindowStarts(n - C, tfMaxWindows);
  for (let i = 0; i < n; i++) ids[i] = stoi.get(chars[i]);

  // one flat parameter vector [tok V×D][pos C×D][wq D×D][wk D×D][wv D×D][wo D×D][wout V×D][bout V] and its gradient
  const sizes = [V * D, C * D, D * D, D * D, D * D, D * D, V * D, V];
  let len = 0; sizes.forEach((s) => { len += s; });
  const p = new Float64Array(len), g = new Float64Array(len), pv = {}, gv = {};
  let off = 0;
  sizes.forEach((s, i) => { pv[tfNames[i]] = p.subarray(off, off + s); gv[tfNames[i]] = g.subarray(off, off + s); off += s; });
  // Q starts at zero: the untrained attention is exactly uniform over the allowed positions (K breaks the symmetry)
  const r = rng(o.seed === undefined ? 1 : o.seed | 0), k = tfInit;
  const fill = (a, s) => { for (let i = 0; i < a.length; i++) a[i] = gauss(r) * s; };
  fill(pv.tok, k.emb); fill(pv.pos, k.emb); pv.wq.fill(0);
  fill(pv.wk, k.w); fill(pv.wv, k.w); fill(pv.wo, k.w); fill(pv.wout, k.out); pv.bout.fill(0);

  const mk = (l) => new Float64Array(l), cd = C * D;
  const m = {
    chars: vocab, stoi, V, ctx: C, dim: D, heads: H, dh: D / H, text: chars.join(""), n, ids, win, N: win.length,
    p, g, sizes, names: tfNames, tok: pv.tok, pos: pv.pos, wq: pv.wq, wk: pv.wk, wv: pv.wv, wo: pv.wo, wout: pv.wout, bout: pv.bout,
    gtok: gv.tok, gpos: gv.pos, gwq: gv.wq, gwk: gv.wk, gwv: gv.wv, gwo: gv.wo, gwout: gv.wout, gbout: gv.bout,
    adam: { m: new Float64Array(len), v: new Float64Array(len), t: 0 },
    pend: new Float64Array(len), hasPend: false,      // Adam direction of the last pass; applied with the current lr
    step: 0, lr: 0.02, last: null, pass: null, scale: 1 / (win.length * C),
    top1: new Int16Array(win.length * C),             // top-1 prediction for every position of every window
    rec: { step: [], loss: [], acc: [] },             // loss and accuracy after every step
    // per-window scratch of the forward and backward pass
    buf: { x: mk(cd), q: mk(cd), k: mk(cd), v: mk(cd), a: mk(H * C * C), o: mk(cd), r: mk(cd), z: mk(C * V), p: mk(C * V), best: new Int16Array(C),
      dq: mk(cd), dk: mk(cd), dv: mk(cd), dO: mk(cd), dR: mk(cd), dX: mk(cd), s: mk(C), da: mk(C), dz: mk(V), ok: 0 }
  };
  tfPassStart(m);
  return m;
}

// Forward pass over `len` positions of the sequence ids[s … s+len-1]; fills m.buf (probabilities buf.p, attention buf.a).
// Returns the summed cross-entropy of the positions and sets buf.ok when the characters after them exist in ids.
function tfFwd(m, ids, s, len) {
  const D = m.dim, H = m.heads, dh = m.dh, C = m.ctx, V = m.V, B = m.buf;
  const { x, q, k, v, a, o, r, z, p, s: S, best } = B, { tok, pos, wq, wk, wv, wo, wout, bout } = m, sc = 1 / Math.sqrt(dh);
  for (let i = 0; i < len; i++) {
    const xo = i * D, te = ids[s + i] * D;
    for (let d = 0; d < D; d++) x[xo + d] = tok[te + d] + pos[xo + d];
    for (let d = 0; d < D; d++) {
      const ro = d * D; let aq = 0, ak = 0, av = 0;
      for (let e = 0; e < D; e++) { const xe = x[xo + e]; aq += wq[ro + e] * xe; ak += wk[ro + e] * xe; av += wv[ro + e] * xe; }
      q[xo + d] = aq; k[xo + d] = ak; v[xo + d] = av;
    }
  }
  for (let h = 0; h < H; h++) {
    const hb = h * dh, ab = h * C * C;
    for (let i = 0; i < len; i++) {
      const qo = i * D + hb, ro = ab + i * C;
      let mx = -Infinity;
      for (let j = 0; j <= i; j++) {
        const ko = j * D + hb; let sd = 0;
        for (let d = 0; d < dh; d++) sd += q[qo + d] * k[ko + d];
        sd *= sc; S[j] = sd; if (sd > mx) mx = sd;
      }
      let sum = 0;
      for (let j = 0; j <= i; j++) sum += (S[j] = Math.exp(S[j] - mx));
      for (let j = 0; j <= i; j++) a[ro + j] = S[j] / sum;
      for (let j = i + 1; j < C; j++) a[ro + j] = 0;                 // the future is masked: exactly zero
      for (let d = 0; d < dh; d++) {
        let acc = 0;
        for (let j = 0; j <= i; j++) acc += a[ro + j] * v[j * D + hb + d];
        o[i * D + hb + d] = acc;
      }
    }
  }
  for (let i = 0; i < len; i++) {
    const xo = i * D;
    for (let d = 0; d < D; d++) {
      const ro = d * D; let acc = 0;
      for (let e = 0; e < D; e++) acc += wo[ro + e] * o[xo + e];
      r[xo + d] = x[xo + d] + acc;
    }
  }
  let loss = 0, ok = 0;
  const measure = s + len < ids.length;
  for (let i = 0; i < len; i++) {
    const ro = i * D, po = i * V; let mx = -Infinity;
    for (let u = 0; u < V; u++) {
      const wo_ = u * D; let acc = bout[u];
      for (let d = 0; d < D; d++) acc += wout[wo_ + d] * r[ro + d];
      z[po + u] = acc; if (acc > mx) mx = acc;
    }
    let sum = 0;
    for (let u = 0; u < V; u++) sum += (p[po + u] = Math.exp(z[po + u] - mx));
    const inv = 1 / sum; let bp = -1, bi = 0;
    for (let u = 0; u < V; u++) { const pu = p[po + u] * inv; p[po + u] = pu; if (pu > bp) { bp = pu; bi = u; } }
    best[i] = bi;
    if (measure) { loss += Math.log(sum) + mx - z[po + ids[s + i + 1]]; if (bi === ids[s + i + 1]) ok++; }
  }
  B.ok = ok;
  return loss;
}

// Backward pass for training window `wi`; adds scale × ∂(window loss)/∂θ to m.g (tfFwd must have run for the same window).
function tfBwd(m, wi) {
  const D = m.dim, H = m.heads, dh = m.dh, C = m.ctx, V = m.V, B = m.buf, ids = m.ids, s = m.win[wi];
  const { x, q, k, v, a, o, r, p, dq, dk, dv, dO, dR, dX, da, dz } = B;
  const { wq, wk, wv, wo, wout, gwq, gwk, gwv, gwo, gwout, gbout, gtok, gpos } = m, sc = 1 / Math.sqrt(dh), w = m.scale;
  dq.fill(0); dk.fill(0); dv.fill(0); dO.fill(0); dR.fill(0); dX.fill(0);
  for (let i = 0; i < C; i++) {                                       // softmax cross-entropy → logits → output layer → residual stream
    const ro = i * D, po = i * V, tgt = ids[s + i + 1];
    for (let u = 0; u < V; u++) dz[u] = w * (p[po + u] - (u === tgt ? 1 : 0));
    for (let u = 0; u < V; u++) {
      const du = dz[u], wo_ = u * D;
      gbout[u] += du;
      for (let d = 0; d < D; d++) { gwout[wo_ + d] += du * r[ro + d]; dR[ro + d] += du * wout[wo_ + d]; }
    }
    for (let d = 0; d < D; d++) {
      const dr = dR[ro + d], wo_ = d * D;
      dX[ro + d] += dr;                                               // residual: the gradient flows straight back to x
      for (let e = 0; e < D; e++) { dO[ro + e] += wo[wo_ + e] * dr; gwo[wo_ + e] += dr * o[ro + e]; }
    }
  }
  for (let h = 0; h < H; h++) {                                       // attention: weighted values → softmax → Q·K scores
    const hb = h * dh, ab = h * C * C;
    for (let i = 0; i < C; i++) {
      const qo = i * D + hb, ro = ab + i * C;
      let dot = 0;
      for (let j = 0; j <= i; j++) {
        const ko = j * D + hb; let acc = 0;
        for (let d = 0; d < dh; d++) acc += v[ko + d] * dO[qo + d];
        da[j] = acc; dot += a[ro + j] * acc;
      }
      for (let j = 0; j <= i; j++) {
        const ko = j * D + hb, ds = a[ro + j] * (da[j] - dot) * sc;
        for (let d = 0; d < dh; d++) {
          dv[ko + d] += a[ro + j] * dO[qo + d];
          dq[qo + d] += ds * k[ko + d];
          dk[ko + d] += ds * q[qo + d];
        }
      }
    }
  }
  for (let i = 0; i < C; i++) {                                       // Q, K, V maps → token and positional embeddings
    const ro = i * D, te = ids[s + i] * D;
    for (let d = 0; d < D; d++) {
      const dqd = dq[ro + d], dkd = dk[ro + d], dvd = dv[ro + d], wo_ = d * D;
      for (let e = 0; e < D; e++) {
        gwq[wo_ + e] += dqd * x[ro + e]; gwk[wo_ + e] += dkd * x[ro + e]; gwv[wo_ + e] += dvd * x[ro + e];
        dX[ro + e] += wq[wo_ + e] * dqd + wk[wo_ + e] * dkd + wv[wo_ + e] * dvd;
      }
    }
    for (let d = 0; d < D; d++) { gtok[te + d] += dX[ro + d]; gpos[ro + d] += dX[ro + d]; }   // x = tok + pos
  }
}

// ---- one pass over all windows at the current weights: forward (statistics) + backward (gradient) ----
function tfPassStart(m) { m.pass = { i: 0, loss: 0, ok: 0 }; m.g.fill(0); }
// processes windows until the pass is complete or `ms` milliseconds are spent (at least one window); true when complete
function tfPassRun(m, ms) {
  const P = m.pass, t0 = tfNow();
  do {
    const wi = P.i, s = m.win[wi];
    P.loss += tfFwd(m, m.ids, s, m.ctx);
    m.top1.set(m.buf.best, wi * m.ctx);
    tfBwd(m, wi);
    P.ok += m.buf.ok; P.i++;
  } while (P.i < m.N && tfNow() - t0 < ms);
  return P.i >= m.N;
}
// closes a finished pass: records the statistics and turns the gradient into the Adam direction of the next update
function tfPassEnd(m) {
  const P = m.pass, n = m.N * m.ctx, last = { step: m.step, loss: P.loss / n, acc: P.ok / n }, R = m.rec;
  m.last = last; m.pass = null;
  if (!R.step.length || R.step[R.step.length - 1] !== m.step) {
    R.step.push(m.step); R.loss.push(last.loss); R.acc.push(last.acc);
    if (R.step.length > 6000) ["step", "loss", "acc"].forEach((key) => { R[key] = R[key].filter((_, i) => i % 2 === 0 || i === R.step.length - 1); });
  }
  const A = m.adam, b1 = tfAdam.b1, b2 = tfAdam.b2, c1 = 1 - b1 ** ++A.t, c2 = 1 - b2 ** A.t;
  for (let i = 0; i < m.p.length; i++) {
    const gi = m.g[i];
    A.m[i] = b1 * A.m[i] + (1 - b1) * gi; A.v[i] = b2 * A.v[i] + (1 - b2) * gi * gi;
    m.pend[i] = A.m[i] / c1 / (Math.sqrt(A.v[i] / c2) + tfAdam.eps);
  }
  m.hasPend = true;
}
function tfApply(m, lr) {
  if (!m.hasPend) return;
  const p = m.p, u = m.pend;
  for (let i = 0; i < p.length; i++) p[i] -= lr * u[i];
  m.step++;
}

// Spends at most `ms` on the pass that is in progress (if any); true once the model rests: m.last holds the
// loss, accuracy and top-1 predictions of the current weights, and the next Adam update is ready.
export function tfPump(m, ms = Infinity) {
  if (m.pass && tfPassRun(m, ms)) tfPassEnd(m);
  return !m.pass;
}

// One Adam step = the update computed from the previous pass, then a full pass over the windows at the new
// weights. Time-sliced: spends at most `ms` and at most `steps` updates, and returns how many of them finished
// (the same updates as tfStep, computed a slice at a time). o = { lr, ms, steps }.
export function tfTick(m, o = {}) {
  const ms = o.ms === undefined ? Infinity : o.ms, max = o.steps === undefined ? 1 : o.steps, lr = o.lr === undefined ? m.lr : o.lr;
  let done = 0, worked = false;
  const t0 = tfNow();
  for (;;) {
    if (m.pass) {                                                     // finish what is in progress first
      if (!tfPassRun(m, worked ? ms - (tfNow() - t0) : ms)) return done;
      const stepped = m.step > 0;                                     // a pass that follows an update completes one step
      tfPassEnd(m);
      if (stepped) done++;
      worked = true;
    } else {
      if (done >= max || (worked && tfNow() - t0 >= ms)) return done;
      tfApply(m, lr);                                                 // every tick moves on by at least one window
      tfPassStart(m);
      worked = true;
    }
  }
}

// one synchronous Adam step at learning rate lr; returns the loss measured at the new weights
export function tfStep(m, o = {}) { tfTick(m, { lr: o.lr, ms: Infinity }); return m.last.loss; }

// brings an interrupted pass to an end, so that the statistics match the weights
function tfSettle(m) { tfPump(m, Infinity); }

// forward over all windows → { logits [window·ctx·vocab], attn [window·heads·ctx·ctx], loss, acc }; the model is not changed
export function tfForward(m) {
  const { N, ctx: C, heads: H, V } = m, logits = new Float64Array(N * C * V), attn = new Float64Array(N * H * C * C);
  let loss = 0, ok = 0;
  for (let wi = 0; wi < N; wi++) {
    loss += tfFwd(m, m.ids, m.win[wi], C); ok += m.buf.ok;
    logits.set(m.buf.z, wi * C * V); attn.set(m.buf.a, wi * H * C * C);
  }
  return { logits, attn, loss: loss / (N * C), acc: ok / (N * C) };
}
// the same without the big arrays
export function tfEval(m) {
  let loss = 0, ok = 0;
  tfSettle(m);
  for (let wi = 0; wi < m.N; wi++) { loss += tfFwd(m, m.ids, m.win[wi], m.ctx); ok += m.buf.ok; }
  return { loss: loss / (m.N * m.ctx), acc: ok / (m.N * m.ctx) };
}
// gradient of the mean loss at the current weights (a copy; the model stays at rest)
export function tfGrad(m) {
  tfSettle(m);
  tfPassStart(m); tfPassRun(m, Infinity);
  const g = m.g.slice();
  m.pass = null;
  return g;
}

// probabilities of the next character after position t of training window wi → Float64Array(vocab)
export function tfProbs(m, wi, t) {
  const len = clamp((t | 0) + 1, 1, m.ctx);
  tfFwd(m, m.ids, m.win[wi], len);
  return m.buf.p.slice((len - 1) * m.V, len * m.V);
}
// attention weights of training window wi at the current weights → buffer [heads·ctx·ctx] (valid until the next call)
export function tfAttend(m, wi) {
  tfFwd(m, m.ids, m.win[wi], m.ctx);
  return m.buf.a;
}

// picks the next character id from a probability vector: greedy at temperature 0, otherwise p^(1/T) sampled with rnd
function tfPick(p, temp, rnd) {
  let bi = 0, bp = -1, sum = 0;
  for (let u = 0; u < p.length; u++) if (p[u] > bp) { bp = p[u]; bi = u; }
  if (!(temp > 0)) return bi;
  const inv = 1 / temp, w = new Float64Array(p.length);
  for (let u = 0; u < p.length; u++) sum += (w[u] = (p[u] / bp) ** inv);
  let x = rnd() * sum;
  for (let u = 0; u < p.length; u++) { x -= w[u]; if (x < 0) return u; }
  return bi;
}
// continues `prompt` with `length` characters sampled from the current weights; o = { length, temperature, rng }.
// Characters the model has never seen are skipped; temperature 0 always takes the most likely character.
export function tfGenerate(m, prompt, o = {}) {
  const length = Math.max(0, Math.min(4000, o.length === undefined ? 60 : o.length | 0));
  const temp = o.temperature === undefined ? 0.8 : +o.temperature, rnd = o.rng || Math.random, seq = [];
  const str = String(prompt == null ? "" : prompt).replace(/\s+/g, " ");
  for (const ch of str.length > 2000 ? str.slice(-2000) : str) { const id = m.stoi.get(ch); if (id !== undefined) seq.push(id); }
  if (!seq.length) seq.push(m.ids[0]);                                // nothing the model knows: start from its first character
  let out = "";
  for (let k = 0; k < length; k++) {
    const len = Math.min(m.ctx, seq.length);
    tfFwd(m, seq, seq.length - len, len);
    const id = tfPick(m.buf.p.subarray((len - 1) * m.V, len * m.V), temp, rnd);
    seq.push(id); out += m.chars[id];
  }
  return out;
}
