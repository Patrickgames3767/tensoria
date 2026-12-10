// "Project Lab": the catalogue of the course projects and a separate workspace for each one.
// Browser projects run in Pyodide on a built-in dataset and are graded by the labels they print;
// machine projects (PyTorch, a GPU, external APIs) get the starter file, a stage checklist and a self-reported result.
import { $, esc } from "../core/dom.js?v=32";
import { head } from "../components/head.js?v=32";
import { T } from "../i18n/index.js?v=34";
import { PROJECTS } from "../data/datasets.js?v=34";
import { MODS } from "../data/modules.js?v=34";
import { pjData, pjCanvases, PJ_TEMPLATES, PJ_XP, PJ_TAIL } from "../data/projectlabs.js?v=34";
import { S, save, moduleUnlocked } from "../core/store.js?v=34";
import { state, session } from "../core/state.js?v=34";
import { completeProject } from "../core/progress.js?v=34";
import { hasIDE, getCode } from "../components/ide.js?v=34";
import { loadPy } from "../core/pyodide.js?v=34";
import { toast } from "../components/toast.js?v=32";
import { ctx2d, CLASS_A, CLASS_B } from "../labs/draw.js?v=32";

const pad2 = (n) => String(n).padStart(2, "0");
const isBrowser = (i) => PROJECTS[i].mode === "browser";
const inProject = () => state.view === "portfolio" && state.project >= 0;
// what is remembered about project i: code and the last checks (browser), ticked stages / result / date (machine)
function rec(i) {
  const r = S.projects[i];
  return r && typeof r === "object" ? r : (S.projects[i] = {});
}

export function viewPortfolio() {
  return state.project >= 0 && PROJECTS[state.project] ? workspace(state.project) : catalogue();
}
// the browser tab title of an open project
export function portfolioTitle() {
  const p = PROJECTS[state.project];
  return p ? p.name : T.ui.portTitle;
}

function catalogue() {
  const J = T.pj;
  const rows = PROJECTS.map((p, i) => {
    const mi = p.mod - 1, open = moduleUnlocked(mi), r = S.projects[i] || {};
    const total = (p.checks || []).length || p.stages.length;
    const got = isBrowser(i) ? (Array.isArray(r.ok) ? r.ok.filter(Boolean).length : 0) : (Array.isArray(r.st) ? r.st.length : 0);
    const tail = r.done ? `<span class="pj-state ok">${esc(J.done)}</span>`
      : open ? `<span class="pj-state">${got ? esc(J.inProgress) + " " + got + "/" + total : esc(J.open)}</span><i class="pj-arrow">→</i>`
      : `<span class="pj-state dim">${esc(J.opensWith(MODS[mi].title))}</span>`;
    return `<button class="pj-row${open ? "" : " lock"}" type="button" data-go="${open ? "project-" + i : "module-" + mi}">
      <i class="pj-num">${pad2(i + 1)}</i>
      <span class="pj-main"><b>${esc(p.name)}</b><span>${esc(p.desc)}</span></span>
      <span class="pj-meta"><span class="chip">${esc(MODS[mi].title)}</span><span class="chip">${esc(isBrowser(i) ? J.inBrowser : J.onMachine)}</span><span class="chip">${esc(T.ui.diffNames[(p.diff || 1) - 1])}</span></span>
      ${tail}
    </button>`;
  }).join("");
  const done = PROJECTS.filter((_, i) => (S.projects[i] || {}).done).length;
  return head(T.ui.portTitle, T.ui.portKicker, T.ui.portLede) + `<p class="pj-sum">${esc(J.summary(done, PROJECTS.length))}</p><div class="pj-list">${rows}</div>`;
}

// stage k of a browser project is done when every check that belongs to it passed
function stageDone(checks, passed, k) {
  const own = checks.filter((c) => c.s === k);
  return own.length > 0 && own.every((c) => passed[checks.indexOf(c)]);
}

