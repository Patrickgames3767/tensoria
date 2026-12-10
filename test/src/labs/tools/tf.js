// Transformer Playground: a character-level transformer with one block of causal multi-head self-attention,
// trained live by full-batch Adam. The pass over the training windows is computed a slice at a time inside
// requestAnimationFrame, so the page keeps its frame rate while the model learns.
import { tfBuild, tfTick, tfPump, tfStep, tfProbs, tfAttend, tfGenerate, tfMinLen, tfMaxChars, tfMaxWindows } from "../engine/tf.js?v=32";
import { clamp } from "../engine/math.js?v=32";
import { ctx2d, RAMP_BRONZE, CLASS_A, lineChart } from "../draw.js?v=32";
import { mk, ctlSlider, ctlSeg, btn, kpis, panel, toolShell, fmt } from "../ui.js?v=32";
import { T } from "../../i18n/index.js?v=34";

const tfSpeeds = [1, 5, 25];            // Adam steps one frame may finish at each speed …
const tfBudget = [2, 5, 12];            // … within this many milliseconds of work per frame
const tfIdleBudget = 8;                 // the first measuring pass of a fresh model, per frame
const tfLrPos = (lr) => (Math.log10(lr) + 3) / 2;         // 0.001 … 0.1 → 0 … 1
const tfLrAt = (t) => 10 ** (-3 + 2 * t);
const tfSpace = "\u2423";               // a space among the character boxes
const tfShow = (ch) => (ch === " " ? tfSpace : ch);
const tfCtx = (s) => s.replace(/ /g, "\u00b7");            // a context in a caption: the·cat
const tfMono = '11px "Geist Mono", ui-monospace, monospace';
let tfHatch = null;                     // tile of the hatching that marks the masked half of the attention map
let tfPrevModel = null;                 // the small trained model behind the thumbnail

