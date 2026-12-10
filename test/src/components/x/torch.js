import { LANG } from "../../i18n/index.js?v=34";
import { mountExperiment } from "./experiment.js?v=34";

export function xTorch(host, { mode }) {
  const t = (r, e) => LANG === "ru" ? r : e;
  const specs = {
    forward: {
      label: "w", choices: ["1", "2", "3"],
      compute: (option) => {
        const w = option + 1;
        const pred = 2 * w + 1;
        const residual = pred - 5;
        return { headers: ["x", "w", "b", "ŷ", "y"], rows: [[2, w, 1, pred, 5]],
          readout: `L = ${residual ** 2} · ∂L/∂w = ${2 * residual * 2}` };
      }
    },
    tensor: {
      label: t("Размер батча", "Batch size"), choices: ["1", "2", "4"],
      compute: (option) => {
        const n = [1, 2, 4][option];
        const rows = Array.from({ length: n }, (_, i) => [i, `[${i + 1}, 1]`, 2 * (i + 1) + 3]);
        return { headers: ["i", "X[i]", "(X @ W)[i]"], rows, readout: `(${n}, 2) @ (2, 1) → (${n}, 1)` };
      }
    },
    autograd: {
      label: t("Действие", "Action"), choices: [t("Первый backward", "First backward"), t("Ещё один", "Another backward"), t("Обнулить и повторить", "Reset and repeat")],
      compute: (option) => {
        const derivative = 2 * ((2 * 1 + 1) - 5) * 2;
        const saved = option === 1 ? derivative : 0;
        return { headers: [t("До", "Before"), t("Вклад", "Contribution"), "w.grad"], rows: [[saved, derivative, saved + derivative]],
          readout: `w.grad = ${saved + derivative}` };
      }
    },
    module: {
      label: t("Ширина", "Hidden width"), choices: ["2", "4", "8"],
      compute: (option) => {
        const h = [2, 4, 8][option];
        const rows = [["Linear", `2 → ${h}`, 2 * h + h], ["ReLU", `${h} → ${h}`, 0], ["Linear", `${h} → 1`, h + 1]];
        return { headers: [t("Слой", "Layer"), t("Ширина", "Width"), t("Параметры", "Parameters")],
          rows, readout: `${t("Параметров", "Parameters")}: ${rows.reduce((sum, row) => sum + row[2], 0)}` };
      }
    },
    loop: {
      label: "η", choices: ["0.1", "0.2", "0.5"],
      compute: (option) => {
        const eta = [0.1, 0.2, 0.5][option];
        const gradient = (2 * -2 * 1 + 2 * -4 * 2) / 2;
        const next = 0 - eta * gradient;
        const rows = [[1, 3, 1 + next], [2, 5, 1 + 2 * next]];
        return { headers: ["x", "y", "ŷ"], rows, readout: `w = ${next} · MSE = ${2.5 * (next - 2) ** 2}` };
      }
    },
    batch: {
      label: "batch_size", choices: ["2", "3", "4"],
      compute: (option) => {
        const size = [2, 3, 4][option];
        const ids = [0, 1, 2, 3, 4];
        const rows = Array.from({ length: Math.ceil(ids.length / size) }, (_, index) => {
          const batch = ids.slice(index * size, (index + 1) * size);
          return [index + 1, batch.join(", "), batch.length];
        });
        return { headers: [t("Батч", "Batch"), t("Индексы", "Indices"), t("Объекты", "Examples")],
          rows, readout: `${t("Размеры батчей", "Batch sizes")}: ${rows.map((row) => row[2]).join(", ")}` };
      }
    },
    decay: {
      label: "weight_decay", choices: ["0", "0.1", "0.5"],
      compute: (option) => {
        const decay = [0, 0.1, 0.5][option];
        const w = 3, gradient = 2, rate = 0.1;
        const update = w - rate * (gradient + decay * w);
        return { headers: ["w", "∂L/∂w", "λw", "w_new"], rows: [[w, gradient, decay * w, update.toFixed(2)]],
          readout: `w_new = ${update.toFixed(2)}` };
      }
    },
    checkpoint: {
      label: t("Вход", "Input"), choices: ["−2", "0", "3"],
      compute: (option) => {
        const x = [-2, 0, 3][option], w = 2, b = 1;
        return { headers: ["x", "weight", "bias", "ŷ"], rows: [[x, w, b, x * w + b]], readout: `ŷ = ${x * w + b}` };
      }
    }
  };
  mountExperiment(host, specs[mode]);
}
