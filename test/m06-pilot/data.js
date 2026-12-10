export const train = [[1, 3], [2, 5], [3, 7], [4, 11], [5, 15], [6, 19]];
export const test = [[.5, 2], [2.5, 6], [3.5, 9], [5.5, 17], [7, 23]];
export const short = train.slice(0, 3);
export const relu = (x) => Math.max(0, x - 3);
export const model = (x, w, v = 0, b = 1) => b + w * x + v * relu(x);
export const mse = (rows, w, v = 0, b = 1) =>
  rows.reduce((sum, [x, y]) => sum + (model(x, w, v, b) - y) ** 2, 0) / rows.length;
export const gradient = (w) =>
  short.reduce((sum, [x, y]) => sum + 2 * x * (model(x, w) - y), 0) / short.length;
export const step = (w, rate) => w - rate * gradient(w);
export const fmt = (v, places = 2) => new Intl.NumberFormat("ru", { maximumFractionDigits: places }).format(v);
