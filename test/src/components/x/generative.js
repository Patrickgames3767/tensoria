import { LANG } from "../../i18n/index.js?v=34";
import { mountExperiment } from "./experiment.js?v=34";
import { rng } from "../../labs/engine/math.js?v=32";

export function xGenerative(host, { mode }) {
  const t = (r, e) => LANG === "ru" ? r : e;
  const docs = [["red", "label", "waterproof"], ["blue", "label", "paper"], ["blue", "part", "metal"]];
  const specs = {
    sample: {
      label: "Seed", choices: ["1", "2", "3"],
      compute: (option) => {
        const random = rng(option + 1);
        const counts = [0, 0, 0];
        for (let i = 0; i < 30; i++) {
          const value = random();
          counts[value < .6 ? 0 : value < .9 ? 1 : 2]++;
        }
        return { headers: [t("Символ", "Symbol"), "p", t("Наблюдений", "Observations")],
          rows: counts.map((count, i) => ["ABC"[i], [0.6, 0.3, 0.1][i], count]), readout: `n = ${counts.reduce((a, b) => a + b)}` };
      }
    },
    autoencode: {
      label: t("Входная пара", "Input pair"), choices: ["[2, 2]", "[3, 1]", "[4, 0]"],
      compute: (option) => {
        const a = 2 + option, b = 2 - option, z = (a + b) / 2;
        const mse = ((a - z) ** 2 + (b - z) ** 2) / 2;
        return { headers: ["x", "z", "x̂"], rows: [[`[${a}, ${b}]`, z, `[${z}, ${z}]`]], readout: `MSE = ${mse}` };
      }
    },
    diffuse: {
      label: "ᾱₜ", choices: ["1", "0.64", "0.25", "0"],
      compute: (option) => {
        const alpha = [1, .64, .25, 0][option];
        const signal = Math.sqrt(alpha) * 2, noise = Math.sqrt(1 - alpha) * -1;
        return { headers: [t("Сигнал", "Signal"), t("Шум", "Noise"), "xₜ"], rows: [[signal.toFixed(3), noise.toFixed(3), (signal + noise).toFixed(3)]],
          readout: `xₜ = ${(signal + noise).toFixed(3)}` };
      }
    },
    decode: {
      label: t("Температура", "Temperature"), choices: ["0.5", "1", "2"],
      compute: (option) => {
        const temp = [.5, 1, 2][option];
        const logits = [2, 1, 0], weights = logits.map((x) => Math.exp((x - 2) / temp));
        const total = weights.reduce((a, b) => a + b);
        const p = weights.map((w) => w / total);
        return { headers: [t("Токен", "Token"), "logit", "p"], rows: p.map((v, i) => ["ABC"[i], logits[i], v.toFixed(3)]),
          readout: `p(A) = ${p[0].toFixed(3)}` };
      }
    },
    retrieve: {
      label: t("Запрос", "Query"), choices: ["red label", "paper label", "metal part"],
      compute: (option) => {
        const query = [["red", "label"], ["paper", "label"], ["metal", "part"]][option];
        const rows = docs.map((words, index) => {
          const dot = query.filter((word) => words.includes(word)).length;
          return [index + 1, words.join(" "), dot / Math.sqrt(query.length * words.length)];
        }).sort((a, b) => b[2] - a[2]);
        return { headers: ["ID", t("Источник", "Source"), "cos"],
          rows: rows.map(([id, title, score]) => [id, title, score.toFixed(3)]),
          readout: `top-1: ${rows[0][0]}` };
      }
    }
  };
  mountExperiment(host, specs[mode]);
}
