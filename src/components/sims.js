// Interactive simulators for the "Visual" lesson part.
// Each is mathematically honest: real gradient descent, real forward/backprop,
// real convolution and real softmax attention over toy embeddings.
import { esc } from "../core/dom.js?v=32";
import { T } from "../i18n/index.js?v=32";

const SG = () => T.sims;
const f3 = (v) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(3);

export function mountSims() {
  document.querySelectorAll("[data-sim]").forEach((host) => {
    const kind = host.dataset.sim;
    try {
      if (kind === "gd") simGD(host);
      else if (kind === "nn") simNN(host);
      else if (kind === "shapes") simShapes(host);
      else if (kind === "conv") simConv(host);
      else if (kind === "attention") simAttention(host);
    } catch (e) { /* симулятор не должен ломать урок */ }
  });
}

// --- gradient descent on f(x) = x⁴ − 3x² + 1 ---
const fGD = (x) => x * x * x * x - 3 * x * x + 1;
const dfGD = (x) => 4 * x * x * x - 6 * x;
const GD_X = 2.0;                       // slider range: [-GD_X, GD_X]
// map x in [-2.2, 2.2] and y in [-2, 5.6] onto the svg canvas (f(±2) = 5 fits inside)
const GX = (x) => 20 + (x + 2.2) / 4.4 * 220;
const GY = (y) => 106 - (y + 2) / 7.6 * 92;

function simGD(host) {
  const S = SG();
  let x0 = GD_X, x = x0, lr = 0.05, timer = 0, trail = [];
  host.innerHTML = `
    <div class="sim">
      <svg class="simsvg" viewBox="0 0 260 120" aria-hidden="true">
        <line x1="14" y1="106" x2="246" y2="106" stroke="#2a2f3a"/>
        <path id="gdc" fill="none" stroke="#d4d4d8" stroke-width="2"/>
        <g id="gdtrail"></g>
        <line id="gdtan" stroke="#f0c674" stroke-width="1.5" stroke-dasharray="3 3"/>
        <circle id="gdpt" r="5" fill="#f0c674"/>
      </svg>
      <div class="simrow">
        <label>${esc(S.start)} <input id="gdx" type="range" min="-${GD_X}" max="${GD_X}" step="0.1" value="${x0}"><b>${x0.toFixed(1)}</b></label>
        <label>${esc(S.lr)} <input id="gdlr" type="range" min="0.01" max="0.9" step="0.01" value="0.05"><b>0.05</b></label>
      </div>
      <div class="simrow">
        <button class="simbtn" id="gdstep">${esc(S.step)}</button>
        <button class="simbtn" id="gdauto">${esc(S.auto)}</button>
        <button class="simbtn ghost" id="gdreset">${esc(S.reset)}</button>
        <span class="simout" id="gdout"></span>
      </div>
    </div>`;
  let path = "";
  for (let i = 0; i <= 120; i++) {
    const xv = -2.2 + i / 120 * 4.4;
    path += (i ? "L" : "M") + GX(xv).toFixed(1) + " " + GY(fGD(xv)).toFixed(1);
  }
  host.querySelector("#gdc").setAttribute("d", path);
  const paint = () => {
    const fx = fGD(x), df = dfGD(x);
    const px = host.querySelector("#gdpt"), tan = host.querySelector("#gdtan");
    px.setAttribute("cx", GX(x)); px.setAttribute("cy", GY(fx));
    // tangent: the local slope the step is about to follow
    const a = x - 0.4, b = x + 0.4;
    tan.setAttribute("x1", GX(a)); tan.setAttribute("y1", GY(fx + df * (a - x)));
    tan.setAttribute("x2", GX(b)); tan.setAttribute("y2", GY(fx + df * (b - x)));
    host.querySelector("#gdtrail").innerHTML = trail.map((tx, i) => `<circle cx="${GX(tx)}" cy="${GY(fGD(tx))}" r="2.5" fill="#f0c674" opacity="${((i + 1) / trail.length * 0.8).toFixed(2)}"/>`).join("");
    const out = host.querySelector("#gdout");
    const line = S.stepN(trail.length) + " · x " + x.toFixed(3) + " · " + S.loss + " " + f3(fx);
    if (Math.abs(x) > 6) { out.textContent = S.diverged; out.className = "simout bad"; }
    else if (Math.abs(df) < 0.02) { out.textContent = line + " · " + S.converged; out.className = "simout ok"; }
    else { out.textContent = line; out.className = "simout"; }
  };
  const stop = () => clearInterval(timer);
  const step = () => {
    if (Math.abs(x) > 6 || Math.abs(dfGD(x)) < 0.02) { stop(); return; }
    x = x - lr * dfGD(x);
    trail.push(Math.max(-6, Math.min(6, x)));
    paint();
  };
  host.querySelector("#gdx").addEventListener("input", (e) => { x0 = +e.target.value; x = x0; trail = []; stop(); paint(); });
  host.querySelector("#gdlr").addEventListener("input", (e) => { lr = +e.target.value; e.target.nextElementSibling.textContent = lr.toFixed(2); paint(); });
  host.querySelector("#gdstep").addEventListener("click", step);
  host.querySelector("#gdauto").addEventListener("click", () => {
    stop();
    let n = 0;
    timer = setInterval(() => { step(); if (++n >= 40) stop(); }, 130);
  });
  host.querySelector("#gdreset").addEventListener("click", () => { x = x0; trail = []; stop(); paint(); });
  paint();
}

