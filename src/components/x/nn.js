// Explainers for the "Mathematics and neural networks from scratch" module: a neuron, the forward pass,
// activations, losses, the derivative, the chain rule and a real training loop (the lab engines do the math).
import { XCanvas, XRow, XBtn, XSeg, XSlider, XOut, XNote, XDrag, XBox, XText, XArrow, XEASE, XLERP,
  XG, XB, XW, XD, XM, XR, XGR, XCELL, XLINE, XFMT } from "./base.js?v=31";
import { lineChart, heatImage, CLASS_A, CLASS_B } from "../../labs/draw.js?v=31";
import { makeDataset, accuracyOf } from "../../labs/engine/math.js?v=31";
import { nnCreate, nnEpoch, nnMap, nnForward } from "../../labs/engine/net.js?v=31";

// one neuron: inputs times weights, plus the bias; ReLU cuts the negative half
export function xNeuron(host, o) {
  const cv = XCanvas(host, 214), row = XRow(host), out = XOut(row, ["z", "a"]);
  let x1 = 2, x2 = 1, w1 = 0.8, w2 = -1.2, b = 0.5, relu = false;
  const paint = () => cv.paint((c, w, h) => {
    const z = w1 * x1 + w2 * x2 + b, a = relu ? Math.max(0, z) : z, xi = [70, h / 2 - 44, h / 2 + 44], xo = w - 84;
    [[x1, w1, xi[1], "x₁", "w₁"], [x2, w2, xi[2], "x₂", "w₂"]].forEach(([xv, wv, y, nl, wl]) => {
      c.globalAlpha = 0.35 + Math.min(1, Math.abs(wv)) * 0.65;
      XArrow(c, xi[0] + 22, y, xo - 24, h / 2, wv >= 0 ? XG : XB, 1 + Math.abs(wv) * 3, 9);
      c.globalAlpha = 1;
      XBox(c, xi[0] - 22, y - 22, 44, 44, 50, XCELL, XLINE);
      XText(c, xv.toFixed(1), xi[0], y + 0.5, 14, XW);
      XText(c, nl, xi[0] - 34, y, 12, XM);
      XText(c, wl + " " + XFMT(wv, 1), (xi[0] + xo) / 2 - 8, y + (y < h / 2 ? -14 : 20), 12, wv >= 0 ? XG : XB);
    });
    XArrow(c, xi[0], h / 2 + 62, xo - 24, h / 2 + 14, XD, 1.5);
    XText(c, "b " + XFMT(b, 1), (xi[0] + xo) / 2 - 8, h / 2 + 52, 12, XM);
    XBox(c, xo - 24, h / 2 - 24, 48, 48, 50, a > 0 ? "#2c2718" : XCELL, a > 0 ? XG : XLINE, 2);
    XText(c, XFMT(a, 1), xo, h / 2 + 0.5, 15, a > 0 ? XG : XD);
    XText(c, relu ? "ReLU" : "нейрон", xo, h / 2 - 36, 11, XD, "center", false);
    XText(c, `z = ${XFMT(w1, 1)}·${x1.toFixed(1)} ${w2 < 0 ? "−" : "+"} ${Math.abs(w2).toFixed(1)}·${x2.toFixed(1)} ${b < 0 ? "−" : "+"} ${Math.abs(b).toFixed(1)} = ${XFMT(z, 2)}`, 0, h - 8, 11.5, XW, "left");
    out.set(0, XFMT(z));
    out.set(1, relu ? (z > 0 ? XFMT(a) : "0 · нейрон молчит") : XFMT(a));
  });
  cv.repaint = paint;
  XSlider(row, "x₁", 0, 4, 0.1, x1, (v) => { x1 = v; paint(); });
  XSlider(row, "x₂", 0, 4, 0.1, x2, (v) => { x2 = v; paint(); });
  XSlider(row, "w₁", -2, 2, 0.1, w1, (v) => { w1 = v; paint(); });
  XSlider(row, "w₂", -2, 2, 0.1, w2, (v) => { w2 = v; paint(); });
  XSlider(row, "b", -2, 2, 0.1, b, (v) => { b = v; paint(); });
  XSeg(row, [["lin", "как есть"], ["relu", "ReLU"]], "lin", (v) => { relu = v === "relu"; paint(); });
  paint();
}

