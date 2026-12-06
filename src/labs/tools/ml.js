// ML Playground: six classical algorithms on two-dimensional data — decision map, learning curves, boundary comparison.
import { accuracyOf, makeDataset, splitIndices } from "../engine/math.js?v=31";
import { FEATS, defaultParams, fit, kmeansCluster, kmeansMap, kmeansStep, logitDataLoss, logitEpoch, predict, probaAt, svmDataLoss, svmEpoch, treeImpurity } from "../engine/ml.js?v=31";
import { ctx2d, RAMP_DIVERGE, CLASS_A, CLASS_B, SERIES, heatImage, isoLines, strokeIso, lineChart } from "../draw.js?v=31";
import { mk, fmt, ctlSlider, ctlSelect, ctlSeg, ctlNumber, btn, kpis, panel, toolShell } from "../ui.js?v=31";
import { T } from "../../i18n/index.js?v=31";

const MLN = 160, MLR = 3;                         // heat-map resolution and half-width of the plotted square
const MLDS = ["blobs", "moons", "circles", "xor", "spiral"], MLALGOS = ["logit", "knn", "tree", "svm", "kmeans", "nb"];
const MLSPEED = { logit: [1, 5, 25, 100], svm: [1, 5, 25, 100], tree: [2, 6, 12, 30] };   // epochs per frame / levels per second
const MLLOG = (lo, hi) => ({ toT: (v) => Math.log10(v / lo) / Math.log10(hi / lo), toV: (t) => lo * (hi / lo) ** t });
const mlLR = MLLOG(0.005, 0.5), mlL2 = MLLOG(0.0005, 1), mlC = MLLOG(0.01, 100), mlSM = MLLOG(1e-9, 1);
const mlPow = (v) => { const k = Math.round(-Math.log10(v)); return k <= 0 ? "1" : "10⁻" + String(k).split("").map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]).join(""); };
const mlTrain = (id) => id === "logit" || id === "svm";                        // trained epoch by epoch
const mlIter = (id) => mlTrain(id) || id === "kmeans";                          // has Run / Pause / Step
const mlPct = (v) => (v * 100).toFixed(1) + "%";

// k-means has no classes: its regions are neutral grey shades spread evenly over the clusters
const mlImg = typeof document !== "undefined" ? document.createElement("canvas") : null;
function mlClusterImage(c, grid, cols, rows, x, y, w, h, k) {
  if (mlImg.width !== cols || mlImg.height !== rows) { mlImg.width = cols; mlImg.height = rows; }
  const o = mlImg.getContext("2d"), im = o.createImageData(cols, rows), step = k > 1 ? 60 / (k - 1) : 0;
  for (let i = 0; i < cols * rows; i++) {
    const g = 22 + step * grid[i];
    im.data[i * 4] = g; im.data[i * 4 + 1] = g; im.data[i * 4 + 2] = g + 4; im.data[i * 4 + 3] = 255;
  }
  o.putImageData(im, 0, 0);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  c.drawImage(mlImg, x, y, w, h);
}

