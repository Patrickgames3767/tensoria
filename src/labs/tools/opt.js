// Optimizer Lab: SGD, Momentum and Adam on real loss landscapes — 3-D terrain, contour map, loss curve.
// Several runs can share one picture, so optimizers and learning rates are compared side by side.
import { LANDS, sampleLand, makeOpt, stepRun } from "../engine/opt.js?v=31";
import { clamp, gridAt, clipSeg } from "../engine/math.js?v=31";
import { ctx2d, RAMP_BRONZE, heatImage, strokeIso, lineChart, SERIES } from "../draw.js?v=31";
import { mk, ctlSlider, ctlSelect, ctlSeg, ctlNumber, btn, kpis, panel, toolShell, fmt } from "../ui.js?v=31";
import { T } from "../../i18n/index.js?v=31";

const N = 121;            // heat-map grid per axis
const GAMMA = 0.35;       // power-law colour scale: the valley stays readable when the loss spans decades
const KINDS = ["sgd", "momentum", "adam"], OPT_NAMES = ["SGD", "Momentum", "Adam"];
const lrSlider = (lr) => (Math.log10(lr) + 4) / 4;          // 1e-4 … 1 → 0 … 1

// normalised 0..1 copy of the sampled landscape + its loss range and lowest point
export function landGrid(land) {
  const g = sampleLand(land, N), nrm = new Float32Array(g.length);
  let lo = Infinity, hi = -Infinity;
  for (const v of g) { if (v < lo) lo = v; if (v > hi) hi = v; }
  let im = 0;
  for (let i = 0; i < g.length; i++) { nrm[i] = ((g[i] - lo) / (hi - lo)) ** GAMMA; if (g[i] < g[im]) im = i; }
  return { g, nrm, lo, hi, imin: im };
}

