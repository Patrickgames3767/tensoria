// Центральный рендер: собирает активный экран, монтирует IDE, обновляет хром
import { $ } from "./dom.js?v=32";
import { state, session } from "./state.js?v=34";
import { MODS } from "../data/modules.js?v=34";
import { paintChrome } from "../components/sidebar.js?v=34";
import { mountIDE, disposeIDE } from "../components/ide.js?v=34";
import { bindFigs } from "../components/figures.js?v=34";
import { mountSims } from "../components/sims.js?v=34";
import { mountExplain } from "../components/explain.js?v=34";
import { mountLabs, disposeLabs } from "../labs/index.js?v=34";
import { reveal } from "../motion/reveal.js?v=32";
import { T } from "../i18n/index.js?v=34";
import { viewProgram } from "../views/program.js?v=34";
import { viewModule } from "../views/module.js?v=34";
import { viewLesson } from "../views/lesson.js?v=34";
import { viewProgress } from "../views/progress.js?v=34";
import { viewLabs } from "../views/labs.js?v=34";
import { viewData, mountData } from "../views/datasets.js?v=34";
import { viewPortfolio, portfolioTitle, mountProject } from "../views/portfolio.js?v=34";
import { viewCert } from "../views/cert.js?v=34";
import { viewProfile } from "../views/profile.js?v=34";

const views = { program: viewProgram, module: viewModule, lesson: viewLesson, progress: viewProgress, labs: viewLabs, datasets: viewData, portfolio: viewPortfolio, cert: viewCert, profile: viewProfile };
let paintKey = "";
export function render() {
  // a lab instrument or an open project takes the full width of the window
  const wide = (state.view === "labs" && !!state.lab) || (state.view === "portfolio" && state.project >= 0);
  const token = state.view + ":" + state.mod + ":" + state.lesson + ":" + state.part + ":" + state.lab + ":" + state.project;
  const jump = token !== paintKey;
  paintKey = token;
  paintChrome();
  const titles = { program: T.ui.programTitle, progress: T.ui.myLearning, labs: T.ui.labsTitle, datasets: T.ui.dataTitle, portfolio: portfolioTitle(), cert: T.ui.certTitle, profile: T.profile.title, module: MODS[state.mod].title, lesson: MODS[state.mod].lessons[state.lesson]?.title };
  document.title = (state.view === "labs" && state.lab ? (T.labs.toolList.find((t) => t.id === state.lab) || {}).name + " — " : "") + titles[state.view] + " — Tensoria";
  disposeIDE();
  disposeLabs();
  if (session.artifactURL) URL.revokeObjectURL(session.artifactURL);
  session.artifactURL = null;
  session.hydrate = null;
  $("main").innerHTML = `<div class="view${wide ? " wide" : ""}">${views[state.view]()}</div>`;
  $("main").classList.toggle("labpad", wide);
  if (session.hydrate != null && $("src")) mountIDE($("src"), session.hydrate, $("src").dataset.ro === "1");
  mountProject();
  if (location.protocol === "file:" && $("status")) $("status").textContent = T.ui.fileNote;
  bindFigs();
  mountSims();
  mountExplain();
  mountLabs();
  mountData($("main"));
  reveal($("main"));
  if (jump) {
    $("main").scrollTop = 0;
    const h = $("viewTitle");
    if (h) h.focus({ preventScroll: true });
  }
}
