// Explainers for the NumPy module: memory, shapes, broadcasting, dot products, statistics. Everything drawn is computed.
import { XCanvas, XRow, XBtn, XSeg, XSlider, XOut, XNote, XDrag, XBox, XText, XArrow, XCurve, XEASE, XLERP,
  XG, XB, XW, XD, XM, XR, XGR, XCELL, XLINE, XFMT } from "./base.js?v=32";

// a Python list visits every element; an array applies one instruction to a block of numbers
export function xRace(host, o) {
  const cv = XCanvas(host, 196), row = XRow(host), out = XOut(row, ["список: обходов", "массив: инструкций"]);
  const N = 24, LANES = 8;
  let t = 0;
  const paint = () => cv.paint((c, w, h) => {
    const x0 = 118, cw = (w - x0 - 8) / N, list = Math.floor(XEASE(t) * (N + 1)), blocks = Math.floor(XEASE(t) * 3.001);
    const lane = (y, label, sub) => {
      XText(c, label, 0, y + 2, 13, XW, "left", false, 600);
      XText(c, sub, 0, y + 20, 11.5, XD, "left", false);
      return y - 13;
    };
    let y = lane(36, "Список Python", "по одному, с проверкой типа");
    for (let i = 0; i < N; i++) {
      const on = i < list, cur = i === list && t < 1;
      XBox(c, x0 + i * cw, y, cw - 3, 26, 5, on ? "#3A3A40" : XCELL, cur ? XG : XLINE);
      if (on) XText(c, String(i * 7 % 9 + 1), x0 + i * cw + (cw - 3) / 2, y + 13, 10, XW);
      if (cur) XText(c, "тип?", x0 + i * cw + (cw - 3) / 2, y - 12, 10, XG);
    }
    y = lane(112, "Массив NumPy", "блоками, без проверок");
    for (let b = 0; b < 3; b++) {
      const on = b < blocks, x = x0 + b * LANES * cw, bw = LANES * cw - 4;
      XBox(c, x, y, bw, 26, 5, on ? "#3A3A40" : XCELL, on ? XW : XLINE);
      for (let i = 0; i < LANES; i++) XText(c, String((b * LANES + i) * 7 % 9 + 1), x + i * cw + (cw - 3) / 2, y + 13, 10, on ? XW : XD);
      if (b === blocks && t < 1) XText(c, "одна инструкция", x + bw / 2, y - 12, 10, XG);
    }
    out.set(0, Math.min(list, N) + " из " + N);
    out.set(1, Math.min(blocks, 3) + " из 3");
  });
  cv.repaint = paint;
  XBtn(row, "▶ Ещё раз", () => cv.anim((k) => { t = k; paint(); }, 2600));
  XBtn(row, "⏸", () => cv.stop());
  paint();
  cv.anim((k) => { t = k; paint(); }, 2600);
}

// one dtype: equal cells, so the processor knows how to read the whole block
export function xDtype(host, o) {
  const cv = XCanvas(host, 132), row = XRow(host), out = XOut(row, ["байт на число", "чисел в 64 Б", "3.5 →"]);
  const T = { int32: [4, "целое"], int64: [8, "целое"], float32: [4, "дробное"], float64: [8, "дробное"] };
  let dt = "int64";
  const paint = () => cv.paint((c, w, h) => {
    const bytes = T[dt][0], cw = Math.min(bytes * 11, (w - 44) / 6 - 5), vals = [7, -12, 3.5, 0, 41, -3];
    for (let i = 0; i < 6; i++) {
      const x = 10 + i * (cw + 5), v = vals[i];
      XBox(c, x, 14, cw, 54, 7, XCELL, i === 2 ? XG : XLINE);
      XText(c, dt.startsWith("int") ? String(Math.trunc(v)) : v.toFixed(dt === "float32" ? 1 : 1), x + cw / 2, 36, 13, i === 2 ? XG : XW);
      XText(c, bytes + " Б", x + cw / 2, 57, 9, XD);
    }
    XText(c, "a = np.array([7, -12, 3.5, 0, 41, -3], dtype=np." + dt + ")", 10, 92, 11, XM, "left");
    XText(c, "dtype = " + dt + " · " + T[dt][1] + " · " + bytes + " байта", 10, 114, 11.5, XD, "left", false);
    out.set(0, String(bytes));
    out.set(1, String(64 / bytes));
    out.set(2, dt.startsWith("int") ? "3 — дробная часть потеряна" : "3.5");
  });
  cv.repaint = paint;
  XSeg(row, [["int32", "int32"], ["int64", "int64"], ["float32", "float32"], ["float64", "float64"]], dt, (v) => { dt = v; paint(); });
  paint();
}

