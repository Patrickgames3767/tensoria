// The theory of a lesson as a flow: short statements with live explainers
// lessons without `flow` keep the plain text layout). The explainers live in x/*.js and mount into [data-x].
import { esc } from "../core/dom.js?v=32";
import { xRace, xDtype, xPhoto, xReshape, xAxes, xBcast, xDotCos, xMatmul, xNorm, xMeanMed, xStd, xArgsort } from "./x/numpy.js?v=32";
import { xNeuron, xForward, xActiv, xLoss, xDeriv, xBackprop, xTrain } from "./x/nn.js?v=32";
import { xTable, xOrders } from "./x/table.js?v=34";
import { xPixels } from "./x/image.js?v=34";
import { xLinear, xThreshold } from "./x/linear.js?v=34";
import { xAdvancedML } from "./x/experiment.js?v=34";
import { xTorch } from "./x/torch.js?v=34";
import { xVision } from "./x/vision.js?v=34";
import { xLanguage } from "./x/language.js?v=34";
import { xGenerative } from "./x/generative.js?v=34";
import { xEngineering } from "./x/engineering.js?v=34";

const EXPLAIN = {
  race: xRace, dtype: xDtype, photo: xPhoto, reshape: xReshape, axes: xAxes, bcast: xBcast, dotcos: xDotCos, matmul: xMatmul,
  norm: xNorm, meanmed: xMeanMed, std: xStd, argsort: xArgsort,
  neuron: xNeuron, forward: xForward, activ: xActiv, loss: xLoss, deriv: xDeriv, backprop: xBackprop, train: xTrain,
  table: xTable, orders: xOrders, pixels: xPixels, linear: xLinear, threshold: xThreshold, advanced: xAdvancedML,
  torch: xTorch, vision: xVision, language: xLanguage, generative: xGenerative, engineering: xEngineering
};
export const xKnown = (id) => !!EXPLAIN[id];

// **bold** and `code` inside lesson texts
export function rich(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
}

// flow = [ "текст", { say, x, o, cap, wide, k }, … ]
export function flowHTML(flow) {
  const layout = flow.some((beat) => beat.predict) ? " study-flow" : "";
  return `<div class="flow${layout}">` + flow.map((b) => {
    const beat = typeof b === "string" ? { say: b } : b, x = beat.x && EXPLAIN[beat.x];
    return `<section class="beat${x ? " has-x" : ""}${beat.wide ? " wide" : ""}">` +
      (beat.k ? `<p class="kicker">${esc(beat.k)}</p>` : "") +
      (beat.say ? `<p class="say">${rich(beat.say)}</p>` : "") +
      (beat.predict ? `<fieldset class="prediction" data-prediction>
        <legend>${rich(beat.predict.q)}</legend>
        <div class="prediction-options">${beat.predict.options.map(([label, feedback]) =>
          `<button class="simbtn" type="button" aria-pressed="false" data-feedback="${esc(feedback)}">${esc(label)}</button>`).join("")}</div>
        <p aria-live="polite"></p></fieldset>` : "") +
      (x ? `<div class="xbox"><div class="x" data-x="${esc(beat.x)}" data-o="${esc(JSON.stringify(beat.o || {}))}"></div>${beat.cap ? `<p class="xcap">${rich(beat.cap)}</p>` : ""}</div>` : "") +
      `</section>`;
  }).join("") + `</div>`;
}

// mounts every explainer of the current screen; a broken one must not take the lesson down
export function mountExplain() {
  document.querySelectorAll("[data-prediction]").forEach((group) => {
    group.onclick = (event) => {
      const option = event.target.closest("[data-feedback]");
      if (!option) return;
      group.querySelectorAll("[data-feedback]").forEach((button) => {
        button.setAttribute("aria-pressed", String(button === option));
      });
      group.querySelector("[aria-live]").textContent = option.dataset.feedback;
    };
  });
  document.querySelectorAll("[data-x]").forEach((host) => {
    if (host.dataset.mounted) return;
    host.dataset.mounted = "1";
    const fn = EXPLAIN[host.dataset.x];
    if (!fn) { host.innerHTML = `<p class="lab-empty">—</p>`; return; }
    let o = {};
    try { o = JSON.parse(host.dataset.o || "{}") || {}; } catch (e) {}
    try { fn(host, o); } catch (e) { if (console.debug) console.debug("explainer", host.dataset.x, e); }
  });
}