// --- 2-2-1 sigmoid network with real forward and real backprop ---
const sig = (t) => 1 / (1 + Math.exp(-t));
const NN_INIT = { W: [0.40, -0.20, 0.30, 0.50], B: [0.0, 0.1], V: [0.60, -0.40], C: 0.0 };
function simNN(host) {
  const S = SG();
  let P = { W: [...NN_INIT.W], B: [...NN_INIT.B], V: [...NN_INIT.V], C: NN_INIT.C };
  const X = [1.0, 0.5], LR = 0.5;
  // edges: [from, to, weight getter, activation, label anchor t along the line]
  const EDGES = [
    ["34,52", "150,52", (p) => p.W[0], (f) => f.a1, 0.5], ["34,102", "150,52", (p) => p.W[1], (f) => f.a1, 0.3],
    ["34,52", "150,102", (p) => p.W[2], (f) => f.a2, 0.7], ["34,102", "150,102", (p) => p.W[3], (f) => f.a2, 0.5],
    ["150,52", "248,77", (p) => p.V[0], (f) => f.ao, 0.5], ["150,102", "248,77", (p) => p.V[1], (f) => f.ao, 0.5]
  ];
  const NAMES = ["w11", "w12", "w21", "w22", "b1", "b2", "v1", "v2", "c"];
  host.innerHTML = `
    <div class="sim">
      <svg class="simsvg" viewBox="0 0 280 150" aria-hidden="true">
        <g id="nnedges"></g>
        <circle cx="34" cy="52" r="12" fill="#17171a" stroke="#d4d4d8"/><text x="34" y="56" class="nnval" text-anchor="middle">1.0</text>
        <circle cx="34" cy="102" r="12" fill="#17171a" stroke="#d4d4d8"/><text x="34" y="106" class="nnval" text-anchor="middle">0.5</text>
        <circle cx="150" cy="52" r="12" fill="#17171a" stroke="#fff"/><text x="150" y="56" class="nnval" text-anchor="middle" id="h0">·</text>
        <circle cx="150" cy="102" r="12" fill="#17171a" stroke="#fff"/><text x="150" y="106" class="nnval" text-anchor="middle" id="h1">·</text>
        <circle cx="248" cy="77" r="13" fill="#17171a" stroke="#f0c674"/><text x="248" y="81" class="nnval" text-anchor="middle" id="oo">·</text>
        <text x="34" y="26" class="nnlab" text-anchor="middle">x1</text><text x="34" y="132" class="nnlab" text-anchor="middle">x2</text>
        <text x="150" y="26" class="nnlab" text-anchor="middle">h1</text><text x="150" y="132" class="nnlab" text-anchor="middle">h2</text>
        <text x="248" y="26" class="nnlab" text-anchor="middle">out</text>
      </svg>
      <div class="simrow">
        <label>${esc(S.target)} <input id="nny" type="range" min="0" max="1" step="0.05" value="1"><b>1.00</b></label>
        <button class="simbtn" id="nnfwd">${esc(S.forward)}</button>
        <button class="simbtn" id="nnbwd">${esc(S.backprop)}</button>
        <button class="simbtn" id="nntrain">${esc(S.train)}</button>
        <button class="simbtn ghost" id="nnreset">${esc(S.reset)}</button>
      </div>
      <div class="simrow"><span class="simout" id="nnout"></span></div>
      <table class="nntab"><thead><tr>${S.nnCols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody id="nntab"></tbody></table>
      <p class="simcap">${esc(S.gradNote)}</p>
    </div>`;
  const $h = (s) => host.querySelector(s);
  const target = () => +$h("#nny").value;
  const fwd = (p, y) => {
    const z1 = p.W[0] * X[0] + p.W[1] * X[1] + p.B[0];
    const z2 = p.W[2] * X[0] + p.W[3] * X[1] + p.B[1];
    const a1 = sig(z1), a2 = sig(z2);
    const ao = sig(p.V[0] * a1 + p.V[1] * a2 + p.C);
    return { a1, a2, ao, loss: (ao - y) ** 2 };
  };
  const vals = (p) => [...p.W, ...p.B, ...p.V, p.C];
  // g: {grad: [...9], next: [...9]} while the reverse pass is on screen, else null
  const paint = (g) => {
    const y = target(), f = fwd(P, y);
    $h("#h0").textContent = f.a1.toFixed(2); $h("#h1").textContent = f.a2.toFixed(2); $h("#oo").textContent = f.ao.toFixed(2);
    $h("#nny").nextElementSibling.textContent = y.toFixed(2);
    const GI = [0, 1, 2, 3, 6, 7];          // edge i shows the gradient of this parameter
    $h("#nnedges").innerHTML = EDGES.map(([p1, p2, w, act, t], i) => {
      const [x1, y1] = p1.split(",").map(Number), [x2, y2] = p2.split(",").map(Number);
      const wv = w(P);
      const th = Math.min(4.5, Math.abs(wv) * 4 + 0.6);
      const op = 0.35 + 0.5 * act(f);
      const lx = x1 + (x2 - x1) * t, ly = y1 + (y2 - y1) * t - 4;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${g ? "#f0c674" : "#d4d4d8"}" stroke-width="${th}" opacity="${op.toFixed(2)}"/>` +
        `<text x="${lx}" y="${ly}" class="${g ? "nngrad" : "nnw"}" text-anchor="middle">${g ? f3(g.grad[GI[i]]) : wv.toFixed(2)}</text>`;
    }).join("");
    const v = vals(P);
    $h("#nntab").innerHTML = NAMES.map((n, i) => `<tr class="${g && Math.abs(g.grad[i]) > 1e-6 ? "up" : ""}"><td>${n}</td><td>${v[i].toFixed(4)}</td>` +
      `<td>${g && Math.abs(g.grad[i]) > 1e-6 ? f3(g.grad[i]) : "·"}</td><td>${g ? g.next[i].toFixed(4) : "·"}</td></tr>`).join("");
    if (g) $h("#nnout").textContent = S.lossMove(f.loss.toFixed(4), fwd({ W: g.next.slice(0, 4), B: g.next.slice(4, 6), V: g.next.slice(6, 8), C: g.next[8] }, y).loss.toFixed(4));
    else $h("#nnout").textContent = S.mseLabel + " " + f.loss.toFixed(4);
    $h("#nnout").className = "simout";
  };
  const forward = () => { gen++; paint(null); };
  let gen = 0;
  const backprop = () => {
    const y = target(), st = fwd(P, y);
    // real gradients (sigmoid + MSE), one sample
    const dOut = 2 * (st.ao - y) * st.ao * (1 - st.ao);
    const dh1 = dOut * P.V[0] * st.a1 * (1 - st.a1);
    const dh2 = dOut * P.V[1] * st.a2 * (1 - st.a2);
    const grad = [dh1 * X[0], dh1 * X[1], dh2 * X[0], dh2 * X[1], dh1, dh2, dOut * st.a1, dOut * st.a2, dOut];
    const next = vals(P).map((w, i) => w - LR * grad[i]);
    const my = ++gen;
    paint({ grad, next });
    setTimeout(() => { if (my !== gen) return; P = { W: next.slice(0, 4), B: next.slice(4, 6), V: next.slice(6, 8), C: next[8] }; paint(null); }, 1100);
  };
  $h("#nnfwd").addEventListener("click", forward);
  $h("#nnbwd").addEventListener("click", backprop);
  $h("#nntrain").addEventListener("click", () => { clearInterval(host._nnT); let n = 0; host._nnT = setInterval(() => { backprop(); if (++n >= 10) clearInterval(host._nnT); }, 1500); });
  $h("#nnreset").addEventListener("click", () => { clearInterval(host._nnT); gen++; P = { W: [...NN_INIT.W], B: [...NN_INIT.B], V: [...NN_INIT.V], C: NN_INIT.C }; paint(null); });
  $h("#nny").addEventListener("input", () => { gen++; paint(null); });
  paint(null);
}

