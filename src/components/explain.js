// The theory of a lesson as a flow: short statements, each with a live explainer next to it (Russian content only;
// lessons without `flow` keep the plain text layout). The explainers live in x/*.js and mount into [data-x].
import { esc } from "../core/dom.js?v=32";
import { xRace, xDtype, xPhoto, xReshape, xAxes, xBcast, xDotCos, xMatmul, xNorm, xMeanMed, xStd, xArgsort } from "./x/numpy.js?v=32";
import { xNeuron, xForward, xActiv, xLoss, xDeriv, xBackprop, xTrain } from "./x/nn.js?v=32";

const EXPLAIN = {
  race: xRace, dtype: xDtype, photo: xPhoto, reshape: xReshape, axes: xAxes, bcast: xBcast, dotcos: xDotCos, matmul: xMatmul,
  norm: xNorm, meanmed: xMeanMed, std: xStd, argsort: xArgsort,
  neuron: xNeuron, forward: xForward, activ: xActiv, loss: xLoss, deriv: xDeriv, backprop: xBackprop, train: xTrain
};
export const xKnown = (id) => !!EXPLAIN[id];

// **bold** and `code` inside lesson texts
export function rich(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
}

// flow = [ "текст", { say, x, o, cap, wide, k }, … ]
export function flowHTML(flow) {
  return `<div class="flow">` + (flow || []).map((b) => {
    const beat = typeof b === "string" ? { say: b } : b, x = beat.x && EXPLAIN[beat.x];
    return `<section class="beat${x ? " has-x" : ""}${beat.wide ? " wide" : ""}">` +
      (beat.k ? `<p class="kicker">${esc(beat.k)}</p>` : "") +
      (beat.say ? `<p class="say">${rich(beat.say)}</p>` : "") +
      (x ? `<div class="xbox"><div class="x" data-x="${esc(beat.x)}" data-o="${esc(JSON.stringify(beat.o || {}))}"></div>${beat.cap ? `<p class="xcap">${rich(beat.cap)}</p>` : ""}</div>` : "") +
      `</section>`;
  }).join("") + `</div>`;
}

// mounts every explainer of the current screen; a broken one must not take the lesson down
export function mountExplain() {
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
