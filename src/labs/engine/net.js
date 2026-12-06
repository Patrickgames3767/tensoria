// A small feed-forward network that can be assembled layer by layer: two inputs → hidden layers → one sigmoid output.
// Pure math only — no DOM, no i18n — so the forward and backward passes are unit-tested in Node.
import { rng } from "./math.js?v=31";

export const NN_ACTS = ["tanh", "relu", "sigmoid", "linear"];
const nnSig = (z) => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))));
export function nnAct(id, z) {
  if (id === "relu") return z > 0 ? z : 0;
  if (id === "sigmoid") return nnSig(z);
  if (id === "linear") return z;
  return Math.tanh(z);
}
// derivative of the activation with respect to its input (a = the activation value)
export function nnActD(id, z, a) {
  if (id === "relu") return z > 0 ? 1 : 0;
  if (id === "sigmoid") return a * (1 - a);
  if (id === "linear") return 1;
  return 1 - a * a;
}
// hidden = neurons per hidden layer (may be empty: a plain logistic regression), acts = activation id per hidden layer
export function nnCreate(hidden, acts, seed = 1) {
  const r = rng(seed), sizes = [2, ...hidden, 1], W = [], b = [];
  for (let l = 0; l < sizes.length - 1; l++) {
    const s = Math.sqrt(6 / (sizes[l] + sizes[l + 1])), w = new Float64Array(sizes[l] * sizes[l + 1]);
    for (let i = 0; i < w.length; i++) w[i] = (r() * 2 - 1) * s;
    W.push(w); b.push(new Float64Array(sizes[l + 1]));
  }
  return { sizes, acts: acts.slice(), W, b };
}
// activations of every layer for one point: a[0] = the inputs, z[l] = pre-activation of layer l
export function nnForward(net, x0, x1) {
  const { sizes, acts, W, b } = net, a = [Float64Array.of(x0, x1)], z = [];
  for (let l = 0; l < W.length; l++) {
    const nv = sizes[l + 1], zl = new Float64Array(nv), al = new Float64Array(nv), prev = a[l], act = l === W.length - 1 ? "sigmoid" : acts[l];
    for (let i = 0; i < nv; i++) {
      let s = b[l][i];
      for (let j = 0; j < prev.length; j++) s += W[l][i * prev.length + j] * prev[j];
      zl[i] = s; al[i] = nnAct(act, s);
    }
    z.push(zl); a.push(al);
  }
  return { a, z };
}
// mean cross-entropy (+ 0.5 · l2 · ‖W‖²) of the training points and its gradient for every weight and bias
export function nnGrad(net, x, y, idx, l2 = 0) {
  const { sizes, W, b } = net, L = W.length, gW = W.map((w) => new Float64Array(w.length)), gb = b.map((v) => new Float64Array(v.length));
  let loss = 0, w2 = 0;
  for (const i of idx) {
    const f = nnForward(net, x[i * 2], x[i * 2 + 1]), p = f.a[L][0];
    loss -= y[i] ? Math.log(Math.max(p, 1e-12)) : Math.log(Math.max(1 - p, 1e-12));
    let delta = new Float64Array([p - y[i]]);                      // dL/dz of the sigmoid output
    for (let l = L - 1; l >= 0; l--) {
      const prev = f.a[l];
      for (let k = 0; k < delta.length; k++) {
        gb[l][k] += delta[k];
        for (let j = 0; j < prev.length; j++) gW[l][k * prev.length + j] += delta[k] * prev[j];
      }
      if (l) {                                                     // pass the error one layer back through the activation
        const nd = new Float64Array(prev.length);
        for (let j = 0; j < prev.length; j++) {
          let s = 0;
          for (let k = 0; k < delta.length; k++) s += W[l][k * prev.length + j] * delta[k];
          nd[j] = s * nnActD(net.acts[l - 1], f.z[l - 1][j], prev[j]);
        }
        delta = nd;
      }
    }
  }
  const n = idx.length;
  for (let l = 0; l < L; l++) {
    for (let k = 0; k < gW[l].length; k++) { gW[l][k] = gW[l][k] / n + l2 * W[l][k]; w2 += W[l][k] * W[l][k]; }
    for (let k = 0; k < gb[l].length; k++) gb[l][k] /= n;
  }
  return { loss: loss / n + 0.5 * l2 * w2, gW, gb };
}
// one full-batch gradient step
export function nnEpoch(net, x, y, idx, p) {
  const g = nnGrad(net, x, y, idx, p.l2 || 0);
  for (let l = 0; l < net.W.length; l++) {
    for (let k = 0; k < net.W[l].length; k++) net.W[l][k] -= p.lr * g.gW[l][k];
    for (let k = 0; k < net.b[l].length; k++) net.b[l][k] -= p.lr * g.gb[l][k];
  }
  return g.loss;
}
export const nnParams = (net) => net.W.reduce((s, w, l) => s + w.length + net.b[l].length, 0);