// --- array shapes ---
function simShapes(host) {
  const S = SG();
  const shapes = [[6], [2, 3], [3, 2], [2, 2, 3]];
  let cur = 0;
  const render = () => {
    const s = shapes[cur];
    const n = s.reduce((a, b) => a * b, 1);
    const grid = (r, c, start, count) => {
      let out = `<div class="shgrid" style="grid-template-columns:repeat(${c},34px)">`;
      for (let i = start; i < start + count; i++) out += `<b>${i}</b>`;
      return out + "</div>";
    };
    let cells = "";
    if (s.length === 3) {
      // one block per element of the first axis: each holds s[1]*s[2] numbers
      const per = s[1] * s[2];
      for (let b = 0; b < s[0]; b++) cells += `<div class="shblk">${grid(s[1], s[2], b * per, per)}</div>`;
    } else cells = grid(s[0], s[1] || 1, 0, n);
    host.innerHTML = `
      <div class="sim">
        <div class="shapebox">${cells}</div>
        <div class="simrow">
          ${shapes.map((sh, i) => `<button class="simbtn ${i === cur ? "on" : ""}" data-i="${i}">${esc(S.shapeBtns[i])}</button>`).join("")}
          <span class="simout">${esc(S.shapeCap(S.shapeBtns[cur], s.length))} · ${n}</span>
        </div>
      </div>`;
    host.querySelectorAll(".simbtn[data-i]").forEach((b) => b.addEventListener("click", () => { cur = +b.dataset.i; render(); }));
  };
  render();
}

