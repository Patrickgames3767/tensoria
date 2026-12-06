// Canvas helpers for the lab tools: HiDPI context, colour ramps, heat maps, line charts, iso-lines.
import { clamp } from "./engine/math.js?v=31";

// fits the canvas to its CSS box (× devicePixelRatio) and returns a cleared 2-D context in CSS pixels
export function ctx2d(cv) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const c = cv.getContext("2d");
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
  return c;
}

// piecewise-linear colour ramp: stops = [[t, "#rrggbb"], …] → t ↦ [r, g, b]
export function ramp(stops) {
  const s = stops.map(([t, hex]) => [t, parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]);
  return (t) => {
    t = clamp(t, 0, 1);
    let i = 0;
    while (i < s.length - 2 && t > s[i + 1][0]) i++;
    const a = s[i], b = s[i + 1], u = (t - a[0]) / (b[0] - a[0] || 1);
    return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u];
  };
}
export const rgba = (rgb, a) => `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},${a})`;

// data palette: bronze terrain (loss surfaces), two class colours, one neutral series colour
export const RAMP_BRONZE = ramp([[0, "#0D0D0E"], [0.22, "#261C14"], [0.45, "#5E3F20"], [0.7, "#A9722F"], [0.88, "#D9A85A"], [1, "#F6E6B0"]]);
export const RAMP_DIVERGE = ramp([[0, "#5F86C4"], [0.4, "#2E3A52"], [0.5, "#141416"], [0.6, "#3D3222"], [1, "#E8C15A"]]);
export const CLASS_A = "#E8C15A", CLASS_B = "#7FA7D8";
export const SERIES = ["#FFFFFF", "#E8C15A", "#7FA7D8", "#7FD88F"];

const heatCache = typeof document !== "undefined" ? document.createElement("canvas") : null;
// draws a cols×rows grid of 0..1 values stretched over the rect, coloured by `color`
export function heatImage(c, grid, cols, rows, x, y, w, h, color) {
  const oc = heatCache;
  if (oc.width !== cols || oc.height !== rows) { oc.width = cols; oc.height = rows; }
  const octx = oc.getContext("2d"), img = octx.createImageData(cols, rows);
  for (let i = 0; i < cols * rows; i++) {
    const [r, g, b] = color(grid[i]);
    img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
  }
  octx.putImageData(img, 0, 0);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  c.drawImage(oc, x, y, w, h);
}
// a colour ramp drawn as a vertical legend bar
export function legendBar(c, x, y, w, h, color, lo, hi) {
  const n = 48;
  for (let i = 0; i < n; i++) {
    const [r, g, b] = color(1 - i / (n - 1));
    c.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
    c.fillRect(x, y + h * i / n, w, h / n + 1);
  }
  c.fillStyle = "#71717A"; c.font = '11px "Geist Mono", ui-monospace, monospace'; c.textBaseline = "middle";
  c.textAlign = "right"; c.fillText(hi, x - 6, y + 6); c.fillText(lo, x - 6, y + h - 6);
}