// the forward pass: numbers travel layer by layer through a real 2-3-1 network
export function xForward(host, o) {
  const cv = XCanvas(host, 250), row = XRow(host), out = XOut(row, ["скрытый слой", "выход ŷ"]);
  const net = { sizes: [2, 3, 1], acts: ["tanh"], W: [Float64Array.of(0.6, -0.4, -0.3, 0.8, 0.5, 0.5), Float64Array.of(0.7, -0.5, 0.4)], b: [Float64Array.of(0.1, -0.2, 0), Float64Array.of(-0.1)] };
  let x1 = 1.0, x2 = 0.5, p = 0, fwd = null;
  const sig = (v) => 1 / (1 + Math.exp(-v));
  const compute = () => {
    const h = [0, 1, 2].map((k) => Math.tanh(net.W[0][k * 2] * x1 + net.W[0][k * 2 + 1] * x2 + net.b[0][k]));
    fwd = { h, y: sig(net.W[1][0] * h[0] + net.W[1][1] * h[1] + net.W[1][2] * h[2] + net.b[1][0]) };
  };
  const paint = () => cv.paint((c, w, h) => {
    const lx = [54, w / 2, w - 54], ly = (n, k) => h / 2 - 6 + (k - (n - 1) / 2) * 62;
    const layer = (l, vals, on, color) => vals.forEach((v, k) => {
      const y = ly(vals.length, k);
      XBox(c, lx[l] - 21, y - 21, 42, 42, 50, on ? "#2c2718" : XCELL, on ? color : XLINE, on ? 1.5 : 1);
      XText(c, on ? v.toFixed(2) : "?", lx[l], y + 0.5, 12.5, on ? color : XD);
    });
    const lit = p - 1e-6;
    for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) {
      const wv = net.W[0][k * 2 + j], on = lit >= 0;
      c.globalAlpha = on ? 0.45 + Math.min(1, Math.abs(wv)) : 0.16;
      XArrow(c, lx[0] + 24, ly(2, j), lx[1] - 25, ly(3, k), wv >= 0 ? XG : XB, 1 + Math.abs(wv) * 3, 8);
    }
    for (let k = 0; k < 3; k++) {
      const wv = net.W[1][k];
      c.globalAlpha = lit >= 1 ? 0.45 + Math.min(1, Math.abs(wv)) : 0.16;
      XArrow(c, lx[1] + 24, ly(3, k), lx[2] - 25, ly(1, 0), wv >= 0 ? XG : XB, 1 + Math.abs(wv) * 3, 8);
    }
    c.globalAlpha = 1;
    layer(0, [x1, x2], true, XW);
    if (lit >= 0) layer(1, fwd.h, true, XW); else layer(1, [0, 0, 0], false, XD);
    if (lit >= 1) layer(2, [fwd.y], true, XG); else layer(2, [0], false, XD);
    XText(c, "вход x", lx[0], 14, 11, XD, "center", false); XText(c, "скрытый a¹ = tanh(W¹x + b¹)", lx[1], 14, 11, lit >= 0 ? XM : XD, "center", false); XText(c, "выход ŷ = σ(W²a¹ + b²)", lx[2], 14, 11, lit >= 1 ? XG : XD, "center", false);
    XText(c, p >= 2 ? (fwd.y > 0.5 ? "ŷ > 0.5 → класс 1" : "ŷ ≤ 0.5 → класс 0") : p > 0 ? "числа прошли первый слой" : "нажмите «Прямой проход»", 0, h - 8, 11.5, XM, "left", false);
    out.set(0, p > 0 ? "[" + fwd.h.map((v) => v.toFixed(2)).join("  ") + "]" : "—");
    out.set(1, p >= 2 ? fwd.y.toFixed(3) : "—");
  });
  cv.repaint = paint;
  const play = (quick) => { compute(); if (quick) { p = 3; paint(); return; } cv.anim((t) => { p = XEASE(t) * 3; paint(); }, 1500); };
  XBtn(row, "▶ Прямой проход", () => play(false));
  XSlider(row, "x₁", -2, 2, 0.1, x1, (v) => { x1 = v; play(true); });
  XSlider(row, "x₂", -2, 2, 0.1, x2, (v) => { x2 = v; play(true); });
  play(true);
}

