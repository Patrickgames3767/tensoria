// Toolkit for the lesson explainers: a canvas, tweens, small controls, read-outs and drawing helpers.
// An explainer is a function (host, o) that builds its controls and paints real numbers on a canvas.
import { ctx2d } from "../../labs/draw.js?v=32";

export const XG = "#E8C15A", XB = "#7FA7D8", XW = "#FAFAFA", XD = "#71717A", XM = "#A1A1AA", XR = "#F0946A", XGR = "#7FD88F";
export const XCELL = "#17171A", XLINE = "#2E2E32";
export const XMONO = '"Geist Mono", ui-monospace, Consolas, monospace', XSANS = '"Geist", "Manrope", "Segoe UI", sans-serif';
export const XEASE = (t) => 1 - Math.pow(1 - t, 3);
export const XLERP = (a, b, t) => a + (b - a) * t;

// canvas that fills the width of its box. paint(fn) draws one frame, anim(fn, ms) tweens 0 → 1 and repaints
export function XCanvas(host, h) {
  const cv = document.createElement("canvas");
  cv.className = "x-cv";
  cv.style.cssText = "display:block;width:100%;height:" + h + "px;touch-action:none";
  host.appendChild(cv);
  let raf = 0;
  const api = {
    cv, w: 0, h: 0,
    repaint: null,
    paint(fn) { api.w = cv.clientWidth || 300; api.h = cv.clientHeight || h; fn(ctx2d(cv), api.w, api.h); },
    anim(fn, ms, done) {
      api.stop();
      const t0 = performance.now();
      const tick = (now) => {
        if (!cv.isConnected) return;
        const t = Math.min(1, (now - t0) / ms);
        fn(t);
        if (t >= 1) { raf = 0; if (done) done(); return; }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    get busy() { return !!raf; }
  };
  new ResizeObserver(() => api.repaint && api.repaint()).observe(cv);
  return api;
}

// ---- controls (same flat look as the lesson simulators) ----
export function XRow(host, cls = "x-row") { const d = document.createElement("div"); d.className = cls; host.appendChild(d); return d; }
export function XBtn(row, label, onClick) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "simbtn"; b.textContent = label;
  b.addEventListener("click", onClick);
  row.appendChild(b);
  return b;
}
// segmented switch: opts = [[value, label], …]
export function XSeg(row, opts, val, onChange) {
  const d = document.createElement("div");
  d.className = "x-seg";
  const bs = opts.map(([v, label]) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label;
    b.addEventListener("click", () => { set(v); onChange(v); });
    d.appendChild(b);
    return [v, b];
  });
  const set = (v) => bs.forEach(([bv, b]) => b.classList.toggle("on", bv === v));
  set(val);
  row.appendChild(d);
  return { set };
}
export function XSlider(row, label, min, max, step, val, onInput) {
  const d = document.createElement("label");
  d.className = "x-slider";
  d.innerHTML = `<span>${label}</span><input type="range"><b></b>`;
  const inp = d.querySelector("input"), out = d.querySelector("b");
  inp.min = min; inp.max = max; inp.step = step; inp.value = val;
  const show = () => { out.textContent = (+inp.value).toFixed(2); };
  inp.addEventListener("input", () => { show(); onInput(+inp.value); });
  show();
  row.appendChild(d);
  return { set(v) { inp.value = v; show(); } };
}
// read-outs: items = [label, …]; set(i, value)
export function XOut(row, items) {
  const d = document.createElement("div");
  d.className = "x-ro";
  const bs = items.map((label) => {
    const s = document.createElement("span");
    s.innerHTML = `<i>${label}</i><b>—</b>`;
    d.appendChild(s);
    return s.querySelector("b");
  });
  row.appendChild(d);
  return { set: (i, v) => { bs[i].textContent = v; } };
}
export function XNote(row, text, cls = "simout") { const s = document.createElement("span"); s.className = cls; s.textContent = text; row.appendChild(s); return s; }

// ---- drawing ----
export function XBox(c, x, y, w, h, r, fill, stroke, lw = 1) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
export function XText(c, s, x, y, size, color, align = "center", mono = true, weight = 500) {
  c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle";
  c.font = `${weight} ${size}px ${mono ? XMONO : XSANS}`;
  c.fillText(s, x, y);
}
export function XArrow(c, x0, y0, x1, y1, color, w = 1.5, head = 7) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  c.strokeStyle = c.fillStyle = color; c.lineWidth = w; c.lineCap = "round";
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - Math.cos(a) * head * 0.7, y1 - Math.sin(a) * head * 0.7); c.stroke();
  c.beginPath(); c.moveTo(x1, y1);
  c.lineTo(x1 - Math.cos(a - 0.45) * head, y1 - Math.sin(a - 0.45) * head);
  c.lineTo(x1 - Math.cos(a + 0.45) * head, y1 - Math.sin(a + 0.45) * head);
  c.closePath(); c.fill();
}
// a curve y = f(x) for x in [x0, x1] mapped to the box; step = number of segments
export function XCurve(c, f, x0, x1, X, Y, step = 120) {
  c.beginPath();
  for (let i = 0; i <= step; i++) { const x = x0 + (x1 - x0) * i / step; i ? c.lineTo(X(x), Y(f(x))) : c.moveTo(X(x), Y(f(x))); }
  c.stroke();
}
export const XFMT = (v, d = 2) => (v >= 0 ? "" : "−") + Math.abs(v).toFixed(d);

// pointer on the canvas: hit(x, y) → id of the handle under the pointer or −1;
// onMove(x, y, id) gets the dragged id or −1 for a hover, onUp() fires on release and when the pointer leaves
export function XDrag(cv, hit, onMove, onUp) {
  const el = cv.cv;
  let id = -2;
  const xy = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  el.addEventListener("pointerdown", (e) => { const [x, y] = xy(e); id = hit(x, y); if (id >= 0) { el.setPointerCapture(e.pointerId); onMove(x, y, id); e.preventDefault(); } });
  el.addEventListener("pointermove", (e) => { const [x, y] = xy(e); if (id >= 0) onMove(x, y, id); else onMove(x, y, -1); });
  const up = () => { if (id >= 0) onUp && onUp(); id = -2; };
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  el.addEventListener("pointerleave", () => { if (id < 0) onUp && onUp(); });
}