export function tfLab(root) {
  const X = T.labs.tf;
  const { aside, stage } = toolShell(root);
  const st = { ctx: 8, dim: 32, heads: 4, lr: 0.02, speed: 5, running: false, head: 0, hover: -1, cell: -1, log: true,
    len: 80, temp: 0.8, genStep: -1, error: "", why: "ready" };
  let m = null, txt = [], slot = null, okState = null, toks = [], onTok = null, headSeg = null, attGeo = null;
  let att = { wi: -1, step: -1, a: null }, raf = 0, timer = 0, seenStep = -1, seenHover = -2;

  // ---- stage ----
  const K = kpis([X.kStep, X.kLoss, X.kAcc, X.kPpl]);
  const pL = panel(X.lossTitle, "", "fill"), pA = panel(X.accTitle, "", "fill");
  pL.body.innerHTML = `<canvas class="tf-cv-chart" aria-label="${X.lossTitle}"></canvas>`;
  pA.body.innerHTML = `<canvas class="tf-cv-chart" aria-label="${X.accTitle}"></canvas>`;
  const cvL = pL.body.firstChild, cvA = pA.body.firstChild;
  const cScale = ctlSeg([[1, X.log], [0, X.lin]], 1, (v) => { st.log = !!+v; seenStep = -1; paint(); });
  cScale.seg.classList.add("mini");
  pL.el.querySelector(".panel-head span").replaceWith(cScale.seg);
  const row1 = mk("div", "lab-row even"); row1.append(pL.el, pA.el);

  const pP = panel(X.preds, "", "tf-preds"), pT = panel(X.attention);
  pP.body.innerHTML = `<div class="tf-legend"><span class="legend"><i class="dot" style="background:${CLASS_A}"></i>${X.predsOk}</span><span>${X.top5Hint}</span></div>
    <div class="tf-toks"></div>
    <div class="tf-cands"><div class="tf-cands-head"><span></span><span class="tf-key"><i class="tf-ch"></i>${X.inText}</span></div></div>`;
  const toksEl = pP.body.querySelector(".tf-toks"), cands = pP.body.querySelector(".tf-cands"), candsTitle = cands.querySelector("span");
  const bars = [];
  for (let k = 0; k < 5; k++) {
    const ch = mk("b", "tf-ch"), fill = mk("span", "tf-fill"), track = mk("span", "tf-track"), val = mk("span", "tf-val"), row = mk("div", "tf-bar");
    track.appendChild(fill); row.append(ch, track, val); cands.appendChild(row); bars.push({ row, ch, fill, val });
  }
  const attTools = mk("div", "tf-att-tools", `<span class="tf-dim">${X.head}</span><div class="tf-heads"></div>`);
  const attHost = attTools.querySelector(".tf-heads"), attRead = mk("span", "lab-mono tf-read");
  attTools.appendChild(attRead);
  pT.el.querySelector(".panel-head span").replaceWith(attTools);
  pT.body.innerHTML = `<canvas class="tf-cv-att" aria-label="${X.attention}"></canvas>`;
  const cvT = pT.body.firstChild;
  const row2 = mk("div", "lab-row wide"); row2.append(pP.el, pT.el);

  const pG = panel(X.generate, X.genNone);
  const inp = mk("input", "ctl-num tf-prompt"); inp.type = "text"; inp.spellcheck = false; inp.autocomplete = "off";
  const cPrompt = mk("label", "lc", `<span class="lc-head"><span>${X.prompt}</span></span>`);
  cPrompt.appendChild(inp);
  const cLen = ctlSlider(X.length, 20, 200, 10, st.len, (v) => { st.len = v; });
  const cTemp = ctlSlider(X.temperature, 0, 1.5, 0.05, st.temp, (v) => { st.temp = v; }, (v) => (v === 0 ? "0 (" + X.greedy + ")" : v.toFixed(2)));
  const bGen = btn(X.genBtn, "", generate), out = mk("div", "tf-out is-empty"), genCap = pG.el.querySelector(".panel-head span");
  const gen = mk("div", "tf-gen"); gen.append(cPrompt, cLen.el, cTemp.el, bGen);
  out.textContent = X.genEmpty;
  pG.body.append(gen, out);
  stage.append(K.el, row1, row2, pG.el);

  // ---- controls ----
  const area = mk("textarea", "tf-text"); area.rows = 7; area.spellcheck = false; area.value = X.defaultText;
  const cText = mk("label", "lc", `<span class="lc-head"><span>${X.text}</span><b></b></span>`);
  const winOut = cText.querySelector("b"), meta = mk("span", "tf-meta");
  cText.append(area, meta);
  const setArch = (key, v) => {
    const old = st[key];
    st[key] = v;
    const err = rebuild("arch");
    if (err) { st[key] = old; ctl[key].set(old); }                // the text fits no model: keep the current one
    metaText(); wake();
  };
  const ctl = {
    ctx: ctlSeg([[4, "4"], [8, "8"], [12, "12"]], st.ctx, (v) => setArch("ctx", +v), X.ctx),
    dim: ctlSeg([[16, "16"], [32, "32"], [64, "64"]], st.dim, (v) => setArch("dim", +v), X.dim),
    heads: ctlSeg([[1, "1"], [2, "2"], [4, "4"]], st.heads, (v) => setArch("heads", +v), X.heads)
  };
  const cSpeed = ctlSeg(tfSpeeds.map((s) => [s, "×" + s]), st.speed, (v) => { st.speed = +v; }, X.speed);
  const cLr = ctlSlider(X.lr, 0, 1, 0.0005, tfLrPos(st.lr), (t) => { st.lr = tfLrAt(t); }, (v) => fmt(v, 3));
  const colA = mk("div", "lab-cols2"), colB = mk("div", "lab-cols2");
  colA.append(ctl.ctx.el, ctl.dim.el); colB.append(ctl.heads.el, cSpeed.el);
  const bRun = btn(X.train, "pri", toggleRun), bStep = btn(X.stepBtn, "", stepOnce), bReset = btn(X.restart, "ghost", restart);
  const btns = mk("div", "lab-btns"), status = mk("p", "lab-status");
  btns.append(bRun, bStep, bReset);
  aside.append(cText, mk("div", "lab-sep"), colA, colB, cLr.el, btns, status);

  // ---- model ----
  // builds the model for the text in the editor; on failure the current model stays and the error code is returned
  const rebuild = (why) => {
    let fresh;
    try { fresh = tfBuild(tfNormalize(area.value), { ctx: st.ctx, dim: st.dim, heads: st.heads }); }
    catch (e) { return e.code || "TF_SHAPE"; }
    m = fresh; txt = Array.from(m.text);
    st.running = false; st.error = ""; st.why = why; st.head = 0; st.hover = st.cell = -1; st.genStep = -1;
    seenStep = -1; seenHover = -2; att.wi = -1; onTok = null;
    const C = m.ctx;
    slot = new Int32Array(m.n);                                   // the training position that predicts the character after i
    for (let i = 0; i < m.n; i++) {
      const s = Math.min(Math.max(0, i - C + 1), m.n - C - 1);   // its fullest context, clamped to the last window
      let lo = 0, hi = m.N - 1;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (m.win[mid] <= s) lo = mid; else hi = mid - 1; }
      slot[i] = i - m.win[lo] < C ? lo * C + i - m.win[lo] : -1;
    }
    okState = new Uint8Array(m.n);
    toksEl.textContent = "";
    const frag = document.createDocumentFragment();
    toks = txt.map((ch, i) => {
      const b = mk("span", "tf-tok" + (slot[i] < 0 || i + 1 >= m.n ? " none" : "") + (ch === " " ? " sp" : ""));
      b.textContent = tfShow(ch); b.dataset.i = i;
      if (ch === " ") { frag.appendChild(b); return b; }
      if (!frag.lastChild || !frag.lastChild.classList.contains("tf-word")) frag.appendChild(mk("span", "tf-word"));
      frag.lastChild.appendChild(b);
      return b;
    });
    toksEl.appendChild(frag);
    attHost.textContent = "";
    headSeg = ctlSeg(Array.from({ length: m.heads }, (_, h) => [h, String(h + 1)]), 0, (v) => { st.head = +v; paint(); });
    headSeg.seg.classList.add("mini");
    attHost.appendChild(headSeg.seg);
    inp.value = txt.slice(0, C).join("");
    out.textContent = X.genEmpty; out.className = "tf-out is-empty";
    genCap.textContent = X.genNone;
    return "";
  };
  const errText = (code) => (code === "TF_VOCAB" ? X.tooMany(new Set(txt).size, tfMaxChars) : code === "TF_SHAPE" ? "dim / heads" : X.tooShort);
  const metaText = () => {
    const s = Array.from(tfNormalize(area.value)), v = new Set(s).size, n = s.length;
    meta.textContent = X.meta(n, v, tfMaxChars);
    meta.classList.toggle("bad", v > tfMaxChars || n < tfMinLen);
    winOut.textContent = X.windows(Math.min(Math.max(0, n - st.ctx), tfMaxWindows));
  };
  const attWin = () => (st.hover >= 0 && slot[st.hover] >= 0 ? (slot[st.hover] / m.ctx) | 0 : 0);
  // the position whose candidates are shown: under the pointer, or the end of the text
  const candSlot = () => (st.hover >= 0 && slot[st.hover] >= 0 ? slot[st.hover] : (m.N - 1) * m.ctx + m.ctx - 1);

  // ---- drawing ----
  const tfNormalize = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  const series = (vals) => {
    const R = m.rec, n = R.step.length, stride = Math.max(1, Math.ceil(n / 600)), out = [];
    for (let i = 0; i < n; i += stride) out.push([R.step[i], vals[i]]);
    if ((n - 1) % stride) out.push([R.step[n - 1], vals[n - 1]]);
    return out;
  };
  const drawCharts = () => {
    lineChart(cvL, [{ pts: series(m.rec.loss), color: CLASS_A, dot: true }], { log: st.log, xLabel: X.axisStep, yLabel: X.axisLoss, yFmt: (v) => fmt(v, 3) });
    lineChart(cvA, [{ pts: series(m.rec.acc), color: "#FFFFFF", dot: true }], { yMin: 0, yMax: 1, zero: false, xLabel: X.axisStep, yLabel: X.axisAcc, yFmt: (v) => Math.round(v * 100) + "%" });
  };
  const updateTokens = () => {
    for (let i = 0; i + 1 < m.n; i++) {
      const k = slot[i], ok = k >= 0 && m.top1[k] === m.ids[i + 1] ? 1 : 0;
      if (ok !== okState[i]) { okState[i] = ok; toks[i].classList.toggle("ok", !!ok); }
    }
  };
  const markHover = () => {
    if (onTok) onTok.classList.remove("on");
    onTok = st.hover >= 0 ? toks[st.hover] : null;
    if (onTok) onTok.classList.add("on");
  };
  const drawCands = () => {
    const k = candSlot(), C = m.ctx, wi = (k / C) | 0, t = k % C, p = tfProbs(m, wi, t), nxt = txt[wi === m.N - 1 && t === C - 1 ? -1 : m.win[wi] + t + 1];
    const order = Array.from(p.keys()).sort((a, b) => p[b] - p[a]).slice(0, 5);
    candsTitle.textContent = X.after(tfCtx(txt.slice(m.win[wi], m.win[wi] + t + 1).join("")));
    bars.forEach((b, r) => {
      const u = order[r];
      b.row.hidden = u === undefined;
      if (u === undefined) return;
      b.ch.textContent = tfShow(m.chars[u]); b.fill.style.width = (p[u] * 100).toFixed(1) + "%"; b.val.textContent = p[u].toFixed(p[u] < 0.1 ? 3 : 2);
      b.row.classList.toggle("on", m.chars[u] === nxt);
    });
  };
  const drawAtt = () => {
    const C = m.ctx, wi = attWin(), s = m.win[wi], L = m.last, step = L ? L.step : -1, base = st.head * C * C;
    if (att.wi !== wi || att.step !== step) att = { wi, step, a: Float64Array.from(tfAttend(m, wi)) };
    const W = cvT.clientWidth, cell = clamp(Math.floor((W - 34) / C), 12, 60), gap = cell >= 26 ? 2 : 1;
    const gw = C * cell + (C - 1) * gap, ox = Math.max(0, (W - gw) / 2 | 0), oy = 18, height = oy + gw + 4;
    if (cvT.style.height !== height + "px") cvT.style.height = height + "px";
    attGeo = { ox, oy, cell, gap };
    const c = ctx2d(cvT), a = att.a, chars = txt.slice(s, s + C), hoverRow = st.hover >= 0 && slot[st.hover] >= 0 ? slot[st.hover] % C : -1;
    if (!tfHatch) {
      tfHatch = document.createElement("canvas"); tfHatch.width = tfHatch.height = 6;
      const hc = tfHatch.getContext("2d"); hc.strokeStyle = "rgba(255,255,255,.07)"; hc.lineWidth = 1;
      hc.beginPath(); hc.moveTo(-1, 7); hc.lineTo(7, -1); hc.moveTo(-1, 1); hc.lineTo(1, -1); hc.moveTo(5, 7); hc.lineTo(7, 5); hc.stroke();
    }
    const hatch = c.createPattern(tfHatch, "repeat");
    c.font = tfMono; c.textBaseline = "middle";
    for (let i = 0; i < C; i++) {
      const y = oy + i * (cell + gap);
      c.textAlign = "right"; c.fillStyle = i === hoverRow ? "#fff" : "#71717A"; c.fillText(tfShow(chars[i]), ox - 8, y + cell / 2);
      c.textAlign = "center"; c.fillStyle = "#71717A"; c.fillText(tfShow(chars[i]), ox + i * (cell + gap) + cell / 2, oy - 9);
      for (let j = 0; j < C; j++) {
        const x = ox + j * (cell + gap);
        if (j > i) { c.fillStyle = "#0A0A0B"; c.fillRect(x, y, cell, cell); c.fillStyle = hatch; c.fillRect(x, y, cell, cell); continue; }
        const v = a[base + i * C + j], [r, g, b] = RAMP_BRONZE(v ** 0.7);
        c.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`; c.fillRect(x, y, cell, cell);
        if (cell >= 26 && v >= 0.005) {
          c.fillStyle = v > 0.5 ? "#0A0A0B" : "#D4D4D8"; c.font = (cell < 32 ? "10px" : "11.5px") + tfMono.slice(3);
          c.fillText(v.toFixed(2), x + cell / 2, y + cell / 2 + 0.5); c.font = tfMono;
        }
      }
    }
    if (st.cell >= 0) {
      const i = (st.cell / C) | 0, j = st.cell % C, x = ox + j * (cell + gap), y = oy + i * (cell + gap);
      c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.strokeRect(x + 0.75, y + 0.75, cell - 1.5, cell - 1.5);
    }
    if (st.cell >= 0 && st.cell % C <= (st.cell / C | 0)) attRead.textContent = X.attRead(tfShow(chars[(st.cell / C) | 0]), tfShow(chars[st.cell % C]), a[base + st.cell].toFixed(2));
    else attRead.textContent = st.cell >= 0 ? X.attMasked : X.attWin(wi + 1);
  };
  const paint = () => {
    const L = m.last, step = L ? L.step : -1;
    if (step !== seenStep) {
      seenStep = step;
      K.set(0, L ? String(step) : "·"); K.set(1, L ? fmt(L.loss, 3) : "·"); K.set(2, L ? (L.acc * 100).toFixed(1) + "%" : "·"); K.set(3, L ? fmt(Math.exp(L.loss), 3) : "·");
      drawCharts();
      if (L) updateTokens();
    }
    if (st.hover !== seenHover) { seenHover = st.hover; markHover(); drawCands(); }
    if (L && step >= 0) drawAtt();
    const err = !!st.error;
    status.textContent = err ? st.error : st.running ? X.stRunning(step) : step ? X.stPaused : st.why === "text" ? X.stNewText : st.why === "arch" ? X.stNewArch : X.stReady;
    status.className = "lab-status" + (err ? " bad" : "");
    bRun.textContent = st.running ? X.pause : step ? X.resume : X.train;
    bRun.disabled = err; bStep.disabled = err || st.running; bGen.disabled = err;
  };

  // ---- the training loop: a slice of work per animation frame ----
  const loop = () => {
    raf = 0;
    if (st.running) tfTick(m, { lr: st.lr, ms: tfBudget[tfSpeeds.indexOf(st.speed)], steps: st.speed });
    else tfPump(m, tfIdleBudget);
    paint();
    if (st.running || m.pass) raf = requestAnimationFrame(loop);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(loop); };
  function toggleRun() { if (st.error) return; st.running = !st.running; wake(); }
  function stepOnce() { if (st.error || st.running) return; tfStep(m, { lr: st.lr }); paint(); }
  function restart() { rebuild("ready"); metaText(); wake(); }
  function generate() {
    if (st.error) return;
    tfPump(m, Infinity);                                          // statistics and weights of the same step
    const prompt = inp.value, cont = tfGenerate(m, prompt, { length: st.len, temperature: st.temp, rng: Math.random });
    st.genStep = m.last.step;
    out.textContent = ""; out.className = "tf-out";
    out.append(Object.assign(mk("span"), { textContent: prompt }), Object.assign(mk("i"), { textContent: cont }));
    genCap.textContent = X.genAt(st.genStep);
    seenStep = -1; paint();
  }

  // ---- interaction ----
  area.addEventListener("input", () => {
    metaText();
    clearTimeout(timer);
    timer = setTimeout(() => {                                    // the model restarts once the typing pauses
      timer = 0;
      const err = tfNormalize(area.value) === m.text ? "" : rebuild("text");
      if (err) { st.running = false; st.error = errText(err); } else metaText();
      wake();
    }, 600);
  });
  const setHover = (i) => { if (i !== st.hover) { st.hover = i; paint(); } };
  toksEl.addEventListener("pointerover", (e) => { const el = e.target.closest(".tf-tok"); setHover(el ? +el.dataset.i : -1); });
  toksEl.addEventListener("pointerleave", () => setHover(-1));
  const cellAt = (e) => {
    if (!attGeo) return -1;
    const r = cvT.getBoundingClientRect(), x = e.clientX - r.left - attGeo.ox, y = e.clientY - r.top - attGeo.oy, q = attGeo.cell + attGeo.gap, C = m.ctx;
    const j = Math.floor(x / q), i = Math.floor(y / q);
    return i >= 0 && j >= 0 && i < C && j < C && x - j * q <= attGeo.cell && y - i * q <= attGeo.cell ? i * C + j : -1;
  };
  cvT.addEventListener("pointermove", (e) => { const c = cellAt(e); if (c !== st.cell) { st.cell = c; paint(); } });
  cvT.addEventListener("pointerleave", () => { if (st.cell !== -1) { st.cell = -1; paint(); } });
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); generate(); } });
  const onResize = () => { seenStep = -1; paint(); };
  window.addEventListener("resize", onResize);

  rebuild("ready"); metaText(); wake();
  return () => { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); window.removeEventListener("resize", onResize); };
}

// thumbnail for the lab list: the attention map of a small trained model and its loss curve
export function tfPreview(c, w, h) {
  c.fillStyle = "#0C0C0E"; c.fillRect(0, 0, w, h);
  const X = T.labs.tf;
  if (!X) return;
  try {
    if (!tfPrevModel) {
      const p = tfBuild(X.defaultText.slice(0, 60), { ctx: 8, dim: 16, heads: 2, seed: 7 });
      tfPump(p, Infinity);
      for (let k = 0; k < 40; k++) tfStep(p, { lr: 0.05 });
      tfPrevModel = p;
    }
  } catch (e) { return; }
  const m = tfPrevModel, C = m.ctx, a = Float64Array.from(tfAttend(m, m.N - 1)), cell = 11, gap = 1, gx = 16, gy = (h - (C * cell + (C - 1) * gap)) / 2 | 0;
  for (let i = 0; i < C; i++) for (let j = 0; j <= i; j++) {                 // lower triangle only: the future is masked
    const [r, g, b] = RAMP_BRONZE(a[i * C + j] ** 0.7);
    c.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
    c.fillRect(gx + j * (cell + gap), gy + i * (cell + gap), cell, cell);
  }
  const R = m.rec, x0 = 128, x1 = w - 16, y0 = 40, y1 = h - 24, n = R.step.length, hi = R.loss[0] || 1;
  c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 1;
  c.beginPath(); c.moveTo(x0, y1 + 0.5); c.lineTo(x1, y1 + 0.5); c.stroke();
  c.strokeStyle = CLASS_A; c.lineWidth = 1.4; c.lineJoin = "round"; c.beginPath();
  R.loss.forEach((v, i) => { const x = x0 + (x1 - x0) * i / Math.max(1, n - 1), y = y1 - (y1 - y0) * Math.min(1, v / hi); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
  c.stroke();
}
