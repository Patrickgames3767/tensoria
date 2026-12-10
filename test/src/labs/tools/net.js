// Network Builder: assemble a small feed-forward network, watch every weight change while it trains and follow one point through the neurons.
import { makeDataset, splitIndices, accuracyOf } from "../engine/math.js?v=32";
import { NN_ACTS, nnCreate, nnForward, nnEpoch, nnMap, nnParams, nnResize, nnAddLayer, nnDropLayer } from "../engine/net.js?v=32";
import { ctx2d, rgba, RAMP_DIVERGE, CLASS_A, CLASS_B, SERIES, heatImage, strokeIso, lineChart } from "../draw.js?v=32";
import { mk, fmt, ctlSlider, ctlSelect, ctlSeg, ctlNumber, btn, kpis, panel, toolShell } from "../ui.js?v=32";
import { T } from "../../i18n/index.js?v=34";

const NNN = 84, NNR = 3;                                     // decision-map resolution and half-width of the plotted square
const NNDS = ["blobs", "moons", "circles", "xor", "spiral"], NNSPEED = [1, 10, 50, 100];
const NNC = { gold: [232, 193, 90], blue: [127, 167, 216] };  // positive / negative weights and activations
const NNLR = { toT: (v) => Math.log10(v / 0.01) / Math.log10(500), toV: (t) => 0.01 * 500 ** t };   // learning rate 0.01 … 5
const NNMONO = '10px "Geist Mono", ui-monospace, monospace';
const nnMinus = (s) => s.replace("-", "−");
const nnPct = (v) => (v * 100).toFixed(1) + "%";
// distance from a point to a segment — used to pick a connection on the network canvas
const nnSegDist = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
};