// activation functions and their slopes
export function xActiv(host, o) {
  const cv = XCanvas(host, 224), row = XRow(host), out = XOut(row, ["a(z)", "наклон a′(z)", "диапазон"]);
  const F = { relu: { f: (z) => Math.max(0, z), d: (z) => (z > 0 ? 1 : 0), r: "0 … +∞" }, sigmoid: { f: (z) => 1 / (1 + Math.exp(-z)), d: (z) => { const a = 1 / (1 + Math.exp(-z)); return a * (1 - a); }, r: "0 … 1" }, tanh: { f: (z) => Math.tanh(z), d: (z) => 1 - Math.tanh(z) ** 2, r: "−1 … 1" } };
  let id = "relu", z = 1.2;
  const paint = () => {
    const f = F[id], pts = [], dpts = [];
    for (let k = 0; k <= 160; k++) { const v = -4 + 8 * k / 160; pts.push([v, f.f(v)]); dpts.push([v, f.d(v)]); }
    const m = lineChart(cv.cv, [{ pts, color: XW, width: 2 }, { pts: dpts, color: XG, dash: [5, 5], width: 1.5 }], { pad: [42, 14, 12, 32], xLabel: "z", zero: true, xMax: 4, xFmt: (v) => (v > 0 ? "+" : "") + v });
    if (!m) return;
    const c = cv.cv.getContext("2d"), x = m.px(z), y = m.py(f.f(z)), yd = m.py(f.d(z));
    c.strokeStyle = XD; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(x, m.py(0)); c.lineTo(x, Math.min(y, yd)); c.stroke(); c.setLineDash([]);
    c.fillStyle = XW; c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill();
    c.fillStyle = XG; c.beginPath(); c.arc(x, yd, 4, 0, 7); c.fill();
    XText(c, "a(z)", cv.w - 16, 22, 11.5, XW, "right", false, 600); XText(c, "наклон", cv.w - 16, 38, 11.5, XG, "right", false, 600);
    out.set(0, XFMT(f.f(z))); out.set(1, XFMT(f.d(z))); out.set(2, f.r);
  };
  cv.repaint = paint;
  XSeg(row, [["relu", "ReLU"], ["sigmoid", "sigmoid"], ["tanh", "tanh"]], id, (v) => { id = v; paint(); });
  XSlider(row, "z", -4, 4, 0.05, z, (v) => { z = v; paint(); });
  paint();
}

// what a wrong prediction costs: mean squared error against cross-entropy
export function xLoss(host, o) {
  const cv = XCanvas(host, 224), row = XRow(host), out = XOut(row, ["MSE", "cross-entropy"]);
  let p = 0.25, y = 1;
  const mse = (q) => (q - y) ** 2, ce = (q) => -(y * Math.log(q) + (1 - y) * Math.log(1 - q));
  const paint = () => {
    const pts = [], cpts = [];
    for (let k = 1; k < 100; k++) { const q = k / 100; pts.push([q, mse(q)]); cpts.push([q, Math.min(ce(q), 3.2)]); }
    const m = lineChart(cv.cv, [{ pts, color: XW, width: 2 }, { pts: cpts, color: XG, width: 2 }], { pad: [42, 14, 12, 32], xLabel: "предсказание p", zero: true, xMax: 1, xFmt: (v) => v.toFixed(1), yFmt: (v) => v.toFixed(1) });
    if (!m) return;
    const c = cv.cv.getContext("2d"), x = m.px(p);
    c.fillStyle = XW; c.beginPath(); c.arc(x, m.py(mse(p)), 4.5, 0, 7); c.fill();
    c.fillStyle = XG; c.beginPath(); c.arc(x, m.py(Math.min(ce(p), 3.2)), 4.5, 0, 7); c.fill();
    c.strokeStyle = XGR; c.lineWidth = 2; c.beginPath(); c.moveTo(m.px(y), m.py(0) - 8); c.lineTo(m.px(y), m.py(0) + 2); c.stroke();
    XText(c, "верный ответ", m.px(y), m.py(0) - 16, 10.5, XGR, "center", false);
    XText(c, "MSE", cv.w - 16, 22, 11.5, XW, "right", false, 600); XText(c, "cross-entropy", cv.w - 16, 38, 11.5, XG, "right", false, 600);
    out.set(0, mse(p).toFixed(3)); out.set(1, ce(p).toFixed(3));
  };
  cv.repaint = paint;
  XSeg(row, [[1, "ответ: 1"], [0, "ответ: 0"]], y, (v) => { y = v; paint(); });
  XSlider(row, "предсказание p", 0.02, 0.98, 0.01, p, (v) => { p = v; paint(); });
  paint();
}