const fmtTick = (v) => (Math.abs(v) >= 100000 || (Math.abs(v) < 0.001 && v !== 0) ? v.toExponential(0) : Math.abs(v) >= 100 ? v.toFixed(0) : +v.toPrecision(3) + "");
const niceStep = (raw) => { const p = 10 ** Math.floor(Math.log10(raw)), m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };
// tick values for an axis: round steps on a linear scale, whole decades (or 1-2-5 inside a narrow band) on a log scale
export function axisTicks(lo, hi, log) {
  const out = [];
  if (!(hi > lo)) return out;
  if (log) {
    const a = Math.floor(lo + 1e-9), b = Math.ceil(hi - 1e-9), n = b - a;
    if (n <= 2) { for (let d = a; d <= b; d++) for (const m of [1, 2, 5]) out.push(m * 10 ** d); }
    else { const every = n <= 8 ? 1 : n <= 16 ? 2 : n <= 40 ? 5 : 10 * Math.ceil(n / 80); for (let d = a; d <= b; d += every) out.push(10 ** d); }
    return out.filter((v) => v >= 10 ** lo * 0.999 && v <= 10 ** hi * 1.001);
  }
  const step = niceStep((hi - lo) / 4.5);
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}
// line chart: series = [{ pts: [[x, y], …], color, width?, alpha?, dash?, dot? }], o = { pad, xLabel, yLabel, log, yMin, yMax, xMax, xFmt, yFmt }
// returns the px / py mappers so callers can draw on top of the same axes
export function lineChart(cv, series, o = {}) {
  const c = ctx2d(cv), W = cv.clientWidth, H = cv.clientHeight;
  const pad = o.pad || [56, 14, 14, 46];
  const iw = W - pad[0] - pad[2], ih = H - pad[1] - pad[3];
  if (iw < 20 || ih < 20) return null;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  series.forEach((s) => s.pts.forEach(([x, y]) => { if (!isFinite(x) || !isFinite(y)) return; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
  // no points at all: fall back to the caller's axis limits (or 0..1)
  if (!isFinite(x0)) { x0 = 0; x1 = 1; y0 = o.yMin !== undefined ? o.yMin : 0; y1 = o.yMax !== undefined ? o.yMax : 1; }
  const log = !!o.log;
  const ly = (v) => (log ? Math.log10(Math.max(v, 1e-12)) : v);
  // yMin / yMax widen the axis to include a value (a log axis ignores a non-positive yMin); zero: false keeps a linear axis away from 0
  let lo = ly(o.yMin !== undefined && (!log || o.yMin > 0) ? Math.min(o.yMin, y0) : y0), hi = ly(o.yMax !== undefined ? Math.max(o.yMax, y1) : y1);
  if (!log) { if (o.zero !== false) lo = Math.min(lo, 0); if (hi - lo < 1e-9) hi = lo + 1; hi = lo + (hi - lo) * 1.08; }
  else { lo -= 0.08; hi += 0.08; }
  x0 = Math.min(x0, 0); x1 = Math.max(x1, o.xMax || 1); if (x1 - x0 < 1e-9) x1 = x0 + 1;
  if (!o.xMax) { const st = niceStep((x1 - x0) / 4.5); x1 = x0 + st * Math.ceil((x1 - x0) / st - 1e-9); }
  const px = (x) => pad[0] + (x - x0) / (x1 - x0) * iw, py = (y) => pad[1] + ih - (ly(y) - lo) / (hi - lo) * ih;
  c.font = '11px "Geist Mono", ui-monospace, monospace'; c.textBaseline = "middle";
  c.strokeStyle = "#1F1F22"; c.lineWidth = 1; c.fillStyle = "#71717A";
  const yt = axisTicks(lo, hi, log), xt = axisTicks(x0, x1, false);   // tick values in both modes
  yt.forEach((v) => {
    const yy = Math.round(py(v)) + 0.5;
    if (yy < pad[1] - 1 || yy > pad[1] + ih + 1) return;
    c.beginPath(); c.moveTo(pad[0], yy); c.lineTo(pad[0] + iw, yy); c.stroke();
    c.textAlign = "right"; c.fillText(o.yFmt ? o.yFmt(v) : fmtTick(v), pad[0] - 8, yy);
  });
  xt.forEach((v) => {
    const xx = Math.round(px(v)) + 0.5;
    c.beginPath(); c.moveTo(xx, pad[1]); c.lineTo(xx, pad[1] + ih); c.stroke();
    const last = v === xt[xt.length - 1], label = o.xFmt ? o.xFmt(v) : fmtTick(v);
    c.textAlign = v === xt[0] ? "left" : last ? "right" : "center"; c.fillText(label, xx + (v === xt[0] ? -1 : last ? 1 : 0), pad[1] + ih + 16);
  });
  c.textAlign = "right"; c.fillStyle = "#52525B";
  if (o.xLabel) c.fillText(o.xLabel, pad[0] + iw, pad[1] + ih + 32);
  if (o.yLabel) { c.textAlign = "left"; c.fillText(o.yLabel, pad[0], pad[1] - 5); }
  series.forEach((s) => {
    c.save();
    c.beginPath(); c.rect(pad[0], pad[1], iw, ih); c.clip();
    c.globalAlpha = s.alpha === undefined ? 1 : s.alpha;
    c.strokeStyle = s.color; c.lineWidth = s.width || 1.7; c.lineJoin = "round"; c.lineCap = "round";
    c.setLineDash(s.dash || []);
    c.beginPath();
    s.pts.forEach(([x, y], i) => { if (!isFinite(x) || !isFinite(y)) return; const X = px(x), Y = py(y); if (i && s.pts[i - 1] && isFinite(s.pts[i - 1][1])) c.lineTo(X, Y); else c.moveTo(X, Y); });
    c.stroke();
    const last = s.pts[s.pts.length - 1];
    if (s.dot && last && isFinite(last[1])) { c.setLineDash([]); c.fillStyle = s.color; c.beginPath(); c.arc(px(last[0]), py(last[1]), 3.2, 0, 7); c.fill(); }
    c.restore();
  });
  return { px, py };
}

// iso-line segments of `level` over a cols×rows grid → [[x0, y0, x1, y1], …] in grid-cell units
export function isoLines(grid, cols, rows, level) {
  const segs = [];
  for (let r = 0; r < rows - 1; r++) for (let q = 0; q < cols - 1; q++) {
    const a = grid[r * cols + q], b = grid[r * cols + q + 1], d = grid[(r + 1) * cols + q], e = grid[(r + 1) * cols + q + 1];
    const k = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (e > level ? 2 : 0) | (d > level ? 1 : 0);
    if (k === 0 || k === 15) continue;
    const t = (p, s) => (level - p) / (s - p);
    const top = [q + t(a, b), r], right = [q + 1, r + t(b, e)], bot = [q + t(d, e), r + 1], left = [q, r + t(a, d)];
    const put = (p, s) => segs.push([p[0], p[1], s[0], s[1]]);
    if (k === 1 || k === 14) put(left, bot); else if (k === 2 || k === 13) put(bot, right); else if (k === 3 || k === 12) put(left, right);
    else if (k === 4 || k === 11) put(top, right); else if (k === 6 || k === 9) put(top, bot); else if (k === 7 || k === 8) put(top, left);
    else if (k === 5) { put(top, left); put(bot, right); } else { put(top, right); put(left, bot); }
  }
  return segs;
}
// draws iso-lines of a grid that lives in [x,y,w,h]
export function strokeIso(c, grid, cols, rows, level, x, y, w, h, style, width = 1) {
  c.save(); c.strokeStyle = style; c.lineWidth = width; c.beginPath();
  isoLines(grid, cols, rows, level).forEach(([x0, y0, x1, y1]) => { c.moveTo(x + x0 / (cols - 1) * w, y + y0 / (rows - 1) * h); c.lineTo(x + x1 / (cols - 1) * w, y + y1 / (rows - 1) * h); });
  c.stroke(); c.restore();
}