// a picture is a table of numbers; the index of a pixel is [row, column]
export function xPhoto(host, o) {
  const cv = XCanvas(host, 236), row = XRow(host), out = XOut(row, ["shape", "ndim", "элемент"]);
  const N = 10, px = (x, y) => { let v = 0.22 + 0.36 * x / (N - 1); if (Math.hypot(x - 2.5, y - 3) < 2.2) v = 0.88; if (x >= 6 && x <= 8 && y >= 6 && y <= 8) v = 0.6; return +v.toFixed(2); };
  let mode = "photo", hover = null;
  const paint = () => cv.paint((c, w, h) => {
    const S = Math.min(h - 30, w - 150), cs = S / N, gx = 44, gy = 26;
    XText(c, "столбцы → ось 1", gx, 10, 10.5, XD, "left", false);
    c.save(); c.translate(12, gy + S / 2); c.rotate(-Math.PI / 2); XText(c, "строки ↓ ось 0", 0, 0, 10.5, XD, "left", false); c.restore();
    for (let j = 0; j < N; j++) XText(c, String(j), gx + j * cs + cs / 2, 18, 9, XD);
    for (let y = 0; y < N; y++) {
      XText(c, String(y), gx - 10, gy + y * cs + cs / 2, 9, XD);
      for (let x = 0; x < N; x++) {
        const v = px(x, y), hl = hover && hover[0] === x && hover[1] === y;
        if (mode !== "numbers") { c.fillStyle = `rgb(${Math.round(v * 255)},${Math.round(v * 255)},${Math.round(v * 255)})`; c.fillRect(gx + x * cs, gy + y * cs, cs - 1, cs - 1); }
        else { c.fillStyle = XCELL; c.fillRect(gx + x * cs, gy + y * cs, cs - 1, cs - 1); XText(c, v.toFixed(2), gx + x * cs + cs / 2, gy + y * cs + cs / 2, Math.max(6, cs * 0.42), v > 0.5 ? XW : XM); }
        if (hl) { c.strokeStyle = XG; c.lineWidth = 2; c.strokeRect(gx + x * cs + 1, gy + y * cs + 1, cs - 3, cs - 3); }
      }
    }
    const rx = gx + S + 22;
    if (mode === "color") {
      ["R", "G", "B"].forEach((ch, k) => { XBox(c, rx, 34 + k * 64, 62, 54, 8, k === 0 ? "#4a2a2a" : k === 1 ? "#22402a" : "#22304a", XLINE); XText(c, ch, rx + 31, 61 + k * 64, 15, XW); });
      XText(c, "осей: 3", rx + 31, 232, 11, XD, "center", false);
    } else {
      XText(c, mode === "photo" ? "фото" : "числа", rx + 31, 60, 13, XW, "center", false, 600);
      XText(c, mode === "photo" ? "10 × 10" : "10 × 10", rx + 31, 84, 11.5, XD, "center", false);
    }
    out.set(0, mode === "color" ? "(10, 10, 3)" : "(10, 10)");
    out.set(1, mode === "color" ? "3" : "2");
    out.set(2, hover ? `img[${hover[1]}, ${hover[0]}] = ${px(hover[0], hover[1]).toFixed(2)}` : "наведите на пиксель");
  });
  cv.repaint = paint;
  XSeg(row, [["photo", "Фото"], ["numbers", "Числа"], ["color", "Цветное"]], "photo", (v) => { mode = v; paint(); });
  XDrag(cv, () => -1, (x, y) => {
    const S = Math.min(cv.h - 30, cv.w - 150), cs = S / N, gx = 44, gy = 26, i = Math.floor((x - gx) / cs), j = Math.floor((y - gy) / cs);
    const next = i >= 0 && i < N && j >= 0 && j < N && mode !== "color" ? [i, j] : null;
    if (String(next) !== String(hover)) { hover = next; paint(); }
  }, () => { hover = null; paint(); });
  paint();
}