function workspace(i) {
  const P = PROJECTS[i], J = T.pj, D = pjData(i), browser = !!D, m = MODS[P.mod - 1], r = rec(i);
  const code = browser ? (typeof r.code === "string" ? r.code : P.starter) : (PJ_TEMPLATES[i] || "");
  session.starter = browser ? P.starter : code;
  session.hydrate = code;
  const checks = browser ? D.checks : [], n = checks.length;
  const passed = browser && Array.isArray(r.ok) ? r.ok : [];
  const got = browser ? passed.filter(Boolean).length : (Array.isArray(r.st) ? r.st.length : 0);
  const score = browser
    ? (!passed.length ? J.notRun : got === n ? J.passed(n) : J.partial(got, n))
    : (r.done ? J.done : got + " / " + P.stages.length + " · " + J.stepsToggle);
  const list = browser
    ? checks.map((c, k) => `<li class="${passed[k] ? "ok" : passed.length ? "bad" : ""}" data-s="${c.s}"><i></i>${esc(P.checks[k])}</li>`).join("")
    : (P.criteria || []).map((c) => `<li><i></i>${esc(c)}</li>`).join("");
  const crit = browser && P.criteria && P.criteria.length ? `<h5>${esc(J.codeQuality)}</h5><ul class="pj-checks plain">${P.criteria.map((c) => `<li><i></i>${esc(c)}</li>`).join("")}</ul>` : "";
  const steps = P.stages.map((s, k) => {
    const on = browser ? stageDone(checks, passed, k) : (r.st || []).includes(k);
    return `<button class="pj-step${on ? " done" : ""}" type="button" data-go="pjstage-${k}"><i>${on ? "✓" : pad2(k + 1)}</i><span>${esc(s)}</span></button>`;
  }).join("");
  const ds = P.dataset || {};
  let preview = `<p class="pj-note">${esc(ds.note || "")}</p>`;
  if (browser) {
    if (D.preview) preview = D.preview + preview;
    else if (i === 1) preview = `<canvas id="pj-img" width="300" height="300" aria-label="img"></canvas>` + preview;
    else if (i === 4) preview = `<canvas id="pj-moons" width="300" height="210" aria-label="moons"></canvas><p class="pj-note">${esc(J.moonLegend)}</p>` + preview;
  } else if (ds.url) preview = `<a class="btn" href="${esc(ds.url)}" target="_blank" rel="noopener">${esc(ds.title)} ↗</a>` + preview;
  const tags = (P.know || []).map((k) => `<span class="chip">${esc(k)}</span>`).join("");
  const brief = `<p class="pj-goal">${esc(P.goal)}</p>` + (P.brief || []).map((p) => `<p>${esc(p)}</p>`).join("");
  const bar = `<div class="bar"><span>${esc(P.file)}</span><button class="codecopy" type="button" data-go="copycode">${T.ui.copy}</button>` +
    (browser ? "" : `<button class="codecopy" type="button" data-go="pjdl">${esc(J.download)}</button>`) + `</div>`;
  const main = browser
    ? `<div class="code">${bar}<div id="src" class="ide"></div><div class="vsbar"><span id="pos">${T.ui.lineCol(1, 1)}</span><span>Spaces: 4</span><span>Python</span><span>UTF-8</span></div>
        <div class="runbar"><button class="primary" type="button" id="pjRun" data-go="pjrun">${esc(J.run)}</button><button class="ghost" type="button" data-go="pjreset">${esc(J.reset)}</button><span class="lab-status" id="pjStatus">${esc(J.idle)}</span></div></div>
      <div class="pj-grid">
        <section class="panel"><div class="panel-head"><h4>${esc(J.output)}</h4><span id="pjTime"></span></div><pre id="pjOut"></pre></section>
        <section class="panel"><div class="panel-head"><h4>${esc(J.charts)}</h4><span id="pjFigN"></span></div><div class="pj-figs" id="pjFigs"><p class="lab-empty">${esc(J.noCharts)}</p></div></section>
      </div>`
    : `<div class="code">${bar}<div id="src" class="ide" data-ro="1"></div></div>
      <div class="pj-form"><p class="pj-note">${esc(J.machineNote)}</p>
        <label for="pjResult">${esc(J.result)}</label>
        <div class="pj-send"><input id="pjResult" type="text" value="${esc(typeof r.res === "string" ? r.res : "")}" placeholder="${esc(J.resultPh)}" autocomplete="off"><button class="btn pri" type="button" data-go="pjsend">${esc(J.submit)}</button></div>
        <p class="lab-status" id="pjMsg"></p></div>`;
  return `<div class="lab-top">
      <button class="back" type="button" data-go="portfolio">${esc(J.back)}</button>
      <div class="lab-title"><span class="chip">${esc(m.title)}</span><span class="chip">${esc(browser ? J.inBrowser : J.onMachine)}</span><h1 class="page" id="viewTitle" tabindex="-1">${esc(P.name)}</h1></div>
    </div>
    <div class="pj-body">
      <aside class="pj-side">
        <section class="panel"><div class="panel-head"><h4>${esc(J.task)}</h4><span>+${PJ_XP} XP</span></div><div class="panel-body pj-brief">${brief}${tags ? `<div class="chips pj-know">${tags}</div>` : ""}</div></section>
        <section class="panel"><div class="panel-head"><h4>${esc(J.data)}</h4><span>${esc(ds.title || "")}${browser && D.rows ? " · " + D.rows : ""}</span></div><div class="panel-body">${preview}</div></section>
        <section class="panel"><div class="panel-head"><h4>${esc(J.accept)}</h4><span id="pjScore">${esc(score)}</span></div><div class="panel-body"><ul class="pj-checks" id="pjChecks">${list}</ul>${crit}</div></section>
      </aside>
      <div class="pj-main">
        <ol class="pj-steps">${steps}</ol>
        ${main}
      </div>
    </div>`;
}