// --- convolution over an 8x8 binary pattern ---
function simConv(host) {
  const S = SG();
  const K = {
    0: [-1, 0, 1, -2, 0, 2, -1, 0, 1],                 // Sobel-X
    1: [1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9], // blur
    2: [0, -1, 0, -1, 5, -1, 0, -1, 0]                 // sharpen
  };
  const P = [
    (r, c) => c === 3,                                   // vertical edge
    (r, c) => (r >= 4 && c >= 4),                        // corner
    (r, c) => r === c                                    // diagonal
  ];
  let pat = 0, ker = 0, pos = 0, timer = 0;
  const img = (r, c) => (P[pat](r, c) ? 1 : 0);
  const cell = (r, c) => (r >= 0 && r < 8 && c >= 0 && c < 8) ? img(r, c) : 0;
  const draw = (running) => {
    let inCells = "", outCells = "";
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const inWin = running && r >= (pos / 6 | 0) && r < (pos / 6 | 0) + 3 && c >= (pos % 6) && c < (pos % 6) + 3;
      inCells += `<i class="${img(r, c) ? "on" : ""} ${inWin ? "win" : ""}"></i>`;
    }
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
      const idx = r * 6 + c;
      let v = "";
      if (running ? idx < pos : true) {
        let acc = 0;
        for (let kr = 0; kr < 3; kr++) for (let kc = 0; kc < 3; kc++) acc += cell(r + kr, c + kc) * K[ker][kr * 3 + kc];
        v = acc.toFixed(1);
      }
      outCells += `<b>${v}</b>`;
    }
    host.innerHTML = `
      <div class="sim">
        <div class="convwrap">
          <div><p class="simcap">8×8</p><div class="px cv">${inCells}</div></div>
          <div><p class="simcap">${esc(S.convOut)}</p><div class="cvout">${outCells}</div></div>
        </div>
        <div class="simrow">
          ${S.convPats.map((p, i) => `<button class="simbtn ${i === pat ? "on" : ""}" data-p="${i}">${esc(p)}</button>`).join("")}
          ${S.convKernels.map((k, i) => `<button class="simbtn ${i === ker ? "on" : ""}" data-k="${i}">${esc(k)}</button>`).join("")}
          <button class="simbtn" id="cvgo">${esc(S.step)}</button>
          <button class="simbtn ghost" id="cvreset">${esc(S.reset)}</button>
        </div>
      </div>`;
    host.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => { pat = +b.dataset.p; draw(false); }));
    host.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => { ker = +b.dataset.k; draw(false); }));
    host.querySelector("#cvgo").addEventListener("click", () => {
      clearInterval(timer); pos = 0;
      timer = setInterval(() => {
        draw(true); pos++;
        if (pos > 36) { clearInterval(timer); draw(false); }
      }, 110);
    });
    host.querySelector("#cvreset").addEventListener("click", () => { clearInterval(timer); pos = 0; draw(false); });
  };
  draw(false);
}

