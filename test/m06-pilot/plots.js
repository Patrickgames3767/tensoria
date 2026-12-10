import { train, short, model, mse, fmt } from "./data.js";

const plot = (content, label, width, height) =>
  `<svg class="plot" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">${content}</svg>`;
const dot = (x, y, cls, r = 5) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
const path = (points, cls) => `<polyline class="${cls}" points="${points.map(([x, y]) => `${x},${y}`).join(" ")}"/>`;
const label = (x, y, text, anchor = "middle") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;

function axes(width, height, xValues, yValues, xTitle, yTitle) {
  const x = (n) => 51 + n / xValues.at(-1) * (width - 72);
  const y = (n) => height - 46 - n / yValues.at(-1) * (height - 75);
  const horizontal = yValues.map((n) => `<line class="grid" x1="51" y1="${y(n)}" x2="${width - 21}" y2="${y(n)}"/>` + label(42, y(n) + 4, fmt(n), "end"));
  const vertical = xValues.map((n) => `<line class="grid" x1="${x(n)}" y1="27" x2="${x(n)}" y2="${height - 46}"/>` + label(x(n), height - 27, fmt(n)));
  const lines = horizontal.join("") + vertical.join("") +
    `<path class="axis" fill="none" d="M51,27 V${height - 46} H${width - 21}"/>` +
    label(51, 17, yTitle, "start") + label(width - 21, height - 7, xTitle, "end");
  return { x, y, lines };
}

export function prediction(w, v, selected, nonlinear = false) {
  const width = 560, height = 305;
  const { x, y, lines } = axes(width, height, [0, 1, 2, 3, 4, 5, 6], [0, 5, 10, 15, 20, 25, 30], "вход x, ед.", "выход y, ед.");
  const xEnd = 6;
  const rows = nonlinear ? train : train.filter(([input]) => input === selected);
  const points = [0, 3, xEnd].map((n) => [x(n), y(model(n, w, v))]);
  const actual = train.find(([input]) => input === selected)[1];
  const predicted = model(selected, w, v);
  const gap = `<line class="gap" x1="${x(selected)}" y1="${y(actual)}" x2="${x(selected)}" y2="${y(predicted)}"/>`;
  const baseline = nonlinear ? path([0, xEnd].map((n) => [x(n), y(model(n, w))]), "baseline") : "";
  return plot(lines + baseline + path(points, "model") + gap +
    rows.map(([n, val]) => dot(x(n), y(val), "data")).join("") +
    dot(x(selected), y(predicted), "point", 6),
  `Вход ${selected}. Наблюдение ${actual}. Прогноз ${fmt(predicted)}.`, width, height);
}

export function lossCurve(start, small, large, focus) {
  const width = 380, height = 271;
  const { x, y, lines } = axes(width, height, [0, 1, 2, 3, 4], [0, 4, 8, 12, 16, 20], "вес w", "средний квадрат ошибки");
  const coord = (w) => [x(w), y(mse(short, w))];
  const modelLine = path(Array.from({ length: 65 }, (_, i) => coord(i / 16)), "model");
  const point = (w, text, dx, dy) => {
    const [px, py] = coord(w);
    return dot(px, py, "point") + label(px + dx, py + dy, text);
  };
  const [fx, fy] = coord(focus ?? start);
  const marker = `<circle cx="${fx}" cy="${fy}" r="9" fill="none" stroke="#ffdbad" stroke-width="1.5"/>`;
  return plot(lines + modelLine + marker + point(start, "старт", 19, -10) +
    (small === null ? "" : point(small, "малый", 0, -13)) +
    (large === null ? "" : point(large, "большой", 0, -13)),
  `Срез при b = 1. Потеря на старте ${fmt(mse(short, start))}.`, width, height);
}

export function terrain(start, focus) {
  const width = 405, height = 271;
  const project = (w, b) => [61 + w * 62 + b * 23, 223 - b * 27 - Math.sqrt(mse(short, w, 0, b)) * 22];
  const grid = [];
  for (let b = 3; b > -.001; b -= .25) {
    for (let w = 0; w < 4; w += .25) {
      const corners = [[w,b], [w+.25,b], [w+.25,b-.25], [w,b-.25]];
      if (b <= 0) continue;
      const shade = Math.min(1, Math.sqrt(mse(short, w+.125, 0, b-.125)) / 6);
      const color = `rgb(${Math.round(52 + 163 * shade)},${Math.round(36 + 95 * shade)},${Math.round(23 + 31 * shade)})`;
      grid.push(`<polygon points="${corners.map(([u, v]) => project(u, v).join(",")).join(" ")}" fill="${color}" stroke="#100f0e" stroke-opacity=".44"/>`);
    }
  }
  const ridge = Array.from({ length: 33 }, (_, i) => project(i / 8, 1));
  const [a, b] = project(focus ?? start, 1);
  return plot(grid.join("") + path(ridge, "model") + dot(a, b, "point", 7) +
    label(115, 251, "вес w") + label(323, 226, "смещение b") + label(117, 18, "выше — больше ошибка"),
  "Рельеф средней квадратичной ошибки. Янтарная линия — срез при b = 1.", width, height);
}
