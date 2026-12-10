// Tensor Lab texts (Russian)
export const LABS_TENSOR_RU = {
  tool: {
    name: "Лаборатория тензоров",
    blurb: "Формы тензоров, память, срезы, broadcasting и матричное умножение — наведите на любую ячейку результата, чтобы увидеть, откуда взялось число."
  },
  tensor: {
    op: "Операция",
    ops: [
      ["reshape", "Reshape (форма)"],
      ["transpose", "Transpose (Aᵀ)"],
      ["slice", "Срез (Slice)"],
      ["broadcast", "Broadcasting (+)"],
      ["matmul", "MatMul (A @ B)"]
    ],
    preset: "Тензор A",
    presets: [
      ["arange", "0..11 (arange)"],
      ["rand", "Случайный (-2..4)"],
      ["eye", "Диагональный"]
    ],
    shapeA: "Форма A",
    targetShape: "Новая форма",
    rSlice: "Строки r0:r1",
    cSlice: "Столбцы c0:c1",
    bMode: "Форма тензора B",
    bModes: [["row", "Строка (1×C)"], ["col", "Столбец (R×1)"], ["scalar", "Скаляр (1×1)"]],
    regen: "Обновить",
    kShape: "Форма выхода",
    kSize: "Элементов",
    kMean: "Среднее",
    kRange: "Мин / Макс",
    pA: "Тензор A",
    pB: "Тензор B",
    pOut: "Результат",
    pMem: "Непрерывная память (flat buffer)",
    hintHover: "наведите на ячейку результата для трассировки",
    hintMem: "порядок хранения row-major",
    traceNone: "Наведите на любую ячейку в «Результат», чтобы увидеть расчёт."
  }
};