// the same twelve numbers under different shapes: only the view moves
export function xReshape(host, o) {
  const cv = XCanvas(host, 232), row = XRow(host), out = XOut(row, ["shape", "ndim", "size"]);
  const shapes = [[12], [3, 4], [4, 3], [2, 6], [2, 3, 2]];
  let si = 0, cur = null;
  const layout = (sh, w, h) => {
    const d3 = sh.length === 3, rows = sh[sh.length - 2], cols = sh[sh.length - 1], slabs = d3 ? sh[0] : 1, gap = 14;
    const cs = Math.max(20, Math.min(46, (w - 24 - gap * (slabs - 1)) / (cols * slabs), (h - 44) / rows));
    const bw = cols * cs * slabs + gap * (slabs - 1), x0 = (w - bw) / 2, y0 = (h - rows * cs) / 2 + 6, pos = [];
    for (let a = 0; a < sh[0]; a++) for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++)
      pos.push([x0 + a * (cols * cs + gap) + j * cs, y0 + i * cs, cs]);
    return { pos, rows, cols, d3, cs, x0, y0 };
  };
  const paint = () => cv.paint((c, w, h) => {
    const L = layout(shapes[si], w, h);
    if (!cur) cur = L.pos.map((p) => [p[0], p[1]]);
    L.pos.forEach((p, k) => {
      const [x, y, cs] = cur[k];
      XBox(c, x + 2, y + 2, p[2] - 4, p[2] - 4, 7, XCELL, XLINE);
      XText(c, String(k), x + 2 + (p[2] - 4) / 2, y + 2 + (p[2] - 4) / 2, Math.min(15, p[2] * 0.38), k < 3 ? XG : XW);
    });
    XText(c, "ось 0 · " + shapes[si][0], L.x0 - 4, 12, 10, XD, "left", false);
    XText(c, "ось 1 · " + shapes[si][1] + " →", w - 12, h - 8, 10, XD, "right", false);
    out.set(0, "(" + shapes[si].join(", ") + ")");
    out.set(1, String(shapes[si].length));
    out.set(2, "12");
  });
  cv.repaint = paint;
  XBtn(row, "Следующая форма", () => {
    si = (si + 1) % shapes.length;
    const from = cur.map((p) => p.slice());
    cv.anim((t) => { cur = from.map((p, k) => [XLERP(p[0], layout(shapes[si], cv.w, cv.h).pos[k][0], XEASE(t)), XLERP(p[1], layout(shapes[si], cv.w, cv.h).pos[k][1], XEASE(t))]); paint(); }, 650);
  });
  paint();
}

// an axis is the direction you sum along: the result loses that axis
export function xAxes(host, o) {
  const cv = XCanvas(host, 214), row = XRow(host), out = XOut(row, ["m.sum(axis=…)", "shape", "ось"]);
  const m = [[2, 4, 1], [3, 0, 5], [6, 2, 2], [1, 7, 3]];
  let ax = 0, t = 1;
  const paint = () => cv.paint((c, w, h) => {
    const cw = Math.min(54, (w - 150) / 3), ch = 36, x0 = 22, y0 = 18, prog = t * 3;
    m.forEach((r, i) => r.forEach((v, j) => {
      const on = (ax === 0 ? j : i) < prog;
      XBox(c, x0 + j * cw, y0 + i * ch, cw - 4, ch - 4, 7, on ? "#2c2718" : XCELL, on ? XG : XLINE);
      XText(c, String(v), x0 + j * cw + (cw - 4) / 2, y0 + i * ch + (ch - 4) / 2, 15, XW);
    }));
    if (ax === 0) {
      const y = y0 + 4 * ch + 26;
      for (let j = 0; j < 3; j++) {
        XArrow(c, x0 + j * cw + (cw - 4) / 2, y0 + 4 * ch + 2, x0 + j * cw + (cw - 4) / 2, y - 20, j < prog ? XG : XLINE);
        XBox(c, x0 + j * cw, y - 16, cw - 4, 30, 7, j < prog ? XG : XCELL, XG);
        if (j < prog) XText(c, String(m.reduce((s, r) => s + r[j], 0)), x0 + j * cw + (cw - 4) / 2, y - 1, 15, "#0A0A0B", "center", true, 600);
      }
      XText(c, "строки сложились, осталась строка из 3", x0, h - 8, 11, XD, "left", false);
    } else {
      const x = x0 + 3 * cw + 26;
      for (let i = 0; i < 4; i++) {
        XArrow(c, x0 + 3 * cw + 2, y0 + i * ch + (ch - 4) / 2, x - 20, y0 + i * ch + (ch - 4) / 2, i < prog ? XB : XLINE);
        XBox(c, x - 16, y0 + i * ch, cw - 4, ch - 4, 7, i < prog ? XB : XCELL, XB);
        if (i < prog) XText(c, String(m[i].reduce((s, v) => s + v, 0)), x - 16 + (cw - 4) / 2, y0 + i * ch + (ch - 4) / 2, 15, "#0A0A0B", "center", true, 600);
      }
      XText(c, "столбцы сложились, остался столбец из 4", x0, h - 8, 11, XD, "left", false);
    }
    out.set(0, ax === 0 ? "[12 13 11]" : "[7 8 10 11]");
    out.set(1, ax === 0 ? "(3,)" : "(4,)");
    out.set(2, ax === 0 ? "0 исчезла" : "1 исчезла");
  });
  cv.repaint = paint;
  const run = (v) => { ax = v; cv.anim((k) => { t = k; paint(); }, 1300); };
  XSeg(row, [[0, "axis=0"], [1, "axis=1"]], 0, run);
  XBtn(row, "▶", () => run(ax));
  paint();
}

