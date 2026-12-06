// Shared numerics for the lab engines: seeded RNG, toy datasets, train/test split.
// Pure math only — no DOM, no i18n — so every engine can be unit-tested in Node.
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// mulberry32: the same seed always gives the same "random" data, so experiments repeat
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
// standard normal deviate (Box–Muller)
export function gauss(r) {
  const u = Math.max(r(), 1e-12), v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
// softmax over an array (numerically stable)
export function softmax(z, temp = 1) {
  const m = Math.max(...z), ex = z.map((v) => Math.exp((v - m) / temp)), s = ex.reduce((a, b) => a + b, 0);
  return ex.map((v) => v / s);
}

// Two-class toy datasets, roughly inside [-2.6, 2.6]². n = points per class, noise = jitter in data units.
// Returns { x: Float64Array [x0, y0, x1, y1, …], y: Uint8Array }
export function makeDataset(kind, n, noise, seed) {
  const r = rng(seed), g = () => gauss(r);
  const x = new Float64Array(n * 4), y = new Uint8Array(n * 2);
  const put = (i, px, py, c) => { x[i * 2] = px; x[i * 2 + 1] = py; y[i] = c; };
  for (let i = 0; i < n; i++) {
    let a, b, c, d;
    if (kind === "moons") {
      const t = Math.PI * r();
      a = Math.cos(t); b = Math.sin(t);
      c = 1 - Math.cos(t); d = 0.5 - Math.sin(t);
      const s = 1.5;
      a = (a - 0.5) * s; b = (b - 0.5) * s; c = (c - 0.5) * s; d = (d - 0.5) * s;
    } else if (kind === "circles") {
      const t = 2 * Math.PI * r(), u = 2 * Math.PI * r();
      const r0 = 0.85 * Math.sqrt(r()), r1 = 1.9;
      a = r0 * Math.cos(t); b = r0 * Math.sin(t); c = r1 * Math.cos(u); d = r1 * Math.sin(u);
    } else if (kind === "xor") {
      // class 0 takes the two corners of the main diagonal, class 1 the other two
      const s = r() < 0.5 ? 1.1 : -1.1;
      a = s; b = s; c = s; d = -s;
    } else if (kind === "spiral") {
      const t = 0.4 + 3 * Math.PI * r();
      const rad = 0.09 * t * t + 0.35;
      a = rad * Math.cos(t); b = rad * Math.sin(t);
      c = rad * Math.cos(t + Math.PI); d = rad * Math.sin(t + Math.PI);
    } else {                                            // blobs
      a = -1.1; b = -0.7; c = 1.1; d = 0.8;
    }
    const spread = (kind === "blobs" || kind === "xor" ? 0.45 : 0) + noise;
    put(i, a + spread * g(), b + spread * g(), 0);
    put(i + n, c + spread * g(), d + spread * g(), 1);
  }
  return { x, y, n: n * 2 };
}

// shuffled train/test index split; the seed makes the split repeatable
export function splitIndices(n, testRatio, seed) {
  const r = rng(seed), idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [idx[i], idx[j]] = [idx[j], idx[i]]; }
  const nTest = Math.round(n * testRatio), test = idx.slice(0, nTest), train = idx.slice(nTest);
  return { train, test };
}
export function accuracyOf(pred, y, idx) {
  let ok = 0;
  for (let k = 0; k < idx.length; k++) if ((pred[idx[k]] >= 0.5 ? 1 : 0) === y[idx[k]]) ok++;
  return idx.length ? ok / idx.length : 0;
}
// bilinear read of a cols×rows grid (row-major) at u, v ∈ [0, 1]
export function gridAt(grid, cols, rows, u, v) {
  const fx = clamp(u, 0, 1) * (cols - 1), fy = clamp(v, 0, 1) * (rows - 1);
  const i = Math.min(cols - 2, fx | 0), j = Math.min(rows - 2, fy | 0), tx = fx - i, ty = fy - j;
  return (grid[j * cols + i] * (1 - tx) + grid[j * cols + i + 1] * tx) * (1 - ty) + (grid[(j + 1) * cols + i] * (1 - tx) + grid[(j + 1) * cols + i + 1] * tx) * ty;
}
// Liang–Barsky: the part of a segment that lies inside the box, or null when the segment misses it
export function clipSeg(x0, y0, x1, y1, bx0, by0, bx1, by1) {
  const dx = x1 - x0, dy = y1 - y0, p = [-dx, dx, -dy, dy], q = [x0 - bx0, bx1 - x0, y0 - by0, by1 - y0];
  let t0 = 0, t1 = 1;
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return null; continue; }
    const t = q[i] / p[i];
    if (p[i] < 0) { if (t > t1) return null; if (t > t0) t0 = t; }
    else { if (t < t0) return null; if (t < t1) t1 = t; }
  }
  return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy];
}