// the canvas previews of the Dataset panel (the editor is mounted by render.js)
export function mountProject() {
  const i = state.project, C = pjCanvases(i);
  if (!C || !$("pj-img") && !$("pj-moons")) return;
  if (C.img) {
    const cv = $("pj-img"), c = ctx2d(cv), w = cv.clientWidth, h = cv.clientHeight, off = document.createElement("canvas");
    off.width = off.height = C.n;
    const oc = off.getContext("2d"), id = oc.createImageData(C.n, C.n);
    C.img.forEach((v, k) => { id.data[k * 4] = id.data[k * 4 + 1] = id.data[k * 4 + 2] = Math.round(v * 255); id.data[k * 4 + 3] = 255; });
    oc.putImageData(id, 0, 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(off, 0, 0, w, h);
  }
  if (C.train) {
    const cv = $("pj-moons"), c = ctx2d(cv), w = cv.clientWidth, h = cv.clientHeight, all = C.train.X.concat(C.test.X);
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    const x0 = Math.min(...xs) - 0.2, x1 = Math.max(...xs) + 0.2, y0 = Math.min(...ys) - 0.2, y1 = Math.max(...ys) + 0.2;
    const px = (x) => 8 + (x - x0) / (x1 - x0) * (w - 16), py = (y) => h - 8 - (y - y0) / (y1 - y0) * (h - 16);
    c.lineWidth = 1;
    const draw = (set, fill) => set.X.forEach((p, k) => {
      c.beginPath(); c.arc(px(p[0]), py(p[1]), 4, 0, Math.PI * 2);
      if (fill) { c.fillStyle = set.y[k] ? CLASS_A : CLASS_B; c.fill(); }
      else { c.strokeStyle = set.y[k] ? CLASS_A : CLASS_B; c.stroke(); }
    });
    draw(C.train, true); draw(C.test, false);
  }
}

// ---- running and grading a browser project ----
let pjBusy = false;
function grade(i, D, raw) {
  const lines = raw.split("\n"), figs = lines.filter((l) => l.startsWith("__PJ_FIG__")).map((l) => l.slice(9));
  const out = lines.filter((l) => !l.startsWith("__PJ_FIG__")).join("\n").trim();
  if ($("pjOut")) $("pjOut").textContent = out || T.ui.emptyOutput;
  const box = $("pjFigs");
  if (box) {
    if (figs.length) box.innerHTML = figs.map((f) => `<img src="data:image/png;base64,${f}" alt="">`).join("");
    else if (!box.querySelector(".lab-empty")) box.innerHTML = `<p class="lab-empty">${esc(T.pj.noCharts)}</p>`;
    if ($("pjFigN")) $("pjFigN").textContent = figs.length ? figs.length + " PNG" : "";
  }
  const res = D.checks.map((c) => { let ok = false; try { ok = !!c.t({ lines, text: out, figs: figs.length, ref: D.ref }); } catch (e) {} return ok; });
  paint(i, res);
}
// checks list, stage chips and the score line from the result of a run
function paint(i, res) {
  const D = pjData(i), P = PROJECTS[i], r = rec(i), n = D.checks.length, got = res.filter(Boolean).length;
  r.ok = res; save();
  document.querySelectorAll("#pjChecks > li").forEach((li, k) => { li.classList.toggle("ok", !!res[k]); li.classList.toggle("bad", !res[k]); });
  document.querySelectorAll(".pj-step").forEach((b, k) => b.classList.toggle("done", stageDone(D.checks, res, k)));
  const score = $("pjScore");
  if (score) score.textContent = got === n ? T.pj.passed(n) : T.pj.partial(got, n);
  if (got === n) completeProject(i);
}

export async function runProject() {
  const i = state.project, D = pjData(i);
  const btn = $("pjRun"), st = $("pjStatus"), out = $("pjOut");
  if (!D || !btn || pjBusy) return;
  if (!hasIDE()) { if (st) st.textContent = T.ui.editorLoading; return; }
  const code = getCode();
  rec(i).code = code; save();                       // the work survives navigation and a page reload
  const alive = () => inProject() && state.project === i && $("pjRun");
  pjBusy = true; btn.disabled = true;
  if (out) { out.textContent = ""; out.classList.remove("bad"); }
  const chunks = [], t0 = performance.now();
  try {
    try {
      const py = await loadPy(st);
      if (!alive()) return;
      py.setStdout({ batched: (s) => chunks.push(s) });
      py.setStderr({ batched: (s) => chunks.push(s) });
      const ns = py.toPy({});                        // a fresh namespace: nothing leaks from an earlier run
      try {
        ns.set("__PJ_DATA__", JSON.stringify(D.data));
        st.textContent = T.ui.loadingPackages;
        await py.loadPackagesFromImports(D.prelude + "\n" + code);
        st.textContent = T.ui.running;
        py.runPython(D.prelude, { globals: ns });
        await py.runPythonAsync(code, { globals: ns });
      } finally {
        ns.destroy();
        try { py.runPython(PJ_TAIL); } catch (e) {} // matplotlib's own savefig/show back for the lesson labs
      }
    } catch (e) {
      if (!alive()) return;
      const msg = String((e && e.message) || e);
      if (msg === T.ui.cantLoad || msg === T.ui.needLocalServer) { st.textContent = msg; return; }
      // the labels printed before the error are still graded: it shows what is already right
      out.textContent = msg.split("\n").slice(-8).join("\n"); out.classList.add("bad");
    }
    if (!alive()) return;
    $("pjTime").textContent = ((performance.now() - t0) / 1000).toFixed(1) + " s";
    grade(i, D, chunks.join("\n"));               // Pyodide hands over one line per chunk, without the line break
    st.textContent = "Ctrl + Enter";
  } finally {
    pjBusy = false; btn.disabled = false;
  }
}

// ---- stages, the starter download and the submission of the machine projects ----
// browser project: a click on a stage focuses the checks of that stage in the acceptance list
export function selectStage(k) {
  const b = document.querySelector(`.pj-step[data-go="pjstage-${k}"]`);
  if (!b) return;
  const on = !b.classList.contains("on");
  document.querySelectorAll(".pj-step").forEach((x) => x.classList.toggle("on", on && x === b));
  document.querySelectorAll("#pjChecks > li").forEach((li) => li.classList.toggle("off", on && +li.dataset.s !== k));
}
// machine project: a click on a stage ticks it off
export function toggleStage(k) {
  const i = state.project, r = rec(i), st = Array.isArray(r.st) ? r.st : [], at = st.indexOf(k);
  if (at < 0) st.push(k); else st.splice(at, 1);
  st.sort((a, b) => a - b);
  r.st = st; save();
  const b = document.querySelector(`.pj-step[data-go="pjstage-${k}"]`);
  if (b) {
    const on = at < 0;
    b.classList.toggle("done", on);
    b.querySelector("i").textContent = on ? "✓" : pad2(k + 1);
    const P = PROJECTS[i], score = $("pjScore");
    if (score && !r.done) score.textContent = st.length + " / " + P.stages.length + " · " + T.pj.stepsToggle;
  }
}
export function downloadStarter() {
  const P = PROJECTS[state.project], text = PJ_TEMPLATES[state.project] || "";
  if (!text) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/x-python" }));
  a.download = P.file;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function submitProject(el) {
  const i = state.project, P = PROJECTS[i], r = rec(i), res = ($("pjResult") || {}).value || "";
  const msg = $("pjMsg"), total = P.stages.length, n = (r.st || []).length;
  if (!r.done && (n < total || !res.trim())) { if (msg) msg.textContent = T.pj.needStages; return; }
  r.res = res.trim();
  const first = completeProject(i);
  if (msg) msg.textContent = first ? T.pj.submitted(r.date) : T.pj.resultSaved;
  const score = $("pjScore");
  if (score) score.textContent = T.pj.done;
}
// the editor text of the open browser project goes to storage before the screen changes
export function saveProjectCode() {
  if (!inProject() || !isBrowser(state.project) || !hasIDE()) return;
  const i = state.project, code = getCode();
  if (code !== rec(i).code) { rec(i).code = code; save(); }
}
addEventListener("beforeunload", saveProjectCode);
