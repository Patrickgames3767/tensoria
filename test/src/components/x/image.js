import { LANG } from "../../i18n/index.js?v=34";

const PIXEL_PALETTE = {
  ".": [24, 32, 54], r: [227, 70, 62], y: [255, 207, 87],
  g: [78, 203, 147], b: [86, 149, 226], w: [245, 245, 245]
};
const PIXEL_SAMPLE = ["..yy..", ".ywwy.", "ryggyb", "ryggyb", ".yyyy.", "..bb.."]
  .map((row) => [...row].map((letter) => PIXEL_PALETTE[letter]));

export function xPixels(host, { mode = "rgb" }) {
  const t = (r, e) => LANG === "ru" ? r : e;
  const views = {
    rgb: [t("Каналы", "Channels"), ["RGB", "R", "G", "B"]],
    bgr: [t("Порядок чисел", "Value order"), ["RGB", "BGR", t("Яркость", "Grayscale")]],
    tone: [t("Порог яркости", "Brightness threshold"), ["60", "120", "180", "220"]],
    geometry: [t("Преобразование", "Transform"), [t("Исходное", "Original"), t("Срез", "Crop"), t("Зеркало", "Mirror"), "90°", "2×"]],
    edge: [t("Фильтр", "Filter"), [t("Яркость", "Grayscale"), t("Среднее 3×3", "3×3 mean"), t("Собель по x", "Horizontal Sobel")]]
  };
  const [label, options] = views[mode];
  host.innerHTML = `<div class="table-controls"><label>${label}
    <select>${options.map((name, i) => `<option value="${i}">${name}</option>`).join("")}</select></label>
    <label>${t("Пиксель", "Pixel")} <select name="pixel"></select></label></div>
    <div class="pixel-grid" aria-hidden="true"></div><output class="table-result" aria-live="polite"></output>`;
  const choice = host.querySelector("select");
  const pixel = host.querySelector('[name="pixel"]');
  const grid = host.querySelector(".pixel-grid");
  const out = host.querySelector("output");
  const gray = ([r, g, b]) => Math.round(0.299 * r + 0.587 * g + 0.114 * b);
  const transform = (option) => {
    if (mode === "geometry") {
      if (option === 1) return PIXEL_SAMPLE.slice(1, 5).map((row) => row.slice(2, 5));
      if (option === 2) return PIXEL_SAMPLE.map((row) => row.slice().reverse());
      if (option === 3) return PIXEL_SAMPLE[0].map((_, x) => PIXEL_SAMPLE.map((row) => row[x]).reverse());
      if (option === 4) return PIXEL_SAMPLE.flatMap((row) => [row.flatMap((p) => [p, p]), row.flatMap((p) => [p, p])]);
    }
    return PIXEL_SAMPLE;
  };
  const renderPixels = () => {
    const option = Number(choice.value);
    const rows = transform(option);
    const width = rows[0].length;
    const selected = Math.min(Number(pixel.value || 0), rows.length * width - 1);
    pixel.innerHTML = rows.flatMap((row, y) => row.map((_, x) =>
      `<option value="${y * width + x}">[${y}, ${x}]</option>`)).join("");
    pixel.value = String(selected);
    const filterValue = (x, y) => {
      const weights = option === 1 ? [[1, 1, 1], [1, 1, 1], [1, 1, 1]] : [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
      const sum = weights.flatMap((row, dy) => row.map((weight, dx) => {
        const px = Math.min(width - 1, Math.max(0, x + dx - 1));
        const py = Math.min(rows.length - 1, Math.max(0, y + dy - 1));
        return gray(rows[py][px]) * weight;
      })).reduce((a, b) => a + b, 0);
      return option === 1 ? Math.round(sum / 9) : sum;
    };
    const display = (p, index) => {
      if (mode === "rgb" && option > 0) return Array(3).fill(p[option - 1]);
      if (mode === "bgr" && option === 2) return Array(3).fill(gray(p));
      if (mode === "tone") return Array(3).fill(gray(p) > Number(options[option]) ? 255 : 0);
      if (mode === "edge") return Array(3).fill(option === 0 ? gray(p) :
        Math.min(255, Math.abs(filterValue(index % width, Math.floor(index / width)))));
      return p;
    };
    grid.style.setProperty("--pixel-cols", width);
    grid.innerHTML = rows.flat().map((p, index) =>
      `<span class="${index === selected ? "picked" : ""}" style="background:rgb(${display(p, index).join(",")})"></span>`).join("");
    const p = rows[Math.floor(selected / width)][selected % width];
    let value = display(p, selected);
    if (mode === "bgr" && option === 1) value = p.slice().reverse();
    const measured = mode === "edge" && option > 0 ? filterValue(selected % width, Math.floor(selected / width)) :
      mode === "tone" ? `${gray(p)} → ${value[0]}` :
      (mode === "rgb" && option > 0) || (mode === "bgr" && option === 2) ? value[0] : `[${value.join(", ")}]`;
    out.textContent = `${rows.length} × ${width} · [${Math.floor(selected / width)}, ${selected % width}] = ${measured}`;
  };
  choice.addEventListener("change", renderPixels);
  pixel.addEventListener("change", renderPixels);
  renderPixels();
}
