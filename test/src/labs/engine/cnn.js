// CNN Visualizer math engine: preset 12x12 grayscale matrices, 3x3 kernels, and 2D convolution.
export const cnnN = 12;

export const cnnKernels = [
  [-1, 0, 1, -2, 0, 2, -1, 0, 1],       // Sobel X
  [-1, -2, -1, 0, 0, 0, 1, 2, 1],       // Sobel Y
  [0, -1, 0, -1, 4, -1, 0, -1, 0],      // Laplacian edge
  [0, -1, 0, -1, 5, -1, 0, -1, 0],      // Sharpen
  [1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9], // Box blur
  [-2, -1, 0, -1, 1, 1, 0, 1, 2],       // Emboss
  [0, 0, 0, 0, 1, 0, 0, 0, 0]           // Identity
];

export function cnnPresetImage(idx) {
  const N = cnnN, g = new Float32Array(N * N);
  const set = (r, c, v) => { if (r >= 0 && r < N && c >= 0 && c < N) g[r * N + c] = v; };
  if (idx === 0) {
    // Digit 7
    for (let c = 2; c <= 9; c++) { set(2, c, 0.95); set(3, c, 0.75); }
    for (let k = 0; k < 7; k++) {
      const r = 3 + k, c = 9 - Math.round(k * 0.65);
      set(r, c, 0.95); set(r, c - 1, 0.65);
    }
  } else if (idx === 1) {
    // Edge cross
    for (let i = 1; i < N - 1; i++) { set(5, i, 0.9); set(6, i, 0.9); set(i, 5, 0.9); set(i, 6, 0.9); }
  } else if (idx === 2) {
    // Checkerboard (2x2 blocks)
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) g[r * N + c] = (((r >> 1) + (c >> 1)) & 1) ? 0.88 : 0.1;
  } else if (idx === 3) {
    // Diagonal band
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) g[r * N + c] = Math.abs(r - c) <= 1 ? 0.92 : 0.08;
  } else {
    // Ring
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const d = Math.hypot(r - 5.5, c - 5.5);
      g[r * N + c] = d >= 2.6 && d <= 4.4 ? 0.92 : 0.06;
    }
  }
  return g;
}

export function cnnOutSize(n, pad, stride) {
  return Math.floor((n + 2 * pad - 3) / stride) + 1;
}

export function cnnPatchAt(img, n, pad, stride, or, oc) {
  const sr = or * stride - pad, sc = oc * stride - pad;
  const patch = new Float32Array(9);
  for (let kr = 0; kr < 3; kr++) {
    for (let kc = 0; kc < 3; kc++) {
      const ir = sr + kr, ic = sc + kc;
      patch[kr * 3 + kc] = ir >= 0 && ir < n && ic >= 0 && ic < n ? img[ir * n + ic] : 0;
    }
  }
  return patch;
}

export function cnnConvolve(img, n, kernel, pad, stride, relu) {
  const outN = cnnOutSize(n, pad, stride);
  const raw = new Float32Array(outN * outN);
  const act = new Float32Array(outN * outN);
  let maxAbs = 1e-5;
  for (let or = 0; or < outN; or++) {
    for (let oc = 0; oc < outN; oc++) {
      const patch = cnnPatchAt(img, n, pad, stride, or, oc);
      let s = 0;
      for (let i = 0; i < 9; i++) s += patch[i] * kernel[i];
      const v = relu ? Math.max(0, s) : s;
      raw[or * outN + oc] = s;
      act[or * outN + oc] = v;
      if (Math.abs(v) > maxAbs) maxAbs = Math.abs(v);
    }
  }
  return { outN, raw, act, maxAbs };
}