// broadcasting: axes are compared from the right, a length of 1 stretches
export function xBcast(host, o) {
  const cv = XCanvas(host, 208), row = XRow(host), note = XNote(row, "");
  const rows4 = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12]];
  const EX = [
    { t: "(3,) + 5", A: [2, 7, 4], B: 5, why: "одно число растянулось на три клетки" },
    { t: "(2, 1) + (3,)", A: [[10], [20]], B: [1, 2, 3], why: "столбец пошёл вправо, строка вниз → таблица (2, 3)" },
    { t: "(4, 3) + (3,)", A: rows4, B: [1, 2, 3], why: "строка дополнилась до (1, 3) и скопировалась в каждую строку" },
    { t: "(4, 3) + (4,)", A: rows4, B: [9, 9, 9, 9], why: "ось 1: 3 и 4 — ни одна не равна 1" },
  ];
  let ei = 2, t = 1;
  const grid = (a) => Array.isArray(a[0]) ? a : [a];
  const paint = () => cv.paint((c, w, h) => {
    const E = EX[ei], A = grid(E.A), B = grid(E.B), ra = A.length, ca = A[0].length, rb = B.length, cb = B[0].length;
    const ok = (ra === rb || ra === 1 || rb === 1) && (ca === cb || ca === 1 || cb === 1), rr = Math.max(ra, rb), rc = Math.max(ca, cb);
    const cw = Math.min(46, (w - 110) / (ca + cb + rc)), ch = 28, y = (h - 50 - Math.max(ra, rb, rr) * ch) / 2 + 4;
    const draw = (g, x, color) => { g.forEach((r, i) => r.forEach((v, j) => { XBox(c, x + j * cw, y + i * ch, cw - 4, ch - 4, 6, XCELL, XLINE); XText(c, String(v), x + j * cw + (cw - 4) / 2, y + i * ch + (ch - 4) / 2, 14, XW); })); return x + g[0].length * cw; };
    let x = draw(A, 10);
    XText(c, "+", x + 14, y + 12, 18, XM);
    x = draw(B, x + 28);
    XText(c, "→", x + 18, y + 12, 18, XM);
    x += 44;
    if (ok) {
      for (let i = 0; i < rr; i++) for (let j = 0; j < rc; j++) {
        const v = A[ra === 1 ? 0 : i][ca === 1 ? 0 : j] + B[rb === 1 ? 0 : i][cb === 1 ? 0 : j];
        const on = j + i * rc < XEASE(t) * rr * rc;
        XBox(c, x + j * cw, y + i * ch, cw - 4, ch - 4, 6, on ? "#2c2718" : XCELL, on ? XG : XLINE);
        if (on) XText(c, String(v), x + j * cw + (cw - 4) / 2, y + i * ch + (ch - 4) / 2, 14, XW);
      }
      XText(c, `(${rr}, ${rc})`, x + rc * cw / 2 - 2, y + rr * ch + 16, 13, XG);
    } else {
      XBox(c, x, y, rc * cw, rr * ch, 8, "transparent", XR);
      XText(c, "ValueError", x + rc * cw / 2, y + rr * ch / 2 - 8, 14, XR, "center", true, 600);
      XText(c, "ось 1: 3 и 4", x + rc * cw / 2, y + rr * ch / 2 + 12, 12, XR);
    }
    XText(c, E.t, 10, h - 32, 12, XM, "left");
    note.textContent = ok ? E.why : E.why + " — формы не договорились";
    note.className = "simout" + (ok ? "" : " bad");
  });
  cv.repaint = paint;
  XSeg(row, EX.map((e, i) => [i, e.t]), ei, (v) => { ei = v; cv.anim((k) => { t = k; paint(); }, 1100); });
  paint();
}