// more or fewer neurons in hidden layer h: the weights that exist in both networks are kept, new ones are initialised as in nnCreate
export function nnResize(net, h, n, seed = 1) {
  const { sizes, W, b } = net, r = rng(seed + 31), old = sizes[h + 1], prevN = sizes[h], nextN = sizes[h + 2];
  const W1 = new Float64Array(n * prevN), B1 = new Float64Array(n), W2 = new Float64Array(nextN * n), s = Math.sqrt(6 / (prevN + n));
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < prevN; j++) W1[k * prevN + j] = k < old ? W[h][k * prevN + j] : (r() * 2 - 1) * s;
    B1[k] = k < old ? b[h][k] : 0;
  }
  for (let k = 0; k < nextN; k++) for (let j = 0; j < n; j++) W2[k * n + j] = j < old ? W[h + 1][k * old + j] : (r() * 2 - 1) * Math.sqrt(6 / (n + nextN));
  net.sizes = [...sizes.slice(0, h + 1), n, ...sizes.slice(h + 2)];
  net.W = [...W.slice(0, h), W1, W2, ...W.slice(h + 2)];
  net.b = [...b.slice(0, h), B1, b[h + 1], ...b.slice(h + 2)];
  return net;
}
// a new hidden layer of n neurons after the last hidden one; the output layer is re-initialised to read from it
export function nnAddLayer(net, act, n = 2, seed = 1) {
  const L = net.W.length, lastN = net.sizes[L - 1], r = rng(seed + 57), w = new Float64Array(n * lastN), out = new Float64Array(n);
  const s = Math.sqrt(6 / (lastN + n)), s2 = Math.sqrt(6 / (n + 1));
  for (let k = 0; k < w.length; k++) w[k] = (r() * 2 - 1) * s;
  for (let j = 0; j < n; j++) out[j] = (r() * 2 - 1) * s2;
  net.sizes = [...net.sizes.slice(0, -1), n, 1];
  net.acts = [...net.acts, act];
  net.W = [...net.W.slice(0, -1), w, out];
  net.b = [...net.b.slice(0, -1), new Float64Array(n), net.b[L - 1]];
  return net;
}
// removes the last hidden layer: the output then reads directly from the previous one
export function nnDropLayer(net, seed = 1) {
  const L = net.W.length;
  if (L < 2) return net;
  const prevN = net.sizes[L - 2], r = rng(seed + 91), w = new Float64Array(prevN), s = Math.sqrt(6 / (prevN + 1));
  for (let j = 0; j < prevN; j++) w[j] = (r() * 2 - 1) * s;
  net.sizes = [...net.sizes.slice(0, -2), 1];
  net.acts = net.acts.slice(0, -1);
  net.W = [...net.W.slice(0, -2), w];
  net.b = [...net.b.slice(0, -2), net.b[L - 1]];
  return net;
}
// output of the network on an n × n grid covering [x0, x1] × [y0, y1], row-major with y1 in the first row;
// two buffers are reused for every point, so a decision map can be recomputed on each animation frame
export function nnMap(net, x0, y0, x1, y1, n, out) {
  const { sizes, W, b, acts } = net, L = W.length, top = Math.max(...sizes), bufA = new Float64Array(top), bufB = new Float64Array(top);
  const res = out || new Float32Array(n * n);
  for (let r = 0; r < n; r++) {
    const yv = y1 - (y1 - y0) * r / (n - 1);
    for (let q = 0; q < n; q++) {
      bufA[0] = x0 + (x1 - x0) * q / (n - 1);
      bufA[1] = yv;
      let cur = bufA, nxt = bufB;
      for (let l = 0; l < L; l++) {
        const pn = sizes[l], w = W[l], act = l === L - 1 ? "sigmoid" : acts[l];
        for (let i = 0; i < sizes[l + 1]; i++) {
          let s = b[l][i];
          for (let j = 0; j < pn; j++) s += w[i * pn + j] * cur[j];
          nxt[i] = nnAct(act, s);
        }
        const t = cur; cur = nxt; nxt = t;
      }
      res[r * n + q] = cur[0];
    }
  }
  return res;
}
