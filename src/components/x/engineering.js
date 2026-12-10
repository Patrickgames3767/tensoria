import { LANG } from "../../i18n/index.js?v=34";
import { mountExperiment } from "./experiment.js?v=34";

export function xEngineering(host, { mode }) {
  const t = (r, e) => LANG === "ru" ? r : e;
  const specs = {
    artifact: {
      label: t("Модель", "Model version"), choices: ["dry-v1", "dry-v2"],
      compute: (option) => {
        const [w, b] = option ? [1.5, 2] : [2, 1];
        const rows = [1, 3, 5].map((x) => [x, w, b, x * w + b]);
        return { headers: ["x", "w", "b", "ŷ"], rows, readout: `ŷ(5) = ${rows.at(-1)[3]}` };
      }
    },
    quantize: {
      label: t("Шаг представления", "Quantization scale"), choices: ["0.01", "0.1", "0.5"],
      compute: (option) => {
        const scale = [.01, .1, .5][option];
        const rows = [1, .34, -.66].map((w) => {
          const q = Math.max(-127, Math.min(127, Math.round(w / scale)));
          return [w, q, +(scale * q).toFixed(2), +Math.abs(w - scale * q).toFixed(2)];
        });
        return { headers: ["w", "q", "q × s", "|e|"], rows,
          readout: `${t("Наибольшая ошибка", "Maximum error")}: ${Math.max(...rows.map((row) => row[3]))}` };
      }
    },
    contract: {
      label: t("Запрос", "Request"), choices: ['{"thickness":3}', '{"thickness":0}', '{"width":3}'],
      compute: (option) => {
        const thickness = [3, 0, undefined][option];
        const valid = Number.isFinite(thickness) && thickness > 0 && thickness <= 10;
        const response = valid ? `{\"minutes\":${2 * thickness + 1},\"model\":\"dry-v1\"}` : "Validation error";
        return { headers: [t("Код", "Status"), t("Ответ", "Response")], rows: [[valid ? 200 : 422, response]],
          readout: `HTTP ${valid ? 200 : 422}` };
      }
    },
    release: {
      label: t("Состояние артефакта", "Artifact state"), choices: [t("Проверен", "Verified"), t("Недоступен", "Unavailable"), t("Прошлая версия", "Previous version")],
      compute: (option) => {
        const ready = option !== 1, version = option === 2 ? "dry-v1" : "dry-v2";
        return { headers: ["route", "HTTP", "model"], rows: [["/health", 200, "—"],
          ["/ready", ready ? 200 : 503, ready ? version : "—"], ["/predict", ready ? 200 : 503, ready ? version : "—"]],
          readout: `/ready → ${ready ? 200 : 503}` };
      }
    },
    drift: {
      label: t("Окно наблюдений", "Observation window"), choices: [t("Опорное", "Reference"), t("Стабильное", "Stable"), t("Сдвиг", "Shifted")],
      compute: (option) => {
        const windows = [[1, 2, 3], [2, 1, 3], [3, 4, 5]];
        const data = windows[option], mean = data.reduce((a, b) => a + b) / data.length;
        return { headers: [t("Окно", "Window"), "n", t("Среднее", "Mean")],
          rows: [["reference", 3, 2], ["current", data.length, mean]], readout: `Δ mean = ${mean - 2}` };
      }
    },
    capstone: {
      label: t("Оценка на test", "Test evaluation"), choices: [t("Константа", "Baseline"), t("Регрессия", "Regression")],
      compute: (option) => {
        const rows = [[7, 15], [8, 18]].map(([x, actual]) => {
          const predicted = option ? 2 * x + 1 : 6;
          return [x, actual, predicted, Math.abs(actual - predicted)];
        });
        const mae = rows.reduce((a, row) => a + row[3], 0) / rows.length;
        return { headers: ["x", "y", "ŷ", "|e|"], rows, readout: `MAE = ${mae}` };
      }
    }
  };
  mountExperiment(host, specs[mode]);
}
