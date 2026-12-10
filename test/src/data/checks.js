// Проверки вывода программ для лабораторий и практики
function lastLine(out) {
  const lines = String(out).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  return lines.length ? lines[lines.length - 1] : "";
}
function near(target, eps = 0.011) {
  return function (out) {
    const v = parseFloat(lastLine(out).replace(",", "."));
    return Number.isFinite(v) && Math.abs(v - target) <= eps;
  };
}
function isText(s) {
  return function (out) { return lastLine(out) === s; };
}
function accuracy(out) {
  const m = String(out).match(/Accuracy:\s*([0-9]+(?:\.[0-9]+)?)/i);
  return !!(m && parseFloat(m[1]) >= 0.9);
}
export { near, isText, accuracy };