export function netLab(root) {
  const X = T.labs.net;
  const { aside, stage } = toolShell(root);
  const st = { ds: "moons", noise: 0.12, per: 60, seed: 3, lr: 0.5, speed: 10, maxEp: 2000, wseed: 1, tick: 0, showW: false,
    running: false, net: null, epoch: 0, done: "", hist: [], probe: [0.9, -0.5], sel: { l: 2, k: 1 }, edge: { l: 1, k: 1, j: 0 } };
  let D, split, Xa, Ya, raf = 0, frame = 0, NG = null, hover = null;
  const G = new Float32Array(NNN * NNN);

  // ---- data ----
  const load = () => { D = makeDataset(st.ds, st.per, st.noise, st.seed); split = splitIndices(D.n, 0.25, st.seed + 100); Xa = D.x; Ya = D.y; };

  // ---- model ----
  const init = () => {
    const h = st.net ? st.net.sizes.slice(1, -1) : [4, 4], a = st.net ? st.net.acts : ["tanh", "tanh"];
    st.net = nnCreate(h, a, st.wseed); st.epoch = 0; st.done = ""; st.hist = [];
  };
  const ceOf = (pr, idx) => { let s = 0; idx.forEach((i) => { s -= Math.log(Math.max(Ya[i] ? pr[i] : 1 - pr[i], 1e-12)); }); return s / idx.length; };
  const measure = (x) => {
    const L = st.net.sizes.length - 1, pr = new Float64Array(Ya.length);
    for (let i = 0; i < Ya.length; i++) pr[i] = nnForward(st.net, Xa[i * 2], Xa[i * 2 + 1]).a[L][0];
    return { x, train: accuracyOf(pr, Ya, split.train), test: accuracyOf(pr, Ya, split.test), loss: ceOf(pr, split.train), tloss: ceOf(pr, split.test) };
  };
  // one full-batch epoch; false when the run is over (converged, epoch limit or weights that stopped being finite)
  const step = () => {
    nnEpoch(st.net, Xa, Ya, split.train, { lr: st.lr });
    st.epoch++;
    const row = measure(st.epoch);
    st.hist.push(row);
    if (st.hist.length > 900) st.hist = st.hist.filter((_, i) => i % 2 === 0 || i === st.hist.length - 1);   // long runs are thinned, not dropped
    const prev = st.hist[st.hist.length - 21];
    if (!isFinite(row.loss)) { st.done = "nan"; return false; }
    if (st.epoch >= 40 && st.epoch % 20 === 0 && prev && prev.x === st.epoch - 20 && Math.abs(prev.loss - row.loss) < 1e-4 * (1 + Math.abs(row.loss))) { st.done = "conv"; return false; }
    return st.epoch < st.maxEp ? true : (st.done = "limit", false);
  };
  const stop = () => { st.running = false; cancelAnimationFrame(raf); };
  const loop = () => {
    if (!st.running) return;
    let alive = true;
    for (let i = 0; i < st.speed && alive; i++) alive = step();
    if (!alive) stop();
    paint();
    if (st.running) raf = requestAnimationFrame(loop);
  };
  function toggleRun() {
    if (st.running) { stop(); paint(); return; }
    if (st.done) init();                                      // a finished run starts again from the initial weights
    st.running = true;
    raf = requestAnimationFrame(loop);
    paint();
  }
  function stepOnce() {
    if (st.running || st.done === "limit") return;
    st.done = "";
    if (!step() && !st.done) st.done = "conv";
    paint();
  }
  const reinit = () => { stop(); init(); clampSel(); paint(); };
  // the selection must always point at an existing neuron and one of its incoming connections
  function clampSel() {
    const net = st.net, L = net.sizes.length, S = st.sel, E = st.edge;
    if (!S || S.l >= L || S.k >= net.sizes[S.l]) st.sel = { l: Math.min(2, L - 1), k: 0 };
    if (E && (E.l !== st.sel.l - 1 || E.k !== st.sel.k || E.j >= net.sizes[E.l])) st.edge = null;
    if (st.sel.l && !st.edge) st.edge = { l: st.sel.l - 1, k: st.sel.k, j: 0 };
  }
  // editing the architecture keeps every weight that still has a place, so training simply goes on
  const changed = () => { st.done = ""; clampSel(); layerRows(); paint(); };
  const more = (h) => { if (st.net.sizes[h + 1] < 8) { nnResize(st.net, h, st.net.sizes[h + 1] + 1, 1000 + st.tick++); changed(); } };
  const fewer = (h) => { if (st.net.sizes[h + 1] > 1) { nnResize(st.net, h, st.net.sizes[h + 1] - 1, 1000 + st.tick++); changed(); } };
  const addLayer = () => { if (st.net.acts.length < 3) { nnAddLayer(st.net, st.net.acts[st.net.acts.length - 1] || "tanh", 2, 1000 + st.tick++); changed(); } };
  const dropLayer = () => { if (st.net.acts.length) { nnDropLayer(st.net, 1000 + st.tick++); changed(); } };

  // ---- stage ----
  const pN = panel(X.net, "", "fill"), pM = panel(X.map, "", "fill"), pL = panel(X.lossTitle, "", "fill"), pA = panel(X.accTitle, "", "fill"), pF = panel(X.fwd, "", "fill");
  pN.body.innerHTML = '<canvas class="cv-net" aria-label="Network"></canvas><p class="lab-hint nn-formula"></p>';
  pM.body.innerHTML = '<canvas class="cv-nmap" aria-label="Decision map"></canvas><p class="lab-hint"></p>';
  pL.body.innerHTML = '<canvas class="cv-half" aria-label="Loss chart"></canvas>';
  pA.body.innerHTML = '<canvas class="cv-half" aria-label="Accuracy chart"></canvas>';
  pF.body.innerHTML = '<div class="tbl-wrap"></div><p class="lab-hint"></p><div class="lab-cols2 nn-edit"></div>';
  const cvN = pN.body.querySelector("canvas"), cvM = pM.body.querySelector("canvas"), cvL = pL.body.firstChild, cvA = pA.body.firstChild;
  const formula = pN.body.querySelector(".nn-formula");
  const netHead = pN.el.querySelector(".panel-head > span"), mapHead = pM.el.querySelector(".panel-head > span"), fwdHead = pF.el.querySelector(".panel-head > span"), fwdWrap = pF.body.querySelector(".tbl-wrap");
  const LEGEND = `<span class="legend"><i class="dot" style="background:${CLASS_A}"></i>${X.clsA}<i class="dot" style="background:${CLASS_B}"></i>${X.clsB}<i class="x"></i>${X.test}</span>`;
  pM.body.querySelector(".lab-hint").textContent = X.mapHint;
  pF.body.querySelector(".lab-hint").textContent = X.fwdHint;
  const chartLegend = `<span class="legend"><i class="dot" style="background:#fff"></i>${X.train}<i class="dot" style="background:${SERIES[2]}"></i>${X.test}</span>`;
  pL.el.querySelector(".panel-head > span").innerHTML = chartLegend;
  pA.el.querySelector(".panel-head > span").innerHTML = chartLegend;
  const row1 = mk("div", "lab-row net"), row2 = mk("div", "lab-row tri");
  row1.append(pN.el, pM.el); row2.append(pL.el, pA.el, pF.el);
  const K = kpis([X.kEpoch, X.kTrain, X.kTest, X.kLoss, X.kParams]);
  stage.append(K.el, row1, row2);

  // hand editing of the selected connection and of the selected neuron's bias
  const wIn = ctlNumber("", 0, -20, 20, 0.01, (v) => { const E = st.edge; if (E) { st.net.W[E.l][E.k * st.net.sizes[E.l] + E.j] = v; st.done = ""; paint(); } });
  const bIn = ctlNumber("", 0, -20, 20, 0.01, (v) => { const S = st.sel; if (S.l) { st.net.b[S.l - 1][S.k] = v; st.done = ""; paint(); } });
  const wLab = wIn.el.querySelector(".lc-head > span"), bLab = bIn.el.querySelector(".lc-head > span"), wBox = wIn.el.querySelector("input"), bBox = bIn.el.querySelector("input");
  pF.body.querySelector(".nn-edit").append(wIn.el, bIn.el);
  fwdWrap.addEventListener("click", (e) => { const td = e.target.closest("td.n"); if (td) select(+td.dataset.l, +td.dataset.k); });

  // ---- controls ----
  const cDs = ctlSelect(X.dataset, NNDS.map((id, i) => [id, X.ds[i]]), st.ds, (v) => { st.ds = v; load(); reinit(); });
  cDs.el.querySelector(".lc-head").appendChild(btn(X.resample, "ghost sm", () => { st.seed++; load(); reinit(); }));
  const cNoise = ctlSlider(X.noise, 0, 0.5, 0.01, st.noise, (v) => { st.noise = v; load(); reinit(); }, (v) => v.toFixed(2));
  const cPer = ctlSlider(X.points, 20, 120, 5, st.per, (v) => { st.per = v; load(); reinit(); }, (v) => v + "");
  const cLr = ctlSlider(X.lr, 0, 1, 0.002, NNLR.toT(st.lr), (t) => { st.lr = NNLR.toV(t); }, (t) => fmt(NNLR.toV(t), 2));
  const cSpeed = ctlSeg(NNSPEED.map((o) => [o, o + ""]), st.speed, (v) => { st.speed = +v; }, X.speed);
  const cMax = ctlNumber(X.epochs, st.maxEp, 100, 20000, 100, (v) => { st.maxEp = v; });
  const bW = btn(X.showW, "ghost sm", () => { st.showW = !st.showW; paint(); });     // weight labels on the connections
  pN.el.querySelector(".panel-head").appendChild(bW);
  const bRun = btn(X.run, "pri", toggleRun), bStep = btn(X.stepBtn, "", stepOnce), bReset = btn(X.reset, "", () => { st.wseed++; reinit(); });
  bReset.title = X.resetTitle;
  const archTitle = mk("div", "lc", `<span class="lc-head"><span>${X.arch}</span></span>`);
  const lhead = mk("div", "nn-lhead", `<span>${X.nCount}</span><span>${X.nAct}</span>`);
  const layers = mk("div", "nn-layers"), lbtns = mk("div", "nn-lbtns");
  const bAdd = btn(X.addLayer, "ghost sm", addLayer), bDrop = btn(X.dropLayer, "ghost sm", dropLayer);
  lbtns.append(bAdd, bDrop);
  const layerRows = () => {
    layers.innerHTML = "";
    st.net.acts.forEach((act, h) => {
      const row = mk("div", "nn-layer"), cnt = mk("i", "", st.net.sizes[h + 1]);
      const sel = ctlSelect("", NN_ACTS.map((id, i) => [id, X.acts[i]]), act, (v) => { st.net.acts[h] = v; st.done = ""; paint(); });
      row.append(btn("−", "ghost sm", () => fewer(h)), cnt, btn("+", "ghost sm", () => more(h)), sel.el);
      layers.appendChild(row);
    });
    bAdd.disabled = st.net.acts.length >= 3;
    bDrop.disabled = !st.net.acts.length;
  };
  const colDS = mk("div", "lab-cols2"), colP = mk("div", "lab-cols2"), colE = mk("div", "lab-cols2"), sep1 = mk("div", "lab-sep"), sep2 = mk("div", "lab-sep");
  const btns = mk("div", "lab-btns"), status = mk("p", "lab-status");
  colDS.append(cNoise.el, cPer.el); colP.append(cLr.el, cSpeed.el); colE.append(cMax.el);
  btns.append(bRun, bStep, bReset);
  aside.append(cDs.el, colDS, sep1, archTitle, lhead, layers, lbtns, sep2, colP, colE, btns, status);

  // ---- names and read-outs ----
  const nnName = (l, k) => (l === 0 ? "x" + "₁₂"[k] : l === st.net.sizes.length - 1 ? "out" : "h" + l + "·" + (k + 1));
  const actName = (id) => X.acts[NN_ACTS.indexOf(id)];
  const num = (v) => `<span class="lab-mono">${nnMinus(fmt(v, 2))}</span>`;
  const nnA = (a) => nnMinus(Math.abs(a) >= 10 ? fmt(a, 2) : a.toFixed(2));      // an activation value
  const numA = (a) => `<span class="lab-mono">${nnA(a)}</span>`;
  const netHeadDefault = (f, p) => `x₁ ${num(st.probe[0])} · x₂ ${num(st.probe[1])} &nbsp;→ ${X.atProb(Math.round(p * 100))}`;
  const select = (l, k, j) => {
    st.sel = { l, k };
    st.edge = null;
    if (l) {                                                   // a neuron comes with its strongest incoming connection
      const w = st.net.W[l - 1], pn = st.net.sizes[l - 1];
      let bj = 0;
      for (let q = 1; q < pn; q++) if (Math.abs(w[k * pn + q]) > Math.abs(w[k * pn + bj])) bj = q;
      st.edge = { l: l - 1, k, j: j === undefined ? bj : j };
    }
    paint();
  };

  // ---- drawing: decision map ----
  const heat = () => nnMap(st.net, -NNR, -NNR, NNR, NNR, NNN, G);
  const MAPPAD = 34;
  const mgeom = () => { const W = cvM.clientWidth, H = cvM.clientHeight, sz = Math.max(40, Math.min(W, H) - MAPPAD * 2); return { ox: (W - sz) / 2, oy: (H - sz) / 2, sz }; };
  const drawMap = () => {
    const c = ctx2d(cvM), { ox, oy, sz } = mgeom();
    const PX = (a) => ox + (a + NNR) / (2 * NNR) * sz, PY = (b) => oy + (NNR - b) / (2 * NNR) * sz;
    const p = nnForward(st.net, st.probe[0], st.probe[1]).a[st.net.sizes.length - 1][0];
    c.save(); c.beginPath(); c.rect(ox, oy, sz, sz); c.clip();
    heatImage(c, G, NNN, NNN, ox, oy, sz, sz, RAMP_DIVERGE);
    [0.25, 0.75].forEach((lv) => strokeIso(c, G, NNN, NNN, lv, ox, oy, sz, sz, "rgba(255,255,255,.1)"));
    strokeIso(c, G, NNN, NNN, 0.5, ox, oy, sz, sz, "rgba(255,255,255,.92)", 1.5);
    for (let i = 0; i < Ya.length; i++) {
      const px = PX(Xa[i * 2]), py = PY(Xa[i * 2 + 1]), col = Ya[i] ? CLASS_B : CLASS_A;
      if (split.test.includes(i)) {                            // held-out points are crosses
        c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath();
        c.moveTo(px - 4, py - 4); c.lineTo(px + 4, py + 4); c.moveTo(px + 4, py - 4); c.lineTo(px - 4, py + 4); c.stroke();
      } else {
        c.fillStyle = col; c.strokeStyle = "#0A0A0B"; c.lineWidth = 1.2;
        c.beginPath(); c.arc(px, py, 4, 0, 7); c.fill(); c.stroke();
      }
    }
    const px = PX(st.probe[0]), py = PY(st.probe[1]);          // the probe point and what the network answers for it
    c.fillStyle = "#0A0A0B"; c.strokeStyle = "#fff"; c.lineWidth = 2;
    c.beginPath(); c.arc(px, py, 6.5, 0, 7); c.fill(); c.stroke();
    c.font = NNMONO;
    const label = "P(B) " + Math.round(p * 100) + "%", tw = c.measureText(label).width;
    let lx = px + 13, ly = py - 14;
    if (lx + tw + 8 > ox + sz) lx = px - 21 - tw;
    if (ly < oy + 10) ly = py + 22;
    c.fillStyle = "rgba(12,12,14,.92)"; c.fillRect(lx - 5, ly - 9, tw + 10, 18);
    c.strokeStyle = "#3F3F46"; c.lineWidth = 1; c.strokeRect(lx - 4.5, ly - 8.5, tw + 9, 17);
    c.fillStyle = "#fff"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(label, lx, ly + 0.5);
    c.restore();
    c.strokeStyle = "#2E2E32"; c.lineWidth = 1; c.strokeRect(ox + 0.5, oy + 0.5, sz - 1, sz - 1);
    c.font = NNMONO; c.fillStyle = "#71717A"; c.textBaseline = "middle";
    for (const v of [-2, 0, 2]) {
      c.textAlign = "center"; c.fillText(v + "", PX(v), oy + sz + 14);
      c.textAlign = "right"; c.fillText(v + "", ox - 8, PY(v));
    }
  };

  // ---- drawing: the network ----
  const geom = () => {
    const W = cvN.clientWidth, H = cvN.clientHeight, sizes = st.net.sizes, L = sizes.length, x0 = 62, x1 = W - 62, top = 38, room = Math.max(60, H - top - 18);
    const pos = sizes.map((n, l) => {
      const step = Math.min(58, room / n), y0 = top + (room - step * (n - 1)) / 2;
      return { x: x0 + (x1 - x0) * l / (L - 1), ys: Array.from({ length: n }, (_, k) => y0 + step * k) };
    });
    const minStep = Math.min(...sizes.map((n, l) => (n > 1 ? pos[l].ys[1] - pos[l].ys[0] : 58)));
    return { pos, R: Math.min(16, Math.max(9, minStep * 0.42)) };
  };
  const drawNet = (f) => {
    const c = ctx2d(cvN), net = st.net, L = net.W.length, { pos, R } = geom();
    NG = { pos, R };
    let maxW = 1e-6;
    net.W.forEach((w) => { for (let i = 0; i < w.length; i++) maxW = Math.max(maxW, Math.abs(w[i])); });
    const nE = net.W.reduce((s, w) => s + w.length, 0), labels = st.showW && nE <= 48, E = st.edge, S = st.sel;
    const linked = (l, k, j) => !!S && ((S.l === l && S.k === j) || (S.l === l + 1 && S.k === k));
    c.lineCap = "round";
    for (let l = 0; l < L; l++) {                              // line thickness and opacity follow |w|, the colour its sign
      const pn = net.sizes[l];
      for (let k = 0; k < net.sizes[l + 1]; k++) for (let j = 0; j < pn; j++) {
        const w = net.W[l][k * pn + j], m = Math.abs(w) / maxW, on = !!E && E.l === l && E.k === k && E.j === j;
        c.strokeStyle = on ? "#fff" : rgba(w > 0 ? NNC.gold : NNC.blue, Math.min(1, (0.16 + 0.6 * m) * (linked(l, k, j) ? 1.5 : 1)));
        c.lineWidth = on ? 2.6 : 0.8 + 2.6 * m;
        c.beginPath(); c.moveTo(pos[l].x, pos[l].ys[j]); c.lineTo(pos[l + 1].x, pos[l + 1].ys[k]); c.stroke();
      }
    }
    if (labels) {                                              // weight values on a dark plate, above the lines
      c.font = NNMONO; c.textAlign = "center"; c.textBaseline = "middle";
      for (let l = 0; l < L; l++) for (let k = 0; k < net.sizes[l + 1]; k++) for (let j = 0; j < net.sizes[l]; j++) {
        const w = net.W[l][k * net.sizes[l] + j], mx = (pos[l].x + pos[l + 1].x) / 2, my = (pos[l].ys[j] + pos[l + 1].ys[k]) / 2, s = nnMinus(fmt(w, 2)), tw = c.measureText(s).width;
        c.fillStyle = "rgba(12,12,14,.92)"; c.fillRect(mx - tw / 2 - 3, my - 7, tw + 6, 14);
        c.fillStyle = w >= 0 ? "#E8C15A" : "#7FA7D8"; c.fillText(s, mx, my + 0.5);
      }
    }
    for (let l = 0; l < pos.length; l++) for (let k = 0; k < pos[l].ys.length; k++) {   // neurons are filled by their activation for the probe point
      const x = pos[l].x, y = pos[l].ys[k], a = f.a[l][k], out = l === pos.length - 1, on = !!S && S.l === l && S.k === k;
      c.beginPath(); c.arc(x, y, R, 0, 7);
      c.fillStyle = "#141416"; c.fill();
      c.fillStyle = rgba(a >= 0 ? NNC.gold : NNC.blue, out ? 0.22 + 0.65 * Math.max(0, a) : 0.1 + 0.8 * Math.min(1, Math.abs(a))); c.fill();
      c.lineWidth = on ? 2 : 1.2; c.strokeStyle = on ? "#fff" : "#3F3F46"; c.stroke();
    }
    c.font = `${R >= 15 ? 10 : 9}px "Geist Mono", ui-monospace, monospace`; c.textAlign = "center"; c.textBaseline = "middle";
    for (let l = 0; l < pos.length; l++) for (let k = 0; k < pos[l].ys.length; k++) {
      const a = f.a[l][k], out = l === pos.length - 1;
      c.fillStyle = Math.abs(a) > 0.55 ? "#0A0A0B" : "#F4F4F5";
      c.fillText(out ? Math.round(a * 100) + "%" : nnA(a), pos[l].x, pos[l].ys[k] + 0.5);
    }
    c.font = '11.5px "Geist", system-ui, sans-serif'; c.fillStyle = "#71717A"; c.textAlign = "center";
    pos.forEach((p, l) => c.fillText(l === 0 ? X.inp : l === pos.length - 1 ? X.out : "h" + l + " · " + actName(net.acts[l - 1]), p.x, 15));
    c.textAlign = "right";
    pos[0].ys.forEach((y, k) => c.fillText("x" + "₁₂"[k], pos[0].x - R - 8, y));
  };
  const pick = (e) => {
    const r = cvN.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, { pos, R } = NG, net = st.net;
    for (let l = 0; l < pos.length; l++) for (let k = 0; k < pos[l].ys.length; k++) if (Math.hypot(x - pos[l].x, y - pos[l].ys[k]) <= R + 3) return { n: { l, k } };
    let best = null, bd = 5;
    for (let l = 0; l < net.W.length; l++) for (let k = 0; k < net.sizes[l + 1]; k++) for (let j = 0; j < net.sizes[l]; j++) {
      const d = nnSegDist(x, y, pos[l].x, pos[l].ys[j], pos[l + 1].x, pos[l + 1].ys[k]);
      if (d < bd) { bd = d; best = { l, k, j }; }
    }
    return best ? { e: best } : null;
  };

  // ---- drawing: charts and the forward pass ----
  const drawCharts = () => {
    const empty = !st.hist.length, ser = (key, color) => ({ pts: st.hist.map((r) => [r.x, r[key]]), color, width: 1.6 }), xMax = empty ? 1000 : 0;
    lineChart(cvL, [ser("loss", "#fff"), ser("tloss", SERIES[2])], { xLabel: X.kEpoch, yLabel: "loss", xMax, yMin: 0, yMax: empty ? 0.8 : undefined });
    lineChart(cvA, [ser("train", "#fff"), ser("test", SERIES[2])], { xLabel: X.kEpoch, yLabel: "acc", xMax, yMin: 0.5, yMax: 1, zero: false, yFmt: (v) => Math.round(v * 100) + "%" });
  };
  const drawFwd = (f) => {
    const net = st.net, L = net.sizes.length, rows = Math.max(...net.sizes), S = st.sel;
    let h = '<table class="tbl nn-fwd"><thead><tr>' + net.sizes.map((_, l) => `<th>${l === 0 ? X.inp : l === L - 1 ? X.out : "h" + l + " · " + actName(net.acts[l - 1])}</th>`).join("") + "</tr></thead><tbody>";
    for (let k = 0; k < rows; k++) {
      h += "<tr>";
      for (let l = 0; l < L; l++) {
        if (k >= net.sizes[l]) { h += '<td class="e"></td>'; continue; }
        const a = f.a[l][k];
        h += `<td class="${l ? "n" : "x"}${S && S.l === l && S.k === k ? " sel" : ""}" data-l="${l}" data-k="${k}" style="background:${rgba(a >= 0 ? NNC.gold : NNC.blue, 0.05 + 0.5 * Math.min(1, Math.abs(a)))}">${l === L - 1 ? nnPct(a) : nnA(a)}</td>`;
      }
      h += "</tr>";
    }
    fwdWrap.innerHTML = h + "</tbody></table>";
  };
  const formulaHtml = (f) => {
    const net = st.net, L = net.sizes.length, S = st.sel;
    if (!S.l) return X.selHint;
    const l = S.l - 1, pn = net.sizes[l];
    let h = `<span class="lab-mono">${nnName(S.l, S.k)}</span> &nbsp;z = `;
    for (let j = 0; j < pn; j++) {
      const w = net.W[l][S.k * pn + j];
      h += (j ? (w < 0 ? " − " : " + ") : w < 0 ? "−" : "") + num(Math.abs(w)) + "·" + nnName(l, j);
    }
    const act = S.l === L - 1 ? "sigmoid" : net.acts[l], b = net.b[l][S.k];
    return h + (b < 0 ? " − " : " + ") + num(Math.abs(b)) + ` &nbsp;=&nbsp; <b>${nnMinus(fmt(f.z[l][S.k], 2))}</b> &nbsp;&nbsp;${actName(act)} → <b>${nnA(f.a[S.l][S.k])}</b>`;
  };

  const statusText = () => {
    if (st.running) return X.stRunning(st.epoch, st.maxEp);
    if (st.done === "limit") return X.stLimit(st.epoch);
    if (st.done === "conv") return X.stConv(st.epoch);
    if (st.done === "nan") return X.stNaN;
    return st.epoch ? X.stPaused : X.stReady;
  };
  const paint = () => {
    clampSel();
    const net = st.net, L = net.sizes.length, S = st.sel, E = st.edge;
    const f = nnForward(net, st.probe[0], st.probe[1]), p = f.a[L - 1][0];
    if (!(st.running && nnParams(net) > 90 && frame++ % 2)) heat();   // very large networks refresh the map every second frame while training
    drawMap(); drawNet(f); drawCharts(); drawFwd(f);
    const m = measure(st.epoch);
    K.set(0, st.epoch); K.set(1, nnPct(m.train)); K.set(2, nnPct(m.test)); K.set(3, isFinite(m.loss) ? fmt(m.loss, 3) : "—"); K.set(4, nnParams(net));
    netHead.innerHTML = hover || netHeadDefault(f, p);
    fwdHead.textContent = `x ${fmt(st.probe[0], 2)} · y ${nnMinus(fmt(st.probe[1], 2))}`;
    formula.innerHTML = formulaHtml(f);
    if (E && S.l) {
      wLab.textContent = X.wLabel(nnName(E.l, E.j), nnName(E.l + 1, E.k)); bLab.textContent = X.bLabel(nnName(S.l, S.k));
      if (document.activeElement !== wBox) wIn.set(+net.W[E.l][E.k * net.sizes[E.l] + E.j].toFixed(3));
      if (document.activeElement !== bBox) bIn.set(+net.b[E.l][S.k].toFixed(3));
    }
    wBox.disabled = bBox.disabled = !(E && S.l);
    if (!(E && S.l)) { wLab.textContent = "w"; bLab.textContent = "b"; }
    bRun.textContent = st.running ? X.pause : st.epoch && !st.done ? X.resume : X.run;
    bW.classList.toggle("on", st.showW);
    bStep.disabled = st.running || st.done === "limit";
    status.textContent = statusText();
  };

  // ---- interaction ----
  cvN.addEventListener("click", (e) => { const h = pick(e); if (!h) return; h.e ? select(h.e.l + 1, h.e.k, h.e.j) : select(h.n.l, h.n.k); });
  cvN.addEventListener("pointermove", (e) => {
    const h = pick(e), f = nnForward(st.net, st.probe[0], st.probe[1]), p = f.a[st.net.sizes.length - 1][0];
    cvN.style.cursor = h ? "pointer" : "default";
    if (!h) hover = null;
    else if (h.e) hover = `<span class="lab-mono">${nnName(h.e.l, h.e.j)} → ${nnName(h.e.l + 1, h.e.k)}</span> &nbsp;w = ${num(st.net.W[h.e.l][h.e.k * st.net.sizes[h.e.l] + h.e.j])}`;
    else {
      const a = f.a[h.n.l][h.n.k];
      hover = `<span class="lab-mono">${nnName(h.n.l, h.n.k)}</span>${h.n.l ? ` &nbsp;z = ${num(f.z[h.n.l - 1][h.n.k])} &nbsp;→&nbsp; a = ${numA(a)}` : ` = ${numA(a)}`}`;
    }
    netHead.innerHTML = hover || netHeadDefault(f, p);
  });
  cvN.addEventListener("pointerleave", () => {
    hover = null;
    const f = nnForward(st.net, st.probe[0], st.probe[1]);
    netHead.innerHTML = netHeadDefault(f, f.a[st.net.sizes.length - 1][0]);
  });
  cvM.addEventListener("click", (e) => {
    const r = cvM.getBoundingClientRect(), { ox, oy, sz } = mgeom(), px = e.clientX - r.left - ox, py = e.clientY - r.top - oy;
    if (px < 0 || px > sz || py < 0 || py > sz) return;
    st.probe = [+(-NNR + px / sz * 2 * NNR).toFixed(2), +(NNR - py / sz * 2 * NNR).toFixed(2)];
    paint();
  });
  cvM.addEventListener("pointermove", (e) => {
    const r = cvM.getBoundingClientRect(), { ox, oy, sz } = mgeom(), px = e.clientX - r.left - ox, py = e.clientY - r.top - oy;
    if (px < 0 || px > sz || py < 0 || py > sz) { mapHead.innerHTML = LEGEND; return; }
    const a = -NNR + px / sz * 2 * NNR, b = NNR - py / sz * 2 * NNR;
    mapHead.innerHTML = `<span class="lab-mono">${fmt(a, 2)} · ${nnMinus(fmt(b, 2))}</span> → ${X.atProb(Math.round(nnForward(st.net, a, b).a[st.net.sizes.length - 1][0] * 100))}`;
  });
  cvM.addEventListener("pointerleave", () => { mapHead.innerHTML = LEGEND; });
  mapHead.innerHTML = LEGEND;
  const onResize = () => paint();
  window.addEventListener("resize", onResize);

  load(); init(); clampSel(); layerRows(); paint();
  return () => { stop(); window.removeEventListener("resize", onResize); };
}

