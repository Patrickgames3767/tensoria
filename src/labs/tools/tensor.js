// Tensor Lab: interactive 2D tensor shapes, contiguous memory layout, slicing, broadcasting and matmul.
import { tnsMake, tnsShapesFor, tnsReshape, tnsTranspose, tnsSlice, tnsMakeB, tnsBroadcastAdd, tnsMatmul, tnsStats } from "../engine/tensor.js?v=32";
import { CLASS_A, CLASS_B } from "../draw.js?v=32";
import { mk, ctlSelect, ctlSeg, ctlSlider, btn, kpis, panel, toolShell } from "../ui.js?v=32";
import { T } from "../../i18n/index.js?v=32";

export function tensorLab(root) {
  const X = T.labs.tensor;
  const { aside, stage } = toolShell(root);

  const st = {
    op: "matmul",
    preset: "arange",
    rows: 3,
    cols: 4,
    targetIdx: 1,
    r0: 0, r1: 2,
    c0: 1, c1: 3,
    bMode: "row",
    hover: -1
  };

  let A = tnsMake(st.rows, st.cols, st.preset);
  let B = tnsMakeB(A, st.op, st.bMode, st.preset);
  let Out = null;

  // ---- stage ----
  const K = kpis([X.kShape, X.kSize, X.kMean, X.kRange]);
  const pA = panel(X.pA, "");
  const pB = panel(X.pB, "");
  const pOut = panel(X.pOut, X.hintHover);
  const gA = mk("div", "tns-grid"), gB = mk("div", "tns-grid"), gOut = mk("div", "tns-grid");
  const trace = mk("p", "tns-trace");
  pA.body.appendChild(gA);
  pB.body.appendChild(gB);
  pOut.body.append(gOut, trace);

  const gridsRow = mk("div", "tns-row");
  gridsRow.append(pA.el, pB.el, pOut.el);

  const pMem = panel(X.pMem, X.hintMem);
  const memEl = mk("div", "tns-mem");
  pMem.body.appendChild(memEl);

  stage.append(K.el, gridsRow, pMem.el);

  // ---- controls ----
  const cOp = ctlSelect(X.op, X.ops, st.op, (v) => {
    st.op = v;
    st.hover = -1;
    B = tnsMakeB(A, st.op, st.bMode, st.preset);
    syncControls();
    paint();
  });

  const cPreset = ctlSelect(X.preset, X.presets, st.preset, (v) => {
    st.preset = v;
    A = tnsMake(st.rows, st.cols, st.preset);
    B = tnsMakeB(A, st.op, st.bMode, st.preset);
    paint();
  });

  const cShape = ctlSeg([["3x4", "3×4"], ["2x6", "2×6"], ["4x3", "4×3"], ["3x3", "3×3"]], "3x4", (v) => {
    const [r, c] = v.split("x").map(Number);
    st.rows = r; st.cols = c;
    st.r0 = 0; st.r1 = Math.max(1, r - 1);
    st.c0 = 0; st.c1 = Math.max(1, c - 1);
    st.targetIdx = 0;
    A = tnsMake(r, c, st.preset);
    B = tnsMakeB(A, st.op, st.bMode, st.preset);
    syncShapeOptions();
    syncControls();
    paint();
  }, X.shapeA);

  const dynBox = mk("div", "tns-dyn");
  const cTarget = ctlSelect(X.targetShape, [["0", "1×12"]], 0, (v) => { st.targetIdx = +v; paint(); });
  const cR0 = ctlSlider(X.rSlice + " (start)", 0, 3, 1, st.r0, (v) => { st.r0 = v; if (st.r1 <= st.r0) st.r1 = st.r0 + 1; paint(); });
  const cR1 = ctlSlider(X.rSlice + " (end)", 1, 4, 1, st.r1, (v) => { st.r1 = Math.max(st.r0 + 1, v); paint(); });
  const cC0 = ctlSlider(X.cSlice + " (start)", 0, 3, 1, st.c0, (v) => { st.c0 = v; if (st.c1 <= st.c0) st.c1 = st.c0 + 1; paint(); });
  const cC1 = ctlSlider(X.cSlice + " (end)", 1, 4, 1, st.c1, (v) => { st.c1 = Math.max(st.c0 + 1, v); paint(); });
  const cBMode = ctlSeg(X.bModes, st.bMode, (v) => {
    st.bMode = v;
    B = tnsMakeB(A, st.op, st.bMode, st.preset);
    paint();
  }, X.bMode);

  const bRegen = btn(X.regen, "pri", () => {
    A = tnsMake(st.rows, st.cols, st.preset === "eye" ? "eye" : "rand");
    B = tnsMakeB(A, st.op, st.bMode, st.preset === "eye" ? "eye" : "rand");
    paint();
  });

  aside.append(cOp.el, cPreset.el, cShape.el, dynBox, bRegen);

  function syncShapeOptions() {
    const shapes = tnsShapesFor(st.rows * st.cols);
    const sel = cTarget.el.querySelector("select");
    sel.innerHTML = "";
    shapes.forEach(([r, c], i) => {
      const o = mk("option", "", `${r}×${c}`);
      o.value = String(i);
      sel.appendChild(o);
    });
    st.targetIdx = Math.min(st.targetIdx, shapes.length - 1);
    sel.value = String(st.targetIdx);
  }

  function syncControls() {
    dynBox.innerHTML = "";
    if (st.op === "reshape") dynBox.appendChild(cTarget.el);
    else if (st.op === "slice") dynBox.append(cR0.el, cR1.el, cC0.el, cC1.el);
    else if (st.op === "broadcast") dynBox.appendChild(cBMode.el);
  }

  function compute() {
    if (st.op === "reshape") {
      const shapes = tnsShapesFor(A.rows * A.cols);
      const [nr, nc] = shapes[st.targetIdx] || [A.rows, A.cols];
      Out = tnsReshape(A, nr, nc);
    } else if (st.op === "transpose") {
      Out = tnsTranspose(A);
    } else if (st.op === "slice") {
      Out = tnsSlice(A, st.r0, st.r1, st.c0, st.c1);
    } else if (st.op === "broadcast") {
      Out = tnsBroadcastAdd(A, B);
    } else {
      Out = tnsMatmul(A, B);
    }
  }

  function renderMatrix(el, t, hlSet, editable) {
    el.style.gridTemplateColumns = `repeat(${t.cols}, minmax(44px, 1fr))`;
    el.innerHTML = "";
    t.data.forEach((v, i) => {
      const cell = mk("div", "tns-cell" + (hlSet && hlSet.has(i) ? " hl" : "") + (editable ? " ed" : ""));
      cell.textContent = Number.isInteger(v) ? String(v) : v.toFixed(1);
      if (editable) {
        cell.title = "Click to +1 (Shift: -1)";
        cell.addEventListener("click", (e) => {
          t.data[i] = Math.round((t.data[i] + (e.shiftKey ? -1 : 1)) * 10) / 10;
          paint();
        });
      }
      el.appendChild(cell);
    });
  }

  function paint() {
    compute();
    const s = tnsStats(Out);
    K.set(0, `${Out.rows}×${Out.cols}`);
    K.set(1, String(Out.data.length));
    K.set(2, s.mean.toFixed(2));
    K.set(3, `${s.min.toFixed(1)} / ${s.max.toFixed(1)}`);

    const showB = st.op === "broadcast" || st.op === "matmul";
    pB.el.style.display = showB ? "" : "none";
    pA.el.querySelector(".panel-head span").textContent = `${A.rows}×${A.cols}`;
    if (showB) pB.el.querySelector(".panel-head span").textContent = `${B.rows}×${B.cols}`;

    const hlA = new Set(), hlB = new Set();
    let formula = X.traceNone;

    if (st.op === "slice") {
      for (let r = Out.r0; r < Out.r1; r++) {
        for (let c = Out.c0; c < Out.c1; c++) hlA.add(r * A.cols + c);
      }
    }

    if (st.hover >= 0 && st.hover < Out.data.length) {
      const or = Math.floor(st.hover / Out.cols), oc = st.hover % Out.cols;
      if (st.op === "reshape") {
        hlA.add(st.hover);
        const ar = Math.floor(st.hover / A.cols), ac = st.hover % A.cols;
        formula = `Out[${or},${oc}] = A[${ar},${ac}] (flat #${st.hover}) = ${Out.data[st.hover]}`;
      } else if (st.op === "transpose") {
        const ai = oc * A.cols + or;
        hlA.add(ai);
        formula = `Out[${or},${oc}] = A[${oc},${or}] = ${Out.data[st.hover]}`;
      } else if (st.op === "slice") {
        const ar = Out.r0 + or, ac = Out.c0 + oc;
        hlA.clear(); hlA.add(ar * A.cols + ac);
        formula = `Out[${or},${oc}] = A[${ar},${ac}] = ${Out.data[st.hover]}`;
      } else if (st.op === "broadcast") {
        const br = B.rows === 1 ? 0 : or, bc = B.cols === 1 ? 0 : oc;
        hlA.add(or * A.cols + oc);
        hlB.add(br * B.cols + bc);
        formula = `Out[${or},${oc}] = A[${or},${oc}] (${A.data[or * A.cols + oc]}) + B[${br},${bc}] (${B.data[br * B.cols + bc]}) = ${Out.data[st.hover]}`;
      } else if (st.op === "matmul") {
        const terms = [];
        for (let k = 0; k < A.cols; k++) {
          hlA.add(or * A.cols + k);
          hlB.add(k * B.cols + oc);
          terms.push(`${A.data[or * A.cols + k]}×${B.data[k * B.cols + oc]}`);
        }
        formula = `Out[${or},${oc}] = ${terms.join(" + ")} = ${Out.data[st.hover]}`;
      }
    }

    renderMatrix(gA, A, hlA, true);
    if (showB) renderMatrix(gB, B, hlB, true);

    gOut.style.gridTemplateColumns = `repeat(${Out.cols}, minmax(44px, 1fr))`;
    gOut.innerHTML = "";
    Out.data.forEach((v, i) => {
      const cell = mk("div", "tns-cell out" + (st.hover === i ? " on" : ""));
      cell.textContent = Number.isInteger(v) ? String(v) : v.toFixed(1);
      cell.addEventListener("mouseenter", () => { st.hover = i; paint(); });
      gOut.appendChild(cell);
    });
    gOut.onmouseleave = () => { if (st.hover !== -1) { st.hover = -1; paint(); } };

    trace.textContent = formula;

    memEl.innerHTML = "";
    A.data.forEach((v, i) => {
      const item = mk("span", "tns-mcell" + (hlA.has(i) ? " hl" : ""));
      item.innerHTML = `<i>#${i}</i><b>${Number.isInteger(v) ? v : v.toFixed(1)}</b>`;
      memEl.appendChild(item);
    });
  }

  syncShapeOptions();
  syncControls();
  paint();

  return () => {};
}

export function tensorPreview(c, w, h) {
  c.clearRect(0, 0, w, h);
  const cw = 20, ch = 15, gap = 3;
  const drawM = (ox, oy, rows, cols, hiR, hiC) => {
    for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
      const on = (hiR >= 0 && r === hiR) || (hiC >= 0 && col === hiC);
      c.fillStyle = on ? "rgba(56,189,248,0.45)" : "#1C1C20";
      c.strokeStyle = on ? CLASS_A : "#2E2E32";
      c.lineWidth = 1;
      const x = ox + col * (cw + gap), y = oy + r * (ch + gap);
      c.fillRect(x, y, cw, ch);
      c.strokeRect(x, y, cw, ch);
    }
  };
  drawM(w * 0.1, h * 0.25, 3, 3, 1, -1);
  drawM(w * 0.56, h * 0.25, 3, 2, -1, 1);
  c.fillStyle = CLASS_B;
  c.fillRect(w * 0.56 + (cw + gap), h * 0.25 + (ch + gap), cw, ch);
}
