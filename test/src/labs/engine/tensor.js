// Tensor Lab math engine: 2D tensor creation, reshape divisors, transpose, slice, broadcast, matmul.
export function tnsMake(rows, cols, mode) {
  const n = rows * cols, data = new Array(n);
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), c = i % cols;
    if (mode === "arange") data[i] = i;
    else if (mode === "eye") data[i] = r === c ? 1 : 0;
    else data[i] = Math.round((Math.random() * 6 - 2) * 10) / 10;
  }
  return { rows, cols, data };
}

export function tnsShapesFor(total) {
  const out = [];
  for (let r = 1; r <= total; r++) {
    if (total % r === 0) out.push([r, total / r]);
  }
  return out;
}

export function tnsReshape(t, nr, nc) {
  return { rows: nr, cols: nc, data: [...t.data] };
}

export function tnsTranspose(t) {
  const data = new Array(t.rows * t.cols);
  for (let r = 0; r < t.rows; r++) {
    for (let c = 0; c < t.cols; c++) {
      data[c * t.rows + r] = t.data[r * t.cols + c];
    }
  }
  return { rows: t.cols, cols: t.rows, data };
}

export function tnsSlice(t, r0, r1, c0, c1) {
  const rr0 = Math.max(0, Math.min(t.rows - 1, r0));
  const rr1 = Math.max(rr0 + 1, Math.min(t.rows, r1));
  const cc0 = Math.max(0, Math.min(t.cols - 1, c0));
  const cc1 = Math.max(cc0 + 1, Math.min(t.cols, c1));
  const rows = rr1 - rr0, cols = cc1 - cc0, data = [];
  for (let r = rr0; r < rr1; r++) {
    for (let c = cc0; c < cc1; c++) data.push(t.data[r * t.cols + c]);
  }
  return { rows, cols, data, r0: rr0, r1: rr1, c0: cc0, c1: cc1 };
}

export function tnsMakeB(t, op, bMode, preset) {
  if (op === "matmul") {
    return tnsMake(t.cols, Math.max(2, Math.min(4, t.rows)), preset === "eye" ? "eye" : "rand");
  }
  if (bMode === "row") return tnsMake(1, t.cols, preset === "arange" ? "arange" : "rand");
  if (bMode === "col") return tnsMake(t.rows, 1, preset === "arange" ? "arange" : "rand");
  return { rows: 1, cols: 1, data: [2] };
}

export function tnsBroadcastAdd(a, b) {
  const data = new Array(a.rows * a.cols);
  for (let r = 0; r < a.rows; r++) {
    for (let c = 0; c < a.cols; c++) {
      const br = b.rows === 1 ? 0 : r;
      const bc = b.cols === 1 ? 0 : c;
      data[r * a.cols + c] = Math.round((a.data[r * a.cols + c] + b.data[br * b.cols + bc]) * 100) / 100;
    }
  }
  return { rows: a.rows, cols: a.cols, data };
}

export function tnsMatmul(a, b) {
  const rows = a.rows, cols = b.cols, K = a.cols;
  const data = new Array(rows * cols);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let s = 0;
      for (let k = 0; k < K; k++) s += a.data[r * K + k] * b.data[k * cols + c];
      data[r * cols + c] = Math.round(s * 100) / 100;
    }
  }
  return { rows, cols, data };
}

export function tnsStats(t) {
  let min = Infinity, max = -Infinity, sum = 0;
  for (const v of t.data) {
    if (v < min) min = v;
    if (v > max) max = v;
    sum += v;
  }
  return { mean: sum / (t.data.length || 1), min, max };
}
