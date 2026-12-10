// Sampling Lab: temperature, top-k and nucleus (top-p) sampling on the real distribution of a tiny bigram language
// model — the next-word bars, the text as it grows, and the entropy of every step.
import { smpBuild, smpDist, smpApply, smpSample, smpEntropy, smpCutMass, smpSTART, smpEND, smpMAX, smpWidest } from "../engine/sample.js?v=32";
import { rng } from "../engine/math.js?v=32";
import { ctx2d, lineChart } from "../draw.js?v=32";
import { mk, ctlSlider, ctlSeg, btn, kpis, panel, toolShell } from "../ui.js?v=32";
import { T } from "../../i18n/index.js?v=34";

const smpBARS = 24;                 // candidates drawn in the next-word chart
const smpHOLD = 0.42;               // share of a word's interval in which the chosen bar is outlined before it lands
const smpFONT = '11.5px "Geist Mono", ui-monospace, monospace';
const smpFONT_S = '10.5px "Geist Mono", ui-monospace, monospace';

let smpFitted = { corpus: null, model: null };
// the model is rebuilt only when the corpus changes
function smpModel(corpus) {
  if (smpFitted.corpus !== corpus) smpFitted = { corpus, model: corpus ? smpBuild(corpus) : null };
  return smpFitted.model;
}
// rounded rectangle path
function smpRound(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arcTo(x + w, y, x + w, y + r, r); c.lineTo(x + w, y + h - r); c.arcTo(x + w, y + h, x + w - r, y + h, r);
  c.lineTo(x + r, y + h); c.arcTo(x, y + h, x, y + h - r, r); c.lineTo(x, y + r); c.arcTo(x, y, x + r, y, r); c.closePath();
}