// the dot product is agreement: drag the vectors and watch it change sign
export function xDotCos(host, o) {
  const cv = XCanvas(host, 300), row = XRow(host), out = XOut(row, ["u · v", "|u|", "|v|", "cos θ"]);
  const U = [2, 1], V = [-1, 2];
  let u = U.slice(), v = V.slice(), drag = -1;
  const paint = () => cv.paint((c, w, h) => {
    const ox = w / 2, oy = h / 2, s = (Math.min(w, h) / 2 - 26) / 3;
    const P = (p) => [ox + p[0] * s, oy - p[1] * s];
    c.strokeStyle = "#1C1C1F"; c.lineWidth = 1;
    for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(ox + k * s, oy - 3 * s); c.lineTo(ox + k * s, oy + 3 * s); c.moveTo(ox - 3 * s, oy + k * s); c.lineTo(ox + 3 * s, oy + k * s); c.stroke(); }
    c.strokeStyle = XLINE; c.beginPath(); c.moveTo(ox - 3 * s, oy); c.lineTo(ox + 3 * s, oy); c.moveTo(ox, oy - 3 * s); c.lineTo(ox, oy + 3 * s); c.stroke();
    const d = u[0] * v[0] + u[1] * v[1], nu = Math.hypot(...u), nv = Math.hypot(...v), cos = d / (nu * nv), k = d / (nv * nv);
    c.setLineDash([4, 4]); c.strokeStyle = XD; c.beginPath(); c.moveTo(ox, oy); c.lineTo(...P([v[0] * 2.4, v[1] * 2.4])); c.moveTo(...P(u)); c.lineTo(...P([v[0] * k, v[1] * k])); c.stroke(); c.setLineDash([]);
    const a0 = Math.atan2(-v[1], v[0]), a1 = Math.atan2(-u[1], u[0]);
    const dl = (a1 - a0 + Math.PI * 2) % (Math.PI * 2), am = a0 + (dl > Math.PI ? dl - Math.PI * 2 : dl) / 2;
    c.strokeStyle = XM; c.beginPath(); c.arc(ox, oy, 30, a0, a1, dl > Math.PI); c.stroke();
    XText(c, "θ", ox + Math.cos(am) * 46, oy + Math.sin(am) * 46, 12, XM);
    const vec = (p, color, name) => { const [x, y] = P(p); XArrow(c, ox, oy, x, y, color, 2.5, 10); XBox(c, x - 11, y - 11, 22, 22, 50, color, "#0A0A0B", 2); XText(c, name, x, y + 0.5, 11, "#0A0A0B", "center", true, 700); };
    vec(v, XB, "v"); vec(u, XG, "u");
    const bw = 150, bx = ox - bw / 2, by = h - 30;
    c.strokeStyle = XLINE; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + bw, by); c.stroke();
    c.strokeStyle = XM; c.beginPath(); c.moveTo(bx + bw / 2, by - 6); c.lineTo(bx + bw / 2, by + 6); c.stroke();
    c.fillStyle = cos >= 0 ? XG : XR; c.fillRect(bx + bw / 2, by - 4, (bw / 2) * Math.max(-1, Math.min(1, cos)), 8);
    XText(c, "−1      cos θ      +1", bx + bw / 2, by - 13, 10, XD);
    out.set(0, XFMT(d));
    out.set(1, nu.toFixed(2)); out.set(2, nv.toFixed(2));
    out.set(3, cos.toFixed(3) + (Math.abs(cos) < 0.08 ? " · перпендикулярны" : cos > 0 ? " · в одну сторону" : " · навстречу"));
  });
  cv.repaint = paint;
  XDrag(cv, (x, y) => {
    const s = (Math.min(cv.w, cv.h) / 2 - 26) / 3, pu = [cv.w / 2 + u[0] * s, cv.h / 2 - u[1] * s], pv = [cv.w / 2 + v[0] * s, cv.h / 2 - v[1] * s];
    return Math.hypot(x - pu[0], y - pu[1]) < 22 ? 0 : Math.hypot(x - pv[0], y - pv[1]) < 22 ? 1 : -1;
  }, (x, y, id) => {
    const s = (Math.min(cv.w, cv.h) / 2 - 26) / 3, nx = (x - cv.w / 2) / s, ny = (cv.h / 2 - y) / s, cl = (a) => Math.max(-3, Math.min(3, a));
    if (id >= 0) { drag = id; const p = id ? v : u; p[0] = cl(nx); p[1] = cl(ny); }
    else if (drag >= 0) { const p = drag ? v : u; p[0] = cl(nx); p[1] = cl(ny); }
    paint();
  }, () => { drag = -1; });
  XBtn(row, "Перпендикулярны", () => { const a = [1, 0.5], b = [-0.5, 1]; cv.anim((t) => { u = a.map((x, i) => XLERP(u[i], x, XEASE(t))); v = b.map((x, i) => XLERP(v[i], x, XEASE(t))); paint(); }, 450); });
  XBtn(row, "Навстречу", () => { const a = [2, 0.5], b = [-2, -0.5]; cv.anim((t) => { u = a.map((x, i) => XLERP(u[i], x, XEASE(t))); v = b.map((x, i) => XLERP(v[i], x, XEASE(t))); paint(); }, 450); });
  XBtn(row, "Сброс", () => { cv.anim((t) => { u = U.map((x, i) => XLERP(u[i], x, XEASE(t))); v = V.map((x, i) => XLERP(v[i], x, XEASE(t))); paint(); }, 450); });
  paint();
}

