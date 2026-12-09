// Interactive lesson widgets: the mask filter and the neuron with sliders
import { T } from "../i18n/index.js?v=32";

export function bindFigs() {
  document.querySelectorAll("[data-fig=mask]").forEach((box) => {
    const vals = [3, 7, 1, 9, 5];
    const cells = box.querySelector("[data-cells]");
    const input = box.querySelector("input");
    const paint = () => {
      const t = +input.value;
      box.querySelector("[data-n]").textContent = String(t);
      cells.innerHTML = vals.map((v) => `<b class="${v > t ? "on" : ""}">${v}</b>`).join("");
      const n = vals.filter((v) => v > t).length;
      box.querySelector("[data-cap]").textContent = T.ui.maskCap(t, n);
    };
    input.addEventListener("input", paint);
    paint();
  });
  document.querySelectorAll("[data-fig=neuron]").forEach((box) => {
    const paint = () => {
      const g = (k) => +box.querySelector("[data-k=" + k + "]").value;
      ["x1", "x2", "w1", "w2"].forEach((k) => { box.querySelector("[data-k=" + k + "]").nextElementSibling.textContent = g(k).toFixed(1); });
      const z = g("w1") * g("x1") + g("w2") * g("x2") + 0.1;
      const a = Math.max(0, z);
      box.querySelector("[data-z]").textContent = "z " + z.toFixed(2);
      box.querySelector("[data-cap]").textContent = T.ui.neuronCap(z.toFixed(2), a.toFixed(2));
    };
    box.querySelectorAll("input").forEach((el) => el.addEventListener("input", paint));
    paint();
  });
}