// the derivative: the slope of a secant becomes the slope of the tangent as h shrinks (drag the point)
export function xDeriv(host, o) {
  const cv = XCanvas(host, 256), row = XRow(host), out = XOut(row, ["(f(x+h) − f(x)) / h", "точный наклон f′(x)"]);
  const F = [["x²", (x) => x * x, (x) => 2 * x], ["x³ − 3x", (x) => x * x * x - 3 * x, (x) => 3 * x * x - 3], ["2·sin x", (x) => 2 * Math.sin(x), (x) => 2 * Math.cos(x)]];
  let fi = 0, x = 1.2, hh = 1.0, drag = false;
  const R = [-2.1, 2.1];
  const paint = () => cv.paint((c, w, h) => {
    const [name, f, df] = F[fi], x0 = 16, x1 = w - 16, yb = h - 26, top = 16, lo = -3.6, hi = 4.4;
    const X = (v) => x0 + (v - R[0]) / (R[1] - R[0]) * (x1 - x0), Y = (v) => yb - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (yb - top);
    c.strokeStyle = XLINE; c.beginPath(); c.moveTo(x0, Y(0)); c.lineTo(x1, Y(0)); c.moveTo(X(0), top); c.lineTo(X(0), yb); c.stroke();
    c.save(); c.beginPath(); c.rect(x0, top, x1 - x0, yb - top); c.clip();
    c.lineWidth = 2; c.strokeStyle = XW; c.beginPath(); for (let k = 0; k <= 160; k++) { const v = R[0] + (R[1] - R[0]) * k / 160; k ? c.lineTo(X(v), Y(f(v))) : c.moveTo(X(v), Y(f(v))); } c.stroke();
    const h2 = Math.min(hh, R[1] - x), sec = (f(x + h2) - f(x)) / h2, k = df(x), len = 0.9;
    c.strokeStyle = XB; c.lineWidth = 1.8; c.beginPath(); c.moveTo(X(x - len), Y(f(x) - sec * len)); c.lineTo(X(x + h2), Y(f(x + h2))); c.stroke();
    c.strokeStyle = XG; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(X(x - len), Y(f(x) - k * len)); c.lineTo(X(x + len), Y(f(x) + k * len)); c.stroke(); c.setLineDash([]);
    c.strokeStyle = XD; c.beginPath(); c.moveTo(X(x + h2), Y(f(x))); c.lineTo(X(x + h2), Y(f(x + h2))); c.moveTo(X(x), Y(f(x))); c.lineTo(X(x + h2), Y(f(x))); c.stroke();
    c.fillStyle = XB; c.beginPath(); c.arc(X(x + h2), Y(f(x + h2)), 4.5, 0, 7); c.fill();
    c.restore();
    c.fillStyle = XG; c.beginPath(); c.arc(X(x), Y(f(x)), 7, 0, 7); c.fill(); c.strokeStyle = "#0A0A0B"; c.lineWidth = 2; c.stroke();
    XText(c, "f(x) = " + name, x0, 10, 12, XW, "left", false, 600);
    XText(c, "x", X(x), h - 8, 10.5, XD); XText(c, "x + h", X(x + h2), h - 8, 10.5, XB);
    out.set(0, XFMT(sec, 4)); out.set(1, XFMT(k, 4) + (Math.abs(sec - k) < 0.004 ? " · совпало" : ""));
  });
  cv.repaint = paint;
  XSeg(row, F.map(([n], i) => [i, n]), 0, (v) => { fi = v; paint(); });
  XSlider(row, "h", 0.01, 1.5, 0.01, hh, (v) => { hh = v; paint(); });
  XDrag(cv, (px) => Math.abs(px - (16 + (x + 2.1) / 4.2 * (cv.w - 32))) < 20 ? 0 : -1, (px, py, id) => {
    if (id >= 0) drag = true;
    if (drag) { x = Math.max(R[0], Math.min(R[1] - 0.05, (px - 16) / (cv.w - 32) * 4.2 - 2.1)); paint(); }
  }, () => { drag = false; });
  paint();
}