export function optLab(root) {
  const X = T.labs.opt;
  const { aside, stage } = toolShell(root);
  const st = { land: 0, kind: "sgd", lr: 0.06, mu: 0.85, b1: 0.9, b2: 0.999, eps: 1e-8, start: LANDS[0].start.slice(),
    maxSteps: 300, speed: 2, tol: 1e-3, log: true, runs: [], run: null, running: false, yaw: -0.65, pitch: 1.0 };
  const land = () => LANDS[st.land];
  let G = landGrid(land()), raf = 0, frame = 0;
  const lift = (x, y) => clamp(((land().f(x, y) - G.lo) / (G.hi - G.lo)) ** GAMMA, 0, 1);     // loss → terrain height

  // ---- stage ----
  const pT = panel(X.terrain, X.terrainHint, "fill"), pM = panel(X.map, X.mapHint), pL = panel(X.lossTitle, "", "fill"), pR = panel(X.runs, "", "fill");
  pT.body.innerHTML = '<canvas class="cv-terrain" aria-label="Loss surface"></canvas>';
  pM.body.innerHTML = '<canvas class="cv-square" aria-label="Contour map"></canvas>';
  pL.body.innerHTML = '<canvas class="cv-chart" aria-label="Loss curve"></canvas>';
  const cvT = pT.body.firstChild, cvM = pM.body.firstChild, cvL = pL.body.firstChild;
  const K = kpis([X.step, X.loss, "x · y", "‖∇f‖"]);
  const status = mk("p", "lab-status"), tbl = mk("div", "tbl-wrap");
  pR.body.appendChild(tbl);
  const row = mk("div", "lab-row even"), row2 = mk("div", "lab-row wide start");
  row.append(pT.el, pM.el); row2.append(pL.el, pR.el);
  stage.append(K.el, row, row2);

  // ---- controls ----
  const num = (v) => +v.toFixed(2) + "";
  const note = mk("p", "lab-note");
  const cLand = ctlSelect(X.landscape, LANDS.map((l, i) => [String(i), X.lands[i][0]]), "0", (v) => {
    st.land = +v; st.start = land().start.slice(); G = landGrid(land());
    cX.set(num(st.start[0])); cY.set(num(st.start[1])); note.textContent = X.lands[st.land][1]; fresh();
  });
  const cKind = ctlSelect(X.optimizer, KINDS.map((k, i) => [k, OPT_NAMES[i]]), st.kind, (v) => { st.kind = v; fresh(); showKind(); });
  const cLr = ctlSlider(X.lr, 0, 1, 0.002, lrSlider(st.lr), (t) => { st.lr = 10 ** (-4 + 4 * t); paint(); }, () => fmt(st.lr, 3));
  const cMu = ctlSlider(X.momentum, 0, 0.99, 0.01, st.mu, (v) => { st.mu = v; }, (v) => v.toFixed(2));
  const cB1 = ctlSlider(X.adamB1, 0.5, 0.999, 0.001, st.b1, (v) => { st.b1 = v; }, (v) => v.toFixed(3));
  const cB2 = ctlSlider(X.adamB2, 0.9, 0.9999, 0.0001, st.b2, (v) => { st.b2 = v; }, (v) => v.toFixed(4));
  const cX = ctlNumber(X.startX, num(st.start[0]), -20, 20, 0.1, (v) => { st.start[0] = v; fresh(); });
  const cY = ctlNumber(X.startY, num(st.start[1]), -20, 20, 0.1, (v) => { st.start[1] = v; fresh(); });
  const cMax = ctlNumber(X.maxSteps, st.maxSteps, 10, 5000, 10, (v) => { st.maxSteps = v; });
  const cSpeed = ctlSeg([[1, "×1"], [2, "×2"], [5, "×5"], [10, "×10"]], st.speed, (v) => { st.speed = +v; }, X.speed);
  const cTol = ctlSelect(X.tol, ["0.01", "0.001", "0.0001", "0.000001"].map((v) => [v, "1e-" + Math.round(-Math.log10(+v))]), "0.001", (v) => { st.tol = +v; fresh(); });
  const bRun = btn(X.run, "pri", toggleRun), bStep = btn(X.stepBtn, "", stepOnce), bReset = btn(X.reset, "ghost", () => fresh());
  const bClear = btn(X.clearRuns, "ghost sm", () => clearRuns());
  pR.el.querySelector(".panel-head").appendChild(bClear);
  const cScale = ctlSeg([[1, "log"], [0, "lin"]], 1, (v) => { st.log = !!+v; paint(); });
  cScale.seg.classList.add("mini");
  pL.el.querySelector(".panel-head span").replaceWith(cScale.seg);
  const btns = mk("div", "lab-btns"), colXY = mk("div", "lab-cols2"), colSp = mk("div", "lab-cols2"), colB = mk("div", "lab-cols2");
  btns.append(bRun, bStep, bReset);
  colXY.append(cX.el, cY.el); colSp.append(cSpeed.el, cMax.el); colB.append(cB1.el, cB2.el);
  aside.append(cLand.el, note, mk("div", "lab-sep"), cKind.el, cLr.el, cMu.el, colB, mk("div", "lab-sep"),
    colXY, colSp, cTol.el, btns, status);
  const showKind = () => { cMu.el.hidden = st.kind !== "momentum"; colB.hidden = st.kind !== "adam"; };

  // ---- runs ----
  const stop = () => { st.running = false; cancelAnimationFrame(raf); };
  const fresh = () => {
    stop();
    if (st.run && st.run.step === 0) st.runs.splice(st.runs.indexOf(st.run), 1);      // an unused empty run is replaced, not kept
    const R = { kind: st.kind, color: SERIES[st.runs.length % SERIES.length], path: st.start.slice(), cur: st.start.slice(), step: 0, status: "", gnorm: 0 };
    Object.assign(R, { lr: st.lr, mu: st.mu, b1: st.b1, b2: st.b2, opt: makeOpt(st.kind, st) });
    R.losses = [land().f(R.cur[0], R.cur[1])];
    st.runs.push(R);
    if (st.runs.length > 4) st.runs.shift();
    st.run = R;
    paint();
  };
  const clearRuns = () => { stop(); st.runs = []; st.run = null; paint(); };
  const advance = () => {
    const R = st.run, bound = 1.5 * Math.max(land().box[0][1] - land().box[0][0], land().box[1][1] - land().box[1][0]);
    const s = stepRun(land(), R.opt, R.cur, st.tol, bound);
    R.cur = s.p; R.path.push(s.p[0], s.p[1]); R.losses.push(s.loss); R.step++; R.gnorm = s.gnorm;
    if (s.why === "diverged") R.status = "diverged";
    else if (s.why === "converged") R.status = "converged";
    else if (R.step >= st.maxSteps) R.status = "max";
    if (R.status) { Object.assign(R, { lr: st.lr, mu: st.mu, b1: st.b1, b2: st.b2 }); stop(); }   // the table keeps the settings the run ended with
  };
  const loop = () => {
    if (!st.running) return;
    for (let k = 0; k < st.speed && st.running; k++) advance();
    paint();
    raf = requestAnimationFrame(loop);
  };
  function toggleRun() {
    if (st.running) { stop(); paint(); return; }
    if (!st.run || st.run.status) fresh();                 // a finished run stays in the history; this one is new
    st.running = true; loop(); paint();
  }
  function stepOnce() { if (st.running) return; if (!st.run || st.run.status) fresh(); advance(); paint(); }

  // ---- drawing ----
  const drawTerrain = () => {
    const c = ctx2d(cvT), W = cvT.clientWidth, H = cvT.clientHeight, n = 52;
    const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
    const [[bx0, bx1], [by0, by1]] = land().box;
    // x runs left → right, y runs toward the viewer → away, as on the contour map; v is the depth axis (-1 far, +1 near)
    const proj = (u, v, hgt) => { const a = u * cy - v * sy, b = u * sy + v * cy; return [X0 + a * s, Y0 + b * cp * s - hgt * s * 0.62, b * cp + hgt * sp]; };
    const onSurf = (x, y, hgt) => proj((x - bx0) / (bx1 - bx0) * 2 - 1, 1 - (y - by0) / (by1 - by0) * 2, hgt);
    // the frame depends on the tilt and the real heights only, so the surface does not wobble while it is being turned
    const P = new Array((n + 1) * (n + 1));
    let top = 0, bot = 0;
    for (let r = 0; r <= n; r++) for (let q = 0; q <= n; q++) {
      const hgt = gridAt(G.nrm, N, N, q / n, 1 - r / n), ext = cp * Math.hypot(q / n * 2 - 1, r / n * 2 - 1);
      P[r * (n + 1) + q] = hgt;
      top = Math.max(top, ext + 0.62 * hgt); bot = Math.max(bot, ext - 0.62 * hgt);
    }
    const s = Math.max(1, Math.min(W * 0.92 / 2.828, H * 0.9 / (top + bot))), X0 = W / 2, Y0 = H / 2 + (top - bot) / 2 * s;
    for (let r = 0; r <= n; r++) for (let q = 0; q <= n; q++) {
      const hgt = P[r * (n + 1) + q];
      P[r * (n + 1) + q] = proj(q / n * 2 - 1, r / n * 2 - 1, hgt).concat(hgt);
    }
    const extra = new Array(n * n);                                 // things lying on the surface, drawn right after their own tile
    const quadOf = (x, y) => clamp(Math.floor((y - by0) / (by1 - by0) * n), 0, n - 1) * n + clamp(Math.floor((x - bx0) / (bx1 - bx0) * n), 0, n - 1);
    const add = (k, item) => { (extra[k] || (extra[k] = [])).push(item); };
    st.runs.forEach((R) => {
      const cur = R === st.run;
      for (let i = 2; i < R.path.length; i += 2) {
        const x0 = R.path[i - 2], y0 = R.path[i - 1], sg = clipSeg(x0, y0, R.path[i], R.path[i + 1], bx0, by0, bx1, by1);
        if (!sg) continue;                                         // a diverged run leaves the map: only the part inside it is drawn
        add(quadOf((sg[0] + sg[2]) / 2, (sg[1] + sg[3]) / 2), [1, onSurf(sg[0], sg[1], lift(sg[0], sg[1])), onSurf(sg[2], sg[3], lift(sg[2], sg[3])), R.color, cur ? 1 : 0.6, cur ? 1.8 : 1.3]);
      }
    });
    const m = onSurf(st.start[0], st.start[1], lift(st.start[0], st.start[1])), base = onSurf(st.start[0], st.start[1], 0);
    add(quadOf(st.start[0], st.start[1]), [2, m, base]);
    const tiles = [];
    for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
      const a = P[r * (n + 1) + q], b = P[r * (n + 1) + q + 1], e = P[(r + 1) * (n + 1) + q + 1], d = P[(r + 1) * (n + 1) + q];
      tiles.push([(a[2] + b[2] + e[2] + d[2]) / 4, r * n + q, a, b, e, d]);
    }
    tiles.sort((p, q) => p[0] - q[0]);                             // far first
    for (const [, k, a, b, e, d] of tiles) {
      const hgt = (a[3] + b[3] + e[3] + d[3]) / 4, light = clamp(1 + ((a[3] + b[3]) - (d[3] + e[3])) * 1.6, 0.72, 1.22);
      const col = RAMP_BRONZE(hgt);
      c.fillStyle = `rgb(${col[0] * light | 0},${col[1] * light | 0},${col[2] * light | 0})`;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(e[0], e[1]); c.lineTo(d[0], d[1]); c.closePath();
      c.fill(); c.strokeStyle = "rgba(0,0,0,.2)"; c.lineWidth = 0.6; c.stroke();
      if (!extra[k]) continue;
      for (const it of extra[k]) {
        if (it[0] === 1) {
          c.strokeStyle = it[3]; c.globalAlpha = it[4]; c.lineWidth = it[5]; c.lineJoin = "round"; c.lineCap = "round";
          c.beginPath(); c.moveTo(it[1][0], it[1][1]); c.lineTo(it[2][0], it[2][1]); c.stroke(); c.globalAlpha = 1;
        } else {
          c.strokeStyle = "rgba(255,255,255,.45)"; c.setLineDash([3, 4]); c.lineWidth = 1;
          c.beginPath(); c.moveTo(it[2][0], it[2][1]); c.lineTo(it[1][0], it[1][1]); c.stroke(); c.setLineDash([]);
        }
      }
    }
    // the start and the current point are annotations: they stay readable on top of the relief
    const R = st.run;
    if (R && R.step && clipSeg(R.cur[0], R.cur[1], R.cur[0], R.cur[1], bx0, by0, bx1, by1)) {
      const p = onSurf(R.cur[0], R.cur[1], lift(R.cur[0], R.cur[1]));
      c.strokeStyle = R.color; c.lineWidth = 2; c.beginPath(); c.arc(p[0], p[1], 6, 0, 7); c.stroke();
    }
    c.fillStyle = "#fff"; c.strokeStyle = "#0A0A0B"; c.lineWidth = 2;
    c.beginPath(); c.arc(m[0], m[1], 4.5, 0, 7); c.fill(); c.stroke();
    c.font = '12px "Geist Mono", ui-monospace, monospace'; c.fillStyle = "#71717A"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("x", proj(1.2, 1, 0)[0], proj(1.2, 1, 0)[1]); c.fillText("y", proj(1, -1.2, 0)[0], proj(1, -1.2, 0)[1]);
  };
  const MAPPAD = 38;
  // the square plot area inside the contour canvas (shared by drawing and clicks)
  const mapGeom = () => { const W = cvM.clientWidth, H = cvM.clientHeight, sz = Math.min(W, H) - MAPPAD * 2; return { ox: (W - sz) / 2, oy: (H - sz) / 2, sz }; };
  const drawMap = () => {
    const c = ctx2d(cvM), { ox, oy, sz } = mapGeom();
    const [[bx0, bx1], [by0, by1]] = land().box;
    const X2 = (x) => ox + (x - bx0) / (bx1 - bx0) * sz, Y2 = (y) => oy + (by1 - y) / (by1 - by0) * sz;
    c.save(); c.beginPath(); c.rect(ox, oy, sz, sz); c.clip();
    // the grid's rows run with increasing y while the map draws y upwards: flip the raster and its iso-lines
    c.save(); c.translate(0, oy + sz); c.scale(1, -1);
    heatImage(c, G.nrm, N, N, ox, 0, sz, sz, RAMP_BRONZE);
    [0.12, 0.3, 0.5, 0.7, 0.88].forEach((lv) => strokeIso(c, G.nrm, N, N, lv, ox, 0, sz, sz, "rgba(255,255,255,.1)"));
    c.restore();
    st.runs.forEach((R) => {
      c.strokeStyle = R.color; c.globalAlpha = R === st.run ? 1 : 0.6; c.lineWidth = R === st.run ? 1.8 : 1.3; c.lineJoin = "round";
      c.beginPath();
      for (let i = 0; i < R.path.length; i += 2) { if (i) c.lineTo(X2(R.path[i]), Y2(R.path[i + 1])); else c.moveTo(X2(R.path[i]), Y2(R.path[i + 1])); }
      c.stroke(); c.globalAlpha = 1;
    });
    c.strokeStyle = "#fff"; c.lineWidth = 2.2;                                             // the lowest point of the landscape
    const gx = bx0 + (G.imin % N) / (N - 1) * (bx1 - bx0), gy = by0 + (G.imin / N | 0) / (N - 1) * (by1 - by0);
    c.beginPath(); c.moveTo(X2(gx) - 6, Y2(gy) - 6); c.lineTo(X2(gx) + 6, Y2(gy) + 6); c.moveTo(X2(gx) + 6, Y2(gy) - 6); c.lineTo(X2(gx) - 6, Y2(gy) + 6); c.stroke();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(X2(st.start[0]), Y2(st.start[1]), 4, 0, 7); c.fill();       // the start point
    const R = st.run;
    if (R && R.step) { c.strokeStyle = R.color; c.lineWidth = 2; c.beginPath(); c.arc(X2(R.cur[0]), Y2(R.cur[1]), 6, 0, 7); c.stroke(); }
    c.restore();
    c.strokeStyle = "#2E2E32"; c.lineWidth = 1; c.strokeRect(ox + 0.5, oy + 0.5, sz - 1, sz - 1);
    c.font = '11px "Geist Mono", ui-monospace, monospace'; c.fillStyle = "#71717A"; c.textBaseline = "middle";
    for (let i = 0; i <= 4; i++) {
      const t = bx0 + (bx1 - bx0) * i / 4, s = by0 + (by1 - by0) * i / 4;
      c.textAlign = "center"; c.fillText(fmt(t, 3), X2(t), oy + sz + 14);
      c.textAlign = "right"; c.fillText(fmt(s, 3), ox - 8, Y2(s));
    }
  };
  const drawLoss = () => {
    // a diverged run leaves the chart instead of stretching it over nine decades
    lineChart(cvL, st.runs.map((R) => ({ pts: R.losses.map((l, i) => [i, l > G.hi * 50 ? NaN : l]), color: R.color, alpha: R === st.run ? 1 : 0.6, width: R === st.run ? 1.9 : 1.3, dot: R === st.run })),
      { log: st.log, xLabel: X.step, yLabel: X.loss, yMin: G.lo > 0 ? G.lo : undefined, yMax: G.hi * 4 });
  };
  // "min" | "local" | "diverged" | "max" | "paused" | "ready"
  const verdict = (R) => R.status === "diverged" ? "diverged" : R.status === "max" ? "max" : R.status === "converged" ? (land().f(R.cur[0], R.cur[1]) <= G.lo + 0.01 * (G.hi - G.lo) ? "min" : "local") : R.step ? "paused" : "ready";
  const result = (R) => { const v = verdict(R); return v === "min" ? X.stMinimum : v === "local" ? X.stLocal(fmt(R.losses[R.losses.length - 1], 3), fmt(G.lo, 3)) : v === "diverged" ? X.stDiverged : v === "max" ? X.stMax : v === "paused" ? X.stPaused : X.stReady; };
  const paint = () => {
    if (!(frame++ % 3)) drawTerrain();
    drawMap(); drawLoss();
    const R = st.run, last = R ? R.losses[R.losses.length - 1] : null;
    K.set(0, R ? R.step : "0");
    K.set(1, last === null ? "·" : fmt(last, 4));
    K.set(2, R ? fmt(R.cur[0], 3) + " · " + fmt(R.cur[1], 3) : "·");
    K.set(3, R && R.gnorm ? fmt(R.gnorm, 2) : "·");
    const v = R ? verdict(R) : "";
    status.textContent = R ? (st.running ? X.stRunning(R.step) : result(R)) : "";
    status.className = "lab-status" + (v === "diverged" || v === "local" ? " bad" : v === "min" ? " ok" : "");
    bRun.textContent = st.running ? X.pause : R && R.step && !R.status ? X.resume : X.run;
    bClear.disabled = !st.runs.length;
    const rows = st.runs.map((r) => { const k = verdict(r); return `<tr class="${r === st.run ? "cur" : ""}"><td><i class="dot" style="background:${r.color}"></i>${OPT_NAMES[KINDS.indexOf(r.kind)]}${r.kind === "momentum" ? " " + r.mu.toFixed(2) : ""}${r.kind === "adam" ? " " + r.b1.toFixed(2) + "/" + r.b2.toFixed(3) : ""}</td><td class="n">${fmt(r === st.run ? st.lr : r.lr, 3)}</td><td class="n">${r.step}</td><td class="n">${fmt(r.losses[r.losses.length - 1], 4)}</td><td>${X["r_" + k]}</td></tr>`; }).join("");
    tbl.innerHTML = st.runs.length ? `<table class="tbl"><thead><tr><th>${X.tRun}</th><th>${X.tLr}</th><th>${X.tSteps}</th><th>${X.tLoss}</th><th>${X.tResult}</th></tr></thead><tbody>${rows}</tbody></table>` : `<p class="lab-empty">${X.noRuns}</p>`;
  };

  // ---- interaction ----
  let drag = null;
  cvT.addEventListener("pointerdown", (e) => { drag = [e.clientX, e.clientY, st.yaw, st.pitch]; cvT.setPointerCapture(e.pointerId); cvT.style.cursor = "grabbing"; });
  cvT.addEventListener("pointermove", (e) => {
    if (!drag) return;
    st.yaw = drag[2] + (e.clientX - drag[0]) * 0.01; st.pitch = clamp(drag[3] - (e.clientY - drag[1]) * 0.008, 0.45, 1.5); frame = 0; paint();
  });
  const endDrag = () => { drag = null; cvT.style.cursor = "grab"; };
  cvT.addEventListener("pointerup", endDrag); cvT.addEventListener("pointercancel", endDrag);
  cvM.addEventListener("click", (e) => {
    const r = cvM.getBoundingClientRect(), { ox, oy, sz } = mapGeom();
    const px = e.clientX - r.left - ox, py = e.clientY - r.top - oy;
    if (px < 0 || px > sz || py < 0 || py > sz) return;
    const [[bx0, bx1], [by0, by1]] = land().box;
    st.start = [bx0 + px / sz * (bx1 - bx0), by1 - py / sz * (by1 - by0)];
    cX.set(num(st.start[0])); cY.set(num(st.start[1])); fresh();
  });
  const onResize = () => paint();
  window.addEventListener("resize", onResize);

  note.textContent = X.lands[0][1];
  showKind(); fresh();
  return () => { stop(); window.removeEventListener("resize", onResize); };
}

