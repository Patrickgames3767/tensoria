// Loss landscapes with analytic gradients and the three classic optimizers.
// Pure math — used by the Optimizer Lab and unit-tested in Node (gradient check).
export const LANDS = [
  { id: "bowl", box: [[-4, 4], [-4, 4]], start: [3, 3],
    f: (x, y) => 0.5 * (x * x + y * y), g: (x, y) => [x, y] },
  { id: "valley", box: [[-4, 4], [-4, 4]], start: [3.4, 0.5],
    f: (x, y) => 0.5 * x * x + 4 * y * y, g: (x, y) => [x, 8 * y] },
  { id: "banana", box: [[-2, 2], [-1, 3]], start: [-1.6, 2.2],
    f: (x, y) => (1 - x) ** 2 + 100 * (y - x * x) ** 2,
    g: (x, y) => [-2 * (1 - x) - 400 * x * (y - x * x), 200 * (y - x * x)] },
  { id: "wells", box: [[-6, 6], [-6, 6]], start: [-4, 4.2],
    f: (x, y) => ((x * x + y - 11) ** 2 + (x + y * y - 7) ** 2) / 8,
    g: (x, y) => { const a = x * x + y - 11, b = x + y * y - 7; return [(4 * x * a + 2 * b) / 8, (2 * a + 4 * y * b) / 8]; } },
  { id: "saddle", box: [[-2.5, 2.5], [-2.5, 2.5]], start: [0.25, 0.05],
    f: (x, y) => x * x - y * y + 0.25 * y ** 4, g: (x, y) => [2 * x, -2 * y + y * y * y] },
  { id: "rugged", box: [[-6, 6], [-6, 6]], start: [-4.2, -3.6],
    f: (x, y) => 0.06 * ((x - 1.3) ** 2 + (y - 0.9) ** 2) + 0.35 * Math.sin(3 * x) * Math.cos(3 * y),
    g: (x, y) => [0.12 * (x - 1.3) + 1.05 * Math.cos(3 * x) * Math.cos(3 * y),
                  0.12 * (y - 0.9) - 1.05 * Math.sin(3 * x) * Math.sin(3 * y)] }
];

// values of f on an n×n grid over the landscape box (row-major, rows = y from ymin to ymax)
export function sampleLand(land, n) {
  const out = new Float64Array(n * n);
  const [[x0, x1], [y0, y1]] = land.box;
  for (let r = 0; r < n; r++) {
    const y = y0 + (y1 - y0) * r / (n - 1);
    for (let c = 0; c < n; c++) out[r * n + c] = land.f(x0 + (x1 - x0) * c / (n - 1), y);
  }
  return out;
}

// one optimizer instance; call step(gradient) and it returns the update to add to the point
export function makeOpt(kind, p) {
  let m = [0, 0], v = [0, 0], t = 0;
  if (kind === "momentum") return { step: (g) => { m = m.map((mi, i) => p.mu * mi - p.lr * g[i]); return m.slice(); } };
  if (kind === "adam") return {
    step: (g) => {
      t++;
      const out = [0, 0];
      for (let i = 0; i < 2; i++) {
        m[i] = p.b1 * m[i] + (1 - p.b1) * g[i];
        v[i] = p.b2 * v[i] + (1 - p.b2) * g[i] * g[i];
        out[i] = -p.lr * (m[i] / (1 - p.b1 ** t)) / (Math.sqrt(v[i] / (1 - p.b2 ** t)) + p.eps);
      }
      return out;
    }
  };
  return { step: (g) => g.map((gi) => -p.lr * gi) };
}

// advances one step; returns { p, loss, grad, gnorm, done, why }
export function stepRun(land, opt, pt, tol, bound) {
  const g = land.g(pt[0], pt[1]), gn = Math.hypot(g[0], g[1]);
  if (!(gn <= tol)) {                                  // NaN also fails this test → diverged
    const d = opt.step(g);
    pt = [pt[0] + d[0], pt[1] + d[1]];
  }
  const loss = land.f(pt[0], pt[1]);
  let why = "";
  if (!isFinite(loss) || Math.abs(pt[0]) > bound || Math.abs(pt[1]) > bound) why = "diverged";
  else if (gn <= tol) why = "converged";
  return { p: pt, loss, grad: g, gnorm: gn, why };
}
