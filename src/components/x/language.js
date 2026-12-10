import { LANG } from "../../i18n/index.js?v=34";
import { mountExperiment } from "./experiment.js?v=34";

const WORDPIECE = new Set(["red", "label", "lab", "##el", "##s", "##ing"]);

function splitWord(word) {
  const parts = [];
  for (let start = 0; start < word.length;) {
    let end = word.length;
    for (; end > start; end--) {
      const piece = (start ? "##" : "") + word.slice(start, end);
      if (!WORDPIECE.has(piece)) continue;
      parts.push(piece);
      break;
    }
    if (end === start) return ["[UNK]"];
    start = end;
  }
  return parts;
}

export function xLanguage(host, { mode }) {
  const t = (r, e) => LANG === "ru" ? r : e;
  const fmt = (n) => Number(n.toFixed(3));
  const vocab = ["red", "blue", "label", "part"];
  const ids = (words) => words.map((word) => vocab.indexOf(word));
  const attention = (causal, dim) => [0, 1, 2].map((query) => {
    const scores = [0, 1, 2].map((key) => causal && key > query ? 0 : Math.exp((key === query ? 1 : 0) / Math.sqrt(dim)));
    const sum = scores.reduce((a, b) => a + b);
    return scores.map((score) => score / sum);
  });
  const specs = {
    text: {
      label: t("Фраза", "Phrase"), choices: ["red label", "label red", "blue part"],
      compute: (option) => {
        const words = [["red", "label"], ["label", "red"], ["blue", "part"]][option];
        const sequence = ids(words);
        const bag = vocab.map((word) => words.filter((v) => v === word).length);
        return { headers: [t("Токен", "Token"), "ID"], rows: words.map((word, i) => [word, sequence[i]]),
          readout: `IDs: [${sequence.join(", ")}] · BoW: [${bag.join(", ")}]` };
      }
    },
    tokens: {
      label: t("Слово", "Word"), choices: ["label", "labels", "labeling", "blue"],
      compute: (option) => {
        const parts = splitWord(["label", "labels", "labeling", "blue"][option]);
        return { headers: [t("Позиция", "Position"), t("Подслово", "Subword")],
          rows: parts.map((part, i) => [i, part]), readout: parts.join(" + ") };
      }
    },
    embedding: {
      label: t("Сравнить с tea", "Compare with tea"), choices: ["tea", "coffee", "wrench"],
      compute: (option) => {
        const vectors = [[2, 1], [1, 1], [-1, 2]];
        const [x, y] = vectors[option], dot = 2 * x + y;
        const cosine = dot / (Math.hypot(2, 1) * Math.hypot(x, y));
        return { headers: [t("Вектор", "Vector"), "v₀", "v₁"],
          rows: [["tea", 2, 1], [["tea", "coffee", "wrench"][option], x, y]],
          readout: `dot = ${dot} · cos = ${fmt(cosine)}` };
      }
    },
    memory: {
      label: t("Доля сохранения f", "Retention gate f"), choices: ["0.2", "0.5", "0.8"],
      compute: (option) => {
        const f = [0.2, 0.5, 0.8][option];
        const rows = [0, 1, 2, 3].map((step) => [step, fmt(f ** step)]);
        return { headers: ["t", "cₜ"], rows, readout: `c₃ = ${rows.at(-1)[1]}` };
      }
    },
    attention: {
      label: t("Запрос", "Query"), choices: ["Q₀", "Q₁", "Q₂"],
      compute: (option) => {
        const weights = attention(false, 3)[option];
        const values = [2, 4, 8];
        const result = weights.reduce((sum, w, i) => sum + w * values[i], 0);
        return { headers: ["key", "Q·K", "softmax", "V"],
          rows: values.map((value, i) => [i, Number(i === option), fmt(weights[i]), value]),
          readout: `Σ aᵢVᵢ = ${fmt(result)}`, matrix: [weights], matrixScale: 1 };
      }
    },
    transformer: {
      label: t("Маска", "Mask"), choices: [t("Полное внимание", "Full attention"), t("Причинная", "Causal")],
      compute: (option) => {
        const matrix = attention(Boolean(option), 3);
        return { headers: ["Q / K", 0, 1, 2], rows: matrix.map((row, i) => [i, ...row.map(fmt)]),
          matrix, matrixScale: 1, readout: `a₀₂ = ${fmt(matrix[0][2])}` };
      }
    },
    pretrained: {
      label: t("Учебный батч", "Example batch"), choices: ["1 × 5", "2 × 5", "2 × 8"],
      compute: (option) => {
        const [n, length] = [[1, 5], [2, 5], [2, 8]][option];
        return { headers: [t("Тензор", "Tensor"), t("Форма", "Shape")],
          rows: [["input_ids", `(${n}, ${length})`], ["attention_mask", `(${n}, ${length})`], ["last_hidden_state", `(${n}, ${length}, 128)`]],
          readout: `${n} × ${length} × 128` };
      }
    }
  };
  mountExperiment(host, specs[mode]);
}