// thumbnail for the lab list: the rugged basin with one Adam track
export function optPreview(c, w, h) {
  const land = LANDS[5], G = landGrid(land);
  c.save(); c.translate(0, h); c.scale(1, -1);                  // rows of the grid run with increasing y, the thumbnail draws y upwards
  heatImage(c, G.nrm, N, N, 0, 0, w, h, RAMP_BRONZE);
  [0.2, 0.45, 0.7].forEach((lv) => strokeIso(c, G.nrm, N, N, lv, 0, 0, w, h, "rgba(255,255,255,.1)"));
  c.restore();
  const [[bx0, bx1], [by0, by1]] = land.box, opt = makeOpt("adam", { lr: 0.08, b1: 0.9, b2: 0.999, eps: 1e-8 });
  let p = land.start.slice();
  c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.beginPath();
  for (let i = 0; i < 170; i++) { p = stepRun(land, opt, p, 1e-9, 50).p; const x = (p[0] - bx0) / (bx1 - bx0) * w, y = (by1 - p[1]) / (by1 - by0) * h; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  c.stroke();
  c.fillStyle = SERIES[1];
  c.beginPath(); c.arc((land.start[0] - bx0) / (bx1 - bx0) * w, (by1 - land.start[1]) / (by1 - by0) * h, 3.5, 0, 7); c.fill();
}
