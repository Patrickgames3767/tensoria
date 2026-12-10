// CNN Visualizer: interactive 2D convolution on 12x12 pixel matrices with editable 3x3 kernels,
// image upload, step-by-step receptive field scanning, and live feature map.
import { cnnN, cnnKernels, cnnPresetImage, cnnOutSize, cnnPatchAt, cnnConvolve } from "../engine/cnn.js?v=32";
import { ctx2d, CLASS_A, CLASS_B } from "../draw.js?v=32";
import { mk, ctlSelect, ctlSeg, ctlToggle, ctlSlider, btn, kpis, panel, toolShell } from "../ui.js?v=32";
import { T } from "../../i18n/index.js?v=34";

const cnnMONO = '10px "Geist Mono", ui-monospace, monospace';

export function cnnLab(root) {
  const X = T.labs.cnn;
  const { aside, stage } = toolShell(root);

  const st = {
    imgIdx: 0,
    img: cnnPresetImage(0),
    kIdx: 0,
    kernel: [...cnnKernels[0]],
    pad: 0,
    stride: 1,
    relu: true,
    speed: 6,
    or: 0,
    oc: 0,
    running: false,
    done: false
  };

  let res = cnnConvolve(st.img, cnnN, st.kernel, st.pad, st.stride, st.relu);
  let raf = 0, lastT = 0, acc = 0;

  // ---- stage ----
  const K = kpis([X.kOut, X.kPos, X.kRaw, X.kAct]);
  const pIn = panel(X.inputPanel, X.inputHint);
  const pMap = panel(X.mapPanel, X.mapHint);
  pIn.body.innerHTML = `<canvas class="cnn-cv" aria-label="${X.inputPanel}"></canvas>`;
  pMap.body.innerHTML = `<canvas class="cnn-cv" aria-label="${X.mapPanel}"></canvas>`;
  const cvIn = pIn.body.firstChild, cvMap = pMap.body.firstChild;
  const row1 = mk("div", "lab-row even");
  row1.append(pIn.el, pMap.el);

  const pCalc = panel(X.calcPanel, X.calcHint);
  const calcEl = mk("div", "cnn-calc");
  pCalc.body.appendChild(calcEl);

  stage.append(K.el, row1, pCalc.el);

  // ---- aside controls ----
  const cImg = ctlSelect(X.image, X.images.map((n, i) => [i, n]), 0, (v) => {
    st.imgIdx = +v;
    st.img = cnnPresetImage(st.imgIdx);
    recompute(true);
  });

  const upWrap = mk("div", "cnn-up");
  const upInput = mk("input");
  upInput.type = "file";
  upInput.accept = "image/*";
  upInput.hidden = true;
  const upBtn = btn(X.upload, "ghost sm", () => upInput.click());
  upInput.addEventListener("change", () => {
    const file = upInput.files && upInput.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const off = document.createElement("canvas");
      off.width = cnnN; off.height = cnnN;
      const oc = off.getContext("2d");
      oc.drawImage(im, 0, 0, cnnN, cnnN);
      const data = oc.getImageData(0, 0, cnnN, cnnN).data;
      const g = new Float32Array(cnnN * cnnN);
      for (let i = 0; i < cnnN * cnnN; i++) {
        const p = i * 4;
        g[i] = (0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) / 255;
      }
      URL.revokeObjectURL(url);
      st.img = g;
      recompute(true);
    };
    im.onerror = () => URL.revokeObjectURL(url);
    im.src = url;
    upInput.value = "";
  });
  upWrap.append(upBtn, upInput);

  const kInputs = [];
  const cKern = ctlSelect(X.kernel, X.kernels.map((n, i) => [i, n]), 0, (v) => {
    st.kIdx = +v;
    st.kernel = [...cnnKernels[st.kIdx]];
    kInputs.forEach((inp, i) => { inp.value = (+st.kernel[i].toFixed(2)).toString(); });
    recompute(false);
  });

  const kGrid = mk("div", "cnn-kgrid");
  for (let i = 0; i < 9; i++) {
    const inp = mk("input", "ctl-num cnn-kcell");
    inp.type = "number";
    inp.step = "0.1";
    inp.value = (+st.kernel[i].toFixed(2)).toString();
    inp.addEventListener("input", () => {
      const v = parseFloat(inp.value);
      if (Number.isFinite(v)) { st.kernel[i] = v; recompute(false); }
    });
    kGrid.appendChild(inp);
    kInputs.push(inp);
  }

  const cPad = ctlSeg(X.padOpts, 0, (v) => { st.pad = +v; recompute(true); }, X.padding);
  const cStride = ctlSeg([[1, "1"], [2, "2"]], 1, (v) => { st.stride = +v; recompute(true); }, X.stride);
  const cols = mk("div", "lab-cols2");
  cols.append(cPad.el, cStride.el);

  const cRelu = ctlToggle(X.relu, true, (v) => { st.relu = v; recompute(false); });
  const cSpeed = ctlSlider(X.speed, 1, 20, 1, 6, (v) => { st.speed = v; }, (v) => v + "/s");

  const bRun = btn(X.play, "pri", toggleRun);
  const bStep = btn(X.stepBtn, "", stepOnce);
  const bReset = btn(X.reset, "ghost", resetScan);
  const btns = mk("div", "lab-btns");
  btns.append(bRun, bStep, bReset);
  const status = mk("p", "lab-status");

  aside.append(cImg.el, upWrap, mk("div", "lab-sep"), cKern.el, kGrid, cols, cRelu.el, cSpeed.el, btns, status);

  // ---- logic ----
  function clampPos() {
    st.or = Math.max(0, Math.min(res.outN - 1, st.or));
    st.oc = Math.max(0, Math.min(res.outN - 1, st.oc));
  }

  function recompute(resetPos) {
    res = cnnConvolve(st.img, cnnN, st.kernel, st.pad, st.stride, st.relu);
    if (resetPos) { st.or = 0; st.oc = 0; st.done = false; st.running = false; }
    else clampPos();
    paint();
  }

  function stepPos() {
    if (st.oc + 1 < res.outN) { st.oc++; return true; }
    if (st.or + 1 < res.outN) { st.or++; st.oc = 0; return true; }
    st.running = false;
    st.done = true;
    return false;
  }

  function stepOnce() {
    st.running = false;
    if (st.done) { st.or = 0; st.oc = 0; st.done = false; }
    else stepPos();
    paint();
  }

  function resetScan() {
    st.running = false;
    st.done = false;
    st.or = 0; st.oc = 0;
    paint();
  }

  function toggleRun() {
    if (st.done) { st.or = 0; st.oc = 0; st.done = false; }
    st.running = !st.running;
    if (st.running) { lastT = performance.now(); acc = 0; tick(lastT); }
    paint();
  }

  function tick(now) {
    if (!st.running) return;
    const dt = Math.min(0.1, (now - lastT) / 1000);
    lastT = now;
    acc += dt * st.speed;
    while (acc >= 1 && st.running) {
      acc -= 1;
      stepPos();
    }
    paint();
    if (st.running) raf = requestAnimationFrame(tick);
  }

  // ---- drawing ----
  function drawGrid(cv, n, vals, opts) {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    const c = ctx2d(cv);
    c.clearRect(0, 0, w, h);
    const pad = 10, side = Math.min(w, h) - pad * 2;
    const ox = (w - side) / 2, oy = (h - side) / 2, cell = side / n;

    for (let r = 0; r < n; r++) {
      for (let col = 0; col < n; col++) {
        const v = vals[r * n + col];
        let fill;
        if (opts.signed) {
          const t = Math.min(1, Math.abs(v) / (opts.maxAbs || 1));
          fill = v >= 0
            ? `rgba(56, 189, 248, ${(0.08 + 0.85 * t).toFixed(3)})`
            : `rgba(245, 158, 11, ${(0.08 + 0.85 * t).toFixed(3)})`;
        } else {
          const g = Math.round(Math.max(0, Math.min(1, v)) * 235);
          fill = `rgb(${g},${g},${g})`;
        }
        const x = ox + col * cell, y = oy + r * cell;
        c.fillStyle = fill;
        c.fillRect(x, y, cell - 1, cell - 1);

        if (cell >= 20) {
          c.font = cnnMONO;
          c.textAlign = "center";
          c.textBaseline = "middle";
          const bright = opts.signed ? Math.abs(v) / (opts.maxAbs || 1) > 0.55 : v > 0.55;
          c.fillStyle = bright ? "#0A0A0B" : "rgba(255,255,255,0.72)";
          c.fillText(opts.signed ? v.toFixed(1) : v.toFixed(1), x + cell / 2, y + cell / 2);
        }
      }
    }

    if (opts.box) {
      const { r0, c0, size } = opts.box;
      c.strokeStyle = CLASS_A;
      c.lineWidth = 2;
      c.strokeRect(ox + c0 * cell + 0.5, oy + r0 * cell + 0.5, size * cell - 1, size * cell - 1);
    }
    return { ox, oy, cell, n };
  }

  let geoIn = null, geoMap = null;

  cvIn.addEventListener("click", (e) => {
    if (!geoIn) return;
    const rect = cvIn.getBoundingClientRect();
    const c = Math.floor((e.clientX - rect.left - geoIn.ox) / geoIn.cell);
    const r = Math.floor((e.clientY - rect.top - geoIn.oy) / geoIn.cell);
    if (r < 0 || r >= cnnN || c < 0 || c >= cnnN) return;
    st.running = false; st.done = false;
    st.or = Math.max(0, Math.min(res.outN - 1, Math.round((r + st.pad - 1) / st.stride)));
    st.oc = Math.max(0, Math.min(res.outN - 1, Math.round((c + st.pad - 1) / st.stride)));
    paint();
  });

  cvMap.addEventListener("click", (e) => {
    if (!geoMap) return;
    const rect = cvMap.getBoundingClientRect();
    const c = Math.floor((e.clientX - rect.left - geoMap.ox) / geoMap.cell);
    const r = Math.floor((e.clientY - rect.top - geoMap.oy) / geoMap.cell);
    if (r < 0 || r >= res.outN || c < 0 || c >= res.outN) return;
    st.running = false; st.done = false;
    st.or = r; st.oc = c;
    paint();
  });

  function paint() {
    const idx = st.or * res.outN + st.oc;
    const rawV = res.raw[idx], actV = res.act[idx];
    K.set(0, `${res.outN}×${res.outN}`);
    K.set(1, `(${st.or}, ${st.oc})`);
    K.set(2, rawV.toFixed(2));
    K.set(3, actV.toFixed(2));

    const r0 = st.or * st.stride - st.pad, c0 = st.oc * st.stride - st.pad;
    geoIn = drawGrid(cvIn, cnnN, st.img, { signed: false, box: { r0, c0, size: 3 } });
    geoMap = drawGrid(cvMap, res.outN, res.act, { signed: true, maxAbs: res.maxAbs, box: { r0: st.or, c0: st.oc, size: 1 } });

    const patch = cnnPatchAt(st.img, cnnN, st.pad, st.stride, st.or, st.oc);
    let terms = "";
    for (let i = 0; i < 9; i++) {
      const p = patch[i], k = st.kernel[i], prod = p * k;
      terms += `<div class="cnn-term"><span>${p.toFixed(2)}</span><i>×</i><b>${(+k.toFixed(2))}</b><em>= ${prod.toFixed(2)}</em></div>`;
    }
    calcEl.innerHTML = `<div class="cnn-terms">${terms}</div>
      <div class="cnn-sum"><span>Σ = <b>${rawV.toFixed(2)}</b></span>${st.relu ? `<span>ReLU → <b style="color:${CLASS_A}">${actV.toFixed(2)}</b></span>` : ""}</div>`;

    bRun.textContent = st.running ? X.pause : (st.done || (st.or === 0 && st.oc === 0) ? X.play : X.resume);
    status.textContent = st.running ? X.stRunning(st.or, st.oc)
      : st.done ? X.stDone
      : (st.or === 0 && st.oc === 0 ? X.stReady : X.stPaused(st.or, st.oc));
  }

  const ro = new ResizeObserver(() => paint());
  ro.observe(stage);
  paint();

  return () => { cancelAnimationFrame(raf); ro.disconnect(); };
}

export function cnnPreview(c, w, h) {
  c.clearRect(0, 0, w, h);
  const n = 6, cell = Math.min(w * 0.34, h * 0.72) / n;
  const ox = w * 0.14, oy = (h - n * cell) / 2;
  for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) {
    const v = (r === 1 || col === 4 - Math.floor(r / 2)) ? 210 : 32;
    c.fillStyle = `rgb(${v},${v},${v})`;
    c.fillRect(ox + col * cell, oy + r * cell, cell - 1, cell - 1);
  }
  c.strokeStyle = CLASS_A;
  c.lineWidth = 1.5;
  c.strokeRect(ox + cell, oy + cell, cell * 3 - 1, cell * 3 - 1);

  const ox2 = w * 0.6, m = 4, c2 = (n * cell) / m;
  for (let r = 0; r < m; r++) for (let col = 0; col < m; col++) {
    const t = ((r + col) % 2 === 0) ? 0.75 : 0.2;
    c.fillStyle = col === 1 && r === 1 ? CLASS_B : `rgba(56,189,248,${t})`;
    c.fillRect(ox2 + col * c2, oy + r * c2, c2 - 1, c2 - 1);
  }
}
