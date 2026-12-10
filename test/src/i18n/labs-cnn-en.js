// CNN Visualizer texts (English)
export const LABS_CNN_EN = {
  tool: {
    name: "CNN Visualizer",
    blurb: "Slide a 3×3 convolution kernel across an image — inspect pixel values, edit kernel weights, toggle ReLU and watch the feature map build cell by cell."
  },
  cnn: {
    image: "Input image",
    images: ["Digit 7", "Edge cross", "Checkerboard", "Diagonal", "Ring"],
    upload: "Upload image",
    kernel: "Convolution kernel (3×3)",
    kernels: ["Sobel X", "Sobel Y", "Edge (Laplacian)", "Sharpen", "Box blur", "Emboss", "Identity"],
    padding: "Padding",
    padOpts: [[0, "0 (valid)"], [1, "1 (same)"]],
    stride: "Stride",
    relu: "Apply ReLU",
    speed: "Scan speed",
    play: "Scan", pause: "Pause", resume: "Resume", stepBtn: "Step", reset: "Reset",
    kOut: "Output shape", kPos: "Kernel pos", kRaw: "Dot product", kAct: "After ReLU",
    inputPanel: "Pixel matrix",
    inputHint: "click any cell to place the 3×3 window",
    calcPanel: "Window math",
    calcHint: "element-wise product",
    mapPanel: "Feature map",
    mapHint: "bright = positive, amber = negative",
    stReady: "Ready — press Scan, Step, or click a cell",
    stRunning: (r, c) => `Scanning row ${r}, col ${c}`,
    stPaused: (r, c) => `Paused at (${r}, ${c})`,
    stDone: "Scan complete — every output cell computed"
  }
};
