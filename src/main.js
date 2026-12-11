// Entry point: event wiring, hotkeys, restore-after-language-switch
import { state } from "./core/state.js?v=34";
import { render } from "./core/render.js?v=34";
import { onClick } from "./core/router.js?v=34";
import { setRunHandler } from "./components/ide.js?v=34";
import { runCode } from "./views/lesson.js?v=34";
import { runProject, saveProjectCode } from "./views/portfolio.js?v=34";
import { enterApp, isInside } from "./views/intro.js?v=34";
import { mountAuthUI } from "./components/auth-ui.js?v=34";
import { onAuthChange } from "./core/auth.js?v=34";

// Ctrl + Enter in the editor: a lesson lab or an open project
setRunHandler(() => (state.view === "portfolio" && state.project >= 0 ? runProject() : runCode()));
mountAuthUI();
onAuthChange(() => render()); // repaint after progress merge from the cloud

document.body.addEventListener("click", onClick);
addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !isInside() && e.target === document.body) enterApp();
  if (e.key === "Escape" && isInside() && state.view === "portfolio" && state.project >= 0) { saveProjectCode(); state.project = -1; render(); }
  else if (e.key === "Escape" && isInside() && state.view === "labs" && state.lab) { state.lab = ""; render(); }
  else if (e.key === "Escape" && isInside() && state.view === "lesson") { state.view = "module"; render(); }
  else if (e.key === "Escape" && isInside() && state.view === "module") { state.view = "program"; render(); }
});

// After a language switch: reopen the app on the same screen
try {
  const restore = sessionStorage.getItem("tensoria-restore");
  if (restore) {
    sessionStorage.removeItem("tensoria-restore");
    Object.assign(state, JSON.parse(restore));
    enterApp();
  }
} catch (e) { /* nothing to restore */ }
// Direct entry into the academy.
const requestedView = new URLSearchParams(location.search).get("view");
const sections = { academy: "program", labs: "labs", projects: "portfolio", progress: "progress", profile: "profile", certificate: "cert" };
if (Object.hasOwn(sections, requestedView) && !isInside()) {
  state.view = sections[requestedView];
  enterApp();
  document.getElementById("intro").hidden = true;
}