// --- attention heatmap over toy embeddings ---
function simAttention(host) {
  const S = SG();
  const toks = S.attTokens;
  // fixed toy 2-D embeddings (deterministic, hand-picked for intuition); SCALE keeps the
  // softmax from being nearly uniform — raw small vectors would all look alike
  const SCALE = 2.5;
  const E = [[0.9, 0.2], [0.4, 0.8], [0.2, 0.6], [0.3, 0.3], [0.9, 0.2], [0.1, 0.7]].map(([a, b]) => [a * SCALE, b * SCALE]);
  const n = toks.length;
  const scores = [];
  for (let i = 0; i < n; i++) {
    const row = [];
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let d = 0; d < 2; d++) s += E[i][d] * E[j][d];
      row.push(s / Math.sqrt(2));
    }
    scores.push(row);
  }
  // softmax rows
  const A = scores.map((row) => {
    const m = Math.max(...row);
    const ex = row.map((v) => Math.exp(v - m));
    const s = ex.reduce((a, b) => a + b, 0);
    return ex.map((v) => v / s);
  });
  let sel = 0;
  const draw = () => {
    let cells = "";
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const op = A[i][j];
      cells += `<i style="opacity:${(0.06 + op * 0.9).toFixed(2)}" data-i="${i}" class="${i === sel ? "selrow" : ""}" title="${op.toFixed(2)}"></i>`;
    }
    host.innerHTML = `
      <div class="sim">
        <div class="attwrap">
          <div class="attgrid" style="grid-template-columns:repeat(${n},34px)">${cells}</div>
          <div class="attlabels">${toks.map((t, i) => `<span data-i="${i}" class="${i === sel ? "on" : ""}">${esc(t)}</span>`).join("")}</div>
        </div>
        <p class="simcap">${esc(S.attCap(toks[sel]))}</p>
      </div>`;
    host.querySelectorAll("[data-i]").forEach((el) => el.addEventListener("click", () => { sel = +el.dataset.i; draw(); }));
  };
  draw();
}