// backpropagation on a chain of five operations: forward carries values, backward carries slopes
export function xBackprop(host, o) {
  const cv = XCanvas(host, 222), row = XRow(host), out = XOut(row, ["L сейчас", "dL/dw"]);
  const X = 2, B = -0.5, T = 1, ops = ["x", "× w", "+ b", "ReLU", "(· − t)²"];
  let w = 0.5, fw = 0, bw = 0;
  const calc = (ww) => { const z1 = ww * X, z2 = z1 + B, z3 = Math.max(0, z2); return { z1, z2, z3, L: (z3 - T) ** 2, d3: 2 * (z3 - T), loc3: z2 > 0 ? 1 : 0, loc2: 1, loc1: X }; };
  const paint = () => cv.paint((c, wdt, h) => {
    const r = calc(w), bw_ = 64, gap = (wdt - 20 - bw_ * 5) / 4, y = 76, xs = (i) => 10 + i * (bw_ + gap);
    const vals = [X, r.z1, r.z2, r.z3, r.L], grads = [null, r.d3 * r.loc3 * r.loc2, r.d3 * r.loc3, r.d3, 1];
    ops.forEach((op, i) => {
      const x = 10 + i * (bw_ + gap), on = fw >= i;
      XText(c, op, x + bw_ / 2, 18, 11.5, XD, "center", false);
      XBox(c, x, y - 22, bw_, 44, 10, on ? "#2c2718" : XCELL, on ? XW : XLINE, on ? 1.5 : 1);
      XText(c, on ? (i === 4 ? "L " : "z" + i + " ") + XFMT(vals[i], 2) : "?", x + bw_ / 2, y, 12.5, on ? XW : XD);
      if (i) {
        const px = x - gap + 4;
        XArrow(c, px, y - 8, x - 5, y - 8, fw >= i ? XW : XLINE, 1.8);
        if (bw >= 4 - i + 1) { XArrow(c, x - 5, y + 14, px, y + 14, XG, 1.8); XText(c, "×" + XFMT([0, r.loc1, r.loc2, r.loc3, 1][i], 1), x - gap / 2, y + 30, 10.5, XG); }
      }
      if (i && bw >= 5 - i) XText(c, "dL/dz" + i + " = " + XFMT(grads[i], 2), x + bw_ / 2, y + 52, 11, XG, "center", true, 600);
    });
    XText(c, fw ? "" : "→ вперёд: значения        назад: наклоны ←", 10, h - 8, 11, XD, "left", false);
    if (bw >= 5) XText(c, r.d3 * r.loc3 * r.loc2 * r.loc1 < 0 ? "наклон отрицательный: увеличьте w — и потеря упадёт" : r.loc3 === 0 ? "ReLU пропустил 0: градиент умер, вес не изменится" : "уменьшите w", 10, h - 8, 11.5, XM, "left", false);
    else if (fw) XText(c, "L = (z₃ − t)² = " + r.L.toFixed(3) + " — остальное сделают локальные наклоны", 10, h - 8, 11, XD, "left", false);
    out.set(0, fw ? r.L.toFixed(3) : "—");
    out.set(1, bw >= 5 ? XFMT(r.d3 * r.loc3 * r.loc2 * r.loc1, 2) : "—");
  });
  cv.repaint = paint;
  const run = (v) => { cv.anim((t) => { if (v > 0) fw = t * 5; else bw = t * 5; paint(); }, 1100, () => paint()); };
  XBtn(row, "1 · Вперёд", () => { bw = 0; run(1); });
  XBtn(row, "2 · Назад", () => { if (!fw) fw = 5; run(-1); });
  XSlider(row, "w", -0.5, 1.5, 0.05, w, (v) => { w = v; if (fw) fw = 5; if (bw) bw = 5; paint(); });
  XBtn(row, "w ← w − 0.1·dL/dw", () => {
    if (bw < 5) return;
    const g = calc(w), d = g.d3 * g.loc3 * g.loc2 * g.loc1, from = w, to = w - 0.1 * d;
    cv.anim((t) => { w = XLERP(from, to, XEASE(t)); paint(); }, 500);
  });
  XBtn(row, "Сброс", () => { w = 0.5; fw = bw = 0; paint(); });
  paint();
}

