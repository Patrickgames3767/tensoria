import { LANG } from "../../i18n/index.js?v=34";
import { mountExperiment } from "./experiment.js?v=34";

export function xVision(host, { mode }) {
  const t = (r, e) => LANG === "ru" ? r : e;
  const img = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  const specs = {
    sharing: {
      label: t("Размер кадра", "Image size"), choices: ["8 × 8", "16 × 16", "28 × 28"],
      compute: (option) => {
        const n = [8, 16, 28][option];
        return { headers: [t("Операция", "Operation"), t("Параметры", "Parameters")],
          rows: [["Linear", n * n * 16 + 16], ["Conv2d", (3 * 3 + 1) * 16]],
          readout: `Conv2d: 160 · Linear: ${(n * n + 1) * 16}` };
      }
    },
    convolution: {
      label: t("Шаг и отступ", "Stride and padding"), choices: ["s=1, p=0", "s=2, p=0", "s=1, p=1"],
      compute: (option) => {
        const [stride, pad] = [[1, 0], [2, 0], [1, 1]][option];
        const n = Math.floor((3 + 2 * pad - 2) / stride) + 1;
        const value = (y, x) => img[y]?.[x] ?? 0;
        const map = Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => {
          const a = y * stride - pad, b = x * stride - pad;
          return value(a, b) - value(a + 1, b + 1);
        }));
        return { headers: ["y / x", ...map[0].map((_, x) => x)], rows: map.map((row, y) => [y, ...row]),
          readout: `${n} × ${n} · [0, 0] = ${map[0][0]}`, matrix: map };
      }
    },
    pool: {
      label: t("Агрегация 2×2", "2×2 aggregation"), choices: ["max", "mean"],
      compute: (option) => {
        const values = [1, 5, 2, 4];
        const pooled = option ? values.reduce((a, b) => a + b) / 4 : Math.max(...values);
        return { headers: ["y / x", "0", "1"], rows: [[0, 1, 5], [1, 2, 4]], readout: `pool = ${pooled}`, matrix: [[pooled]] };
      }
    },
    cnn: {
      label: t("Размер батча", "Batch size"), choices: ["1", "4", "8"],
      compute: (option) => {
        const n = [1, 4, 8][option];
        return { headers: [t("Слой", "Layer"), t("Форма", "Shape")], rows: [
          ["Input", `(${n}, 1, 8, 8)`], ["Conv + ReLU", `(${n}, 4, 8, 8)`],
          ["MaxPool + Flatten", `(${n}, 4)`], ["Linear", `(${n}, 2)`]
        ], readout: `${n} × 2 logits` };
      }
    },
    flip: {
      label: t("Отражение", "Reflection"), choices: [t("Исходное", "Original"), t("Слева направо", "Horizontal")],
      compute: (option) => {
        const pixels = [[0, 1, 0, 0], [0, 1, 0, 0]];
        const matrix = option ? pixels.map((row) => row.slice().reverse()) : pixels;
        const box = option ? [4 - 2, 0, 4 - 1, 2] : [1, 0, 2, 2];
        return { headers: ["y / x", 0, 1, 2, 3], rows: matrix.map((row, y) => [y, ...row]), matrix,
          readout: `xyxy = [${box.join(", ")}]` };
      }
    },
    iou: {
      label: t("Сдвиг рамки B", "Shift box B"), choices: ["0", "1", "2", "3"],
      compute: (shift) => {
        const intersection = Math.max(0, 3 - shift) * 2;
        const union = 12 - intersection;
        return { headers: ["A", "B", "A ∩ B", "A ∪ B"], rows: [[6, 6, intersection, union]],
          readout: `IoU = ${(intersection / union).toFixed(2)}`,
          matrixScale: 2,
          matrix: [0, 1].map(() => Array.from({ length: 6 }, (_, x) => Number(x < 3) + Number(x >= shift && x < shift + 3))) };
      }
    },
    transfer: {
      label: t("Новые классы", "New classes"), choices: ["2", "3", "5"],
      compute: (option) => {
        const classes = [2, 3, 5][option];
        return { headers: [t("Часть", "Part"), t("Обучаемые параметры", "Trainable parameters")],
          rows: [[t("Замороженное основание", "Frozen backbone"), 0], ["Linear", (512 + 1) * classes]],
          readout: `Linear(512, ${classes}) · ${513 * classes}` };
      }
    }
  };
  mountExperiment(host, specs[mode]);
}
