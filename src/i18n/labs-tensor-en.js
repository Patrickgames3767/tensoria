// Tensor Lab texts (English)
export const LABS_TENSOR_EN = {
  tool: {
    name: "Tensor Lab",
    blurb: "Explore tensor shapes, memory layout, slicing, broadcasting and matrix multiplication — hover any output cell to trace where its number came from."
  },
  tensor: {
    op: "Operation",
    ops: [
      ["reshape", "Reshape"],
      ["transpose", "Transpose (Aᵀ)"],
      ["slice", "Slice"],
      ["broadcast", "Broadcast (+)"],
      ["matmul", "MatMul (A @ B)"]
    ],
    preset: "Tensor A",
    presets: [
      ["arange", "0..11 (arange)"],
      ["rand", "Random (-2..4)"],
      ["eye", "Identity / Diag"]
    ],
    shapeA: "Shape A",
    targetShape: "Target shape",
    rSlice: "Rows r0:r1",
    cSlice: "Cols c0:c1",
    bMode: "Tensor B shape",
    bModes: [["row", "Row (1×C)"], ["col", "Col (R×1)"], ["scalar", "Scalar (1×1)"]],
    regen: "Randomize",
    kShape: "Result shape",
    kSize: "Elements",
    kMean: "Mean",
    kRange: "Min / Max",
    pA: "Tensor A",
    pB: "Tensor B",
    pOut: "Output",
    pMem: "Contiguous memory (flat buffer)",
    hintHover: "hover any output cell to trace source elements",
    hintMem: "indices show row-major order",
    traceNone: "Hover a cell in Output to see the exact computation."
  }
};