// the training loop on real data: every epoch is a real gradient step of a real network (moons, 80 points)
export function xTrain(host, o) {
  const two = XRow(host, "x-two"), a = XCanvas(two, 232), b = XCanvas(two, 232), row = XRow(host), out = XOut(row, ["эпоха", "loss", "точность"]);
  const D = makeDataset("moons", 40, 0.15, 2), n = D.n, idx = Array.from({ length: n }, (_, i) => i), N = 56, MAX = 900;
  let net = nnCreate([4], ["tanh"], 3), hist = [], ep = 0, run = false, raf = 0;
  const grid = new Float32Array(N * N);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < n * 2; i += 2) { x0 = Math.min(x0, D.x[i]); x1 = Math.max(x1, D.x[i]); y0 = Math.min(y0, D.x[i + 1]); y1 = Math.max(y1, D.x[i + 1]); }
  x0 -= 0.5; x1 += 0.5; y0 -= 0.5; y1 += 0.5;
  const acc = () => { const p = new Uint8Array(n); for (let i = 0; i < n; i++) p[i] = nnForward(net, D.x[i * 2], D.x[i * 2 + 1]).a[2][0] > 0.5 ? 1 : 0; return accuracyOf(p, D.y, idx); };
  const paintB = () => b.paint((c, w, h) => {
    const S = Math.min(w, h), sx = S / (x1 - x0), sy = S / (y1 - y0), mx = (w - S) / 2, my = (h - S) / 2;
    heatImage(c, grid, N, N, mx, my, S, S, (v) => [XLERP(150, 80, v), XLERP(122, 108, v), XLERP(58, 140, v)]);
    for (let i = 0; i < n; i++) { c.fillStyle = D.y[i] ? CLASS_B : CLASS_A; c.beginPath(); c.arc(mx + (D.x[i * 2] - x0) * sx, my + (y1 - D.x[i * 2 + 1]) * sy, 3.6, 0, 7); c.fill(); }
    XText(c, "граница решения сети", mx + 8, my + 12, 10.5, XW, "left", false);
  });
  const paintA = () => {
    const m = lineChart(a.cv, [{ pts: hist.map((v, i) => [i * 5, v]), color: XW, dot: true }], { pad: [40, 14, 12, 30], xLabel: "эпоха", yLabel: "loss", zero: false, xMax: MAX, xFmt: (v) => String(v), yFmt: (v) => v.toFixed(1) });
    if (m && hist.length) XText(a.cv.getContext("2d"), "потеря на обучении", 46, 26, 10.5, XD, "left", false);
  };
  const paint = () => {
    paintA(); paintB();
    out.set(0, String(ep)); out.set(1, hist.length ? hist[hist.length - 1].toFixed(3) : "—"); out.set(2, (acc() * 100).toFixed(0) + " %");
  };
  a.repaint = paint; b.repaint = paint;
  const btn = XBtn(row, "⏸ Пауза", () => { run ? stop() : start(); });
  const stop = () => { run = false; cancelAnimationFrame(raf); raf = 0; btn.textContent = ep >= MAX ? "▶ Сначала" : "▶ Обучать"; };
  const start = () => { if (ep >= MAX) reset(); run = true; btn.textContent = "⏸ Пауза"; raf = requestAnimationFrame(tick); };
  const tick = () => {
    if (!run || !a.cv.isConnected) { stop(); return; }
    for (let k = 0; k < 3; k++) { const L = nnEpoch(net, D.x, D.y, idx, { lr: 0.8 }); if (ep % 5 === 0) hist.push(L); ep++; }
    nnMap(net, x0, y0, x1, y1, N, grid);
    paint();
    if (ep < MAX) raf = requestAnimationFrame(tick); else stop();
  };
  const reset = () => { stop(); net = nnCreate([4], ["tanh"], 3); hist = []; ep = 0; nnMap(net, x0, y0, x1, y1, N, grid); paint(); };
  XBtn(row, "Сброс", reset);
  paint(); start();
}
