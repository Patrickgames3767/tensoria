// Навигация: диспетчер кликов по data-go, переходы между экранами и частями
import { state, session } from "./state.js?v=34";
import { PARTS, XP } from "../data/meta.js?v=34";
import { MODS } from "../data/modules.js?v=34";
import { isDone, lessonUnlocked, lessonReady, moduleDone } from "./store.js?v=34";
import { completePart } from "./progress.js?v=34";
import { render } from "./render.js?v=34";
import { runCode, onOpt, revealHint, verifyLocalExercise } from "../views/lesson.js?v=34";
import { resetIDE, copyCode } from "../components/ide.js?v=34";
import { saveProjectCode, runProject, selectStage, toggleStage, downloadStarter, submitProject } from "../views/portfolio.js?v=34";
import { PROJECTS } from "../data/datasets.js?v=34";
import { profileAction } from "../views/profile.js?v=34";
import { switchLang } from "../components/sidebar.js?v=34";
import { enterApp, exitApp, isInside } from "../views/intro.js?v=34";
import { toast } from "../components/toast.js?v=32";
import { T } from "../i18n/index.js?v=34";
import { catalogURL } from "../views/datasets.js?v=34";

export function advance() {
  if (state.part < PARTS.length - 1) { state.part++; render(); return; }
  const lessons = MODS[state.mod].lessons;
  const next = state.lesson + 1;
  if (next < lessons.length && lessonReady(state.mod, next) && lessonUnlocked(state.mod, next)) {
    openLesson(state.mod, next);
    return;
  }
  state.view = "module";
  render();
}
export function openLesson(mi, li) {
  state.view = "lesson"; state.mod = mi; state.lesson = li;
  const first = PARTS.findIndex((_, pi) => !isDone(mi, li, pi));
  state.part = first === -1 ? 0 : first;
  render();
}
function tryLesson(mi, li) {
  if (!lessonReady(mi, li)) { toast(T.ui.inPrepToast); return; }
  if (!lessonUnlocked(mi, li)) { toast(T.ui.lockedToast); return; }
  if (!isInside()) { state.view = "lesson"; state.mod = mi; state.lesson = li; state.part = 0; enterApp(); } else openLesson(mi, li);
  return true;
}
// the auth window lets a guest or a freshly signed-in user in
document.addEventListener("tensoria:enter", () => { if (!isInside()) enterApp(); });

export function onClick(e) {
  // close any other open dropdown (language, account) and the account menu after a choice in it
  const dd = e.target.closest("details.lang-dd, details.acct-dd");
  const picked = e.target.closest(".acct-menu [data-go]");
  document.querySelectorAll("details[open].lang-dd, details[open].acct-dd").forEach((d) => { if (d !== dd || picked) d.removeAttribute("open"); });
  const t = e.target.closest("[data-go]");
  if (!t) return;
  const v = t.dataset.go;
  // leaving an open project: the editor text goes to storage first
  if (state.project >= 0 && v !== "copycode" && !v.startsWith("pj")) saveProjectCode();
  if (v === "intro") { exitApp(); return; }
  if (v === "app") { enterApp(); return; }
  if (v === "lang") { switchLang(t.dataset.to); return; }
  if (v === "credit") {
    // в quiz части зачёт возможен только после всех ответов (кнопка Continue)
    const qg = document.getElementById("quizGo");
    if (PARTS[state.part].id === "quiz" && (!qg || qg.hidden)) return;
    completePart(XP[PARTS[state.part].id]);
    advance();
    return;
  }
  if (v === "next") { advance(); return; }
  if (v === "run") { runCode(); return; }
  if (v === "verify-local") { verifyLocalExercise(); return; }
  if (v === "reset") { resetIDE(); return; }
  if (v === "copycode") { copyCode(); return; }
  // Project Lab workspace
  if (v === "pjrun") { runProject(); return; }
  if (v === "pjreset") { resetIDE(); return; }
  if (v === "pjdl") { downloadStarter(); return; }
  if (v === "pjsend") { submitProject(t); return; }
  if (v.startsWith("pjstage-")) { const k = +v.slice(8); if (PROJECTS[state.project] && PROJECTS[state.project].mode === "browser") selectStage(k); else toggleStage(k); return; }
  if (v === "hintplus") { revealHint(); return; }
  if (v === "dcat") { state.dcat = +t.dataset.i; render(); return; }
  if (v.startsWith("pf-")) { profileAction(v.slice(3), t); return; }
  if (v.startsWith("opt-")) {
    const [qi, oi] = v.slice(4).split("-").map(Number);
    onOpt(qi, oi);
    return;
  }
  if (v === "datasets") { location.assign(catalogURL); return; }
  if (v === "program" || v === "progress" || v === "labs" || v === "portfolio" || v === "cert" || v === "profile") {
    if (v === "labs") { state.lab = ""; state.labReturn = ""; }
    if (v === "portfolio") state.project = -1;
    state.view = v; if (isInside()) render(); else enterApp(); return;
  }
  // lab environment: category of the lab list, or an instrument opened in its own workspace
  if (v.startsWith("labcat-")) { state.labcat = T.labs.cats[+v.slice(7)].id; state.lab = ""; state.view = "labs"; if (isInside()) render(); else enterApp(); return; }
  if (v.startsWith("lab-") || v.startsWith("lesson-tool-")) {
    const fromLesson = v.startsWith("lesson-tool-") && state.view === "lesson";
    const id = v.slice(fromLesson ? "lesson-tool-".length : "lab-".length);
    const tool = T.labs.toolList.find((entry) => entry.id === id);
    if (!tool) return;
    state.labReturn = fromLesson ? `part-${state.mod}-${state.lesson}-${state.part}` : "";
    state.labcat = tool.cat;
    state.lab = id;
    state.view = "labs";
    if (isInside()) render(); else enterApp();
    return;
  }
  // Project Lab: a project opens in its own workspace once its module is finished
  if (v.startsWith("project-")) {
    const p = PROJECTS[+v.slice(8)];
    if (p && moduleDone(p.mod - 1)) { state.project = +v.slice(8); state.view = "portfolio"; if (isInside()) render(); else enterApp(); }
    return;
  }
  if (v.startsWith("module-")) { state.view = "module"; state.mod = +v.slice(7); if (isInside()) render(); else enterApp(); return; }
  if (v.startsWith("lesson-")) {
    const [mi, li] = v.slice(7).split("-").map(Number);
    tryLesson(mi, li);
    return;
  }
  if (v.startsWith("part-")) {
    const [mi, li, pi] = v.slice(5).split("-").map(Number);
    if (PARTS[pi] && tryLesson(mi, li)) { state.part = pi; render(); }
    return;
  }
  if (v.startsWith("step-")) {
    const pi = +v.slice(5);
    if (pi >= 0 && pi < PARTS.length) { state.part = pi; render(); }
  }
}
