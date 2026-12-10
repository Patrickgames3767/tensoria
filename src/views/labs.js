// "Labs" screen: the lab environment — six categories of interactive instruments,
// plus the Python labs and challenges of the course inside their own category
import { esc } from "../core/dom.js?v=32";
import { T } from "../i18n/index.js?v=34";
import { MODS } from "../data/modules.js?v=34";
import { XP, PARTS } from "../data/meta.js?v=34";
import { state } from "../core/state.js?v=34";
import { lessonReady, lessonUnlocked, isDone } from "../core/store.js?v=34";
import { toolKnown } from "../labs/index.js?v=34";

const PART_IX = Object.fromEntries(PARTS.map((p, i) => [p.id, i]));
// the lab category each module's Python labs belong to (module number → category id)
const MOD_CAT = ["ds", "ds", "cv", "ml", "ml", "nn", "nn", "cv", "nlp", "gen", "gen"];

export function viewLabs() {
  const L = T.labs;
  let cat = L.cats.find((c) => c.id === state.labcat);
  if (!cat) { cat = L.cats[0]; state.labcat = cat.id; }
  const tool = L.toolList.find((t) => t.id === state.lab);
  if (state.lab && tool && toolKnown(tool.id)) return toolFrame(tool, cat);
  if (state.lab) state.lab = "";
  return home(cat);
}

// the open instrument: a slim header and the tool itself (mounted by labs/index.js)
function toolFrame(tool, cat) {
  return `<div class="lab-top">
      <button class="back" type="button" data-go="${esc(state.labReturn || "labs")}">${esc(state.labReturn ? T.ui.backLesson : T.labs.back)}</button>
      <div class="lab-title"><span class="chip">${esc(cat.name)}</span><h1 class="page" id="viewTitle" tabindex="-1">${esc(tool.name)}</h1></div>
      <p class="lab-blurb">${esc(tool.blurb)}</p>
    </div>
    <div id="labTool" data-tool="${tool.id}"></div>`;
}

function home(cat) {
  const L = T.labs;
  const ix = L.cats.indexOf(cat);
  const rail = L.cats.map((c, i) => `<button type="button" class="${c.id === cat.id ? "on" : ""}" data-go="labcat-${i}"><span>${esc(c.name)}</span><i>${L.toolList.filter((t) => t.cat === c.id && toolKnown(t.id)).length}</i></button>`).join("");
  const tools = L.toolList.filter((t) => t.cat === cat.id && toolKnown(t.id)).map((t) =>
    `<button class="lab-trow" type="button" data-go="lab-${t.id}">
      <canvas data-preview="${t.id}" width="220" height="124" aria-hidden="true"></canvas>
      <span><h3>${esc(t.name)}</h3><p>${esc(t.blurb)}</p></span>
      <span class="go">${esc(L.open)} <i>→</i></span>
    </button>`).join("");
  return `<p class="eyebrow">${esc(T.ui.labsKicker)}</p><h1 class="page" id="viewTitle" tabindex="-1">${esc(T.ui.labsTitle)}</h1><p class="lede">${esc(L.lede)}</p>
    <div class="lab-home">
      <nav class="lab-rail" aria-label="${esc(T.ui.labsTitle)}">${rail}</nav>
      <div class="lab-main">
        <h2 class="lab-cat"><span>${esc(cat.name)}</span><small>${esc(cat.about)}</small></h2>
        <div class="lab-tools">${tools}</div>
        ${course(cat.id)}
      </div>
    </div>`;
}

// Python labs and challenges of the modules that belong to this category
function course(catId) {
  const L = T.labs;
  let out = "";
  MODS.forEach((m, mi) => {
    if (MOD_CAT[mi] !== catId) return;
    let rows = "";
    m.lessons.forEach((ls, li) => {
      if (!lessonReady(mi, li) || !ls.lab) return;
      [["lab", ls.lab], ["challenge", ls.challenge]].forEach(([id, block]) => {
        if (!block) return;
        const pi = PART_IX[id], locked = !lessonUnlocked(mi, li), done = isDone(mi, li, pi);
        rows += `<button class="cl-row ${locked ? "lock" : ""}" type="button" data-go="part-${mi}-${li}-${pi}">
          <b>${esc(ls.title)}</b><span class="chip">${esc(T.parts[pi].name)}${block.local ? " · " + esc(T.ui.localSetup) : block.runnable === false ? " · " + esc(T.ui.lessonStatus[4]) : ""}</span>
          <span class="meta">${done ? T.ui.doneWord : "+" + XP[id] + " XP"}</span></button>`;
      });
    });
    if (rows) out += `<div class="course-mod"><h4>${esc(m.title)}</h4>${rows}</div>`;
  });
  if (!out) return "";
  return `<section class="lab-course"><h2 class="lab-cat"><span>${esc(L.course)}</span><small>${esc(L.courseNote)}</small></h2>${out}</section>`;
}