export function mlLab(root) {
  const X = T.labs.ml;
  const { aside, stage } = toolShell(root);
  const PP = Object.fromEntries(MLALGOS.map((a) => [a, defaultParams(a)]));    // parameters are remembered per algorithm
  const st = { ds: "moons", noise: 0.12, per: 60, test: 0.3, seed: 3, algo: "logit", added: [], speed: 1, maxEp: 300,
    running: false, model: null, epoch: 0, grow: 0, done: "", hist: [], pins: [], acc: 0 };
  let D, split, Xa, Ya, isTest, raf = 0, last = 0, sweep = null, speedCtl = null, K = null;
  const G = new Float32Array(MLN * MLN);
  const params = () => PP[st.algo];

  // ---- data ----
  const pack = () => {                            // generated points + the ones added by clicking on the map
    Xa = new Float64Array(D.n * 2 + st.added.length * 2); Ya = new Uint8Array(D.n + st.added.length); isTest = new Uint8Array(Ya.length);
    Xa.set(D.x); Ya.set(D.y); split.test.forEach((i) => { isTest[i] = 1; });
    st.added.forEach((q, i) => { Xa[(D.n + i) * 2] = q[0]; Xa[(D.n + i) * 2 + 1] = q[1]; Ya[D.n + i] = q[2]; });
  };
  const load = () => { D = makeDataset(st.ds, st.per, st.noise, st.seed); split = splitIndices(D.n, st.test, st.seed + 100); st.added = []; pack(); };
  const trainIdx = () => split.train.concat(st.added.map((_, i) => D.n + i));

  // ---- model ----
  const build = (epochs, depth) => {
    const p = { ...params(), epochs };
    if (depth !== undefined) p.depth = depth;
    st.model = fit(st.algo, Xa, Ya, trainIdx(), p);
  };
  const lossOf = (m) => {
    const tr = trainIdx();
    if (st.algo === "logit") return logitDataLoss(m, Xa, Ya, tr);
    if (st.algo === "svm") return svmDataLoss(m, Xa, Ya, tr);
    if (st.algo === "kmeans") return m.inertia;
    if (st.algo === "tree") return treeImpurity(m, Xa, Ya, tr);
    return NaN;
  };
  const brier = () => { let s = 0; const pr = predict(st.algo, st.model, Xa); split.test.forEach((i) => { s += (pr[i] - Ya[i]) ** 2; }); return s / split.test.length; };
  // mean negative log-likelihood of the held-out points (lower is better, like every other loss here)
  const nll = () => { let s = 0; const pr = predict(st.algo, st.model, Xa); split.test.forEach((i) => { s -= Math.log(Math.max(Ya[i] ? pr[i] : 1 - pr[i], 1e-12)); }); return s / split.test.length; };
  const record = (x) => {
    const pr = predict(st.algo, st.model, Xa), tr = trainIdx(), row = { x, train: accuracyOf(pr, Ya, tr), test: accuracyOf(pr, Ya, split.test), loss: lossOf(st.model) };
    st.hist.push(row);
    return row;
  };
  // one training step — an epoch, a Lloyd iteration or one more tree level; false when there is nothing left to do
  const step = () => {
    const m = st.model, p = params(), tr = trainIdx();
    if (st.algo === "tree") { if (st.grow >= p.depth) return false; st.grow++; st.epoch = st.grow; build(0, st.grow); record(st.grow); return true; }
    if (st.algo === "kmeans") {
      const s = kmeansStep(Xa, Ya.length, m.centers), moved = !m.assign || s.assign.some((c, i) => c !== m.assign[i]);
      m.centers = s.centers; m.assign = s.assign; m.inertia = s.inertia; m.map = kmeansMap(m, tr);
      st.epoch++; record(st.epoch);
      if (!moved) st.done = "conv";
      return moved;
    }
    if (st.algo === "logit") logitEpoch(m.w, m.rows, Ya, tr, p, m.st); else svmEpoch(m.w, m.rows, Ya, tr, p, st.epoch + 1);
    st.epoch++;
    const row = record(st.epoch), prev = st.hist[st.hist.length - 21];
    if (st.epoch >= 40 && st.epoch % 20 === 0 && Math.abs(prev.loss - row.loss) < 1e-3 * (1 + Math.abs(row.loss))) { st.done = "conv"; return false; }
    return st.epoch < st.maxEp ? true : (st.done = "limit", false);
  };
  const stop = () => { st.running = false; cancelAnimationFrame(raf); };
  const loop = (t) => {
    if (!st.running) return;
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
    let alive = true;
    if (st.algo === "tree") { st.acc += dt * st.speed; for (let i = 0; i < st.acc && alive; i++) { st.acc -= 1; alive = step(); } }
    else if (st.algo === "kmeans") { st.acc += dt; if (st.acc >= 0.15) { st.acc = 0; alive = step(); } }   // one Lloyd step per 150 ms
    else for (let i = 0; i < st.speed && alive; i++) alive = step();
    if (!alive) stop();
    paint();
    if (st.running) raf = requestAnimationFrame(loop);
  };
  function toggleRun() {
    if (st.running) { stop(); paint(); return; }
    const fresh = st.done !== "";
    st.done = ""; st.acc = 0; last = 0;
    if (st.algo === "tree") { st.grow = 1; st.epoch = 1; build(0, 1); st.hist = []; record(1); }
    else if (fresh || st.epoch === 0) { build(0); st.epoch = 0; st.hist = []; }
    st.running = true;
    raf = requestAnimationFrame(loop);
    paint();
  }
  function stepOnce() {
    if (st.running || !mlIter(st.algo)) return;
    if (st.done) { build(0); st.epoch = 0; st.hist = []; st.done = ""; }
    if (!step() && !st.done) st.done = "conv";
    paint();
  }
  // instant re-fit after the data, the clicked points or a parameter changed
  const apply = () => {
    stop(); sweep = null; st.done = ""; st.hist = [];
    if (mlTrain(st.algo)) {
      const e = st.epoch;
      build(0);
      for (let i = 0; i < e; i++) if (!step()) break;
      if (st.epoch >= st.maxEp) st.done = "limit";
    } else if (st.algo === "kmeans") {
      build(0);
      let alive = true;
      for (let i = 0; i < 60 && alive; i++) alive = step();
    } else if (st.algo === "tree") {
      st.grow = params().depth; st.epoch = st.grow; build(0, st.grow); record(st.grow);
    } else { build(); st.epoch = 0; record(0); }
    paint();
  };
  const setAlgo = (id) => {
    st.algo = id; st.epoch = 0; st.grow = 0; st.done = ""; st.hist = []; sweep = null; stop();
    showAlgo();
    if (mlTrain(id)) { build(0); paint(); } else apply();
  };
  const resample = () => { st.seed++; load(); apply(); };
  const undo = () => { if (st.added.length) { st.added.pop(); pack(); apply(); } };

  // ---- stage ----
  const pM = panel(X.map, "", "fill"), pA = panel(X.accTitle, "", "fill"), pL = panel(X.ce, "", "fill"), pC = panel(X.compare, "", "fill grow");
  pM.body.innerHTML = '<canvas class="cv-map" aria-label="Decision map"></canvas><p class="lab-hint"></p>';
  pM.body.querySelector(".lab-hint").textContent = X.mapHint;
  pA.body.innerHTML = '<canvas class="cv-half" aria-label="Accuracy chart"></canvas>';
  pL.body.innerHTML = '<canvas class="cv-half" aria-label="Loss chart"></canvas>';
  const hint = pM.el.querySelector(".panel-head > span");
  const LEGEND = `<span class="legend"><i class="dot" style="background:${CLASS_A}"></i>${X.clsA}<i class="dot" style="background:${CLASS_B}"></i>${X.clsB}<i class="x"></i>${X.test}</span>`;
  hint.innerHTML = LEGEND;
  pA.el.querySelector(".panel-head > span").innerHTML = `<span class="legend"><i class="dot" style="background:#fff"></i>${X.train}<i class="dot" style="background:${SERIES[2]}"></i>${X.test}</span>`;
  const cvM = pM.body.querySelector("canvas"), cvA = pA.body.firstChild, cvL = pL.body.firstChild;
  const tbl = mk("div", "tbl-wrap");
  pC.body.appendChild(tbl);
  const bUndo = btn(X.undo, "ghost sm", undo), bPin = btn(X.pin, "ghost sm", () => pin()), bClear = btn(X.clear, "ghost sm", () => { st.pins = []; paint(); });
  bUndo.hidden = true; bUndo.style.marginLeft = "10px";
  pM.el.querySelector(".panel-head").appendChild(bUndo);
  const pair = mk("span", "btn-pair");
  pair.append(bPin, bClear);
  pC.el.querySelector(".panel-head").appendChild(pair);
  tbl.addEventListener("click", (e) => { const b = e.target.closest(".pin-t"); if (b) { const p = st.pins[+b.dataset.i]; p.on = !p.on; paint(); } });
  const status = mk("p", "lab-status"), col = mk("div", "lab-col"), row = mk("div", "lab-row ml");
  col.append(pA.el, pL.el, pC.el); row.append(pM.el, col);
  stage.append(row);
  const KPI_LABELS = { logit: () => [X.kEpoch, X.train, X.test, X.ce], svm: () => [X.kEpoch, X.train, X.test, X.hinge], kmeans: () => [X.kIter, X.train, X.test, X.inertia],
    tree: () => [X.kDepth, X.train, X.test, X.gini], knn: () => [X.kK, X.train, X.test, X.brier], nb: () => [X.train, X.test, X.loglik] };
  const setKpis = () => {
    const k = kpis(KPI_LABELS[st.algo]());
    if (K) K.el.remove();
    stage.prepend(k.el);
    K = k;
  };

  // ---- controls ----
  const cDs = ctlSelect(X.dataset, MLDS.map((id, i) => [id, X.ds[i]]), st.ds, (v) => { st.ds = v; load(); apply(); });
  cDs.el.querySelector(".lc-head").appendChild(btn(X.resample, "ghost sm", resample));
  const cNoise = ctlSlider(X.noise, 0, 0.5, 0.01, st.noise, (v) => { st.noise = v; load(); apply(); }, (v) => v.toFixed(2));
  const cPer = ctlSlider(X.points, 20, 150, 5, st.per, (v) => { st.per = v; load(); apply(); }, (v) => v + "");
  const cTest = ctlSeg([[0.2, "20%"], [0.3, "30%"], [0.4, "40%"]], st.test, (v) => { st.test = +v; load(); apply(); }, X.testShare);
  const cAlgo = ctlSelect(X.algo, MLALGOS.map((id, i) => [id, X.algos[i]]), st.algo, setAlgo);
  const featSeg = (algo) => ctlSeg([[FEATS[0], X.fLin], [FEATS[1], X.fP2], [FEATS[2], X.fP3]], PP[algo].feats, (f) => { PP[algo].feats = f; apply(); }, X.feats);
  const cLr = ctlSlider(X.lr, 0, 1, 0.002, mlLR.toT(PP.logit.lr), (t) => { PP.logit.lr = mlLR.toV(t); }, (t) => fmt(mlLR.toV(t), 2));
  const cL2 = ctlSlider(X.l2, 0, 1, 0.002, mlL2.toT(PP.logit.l2), (t) => { PP.logit.l2 = mlL2.toV(t); }, (t) => fmt(mlL2.toV(t), 2));
  const cFeats = featSeg("logit"), cFeats2 = featSeg("svm");
  const cK = ctlSlider(X.k, 1, 25, 2, PP.knn.k, (v) => { PP.knn.k = v; apply(); }, (v) => v + "");
  const cW = ctlSeg([["uniform", X.wUni], ["dist", X.wDist]], PP.knn.weight, (v) => { PP.knn.weight = v; apply(); }, X.weight);
  const cDepth = ctlSlider(X.depth, 1, 12, 1, PP.tree.depth, (v) => { PP.tree.depth = v; apply(); }, (v) => v + "");
  const cLeaf = ctlSlider(X.minLeaf, 1, 10, 1, PP.tree.minLeaf, (v) => { PP.tree.minLeaf = v; apply(); }, (v) => v + "");
  const cC = ctlSlider(X.c, 0, 1, 0.002, mlC.toT(PP.svm.c), (t) => { PP.svm.c = mlC.toV(t); }, (t) => fmt(mlC.toV(t), 2));
  const cKc = ctlSlider(X.kClusters, 2, 6, 1, PP.kmeans.k, (v) => { PP.kmeans.k = v; apply(); }, (v) => v + "");
  const cSm = ctlSlider(X.smooth, 0, 1, 0.01, mlSM.toT(PP.nb.smooth), (t) => { PP.nb.smooth = mlSM.toV(t); apply(); }, (t) => mlPow(mlSM.toV(t)));
  const cMax = ctlNumber(X.epochs, st.maxEp, 10, 5000, 10, (v) => { st.maxEp = v; });
  const cSpeed = mk("div", "lc", `<span class="lc-head"><span></span></span>`), speedLabel = cSpeed.firstElementChild.firstElementChild, speedHost = mk("div");
  cSpeed.appendChild(speedHost);
  const setSpeed = (opts, label) => {
    speedLabel.textContent = label;
    st.speed = opts[0];
    if (speedCtl) speedCtl.seg.remove();
    speedCtl = ctlSeg(opts.map((o) => [o, o + ""]), opts[0], (v) => { st.speed = +v; });
    speedHost.appendChild(speedCtl.seg);
  };
  const bRun = btn(X.run, "pri", toggleRun), bStep = btn(X.stepBtn, "", stepOnce);
  const bReset = btn(X.restart, "", () => {
    if (st.algo === "kmeans") { PP.kmeans.seed = PP.kmeans.seed % 9 + 1; apply(); return; }
    stop(); build(0); st.epoch = 0; st.hist = []; st.done = ""; paint();
  });
  const btns = mk("div", "lab-btns"), colDS = mk("div", "lab-cols2"), colSp = mk("div", "lab-cols2"), sep1 = mk("div", "lab-sep"), sep2 = mk("div", "lab-sep");
  btns.append(bRun, bStep, bReset);
  colDS.append(cNoise.el, cPer.el); colSp.append(cSpeed, cMax.el);
  const blocks = { logit: [cLr.el, cL2.el, cFeats.el], knn: [cK.el, cW.el], tree: [cDepth.el, cLeaf.el], svm: [cC.el, cFeats2.el], kmeans: [cKc.el], nb: [cSm.el] };
  aside.append(cDs.el, colDS, cTest.el, sep1, cAlgo.el, ...Object.values(blocks).flat(), sep2, colSp, btns, status);
  const showAlgo = () => {
    const A = st.algo, iter = mlIter(A) || A === "tree";
    Object.entries(blocks).forEach(([id, els]) => els.forEach((e) => { e.hidden = id !== A; }));
    cLr.set(mlLR.toT(PP.logit.lr)); cL2.set(mlL2.toT(PP.logit.l2)); cFeats.set(PP.logit.feats); cFeats2.set(PP.svm.feats);
    cK.set(PP.knn.k); cW.set(PP.knn.weight); cDepth.set(PP.tree.depth); cLeaf.set(PP.tree.minLeaf); cC.set(mlC.toT(PP.svm.c)); cKc.set(PP.kmeans.k); cSm.set(mlSM.toT(PP.nb.smooth));
    if (mlTrain(A)) setSpeed(MLSPEED[A], X.speedEp); else if (A === "tree") setSpeed(MLSPEED.tree, X.speedTree);
    cMax.el.hidden = !mlTrain(A);
    cSpeed.hidden = !iter || A === "kmeans";
    colSp.hidden = cSpeed.hidden && cMax.el.hidden;
    btns.hidden = !iter;
    setKpis();
  };

  // ---- comparison ----
  const pin = () => {
    const pr = predict(st.algo, st.model, Xa), p = params(), f = { lin: X.fLin, poly2: X.fP2, poly3: X.fP3 };
    heat();
    st.pins.push({
      name: X.algoS[MLALGOS.indexOf(st.algo)] + (st.algo === "knn" || st.algo === "kmeans" ? " · k " + p.k : st.algo === "tree" ? " · " + X.kDepth.toLowerCase() + " " + p.depth : ""),
      title: { logit: `lr ${fmt(p.lr, 2)} · L2 ${fmt(p.l2, 2)} · ${f[p.feats]}`, svm: `C ${fmt(p.c, 2)} · ${f[p.feats]}`, knn: p.weight === "dist" ? X.wDist : X.wUni,
        tree: `${X.minLeaf} ${p.minLeaf}`, kmeans: `seed ${p.seed || 1}`, nb: `σ² × ${mlPow(p.smooth)}` }[st.algo],
      color: SERIES[st.pins.length % SERIES.length], grid: G.slice(), km: st.algo === "kmeans", k: p.k || 0,
      train: accuracyOf(pr, Ya, trainIdx()), test: accuracyOf(pr, Ya, split.test), on: true
    });
    if (st.pins.length > 3) st.pins.shift();
    paint();
  };

  // ---- drawing ----
  const heat = () => {
    const m = st.model, km = st.algo === "kmeans";
    for (let r = 0; r < MLN; r++) for (let q = 0; q < MLN; q++) {
      const a = -MLR + 2 * MLR * q / (MLN - 1), b = MLR - 2 * MLR * r / (MLN - 1);
      G[r * MLN + q] = km ? kmeansCluster(m, a, b) : probaAt(st.algo, m, a, b);
    }
  };
  const MAPPAD = 34;
  const geom = () => { const W = cvM.clientWidth, H = cvM.clientHeight, sz = Math.min(W, H) - MAPPAD * 2; return { ox: (W - sz) / 2, oy: (H - sz) / 2, sz }; };
  const drawMap = () => {
    const c = ctx2d(cvM), { ox, oy, sz } = geom(), km = st.algo === "kmeans";
    const PX = (a) => ox + (a + MLR) / (2 * MLR) * sz, PY = (b) => oy + (MLR - b) / (2 * MLR) * sz;
    c.save(); c.beginPath(); c.rect(ox, oy, sz, sz); c.clip();
    if (km) mlClusterImage(c, G, MLN, MLN, ox, oy, sz, sz, st.model.centers.length); else heatImage(c, G, MLN, MLN, ox, oy, sz, sz, RAMP_DIVERGE);
    if (km) {                                                 // thin lines between the clusters
      c.strokeStyle = "rgba(255,255,255,.3)"; c.lineWidth = 1; c.beginPath();
      for (let lv = 0.5; lv < st.model.centers.length - 1; lv++) isoLines(G, MLN, MLN, lv).forEach(([x0, y0, x1, y1]) => { c.moveTo(ox + x0 / (MLN - 1) * sz, oy + y0 / (MLN - 1) * sz); c.lineTo(ox + x1 / (MLN - 1) * sz, oy + y1 / (MLN - 1) * sz); });
      c.stroke();
    } else {
      [0.25, 0.75].forEach((lv) => strokeIso(c, G, MLN, MLN, lv, ox, oy, sz, sz, "rgba(255,255,255,.1)"));
      strokeIso(c, G, MLN, MLN, 0.5, ox, oy, sz, sz, "rgba(255,255,255,.92)", 1.5);
    }
    st.pins.forEach((p) => { if (p.on) (p.km ? Array.from({ length: p.k - 1 }, (_, i) => i + 0.5) : [0.5]).forEach((lv) => strokeIso(c, p.grid, MLN, MLN, lv, ox, oy, sz, sz, p.color, 1.4)); });
    for (let i = 0; i < Ya.length; i++) {
      const px = PX(Xa[i * 2]), py = PY(Xa[i * 2 + 1]), col = Ya[i] ? CLASS_B : CLASS_A, added = i >= D.n;
      if (isTest[i]) {                                         // held-out points are crosses
        c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath();
        c.moveTo(px - 4, py - 4); c.lineTo(px + 4, py + 4); c.moveTo(px + 4, py - 4); c.lineTo(px - 4, py + 4); c.stroke();
      } else {
        c.fillStyle = col; c.strokeStyle = added ? "#fff" : "#0A0A0B"; c.lineWidth = added ? 2 : 1.2;
        c.beginPath(); c.arc(px, py, added ? 5 : 4, 0, 7); c.fill(); c.stroke();
      }
    }
    if (km) st.model.centers.forEach(([a, b]) => {              // cluster centres are diamonds
      const px = PX(a), py = PY(b);
      c.fillStyle = "#fff"; c.strokeStyle = "#0A0A0B"; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(px, py - 7); c.lineTo(px + 7, py); c.lineTo(px, py + 7); c.lineTo(px - 7, py); c.closePath(); c.fill(); c.stroke();
    });
    c.restore();
    c.strokeStyle = "#2E2E32"; c.lineWidth = 1; c.strokeRect(ox + 0.5, oy + 0.5, sz - 1, sz - 1);
    c.font = '11px "Geist Mono", ui-monospace, monospace'; c.fillStyle = "#71717A"; c.textBaseline = "middle";
    for (const v of [-2, 0, 2]) {
      c.textAlign = "center"; c.fillText(v + "", PX(v), oy + sz + 14);
      c.textAlign = "right"; c.fillText(v + "", ox - 8, PY(v));
    }
  };
  // the instant algorithms get a sweep over their main parameter instead of a training curve
  const sweepAll = (over, xs) => {
    const keepP = PP[st.algo], keepM = st.model, out = [];
    xs.forEach((x) => {
      PP[st.algo] = { ...keepP, ...over(x) };
      build();
      const pr = predict(st.algo, st.model, Xa);
      out.push({ x, train: accuracyOf(pr, Ya, trainIdx()), test: accuracyOf(pr, Ya, split.test), loss: st.algo === "knn" ? brier() : st.algo === "nb" ? nll() : lossOf(st.model) });
    });
    PP[st.algo] = keepP; st.model = keepM;
    return out;
  };
  const SWEEP = {
    knn: () => sweepAll((x) => ({ k: x }), Array.from({ length: 13 }, (_, i) => i * 2 + 1)),
    tree: () => sweepAll((x) => ({ depth: x }), Array.from({ length: 12 }, (_, i) => i + 1)),
    nb: () => sweepAll((x) => ({ smooth: 10 ** x }), Array.from({ length: 10 }, (_, i) => i - 9))
  };
  const LOSS_TITLE = () => ({ logit: X.ce, svm: X.hinge, kmeans: X.inertia, tree: X.gini, knn: X.brier, nb: X.loglik })[st.algo];
  const LOSS_SHORT = () => ({ logit: X.ceS, svm: X.hingeS, kmeans: X.inertiaS, tree: X.giniS, knn: X.brierS, nb: X.loglikS })[st.algo];
  const curves = () => {
    const A = st.algo, xl = { logit: X.kEpoch, svm: X.kEpoch, kmeans: X.kIter, knn: X.kK, tree: X.kDepth, nb: X.kSmooth }[A];
    if (!SWEEP[A]) return { rows: st.hist, marker: NaN, xl, xmax: 0 };
    if (!sweep) sweep = SWEEP[A]();
    return { rows: sweep, marker: A === "knn" ? PP.knn.k : A === "tree" ? st.grow : Math.log10(PP.nb.smooth), xl, xmax: A === "knn" ? 25 : A === "tree" ? 12 : 0 };
  };
  const drawCharts = () => {
    const { rows, marker, xl, xmax } = curves(), xFmt = st.algo === "nb" ? (v) => mlPow(10 ** v) : undefined;
    const ser = (key, color, width) => ({ pts: rows.map((r) => [r.x, r[key]]), color, width });
    lineChart(cvA, [ser("train", "#fff", 1.6), ser("test", SERIES[2], 1.6), { pts: [[marker, 0.5], [marker, 1]], color: "#71717A", dash: [3, 4] }],
      { yMin: 0.5, yMax: 1, zero: false, xLabel: xl, yLabel: "acc", xMax: xmax, xFmt, yFmt: (v) => Math.round(v * 100) + "%" });
    pL.el.querySelector("h4").textContent = LOSS_TITLE();
    lineChart(cvL, [ser("loss", CLASS_A, 1.7)], { xLabel: xl, yLabel: LOSS_SHORT(), xMax: xmax, xFmt });
  };
  const statusText = () => {
    const A = st.algo;
    if (st.running) return A === "tree" ? X.stGrowing(st.grow) : mlTrain(A) ? X.stRunning(st.epoch, st.maxEp) : X.stRunningK(st.epoch);
    if (A === "tree") return X.stTree(st.grow, st.model.nodes.filter((n) => n.f < 0).length, st.grow < PP.tree.depth);
    if (A === "kmeans") return st.done === "conv" ? X.stKDone(st.epoch) : st.epoch ? X.stK(st.epoch) : X.stKReady;
    if (mlTrain(A)) return st.done === "limit" ? X.stLimit(st.epoch) : st.done === "conv" ? X.stConv(st.epoch) : st.epoch ? X.stPaused : X.stReady;
    return X.stInstant;
  };
  const paint = () => {
    if (!st.model) return;
    heat(); drawMap(); drawCharts();
    const A = st.algo, pr = predict(A, st.model, Xa), a = mlPct(accuracyOf(pr, Ya, trainIdx())), b = mlPct(accuracyOf(pr, Ya, split.test));
    if (A === "logit" || A === "svm") { K.set(0, st.epoch); K.set(1, a); K.set(2, b); K.set(3, fmt(lossOf(st.model), 3)); }
    else if (A === "kmeans") { K.set(0, st.epoch); K.set(1, a); K.set(2, b); K.set(3, fmt(st.model.inertia, 3)); }
    else if (A === "tree") { K.set(0, st.grow); K.set(1, a); K.set(2, b); K.set(3, fmt(lossOf(st.model), 3)); }
    else if (A === "knn") { K.set(0, PP.knn.k); K.set(1, a); K.set(2, b); K.set(3, fmt(brier(), 3)); }
    else { K.set(0, a); K.set(1, b); K.set(2, fmt(nll(), 3)); }
    bUndo.hidden = !st.added.length;
    bStep.disabled = st.running;
    bPin.disabled = !(mlIter(A) ? st.epoch : A === "tree" ? st.grow : true);
    bRun.textContent = st.running ? X.pause : A === "tree" ? X.grow : mlTrain(A) && st.epoch && !st.done ? X.resume : A === "kmeans" ? X.runK : X.run;
    status.textContent = statusText();
    bClear.disabled = !st.pins.length;
    tbl.innerHTML = st.pins.length ? `<table class="tbl pins"><thead><tr><th>${X.tModel}</th><th>${X.train}</th><th>${X.test}</th></tr></thead><tbody>` +
      st.pins.map((p, i) => `<tr class="pin${p.on ? "" : " off"}"><td><button type="button" class="pin-t" data-i="${i}" title="${p.title}"><i class="dot" style="background:${p.color}"></i>${p.name}</button></td><td class="n">${mlPct(p.train)}</td><td class="n">${mlPct(p.test)}</td></tr>`).join("") +
      "</tbody></table>" : `<p class="lab-empty">${X.noPins}</p>`;
  };

  // ---- interaction ----
  cvM.addEventListener("click", (e) => {
    const r = cvM.getBoundingClientRect(), { ox, oy, sz } = geom(), px = e.clientX - r.left - ox, py = e.clientY - r.top - oy;
    if (px < 0 || px > sz || py < 0 || py > sz) return;
    st.added.push([-MLR + px / sz * 2 * MLR, MLR - py / sz * 2 * MLR, e.shiftKey ? 0 : 1]);
    pack(); apply();
  });
  cvM.addEventListener("pointermove", (e) => {
    const r = cvM.getBoundingClientRect(), { ox, oy, sz } = geom(), px = e.clientX - r.left - ox, py = e.clientY - r.top - oy;
    if (px < 0 || px > sz || py < 0 || py > sz || !st.model) { hint.innerHTML = LEGEND; return; }
    const a = -MLR + px / sz * 2 * MLR, b = MLR - py / sz * 2 * MLR;
    hint.innerHTML = `<span class="lab-mono">${fmt(a, 2)} · ${fmt(b, 2)}</span> → ${st.algo === "kmeans" ? X.atCluster(kmeansCluster(st.model, a, b) + 1) : X.atProb(Math.round(probaAt(st.algo, st.model, a, b) * 100))}`;
  });
  cvM.addEventListener("pointerleave", () => { hint.innerHTML = LEGEND; });
  const onResize = () => paint();
  window.addEventListener("resize", onResize);

  load(); showAlgo(); build(0); paint();
  return () => { stop(); window.removeEventListener("resize", onResize); };
}

// thumbnail for the lab list: the two moons behind a k-nearest-neighbour boundary
export function mlPreview(c, w, h) {
  const d = makeDataset("moons", 40, 0.12, 3), idx = splitIndices(d.n, 0.3, 103), m = fit("knn", d.x, d.y, idx.train, { k: 5, weight: "uniform" }), n = 64, g = new Float32Array(n * n), R = 2.8;
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) g[r * n + q] = probaAt("knn", m, -R + 2 * R * q / (n - 1), R - 2 * R * r / (n - 1));
  c.fillStyle = "#0C0C0E"; c.fillRect(0, 0, w, h);
  heatImage(c, g, n, n, 0, 0, w, h, RAMP_DIVERGE);
  strokeIso(c, g, n, n, 0.5, 0, 0, w, h, "rgba(255,255,255,.85)", 1.2);
  for (let i = 0; i < d.n; i++) {
    c.fillStyle = d.y[i] ? CLASS_B : CLASS_A;
    c.beginPath(); c.arc((d.x[i * 2] + R) / (2 * R) * w, (R - d.x[i * 2 + 1]) / (2 * R) * h, 2.4, 0, 7); c.fill();
  }
}