export function sampleLab(root) {
  const X = T.labs.sample, model = smpModel(X.corpus);
  const { aside, stage } = toolShell(root);
  // words: the generated text; cur: the word the model continues from (the last one unless the user clicked another);
  // ended: the end token was drawn after the current word; pick: the candidate just drawn, shown outlined until it lands
  const st = { temp: 1, topK: 0, topP: 1, speed: 3, words: [], cur: 0, ended: false, running: false, pick: -1 };
  let D = null, raf = 0, last = 0, hold = 0, wait = 0, holdSec = 0.36, hover = -1, geom = null, hist = null, histMap = null, textKey = "", capD = "";
  const rnd = rng((Date.now() ^ (Math.random() * 4294967296)) >>> 0);

  // ---- helpers ----
  const num = (v, d) => v.toFixed(d).replace(".", X.dec);                         // numbers use the decimal separator of the language
  const pct = (v, d = 1) => num(v * 100, d) + "%";
  const pctFine = (v) => (v >= 0.1 ? pct(v, 1) : v >= 0.001 ? pct(v, 2) : v > 0 ? "<" + num(0.1, 1) + "%" : "0%");   // the flat tail stays readable
  const bits = (v) => X.withBits(num(v, 2));
  const tok = (i) => (D.words[i] === smpEND ? X.endTok : D.words[i]);             // the end token is shown with its localised name
  const params = () => ({ temperature: st.temp, topK: st.topK, topP: st.topP });
  const context = () => (st.words.length ? st.words[st.cur] : smpSTART);
  const canStep = () => st.cur + 1 < smpMAX;                                      // one more word still fits
  const compute = () => { D = smpApply(smpDist(model, context()), params()); };

  // ---- stage ----
  const K = kpis([X.kWords, X.kDistinct, X.kEntropy, X.kCut]);
  const pD = panel(X.distTitle, "", "fill smp-head smp-read"), pT = panel(X.textTitle, X.textHint, "smp-wrap"), pH = panel(X.histTitle, "", "fill grow smp-head");
  pD.body.innerHTML = '<canvas class="smp-dist"></canvas>';
  pT.body.innerHTML = '<p class="smp-text"></p>';
  pH.body.innerHTML = '<canvas class="smp-hist"></canvas>';
  const cvD = pD.body.firstChild, text = pT.body.firstChild, cvH = pH.body.firstChild;
  cvD.setAttribute("aria-label", X.distTitle); cvH.setAttribute("aria-label", X.histTitle);
  const headD = pD.el.querySelector(".panel-head > span"), headH = pH.el.querySelector(".panel-head > span");
  const LEG_H = `<span class="legend"><i class="dot" style="background:#fff"></i>${X.hFinal}<i class="dot" style="background:#52525B"></i>${X.hRaw}</span>`;
  headH.innerHTML = LEG_H;
  const status = mk("p", "lab-status"), row = mk("div", "lab-row even"), col = mk("div", "lab-col");
  col.append(pT.el, pH.el); row.append(pD.el, col);
  stage.append(K.el, row);

  // ---- controls ----
  const bGen = btn(X.generate, "pri", toggleRun), bStep = btn(X.stepBtn, "", stepOnce), bReset = btn(X.reset, "ghost", () => reset());
  const note = mk("p", "lab-note");
  note.textContent = X.modelNote(model.nTokens); note.title = X.corpus;
  const cT = ctlSlider(X.temperature, 0, 2, 0.05, st.temp, (v) => { st.temp = v; paint(); }, (v) => (v === 0 ? X.greedyTag : num(v, 2)));
  const cK = ctlSlider(X.topK, 0, 15, 1, st.topK, (v) => { st.topK = v; paint(); }, (v) => (v ? v + "" : X.offTag));
  const cP = ctlSlider(X.topP, 0.1, 1, 0.05, st.topP, (v) => { st.topP = v; paint(); }, (v) => (v >= 1 ? X.offTag : num(v, 2)));
  const cS = ctlSeg([[1, "1/s"], [3, "3/s"], [8, "8/s"]], st.speed, (v) => { st.speed = +v; }, X.speed);
  const btns = mk("div", "lab-btns");
  btns.append(bGen, bStep, bReset);
  aside.append(btns, note, mk("div", "lab-sep"), cT.el, cK.el, cP.el, cS.el, status);

  // ---- generation ----
  const stop = () => { st.running = false; if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; };
  // one draw from the distribution of the current word: the chosen bar stays outlined until commit() appends it
  const pickWord = () => {
    compute();
    hold = 0; wait = 0;
    holdSec = st.running ? smpHOLD / st.speed : 0.36;
    st.pick = smpSample(D.final, rnd());
    paint();
  };
  const commit = () => {
    const w = D.words[st.pick];
    st.pick = -1;
    st.words.length = Math.min(st.words.length, st.cur + 1);   // branching: everything after the current word is replaced
    st.ended = w === smpEND;
    if (!st.ended) st.words.push(w);
    st.cur = st.words.length - 1;
    if (st.ended || !canStep()) stop();                 // a dead end or the word limit
    paint();
  };
  const loop = (t) => {
    raf = 0;
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
    last = t;
    if (st.pick >= 0) { hold += dt; if (hold >= holdSec) commit(); }
    else if (st.running) { wait += dt; if (wait >= (1 - smpHOLD) / st.speed) pickWord(); }
    if (st.running || st.pick >= 0) raf = requestAnimationFrame(loop); else last = 0;
  };
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
  function toggleRun() {
    if (st.running) { stop(); paint(); return; }
    if (!canStep()) return;
    st.running = true;
    if (st.pick < 0) pickWord();                        // a word drawn by Step and still pending simply lands
    kick();
  }
  function stepOnce() {
    if (st.running) return;
    if (st.pick >= 0) commit();                         // a second click lands the pending word at once
    if (!canStep()) return;
    pickWord(); kick();
  }
  function reset() { stop(); st.words = []; st.cur = 0; st.ended = false; st.pick = -1; hover = -1; paint(); }

  // ---- drawing: the next-word distribution ----
  const drawDist = () => {
    const c = ctx2d(cvD), W = cvD.clientWidth, H = cvD.clientHeight, n = Math.min(D.n, smpBARS);
    c.font = smpFONT; c.textBaseline = "middle";
    if (!n) {                                           // a dead end is the one place without candidates
      c.fillStyle = "#71717A"; c.textAlign = "center"; c.fillText(X.deadBody, W / 2, H / 2);
      geom = null; return;
    }
    let lw = 0;
    for (let i = 0; i < n; i++) lw = Math.max(lw, c.measureText(D.words[i]).width);
    const padL = 6, valW = 50, padR = 6;
    const labelW = Math.min(Math.max(54, lw + 16), Math.round(W * 0.4));
    const bx = padL + labelW, bw = Math.max(40, W - bx - valW - padR);
    const axisH = 20, footH = 24, top = 2, y0 = top + axisH;
    const rowH = Math.min(26, (H - y0 - footH) / n), bh = Math.min(11, rowH - 9);
    geom = { y0, rowH, n };
    // the word being drawn right now — or the one that was drawn at this step: the next word of the text, or ⟨end⟩
    let chosen = st.pick;
    if (chosen < 0 && st.words.length) {
      if (st.cur < st.words.length - 1) chosen = D.words.indexOf(st.words[st.cur + 1]);
      else if (st.ended) chosen = D.words.indexOf(smpEND);
    }
    // axis: the full track is 100 %, a tick every quarter (a narrow chart gets only 0, 50 and 100 %)
    const ticks = bw < 150 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1];
    c.fillStyle = "#52525B";
    ticks.forEach((t, j) => {
      const x = bx + bw * t, last = j === ticks.length - 1;
      c.strokeStyle = j ? "#1B1B1E" : "#2E2E32"; c.lineWidth = 1;
      c.beginPath(); c.moveTo(Math.round(x) + 0.5, y0 - 1); c.lineTo(Math.round(x) + 0.5, H - footH + 3); c.stroke();
      c.textAlign = j === 0 ? "left" : last ? "right" : "center";
      c.fillText(last ? "100%" : Math.round(t * 100) + "", x, top + 8);
    });
    for (let i = 0; i < n; i++) {
      const y = y0 + i * rowH, keep = D.kept[i], pick = i === chosen, cy = y + (rowH - 6) / 2;
      if (i === hover) { c.fillStyle = "#151518"; smpRound(c, padL - 4, y + 1, W - padL - padR + 8, rowH - 2, 5); c.fill(); }
      c.textAlign = "right"; c.fillStyle = pick ? "#fff" : keep ? "#A1A1AA" : "#52525B";
      let label = tok(i);
      while (label.length > 2 && c.measureText(label).width > labelW - 14) label = label.slice(0, -2) + "…";
      c.fillText(label, bx - 12, cy);
      if (!keep) {                                      // a cut word: struck through
        c.strokeStyle = "#52525B"; c.lineWidth = 1;
        const yl = Math.round(cy) + 0.5;
        c.beginPath(); c.moveTo(bx - 12 - c.measureText(label).width, yl); c.lineTo(bx - 12, yl); c.stroke();
      }
      c.fillStyle = keep ? "#3F3F46" : "#26262A";       // the raw model probability: a thin track under the bar
      c.fillRect(bx, y + rowH - 5, Math.max(1.5, D.raw[i] * bw), 2);
      const v = keep ? D.final[i] : D.probs[i];         // what the word is drawn with (a cut row: what it had before the cut)
      if (v > 0 || pick) {
        c.fillStyle = pick ? "#fff" : keep ? "#B9B9C2" : "#3F3F46";
        smpRound(c, bx, cy - bh / 2, Math.max(2, v * bw), bh, 2.5); c.fill();
        if (pick) { c.strokeStyle = "#fff"; c.lineWidth = 1; smpRound(c, bx - 2.5, cy - bh / 2 - 2.5, Math.max(2, v * bw) + 5, bh + 5, 5); c.stroke(); }
      }
      c.textAlign = "left"; c.fillStyle = pick ? "#fff" : keep ? "#A1A1AA" : "#52525B";
      c.fillText(pctFine(v), bx + bw + 12, cy);
    }
    // the line the filters cut at: everything below it is struck through
    for (let i = 1; i < n; i++) if (D.kept[i - 1] && !D.kept[i]) {
      c.strokeStyle = "#3F3F46"; c.lineWidth = 1; c.setLineDash([2, 4]);
      c.beginPath(); c.moveTo(padL - 2, Math.round(y0 + i * rowH) + 0.5); c.lineTo(W - padR - 2, Math.round(y0 + i * rowH) + 0.5); c.stroke(); c.setLineDash([]);
    }
    // footer: the mass the chart does not show (left) and the legend (right). On a narrow chart the shorter footer
    // is used, and the legend gives up the raw bar first, then the outline of the chosen one
    let hidden = 0;
    for (let i = n; i < D.n; i++) hidden += D.final[i];
    c.font = smpFONT_S;
    const LEG = [
      [X.raw, (gx) => { c.fillStyle = "#3F3F46"; c.fillRect(gx, H - 10, 12, 2); }],
      [X.final, (gx) => { c.fillStyle = "#B9B9C2"; smpRound(c, gx, H - 13, 12, 8, 2); c.fill(); }],
      [X.cut, (gx) => { c.fillStyle = "#3F3F46"; smpRound(c, gx, H - 13, 12, 8, 2); c.fill(); }],
      [X.chosen, (gx) => { c.strokeStyle = "#fff"; c.lineWidth = 1; smpRound(c, gx, H - 13, 12, 8, 3); c.stroke(); }]
    ];
    const fits = (list) => list.reduce((s, it) => s + c.measureText(it[0]).width + 24, 0) - 7 <= W - padL - padR;   // label + glyph + gaps
    const items = fits(LEG) ? LEG : fits(LEG.slice(1)) ? LEG.slice(1) : LEG.slice(1, 3);
    let x = W - padR;
    for (const [label, glyph] of items) {
      c.textAlign = "right"; c.fillStyle = "#71717A"; c.fillText(label, x, H - 9);
      x -= c.measureText(label).width + 5;
      glyph(x - 12); x -= 24;
    }
    const more = D.n > n ? [X.more(D.n - n, pct(hidden)), X.moreShort(D.n - n)] : [""], room = x + 12 - padL - 14;
    c.textAlign = "left"; c.fillStyle = "#71717A"; c.fillText(more.find((s) => c.measureText(s).width <= room) || "", padL, H - 9);
  };

  // ---- drawing: entropy of every step so far (what the model offers — and what the settings leave of it) ----
  let histKey = "", hoverH = -1;                           // hoverH: the step under the pointer
  const drawHist = () => {
    const ctxs = [smpSTART, ...st.words.slice(0, st.cur + 1)], key = ctxs.join("\u0001") + "|" + st.temp + "," + st.topK + "," + st.topP + "|" + hoverH;
    if (key === histKey) return;                         // a pending draw changes nothing here: keep the pixels
    histKey = key;
    const fin = [], raw = [];
    ctxs.forEach((w, i) => {
      const d = smpDist(model, w), a = smpApply(d, params());
      fin.push([i, smpEntropy(a.final)]); raw.push([i, smpEntropy(d.raw)]);
    });
    hist = { fin, raw };
    histMap = lineChart(cvH, [{ pts: raw, color: "#52525B", width: 1.2, dash: [3, 4] }, { pts: fin, color: "#fff", width: 1.7, dot: true }],
      { yMin: 0, xMax: Math.max(5, ctxs.length - 1) * 1.05, xLabel: X.step, yLabel: X.bits, xFmt: (v) => Math.round(v) + "",
        yFmt: (v) => { const t = +v.toPrecision(3); return num(t, Number.isInteger(t) ? 0 : 1); } });
    if (hoverH < 0 || !histMap) return;                  // the hovered step: a guide and a ring on both curves
    const c = cvH.getContext("2d"), x = Math.round(histMap.px(fin[hoverH][0])) + 0.5;
    c.strokeStyle = "#3F3F46"; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x, 14); c.lineTo(x, cvH.clientHeight - 46); c.stroke();
    for (const [pts, col] of [[raw, "#A1A1AA"], [fin, "#fff"]]) {
      c.strokeStyle = col; c.beginPath(); c.arc(histMap.px(pts[hoverH][0]), histMap.py(pts[hoverH][1]), 4, 0, 7); c.stroke();
    }
  };

  // ---- the text as a row of clickable words ----
  const renderText = () => {
    const key = st.words.join("\u0001") + "|" + st.cur + "|" + st.ended;
    if (key === textKey) return;
    textKey = key;
    const foc = document.activeElement && text.contains(document.activeElement) ? document.activeElement.dataset.i : null;   // keep the keyboard focus on the same word
    text.textContent = "";
    text.classList.toggle("smp-empty", !st.words.length);
    if (!st.words.length) { text.textContent = X.textEmpty; return; }
    const lastIx = st.words.length - 1, frag = document.createDocumentFragment();
    st.words.forEach((w, i) => {
      const b = mk("button", "smp-w" + (i === st.cur ? " smp-cur" : i > st.cur ? " smp-ghost" : ""));
      b.type = "button"; b.dataset.i = i; b.textContent = w;
      frag.appendChild(b);
    });
    if (st.ended) { const e = mk("i", "smp-end" + (st.cur < lastIx ? " smp-ghost" : ""), X.endTok); e.title = X.deadTitle; frag.appendChild(e); }
    text.appendChild(frag);
    if (foc !== null && foc !== undefined) { const b = text.querySelector('[data-i="' + foc + '"]'); if (b) b.focus({ preventScroll: true }); }
  };
  text.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-i]");
    if (!b) return;
    st.cur = +b.dataset.i; st.pick = -1; paint();      // the model continues from here; a pending draw is discarded
  });

  // ---- status + read-outs ----
  const statusText = (n, word, H, can) => {
    const w = X.words(n), h = bits(H);
    if (st.running) return X.stRunning(w, word, h);
    if (!can) return X.stLimit(word, h);
    if (st.ended && st.cur === n - 1) return X.stDead(n);
    if (!n) return X.stReady;
    if (st.cur < n - 1) return X.stBranch(st.cur + 1, n, n - 1 - st.cur);
    return X.stIdle(w, word, h);
  };
  const readOut = (i) => (D.kept[i] ? X.readKept(tok(i), pctFine(D.raw[i]), pctFine(D.final[i]))
    : X.readCut(tok(i), pctFine(D.raw[i]), D.why[i] === 1 ? X.cutK : X.cutP));
  const paint = () => {
    compute();
    const H = smpEntropy(D.final), n = st.words.length, word = context(), can = canStep();
    drawDist(); drawHist(); renderText();
    K.set(0, n + "\u00A0/\u00A0" + smpMAX);
    K.set(1, new Set(st.words).size + "\u00A0/\u00A0" + n);
    K.set(2, bits(H));
    K.set(3, pct(smpCutMass(D)));
    capD = n ? X.after(word) : X.afterStart;
    headD.textContent = hover >= 0 && hover < Math.min(D.n, smpBARS) ? readOut(hover) : capD;
    status.textContent = statusText(n, word, H, can);
    bGen.textContent = st.running ? X.pause : X.generate;
    bStep.disabled = st.running || (st.pick < 0 && !can);
    bGen.disabled = !st.running && !can;
  };

  // ---- interaction ----
  cvD.addEventListener("pointermove", (e) => {
    if (!geom) return;
    const y = e.clientY - cvD.getBoundingClientRect().top, i = Math.floor((y - geom.y0) / geom.rowH);
    const h = i >= 0 && i < geom.n ? i : -1;
    if (h !== hover) { hover = h; drawDist(); }
    headD.textContent = h >= 0 ? readOut(h) : capD;
  });
  cvD.addEventListener("pointerleave", () => { if (hover < 0) return; hover = -1; drawDist(); headD.textContent = capD; });
  cvH.addEventListener("pointermove", (e) => {
    if (!histMap || !hist) return;
    const x = e.clientX - cvH.getBoundingClientRect().left;
    let best = -1, dx = Infinity;
    hist.fin.forEach((p, i) => { const d = Math.abs(histMap.px(p[0]) - x); if (d < dx) { dx = d; best = i; } });
    if (best < 0) { headH.innerHTML = LEG_H; return; }
    if (best !== hoverH) { hoverH = best; drawHist(); }                     // the nearest step is marked on the chart
    headH.textContent = X.histRead(best, num(hist.fin[best][1], 2), bits(hist.raw[best][1]));
  });
  cvH.addEventListener("pointerleave", () => { if (hoverH < 0) return; hoverH = -1; drawHist(); headH.innerHTML = LEG_H; });
  const onResize = () => { histKey = ""; paint(); };      // the canvases get a new size: both are redrawn
  window.addEventListener("resize", onResize);

  paint();
  return () => { stop(); window.removeEventListener("resize", onResize); };
}