// one cell of a matrix product: a row of A against a column of B
export function xMatmul(host, o) {
  const cv = XCanvas(host, 226), row = XRow(host), note = XNote(row, "");
  const A = [[2, 1, 0], [0, 3, 1]], B1 = [[1, 2], [0, 1], [4, 0]], B2 = [[1, 2], [0, 1], [4, 0], [5, 5]];
  let B = B1, alt = false, sel = 0;
  const paint = () => cv.paint((c, w, h) => {
    const cw = Math.min(64, (w - 120) / 7), ch = 40, x0 = 14, y0 = 22, ok = A[0].length === B.length;
    const i = ok ? Math.floor(sel / 2) : -1, j = ok ? sel % 2 : -1;
    const cell = (v, x, y, on, color) => { XBox(c, x, y, cw - 4, ch - 4, 7, on ? "#2c2718" : XCELL, on ? color : XLINE); XText(c, String(v), x + (cw - 4) / 2, y + (ch - 4) / 2, 16, XW); };
    A.forEach((r, a) => r.forEach((v, b) => cell(v, x0 + b * cw, y0 + a * ch, a === i, XG)));
    const xb = x0 + 3 * cw + 30;
    B.forEach((r, a) => r.forEach((v, b) => cell(v, xb + b * cw, y0 + a * ch, b === j, XB)));
    XText(c, "A", x0, 9, 11, XM, "left"); XText(c, "B", xb, 9, 11, XM, "left");
    const xr = xb + 2 * cw + 46;
    XText(c, "A @ B", xr, 9, 11, XG, "left");
    if (ok) {
      const R = A.map((r) => B[0].map((_, b) => r.reduce((s, v, k) => s + v * B[k][b], 0)));
      R.forEach((r, a) => r.forEach((v, b) => cell(v, xr + b * cw, y0 + a * ch, a === i && b === j, XW)));
      XArrow(c, xb - 24, y0 + ch, xb - 6, y0 + ch, XD); XArrow(c, xr - 22, y0 + ch, xr - 6, y0 + ch, XD);
      note.textContent = `строка ${i} · столбец ${j} = ${A[i].map((v, k) => v + "·" + B[k][j]).join(" + ")} = ${R[i][j]}`;
      note.className = "simout";
      XText(c, "(2, 3) @ (3, 2) → (2, 2)   внутри совпало: 3 = 3", x0, h - 8, 11.5, XM, "left", false);
    } else {
      XBox(c, xr, y0, 2 * cw - 4, 2 * ch - 4, 8, "transparent", XR);
      XText(c, "ошибка", xr + cw - 2, y0 + ch - 6, 14, XR, "center", true, 600);
      note.textContent = "(2, 3) @ (4, 2): внутри 3 и 4 — умножить нельзя";
      note.className = "simout bad";
      XText(c, "внутренние размерности обязаны совпасть", x0, h - 8, 11.5, XR, "left", false);
    }
  });
  cv.repaint = paint;
  XBtn(row, alt ? "B: (3, 2)" : "B: (4, 2) — не совпадает", () => { alt = !alt; B = alt ? B2 : B1; paint(); });
  const timer = setInterval(() => { if (!cv.cv.isConnected) { clearInterval(timer); return; } if (!alt) { sel = (sel + 1) % 4; paint(); } }, 1700);
  cv.cv.addEventListener("click", () => { sel = (sel + 1) % 4; paint(); });
  paint();
}

