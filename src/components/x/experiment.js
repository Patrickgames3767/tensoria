import { LANG } from "../../i18n/index.js?v=34";
import { esc } from "../../core/dom.js?v=32";

// Each experiment has one control and a calculation that returns labels, rows and a live readout.
export function mountExperiment(host, { label, choices, compute }) {
  const column = (values, tag, scope) => values.map((value) =>
    `<${tag}${scope ? ` scope="${scope}"` : ""}>${esc(value)}</${tag}>`).join("");
  host.innerHTML = `<div class="table-controls"><label>${esc(label)}
      <select>${choices.map((choice, i) => `<option value="${i}">${esc(choice)}</option>`).join("")}</select>
    </label></div><div class="table-scroll"></div><output class="table-result" aria-live="polite"></output>`;
  const select = host.querySelector("select");
  const update = () => {
    const { headers, rows, readout, matrix, matrixScale } = compute(Number(select.value));
    const cells = matrix?.flat() || [];
    const scale = matrixScale || Math.max(1, ...cells.map(Math.abs));
    const grid = matrix ? `<div class="pixel-grid" aria-hidden="true" style="--pixel-cols:${matrix[0].length}">
      ${cells.map((value) => {
        const strength = Math.min(1, Math.abs(value) / scale);
        const hue = value < 0 ? 216 : 45;
        return `<span style="background:hsl(${hue} 66% ${12 + 48 * strength}%)"></span>`;
      }).join("")}</div>` : "";
    host.querySelector(".table-scroll").innerHTML = grid + `<table class="study-table">
      <thead><tr>${column(headers, "th", "col")}</tr></thead>
      <tbody>${rows.map(([row, ...values]) => `<tr>${column([row], "th", "row")}${column(values, "td")}</tr>`).join("")}</tbody>
      </table>`;
    host.querySelector("output").textContent = readout;
  };
  select.addEventListener("change", update);
  update();
}

export function xAdvancedML(host, { mode }) {
  const t = (r, e) => LANG === "ru" ? r : e;
  const pointName = t("Точка", "Point");
  const format = (v) => Number(v.toFixed(3));
  const labels = [0, 0, 1, 1];
  const gini = (targets) => {
    const p = targets.reduce((a, b) => a + b, 0) / targets.length;
    return 2 * p * (1 - p);
  };
  const specs = {
    scale: {
      label: t("Масштаб второй оси", "Second axis scale"), choices: ["×1", "×0.1", "×0.01"],
      compute: (option) => {
        const scale = 10 ** -option;
        const rows = [["B", 1, 200], ["C", 3, 80]].map(([name, x, y]) =>
          [name, x, y * scale, format(Math.hypot(x, y * scale))]);
        const nearest = rows[0][3] < rows[1][3] ? "B" : "C";
        return { headers: [pointName, "Δx", "Δy", "d"], rows, readout: `${t("Ближе к A", "Nearest to A")}: ${nearest}` };
      }
    },
    neighbors: {
      label: "ε", choices: ["0.25", "0.5", "1.5", "5"],
      compute: (option) => {
        const eps = [0.25, 0.5, 1.5, 5][option];
        const points = [0, 0.3, 0.5, 3, 3.3, 3.5, 8];
        const rows = points.map((value) => {
          const count = points.filter((p) => Math.abs(p - value) <= eps).length;
          return [value, count, count >= 3 ? t("Ядро", "Core") : "—"];
        });
        return { headers: ["x", t("Соседи", "Neighbors"), "min_samples = 3"], rows,
          readout: `${t("Точек ядра", "Core points")}: ${rows.filter(([, count]) => count >= 3).length}` };
      }
    },
    tree: {
      label: t("Порог по толщине", "Thickness split"), choices: ["1.5", "2.5", "3.5"],
      compute: (option) => {
        const left = labels.slice(0, option + 1);
        const right = labels.slice(option + 1);
        const impurity = (left.length * gini(left) + right.length * gini(right)) / labels.length;
        return { headers: [t("Ветка", "Branch"), "y", "Gini"],
          rows: [["≤", left.join(", "), format(gini(left))], [">", right.join(", "), format(gini(right))]],
          readout: `Gini = ${format(impurity)}` };
      }
    },
    boost: {
      label: "η", choices: ["0", "0.25", "0.5", "1"],
      compute: (option) => {
        const eta = [0, 0.25, 0.5, 1][option];
        const rows = [2, 4, 8, 10].map((target, i) => {
          const vote = i < 2 ? -3 : 3;
          const pred = 6 + eta * vote;
          return [i, target, vote, pred, target - pred];
        });
        const mse = rows.reduce((sum, row) => sum + row[4] ** 2, 0) / rows.length;
        return { headers: ["i", "y", "h(x)", "ŷ", "y − ŷ"], rows, readout: `MSE = ${format(mse)}` };
      }
    },
    prep: {
      label: t("Данные для среднего", "Data used for the mean"), choices: ["train", "train + test"],
      compute: (option) => {
        const rows = [[2, "train"], [4, "train"], [6, "train"], [10, "test"]];
        const fit = option === 0 ? rows.slice(0, 3) : rows;
        const mean = fit.reduce((sum, [x]) => sum + x, 0) / fit.length;
        return { headers: ["x", "split", "x − mean"], rows: rows.map(([x, part]) => [x, part, x - mean]),
          readout: `${t("Оценка среднего", "Estimated mean")}: ${mean}` };
      }
    },
    folds: {
      label: t("Номер прохода", "Fold"), choices: ["1", "2", "3"],
      compute: (option) => {
        const y = [2, 4, 6, 8, 10, 12];
        const first = option * 2;
        const training = y.filter((_, i) => i < first || i > first + 1);
        const pred = training.reduce((a, b) => a + b, 0) / training.length;
        const rows = y.map((target, i) => {
          const hold = i >= first && i <= first + 1;
          return [i + 1, target, hold ? "validation" : "train", hold ? Math.abs(target - pred) : "—"];
        });
        const mae = (Math.abs(y[first] - pred) + Math.abs(y[first + 1] - pred)) / 2;
        return { headers: ["n", "y", "split", "|y − ŷ|"], rows, readout: `ŷ = ${pred} · MAE = ${mae}` };
      }
    }
  };
  mountExperiment(host, specs[mode]);
}