// thumbnail for the lab list: the widest distribution of the corpus as columns — the top-k survivors bright, the cut tail dim
export function samplePreview(c, w, h) {
  const X = T.labs ? T.labs.sample : null, m = X ? smpModel(X.corpus) : null;
  const a = m && m.nTokens ? smpApply(smpDist(m, smpWidest(m)), { temperature: 1, topK: 8, topP: 1 })
    : smpApply({ words: [], raw: [0.3, 0.2, 0.14, 0.1, 0.07, 0.05, 0.04, 0.03, 0.025, 0.02, 0.015, 0.01] }, { temperature: 1, topK: 8, topP: 1 });
  const n = Math.min(14, a.n), pad = 16, base = h - 18, top = 16, pitch = (w - pad * 2) / n, cw = Math.max(3, pitch - 3);
  c.fillStyle = "#0C0C0E"; c.fillRect(0, 0, w, h);
  c.strokeStyle = "#2E2E32"; c.lineWidth = 1; c.beginPath(); c.moveTo(pad, base + 0.5); c.lineTo(w - pad, base + 0.5); c.stroke();
  const pick = smpSample(a.final, 0.3), col = (i) => {
    const hh = Math.max(2, a.probs[i] / a.probs[0] * (base - top)), x = pad + i * pitch;
    c.fillStyle = a.kept[i] ? "#D4D4D8" : "#3F3F46";
    c.fillRect(x, base - hh, cw, hh);
  };
  for (let i = 0; i < n; i++) col(i);
  const ph = Math.max(2, a.probs[pick] / a.probs[0] * (base - top)), px = pad + pick * pitch;   // the drawn word: white, outlined
  c.fillStyle = "#fff"; c.fillRect(px, base - ph, cw, ph);
  c.strokeStyle = "#fff"; c.lineWidth = 1; smpRound(c, px - 2.5, base - ph - 2.5, cw + 5, ph + 5, 3.5); c.stroke();
  const kx = pad + Math.min(8, n) * pitch - 1.5;                                                 // the top-k cut
  c.strokeStyle = "#52525B"; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(Math.round(kx) + 0.5, top - 4); c.lineTo(Math.round(kx) + 0.5, base + 4); c.stroke(); c.setLineDash([]);
}
