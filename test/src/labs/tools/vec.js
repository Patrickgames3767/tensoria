// Text Vector Lab: TF/TF-IDF vectorization, cosine similarity matrix, 2D PCA projection, and ranked search.
import { vecBuild, vecTopTokens } from "../engine/vec.js?v=32";
import { ctx2d, CLASS_A, CLASS_B } from "../draw.js?v=32";
import { mk, ctlSelect, ctlSeg, ctlToggle, kpis, panel, toolShell } from "../ui.js?v=32";
import { T } from "../../i18n/index.js?v=34";

const vecMONO = '11px "Geist Mono", ui-monospace, monospace';

export function vecLab(root) {
  const X = T.labs.vec;
  const { aside, stage } = toolShell(root);

  const st = {
    preset: 0,
    query: X.presets[0].query,
    docsText: X.presets[0].docs.join("\n"),
    mode: "tfidf",
    norm: true,
    stop: true,
    sel: 0 // 0 = Q, 1..n = D1..Dn
  };

  let res = null;

  // ---- stage ----
  const K = kpis([X.kDocs, X.kVocab, X.kBest, X.kSim]);
  const pSim = panel(X.pSim, X.pSimHint);
  const pProj = panel(X.pProj, X.pProjHint);
  pSim.body.innerHTML = `<canvas class="vec-cv" aria-label="${X.pSim}"></canvas>`;
  pProj.body.innerHTML = `<canvas class="vec-cv" aria-label="${X.pProj}"></canvas>`;
  const cvSim = pSim.body.firstChild, cvProj = pProj.body.firstChild;
  const row1 = mk("div", "lab-row even");
  row1.append(pSim.el, pProj.el);

  const pRank = panel(X.pRank, X.pRankHint);
  const rankGrid = mk("div", "vec-rank-grid");
  const rankList = mk("div", "vec-ranks");
  const tokBox = mk("div", "vec-toks");
  rankGrid.append(rankList, tokBox);
  pRank.body.appendChild(rankGrid);

  stage.append(K.el, row1, pRank.el);

  // ---- aside ----
  const cPreset = ctlSelect(X.corpusPreset, X.presets.map((p, i) => [i, p.name]), 0, (v) => {
    st.preset = +v;
    const p = X.presets[st.preset];
    st.query = p.query;
    st.docsText = p.docs.join("\n");
    qInp.value = st.query;
    dArea.value = st.docsText;
    st.sel = 0;
    paint();
  });

  const qWrap = mk("label", "lc", `<span class="lc-head"><span>${X.query}</span></span>`);
  const qInp = mk("input", "ctl-num");
  qInp.type = "text"; qInp.value = st.query;
  qInp.addEventListener("input", () => { st.query = qInp.value; paint(); });
  qWrap.appendChild(qInp);

  const dWrap = mk("label", "lc", `<span class="lc-head"><span>${X.docs}</span></span>`);
  const dArea = mk("textarea", "tf-text");
  dArea.rows = 7; dArea.value = st.docsText;
  dArea.addEventListener("input", () => { st.docsText = dArea.value; paint(); });
  dWrap.appendChild(dArea);

  const cMode = ctlSeg(X.wOpts, st.mode, (v) => { st.mode = v; paint(); }, X.weighting);
  const cNorm = ctlToggle(X.norm, st.norm, (v) => { st.norm = v; paint(); });
  const cStop = ctlToggle(X.stop, st.stop, (v) => { st.stop = v; paint(); });

  aside.append(cPreset.el, qWrap, dWrap, mk("div", "lab-sep"), cMode.el, cNorm.el, cStop.el);

  function getDocs() {
    return st.docsText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 8);
  }

  function drawSim(docs) {
    const w = cvSim.clientWidth, h = cvSim.clientHeight;
    if (!w || !h) return;
    const c = ctx2d(cvSim);
    c.clearRect(0, 0, w, h);
    const M = docs.length + 1;
    const padL = 34, padT = 26, padR = 12, padB = 12;
    const side = Math.min(w - padL - padR, h - padT - padB);
    const ox = padL + (w - padL - padR - side) / 2;
    const oy = padT + (h - padT - padB - side) / 2;
    const cell = side / M;
    const labels = ["Q", ...docs.map((_, i) => `D${i + 1}`)];

    for (let i = 0; i < M; i++) {
      c.font = vecMONO;
      c.fillStyle = i === st.sel ? "#fff" : "#A1A1AA";
      c.textAlign = "center"; c.textBaseline = "bottom";
      c.fillText(labels[i], ox + i * cell + cell / 2, oy - 6);
      c.textAlign = "right"; c.textBaseline = "middle";
      c.fillText(labels[i], ox - 8, oy + i * cell + cell / 2);

      for (let j = 0; j < M; j++) {
        const v = res.sim[i][j];
        const x = ox + j * cell, y = oy + i * cell;
        const isQ = i === 0 || j === 0;
        c.fillStyle = isQ
          ? `rgba(245, 158, 11, ${(0.08 + 0.82 * v).toFixed(3)})`
          : `rgba(56, 189, 248, ${(0.08 + 0.82 * v).toFixed(3)})`;
        c.fillRect(x, y, cell - 2, cell - 2);
        if (cell >= 30) {
          c.font = vecMONO;
          c.fillStyle = v > 0.55 ? "#0A0A0B" : "#E4E4E7";
          c.textAlign = "center"; c.textBaseline = "middle";
          c.fillText(v.toFixed(2), x + (cell - 2) / 2, y + (cell - 2) / 2);
        }
      }
    }
  }

  function drawProj(docs) {
    const w = cvProj.clientWidth, h = cvProj.clientHeight;
    if (!w || !h) return;
    const c = ctx2d(cvProj);
    c.clearRect(0, 0, w, h);
    const pts = res.pts;
    let maxR = 1e-4;
    pts.forEach(([x, y]) => { maxR = Math.max(maxR, Math.abs(x), Math.abs(y)); });
    const cx = w / 2, cy = h / 2, rad = Math.min(w, h) * 0.36;

    // axes
    c.strokeStyle = "#232328";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(cx - rad - 16, cy); c.lineTo(cx + rad + 16, cy);
    c.moveTo(cx, cy - rad - 16); c.lineTo(cx, cy + rad + 16);
    c.stroke();

    const labels = ["Q", ...docs.map((_, i) => `D${i + 1}`)];
    pts.forEach(([px, py], i) => {
      const x = cx + (px / maxR) * rad;
      const y = cy - (py / maxR) * rad;
      const isQ = i === 0, isSel = i === st.sel;
      const col = isQ ? CLASS_B : (isSel ? "#fff" : CLASS_A);

      c.strokeStyle = col;
      c.lineWidth = isQ || isSel ? 2 : 1.25;
      c.globalAlpha = isQ || isSel ? 0.95 : 0.65;
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke();

      c.globalAlpha = 1;
      c.fillStyle = col;
      c.beginPath(); c.arc(x, y, isQ || isSel ? 5 : 4, 0, Math.PI * 2); c.fill();

      c.font = vecMONO;
      c.fillStyle = col;
      c.textAlign = x >= cx ? "left" : "right";
      c.textBaseline = y >= cy ? "top" : "bottom";
      c.fillText(labels[i], x + (x >= cx ? 7 : -7), y + (y >= cy ? 4 : -4));
    });
  }

  function paint() {
    const docs = getDocs();
    if (st.sel > docs.length) st.sel = 0;
    res = vecBuild(docs, st.query, { mode: st.mode, norm: st.norm, stop: st.stop });

    let bestIdx = -1, bestSim = -1;
    for (let i = 0; i < docs.length; i++) {
      const s = res.sim[0][i + 1];
      if (s > bestSim) { bestSim = s; bestIdx = i; }
    }

    K.set(0, String(docs.length));
    K.set(1, String(res.vocab.length));
    K.set(2, bestIdx >= 0 ? `D${bestIdx + 1}` : "—");
    K.set(3, bestIdx >= 0 ? bestSim.toFixed(3) : "—");

    drawSim(docs);
    drawProj(docs);

    const ranked = docs.map((text, i) => ({ i, text, sim: res.sim[0][i + 1] }))
      .sort((a, b) => b.sim - a.sim);

    rankList.innerHTML = "";
    const qBtn = mk("button", "vec-ritem" + (st.sel === 0 ? " on" : ""));
    qBtn.type = "button";
    qBtn.innerHTML = `<span class="vec-tag q">Q</span><span class="vec-rtxt">${st.query || "—"}</span><b class="vec-rval">1.00</b>`;
    qBtn.addEventListener("click", () => { st.sel = 0; paint(); });
    rankList.appendChild(qBtn);

    ranked.forEach((item) => {
      const b = mk("button", "vec-ritem" + (st.sel === item.i + 1 ? " on" : ""));
      b.type = "button";
      b.innerHTML = `<span class="vec-tag">D${item.i + 1}</span><span class="vec-rtxt">${item.text}</span><b class="vec-rval">${item.sim.toFixed(3)}</b>`;
      b.addEventListener("click", () => { st.sel = item.i + 1; paint(); });
      rankList.appendChild(b);
    });

    const lbl = st.sel === 0 ? "Q" : `D${st.sel}`;
    const tops = vecTopTokens(res.vecs[st.sel], res.vocab, 8);
    const maxW = tops[0] ? tops[0].weight : 1;
    tokBox.innerHTML = `<div class="vec-tok-head">${X.tokensOf(lbl)}</div>` +
      tops.map((t) => `<div class="vec-trow"><span>${t.term}</span><i class="vec-tbar"><b style="width:${(t.weight / maxW * 100).toFixed(1)}%"></b></i><em>${t.weight.toFixed(3)}</em></div>`).join("");
  }

  const ro = new ResizeObserver(() => paint());
  ro.observe(stage);
  paint();

  return () => ro.disconnect();
}

export function vecPreview(c, w, h) {
  c.clearRect(0, 0, w, h);
  const cx = w * 0.48, cy = h * 0.56;
  c.strokeStyle = "#27272A"; c.lineWidth = 1;
  c.beginPath(); c.moveTo(16, cy); c.lineTo(w - 16, cy); c.moveTo(cx, 12); c.lineTo(cx, h - 12); c.stroke();
  const rays = [[0.8, -0.7, CLASS_B], [0.65, -0.45, CLASS_A], [-0.55, -0.35, CLASS_A], [0.25, 0.5, "#71717A"]];
  rays.forEach(([dx, dy, col]) => {
    const x = cx + dx * 52, y = cy + dy * 42;
    c.strokeStyle = col; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke();
    c.fillStyle = col; c.beginPath(); c.arc(x, y, 3.5, 0, Math.PI * 2); c.fill();
  });
}