// the norm is the length; dividing by it puts the vector on the unit circle
export function xNorm(host, o) {
  const cv = XCanvas(host, 230), row = XRow(host), out = XOut(row, ["|x|", "x / |x|"]);
  let len = 2.4, ang = 0.6;
  const paint = () => cv.paint((c, w, h) => {
    const ox = w / 2, oy = h / 2 + 6, s = (Math.min(w, h) / 2 - 18) / 3.1;
    c.strokeStyle = XLINE; c.beginPath(); c.moveTo(ox - 3 * s, oy); c.lineTo(ox + 3 * s, oy); c.moveTo(ox, oy - 3 * s); c.lineTo(ox, oy + 3 * s); c.stroke();
    c.strokeStyle = "#3a3a40"; c.setLineDash([4, 4]); c.beginPath(); c.arc(ox, oy, s, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    XText(c, "единичная окружность: длина 1", ox, oy - s - 12, 10.5, XD, "center", false);
    const x = len * Math.cos(ang), y = len * Math.sin(ang), px = ox + x * s, py = oy - y * s;
    XArrow(c, ox, oy, px, py, XG, 2.5, 10);
    XBox(c, px - 12, py - 12, 24, 24, 50, XG, "#0A0A0B", 2);
    XText(c, "x", px, py + 0.5, 12, "#0A0A0B", "center", true, 700);
    XText(c, `|x| = ${len.toFixed(2)}`, (ox + px) / 2 + 14, (oy + py) / 2 - 12, 12, XG);
    if (Math.abs(len - 1) < 0.01) { c.strokeStyle = XGR; c.lineWidth = 2; c.beginPath(); c.arc(ox, oy, s, 0, Math.PI * 2); c.stroke(); }
    out.set(0, len.toFixed(2));
    out.set(1, `(${(x / len).toFixed(2)}, ${(y / len).toFixed(2)})`);
  });
  cv.repaint = paint;
  XSlider(row, "длина", 0.4, 3, 0.05, len, (v) => { len = v; paint(); });
  XSlider(row, "угол", 0, 3.1, 0.02, ang, (v) => { ang = v; paint(); });
  XBtn(row, "x / |x|", () => cv.anim((t) => { len = XLERP(len, 1, XEASE(t)); paint(); }, 500));
  paint();
}

// the outlier drags the mean and leaves the median in place
export function xMeanMed(host, o) {
  const cv = XCanvas(host, 196), row = XRow(host), out = XOut(row, ["среднее", "медиана"]);
  const vals = [2, 3, 3, 4, 5, 6];
  let far = 8;
  const paint = () => cv.paint((c, w, h) => {
    const x0 = 26, x1 = w - 26, X = (v) => x0 + v / 12 * (x1 - x0), y = 112;
    c.strokeStyle = XLINE; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
    for (let k = 0; k <= 12; k += 2) { c.strokeStyle = "#26262a"; c.beginPath(); c.moveTo(X(k), y - 5); c.lineTo(X(k), y + 5); c.stroke(); XText(c, String(k), X(k), y + 20, 10, XD); }
    const all = vals.concat(far).sort((a, b) => a - b), mean = all.reduce((s, v) => s + v, 0) / all.length, med = all[3];
    all.forEach((v) => { const mine = v === far; c.beginPath(); c.arc(X(v), y, mine ? 9 : 7, 0, Math.PI * 2); c.fillStyle = mine ? XG : XM; c.fill(); if (mine) { XText(c, "тащите", X(v), y + 38, 10, XG, "center", false); } });
    const meanMark = (v, label, yy, color, up) => { c.fillStyle = color; c.beginPath(); c.moveTo(X(v), yy + (up ? 0 : 10)); c.lineTo(X(v) - 6, yy + (up ? 12 : -2)); c.lineTo(X(v) + 6, yy + (up ? 12 : -2)); c.closePath(); c.fill(); c.strokeStyle = color; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(X(v), up ? yy + 12 : yy - 2); c.lineTo(X(v), y + (up ? -14 : 14)); c.stroke(); c.setLineDash([]); XText(c, label + " " + v.toFixed(2), X(v), yy + (up ? -10 : 22), 12, color, "center", false, 600); };
    meanMark(mean, "среднее", 46, XG, false); meanMark(med, "медиана", 158, XW, true);
    out.set(0, mean.toFixed(2)); out.set(1, med.toFixed(2));
  });
  cv.repaint = paint;
  XDrag(cv, (x) => Math.abs(x - (26 + far / 12 * (cv.w - 52))) < 18 ? 0 : -1, (x) => { far = +Math.max(6.4, Math.min(12, (x - 26) / (cv.w - 52) * 12)).toFixed(1); paint(); });
  paint();
}

// a bell curve: how much of the data lives within z sigmas (integrated, not looked up)
export function xStd(host, o) {
  const cv = XCanvas(host, 236), row = XRow(host), out = XOut(row, ["внутри ±zσ", "снаружи"]);
  let z = 1;
  const pdf = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
  const paint = () => cv.paint((c, w, h) => {
    const x0 = 12, x1 = w - 12, yb = h - 34, top = 22, X = (v) => x0 + (v + 3.3) / 6.6 * (x1 - x0), Y = (p) => yb - p / 0.42 * (yb - top);
    c.strokeStyle = XLINE; c.beginPath(); c.moveTo(x0, yb); c.lineTo(x1, yb); c.stroke();
    [-2, -1, 0, 1, 2].forEach((k) => { c.strokeStyle = "#26262a"; c.beginPath(); c.moveTo(X(k), yb - 5); c.lineTo(X(k), yb + 5); c.stroke(); XText(c, k === 0 ? "0" : (k > 0 ? "+" : "−") + Math.abs(k) + "σ", X(k), yb + 18, 10.5, XD); });
    c.beginPath(); c.moveTo(X(-z), yb);
    for (let i = 0; i <= 60; i++) { const v = -z + 2 * z * i / 60; c.lineTo(X(v), Y(pdf(v))); }
    c.lineTo(X(z), yb); c.closePath(); c.fillStyle = "rgba(232,193,90,0.20)"; c.fill();
    c.strokeStyle = XG; c.lineWidth = 2; XCurve(c, pdf, -3.3, 3.3, X, Y); c.lineWidth = 1;
    let area = 0; for (let i = 0; i < 2000; i++) area += pdf(-z + 2 * z * (i + 0.5) / 2000) * (2 * z / 2000);
    [-z, z].forEach((v) => { c.strokeStyle = XG; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(X(v), yb); c.lineTo(X(v), Y(pdf(v))); c.stroke(); c.setLineDash([]); });
    XText(c, area < 0.995 ? Math.round(area * 1000) / 10 + "% данных" : "≈ все данные", X(0), top + 4, 13, XG, "center", false, 600);
    out.set(0, (area * 100).toFixed(1) + " %"); out.set(1, ((1 - area) * 100).toFixed(1) + " %");
  });
  cv.repaint = paint;
  XSlider(row, "z", 0.1, 3, 0.1, z, (v) => { z = v; paint(); });
  paint();
}

// argsort returns indices: they travel to the sorted order, then fetch the values
export function xArgsort(host, o) {
  const cv = XCanvas(host, 214), row = XRow(host), out = XOut(row, ["order", "arr[order]", "order[-2:]"]);
  const arr = [3, 7, 1, 9, 5], order = arr.map((v, i) => i).sort((a, b) => arr[a] - arr[b]);
  let step = 0, t = 1;
  const paint = () => cv.paint((c, w, h) => {
    const cw = Math.min(62, (w - 24) / 5), x0 = (w - cw * 5) / 2;
    arr.forEach((v, i) => {
      const top2 = step === 2 && order.slice(-2).includes(i);
      XBox(c, x0 + i * cw, 12, cw - 6, 40, 8, top2 ? "#2c2718" : XCELL, top2 ? XG : XLINE);
      XText(c, String(v), x0 + i * cw + (cw - 6) / 2, 32, 17, XW);
    });
    XText(c, "arr", x0 - 6, 32, 12, XM, "right");
    const pos = (i) => x0 + i * cw + (cw - 6) / 2;
    const moved = step === 0 ? XEASE(t) : 1, moved1 = step === 1 ? XEASE(t) : step === 2 ? 1 : 0;
    order.forEach((idx, k) => {
      const shown = k < moved * 5, x = XLERP(pos(idx), pos(k), step === 0 ? Math.min(1, moved * 5 - k) : 1);
      XBox(c, x - 14, 84, 28, 24, 6, shown ? XG : XCELL, shown ? XG : XLINE);
      if (shown || step !== 0) XText(c, String(idx), x, 96, 13, shown ? "#0A0A0B" : XD, "center", true, 600);
      if (step === 0) XText(c, "arr[" + idx + "]", x, 122, 10, XD);
    });
    XText(c, "argsort(arr)", x0 - 6, 96, 12, XM, "right");
    order.forEach((idx, k) => {
      const on = k < moved1 * 5;
      XBox(c, pos(k) - 18, 150, 36, 30, 7, on ? "#1d2634" : XCELL, on ? XB : XLINE);
      if (on) XText(c, String(arr[idx]), pos(k), 165, 14, XW);
    });
    XText(c, "arr[order]", x0 - 6, 165, 12, XM, "right");
    out.set(0, "[" + order.join(" ") + "]");
    out.set(1, "[" + order.map((i) => arr[i]).join(" ") + "]");
    out.set(2, "[" + order.slice(-2).join(" ") + "] → значения " + order.slice(-2).map((i) => arr[i]).join(" и ") + ", сумма " + order.slice(-2).reduce((s, i) => s + arr[i], 0));
  });
  cv.repaint = paint;
  const go = (s) => { step = s; t = 0; paint(); cv.anim((k) => { t = k; paint(); }, 1100); };
  XSeg(row, [[0, "1 · argsort"], [1, "2 · arr[order]"], [2, "3 · топ-2"]], 0, go);
  paint(); go(0);
}