// thumbnail for the lab list: the decision map of a trained 2-3-1 network with the network itself on top
export function netPreview(c, w, h) {
  const d = makeDataset("moons", 30, 0.12, 3), idx = splitIndices(d.n, 0.25, 103), net = nnCreate([3], ["tanh"], 5);
  for (let e = 0; e < 500; e++) nnEpoch(net, d.x, d.y, idx.train, { lr: 0.5 });
  const n = 44, g = nnMap(net, -NNR, -NNR, NNR, NNR, n, new Float32Array(n * n));
  c.fillStyle = "#0C0C0E"; c.fillRect(0, 0, w, h);
  c.globalAlpha = 0.6; heatImage(c, g, n, n, 0, 0, w, h, RAMP_DIVERGE); c.globalAlpha = 1;
  strokeIso(c, g, n, n, 0.5, 0, 0, w, h, "rgba(255,255,255,.85)", 1.1);
  const pos = [[36, 40], [36, 84]].map(([x, y]) => ({ x, ys: [y] })).concat([{ x: 96, ys: [26, 62, 98] }, { x: 158, ys: [62] }]);
  c.lineCap = "round";
  for (let l = 0; l < net.W.length; l++) for (let k = 0; k < net.sizes[l + 1]; k++) for (let j = 0; j < net.sizes[l]; j++) {
    const wgt = net.W[l][k * net.sizes[l] + j];
    c.strokeStyle = rgba(wgt > 0 ? NNC.gold : NNC.blue, 0.25 + 0.6 * Math.min(1, Math.abs(wgt)));
    c.lineWidth = 0.8 + 2 * Math.min(1, Math.abs(wgt));
    c.beginPath(); c.moveTo(pos[l].x, pos[l].ys[j]); c.lineTo(pos[l + 1].x, pos[l + 1].ys[k]); c.stroke();
  }
  for (let l = 0; l < pos.length; l++) for (let k = 0; k < pos[l].ys.length; k++) {
    c.beginPath(); c.arc(pos[l].x, pos[l].ys[k], 8, 0, 7); c.fillStyle = "#141416"; c.fill(); c.lineWidth = 1.2; c.strokeStyle = "#8A8A93"; c.stroke();
  }
}
