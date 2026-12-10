import { LANG } from "../../i18n/index.js?v=34";
import { XBtn, XRow, XSlider } from "./base.js?v=32";

export function xLinear(host, { mode = "fit" }) {
  const t = (r, e) => LANG === "ru" ? r : e;
  const controls = XRow(host);
  const plot = document.createElement("div");
  plot.className = "regression-plot";
  host.append(plot);
  const out = document.createElement("output");
  out.className = "table-result";
  out.setAttribute("aria-live", "polite");
  host.append(out);
  let w = 0;
  let b = 1;
  let extra = 0;
  let rate = 0.1;
  let steps = 0;
  const x = (n) => 38 + n * 79;
  const y = (n) => 158 - n * 8;
  const loss = (weight) => 2.5 * (weight - 2) ** 2;
  const gx = (weight) => 38 + (weight + 2) / 8 * 316;
  const gy = (value) => 158 - value / 40 * 133;
  const svg = (axes, content) => `<svg viewBox="0 0 390 190" aria-hidden="true">
    <path d="M38 20V158H355" fill="none" stroke="#82828b"/>
    <text x="362" y="162">${axes[0]}</text><text x="38" y="15">${axes[1]}</text>${content}</svg>`;
  const paint = () => {
    if (mode === "gd") {
      const points = Array.from({ length: 41 }, (_, i) => -2 + i * 0.2);
      plot.innerHTML = svg(["w", "MSE"], `
        <polyline points="${points.map((val) => `${gx(val)},${gy(loss(val))}`).join(" ")}" fill="none" stroke="#7fa7d8" stroke-width="2"/>
        ${loss(w) <= 40 ? `<circle cx="${gx(w)}" cy="${gy(loss(w))}" r="5" fill="#e8c15a"/>` : ""}
        <text x="${gx(2)}" y="178">2</text>`);
      out.textContent = `${t("Шаг", "Step")} ${steps} · w = ${w.toFixed(3)} · MSE = ${loss(w).toFixed(3)} · dL/dw = ${(5 * (w - 2)).toFixed(3)}`;
      return;
    }
    const data = [[1, 3], [2, 5], [3, 7 + extra]];
    const residuals = data.map(([a, target]) => w * a + b - target);
    plot.innerHTML = svg(["x", "y"], `
      ${[0, 5, 10, 15].map((tick) => `<text x="10" y="${y(tick) + 4}">${tick}</text>`).join("")}
      <path d="M${x(0)} ${y(b)}L${x(4)} ${y(4 * w + b)}" fill="none" stroke="#7fa7d8" stroke-width="2"/>
      ${data.map(([a, target]) => `<line x1="${x(a)}" x2="${x(a)}" y1="${y(target)}" y2="${y(w * a + b)}" stroke="#e8c15a" stroke-dasharray="4 3"/>
        <circle cx="${x(a)}" cy="${y(target)}" r="4.5" fill="#e8c15a"/><text x="${x(a)}" y="178">${a}</text>`).join("")}`);
    const mae = residuals.reduce((sum, value) => sum + Math.abs(value), 0) / data.length;
    const mse = residuals.reduce((sum, value) => sum + value ** 2, 0) / data.length;
    out.textContent = mode === "loss"
      ? `MAE = ${mae.toFixed(2)} · MSE = ${mse.toFixed(2)} · e = [${residuals.map((v) => v.toFixed(1)).join(", ")}]`
      : `ŷ(2) = ${(2 * w + b).toFixed(2)} · y(2) = 5 · MSE = ${mse.toFixed(2)}`;
  };
  if (mode === "gd") {
    XSlider(controls, t("Скорость η", "Step size η"), 0.05, 0.5, 0.05, rate, (v) => { rate = v; });
    XBtn(controls, t("Сделать шаг", "Take a step"), () => {
      if (Math.abs(w) > 20) return;
      w -= rate * 5 * (w - 2);
      steps++;
      paint();
    });
    XBtn(controls, t("Сбросить", "Reset"), () => { w = 0; steps = 0; paint(); });
  } else {
    XSlider(controls, t("Наклон w", "Slope w"), 0, 3, 0.25, w, (v) => { w = v; paint(); });
    if (mode === "loss") {
      XSlider(controls, t("Выброс", "Outlier"), 0, 5, 1, extra, (v) => { extra = v; paint(); });
    } else {
      XSlider(controls, t("Смещение b", "Intercept b"), 0, 5, 0.5, b, (v) => { b = v; paint(); });
    }
  }
  paint();
}

const SCORE_DATA = [[0.10, 0], [0.35, 1], [0.55, 0], [0.72, 1], [0.94, 1]];

export function xThreshold(host) {
  const t = (r, e) => LANG === "ru" ? r : e;
  const controls = XRow(host);
  const result = document.createElement("div");
  result.className = "table-scroll";
  const out = document.createElement("output");
  out.className = "table-result";
  out.setAttribute("aria-live", "polite");
  host.append(result, out);
  const update = (limit) => {
    const rows = SCORE_DATA.map(([score, target]) => [score, target, Number(score >= limit)]);
    const tp = rows.filter(([, target, predicted]) => target === 1 && predicted === 1).length;
    const fp = rows.filter(([, target, predicted]) => target === 0 && predicted === 1).length;
    const fn = rows.filter(([, target, predicted]) => target === 1 && predicted === 0).length;
    result.innerHTML = `<table class="study-table"><thead><tr>
      <th scope="col">p(1)</th><th scope="col">${t("Цель", "Target")}</th><th scope="col">${t("Прогноз", "Prediction")}</th>
      </tr></thead><tbody>${rows.map(([score, target, predicted]) => `<tr>
      <th scope="row">${score.toFixed(2)}</th><td>${target}</td><td class="${target !== predicted ? "selected" : ""}">${predicted}</td>
      </tr>`).join("")}</tbody></table>`;
    const precision = tp + fp === 0 ? "—" : (tp / (tp + fp)).toFixed(2);
    out.textContent = `TP ${tp} · FP ${fp} · FN ${fn} · precision ${precision} · recall ${(tp / (tp + fn)).toFixed(2)}`;
  };
  XSlider(controls, t("Порог", "Threshold"), 0, 1, 0.05, 0.5, update);
  update(0.5);
}
