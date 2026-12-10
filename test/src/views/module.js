// Module screen: lesson list with statuses + module info card
import { esc } from "../core/dom.js?v=32";
import { head } from "../components/head.js?v=32";
import { meter } from "../components/meter.js?v=32";
import { T, LANG } from "../i18n/index.js?v=34";
import { PARTS, PHASES, ROMAN } from "../data/meta.js?v=34";
import { MODS } from "../data/modules.js?v=34";
import { state } from "../core/state.js?v=34";
import { isDone, lessonDone, lessonReady, lessonUnlocked, moduleUnlocked, partCount } from "../core/store.js?v=34";
import { pad } from "../core/progress.js?v=34";

function lessonStatus(mi, li) {
  if (!lessonReady(mi, li)) return { cls: "lock", text: T.ui.lessonStatus[4] };
  if (!lessonUnlocked(mi, li)) return { cls: "lock", text: T.ui.lessonStatus[3] };
  if (lessonDone(mi, li)) return { cls: "done", text: T.ui.lessonStatus[2] };
  const d = PARTS.filter((_, pi) => isDone(mi, li, pi)).length;
  if (d > 0) return { cls: "now", text: T.ui.lessonStatus[1] };
  return { cls: "", text: T.ui.lessonStatus[0] };
}

export function viewModule() {
  const m = MODS[state.mod];
  const c = partCount(state.mod);
  const inPrep = m.ready === false;
  const lessons = m.lessons.map((ls, li) => {
    const d = PARTS.filter((_, pi) => isDone(state.mod, li, pi)).length;
    const st = lessonStatus(state.mod, li);
    const go = lessonReady(state.mod, li) && lessonUnlocked(state.mod, li) ? `lesson-${state.mod}-${li}` : `lesson-${state.mod}-${li}`;
    return `<button class="lrow ${st.cls === "lock" ? "locked" : ""}" type="button" data-go="${go}">` +
      `<span class="lidx">${pad(li + 1)}</span>` +
      `<span class="lbody"><b>${esc(ls.title)}</b><span>${esc(ls.blurb || "")}</span></span>` +
      `<span class="lmeter">${meter(d / PARTS.length * 100)}</span>` +
      `<span class="lstat ${st.cls}">${st.text}</span></button>`;
  }).join("");
  const projectLink = m.project?.workspace !== undefined && moduleUnlocked(state.mod)
    ? `<button class="ghost" type="button" data-go="project-${m.project.workspace}">${T.pj.open} →</button>` : "";
  const side = inPrep
    ? `<div class="mcard"><h4>${T.ui.lessonStatus[4]}</h4><p style="color:var(--mute);font-size:13px;line-height:1.6;margin:0">${esc(m.about)}</p></div>`
    : `<div class="mcard"><h4>${T.ui.outcomes}</h4><ul>${(m.outcomes || []).map((o) => `<li>${esc(o)}</li>`).join("")}</ul></div>` +
      `<div class="mcard"><h4>${T.ui.prereqs}</h4><ul>${(m.prereqs || []).map((o) => `<li>${esc(o)}</li>`).join("")}</ul></div>` +
      `<div class="mcard"><h4>${T.ui.techUsed}</h4><div class="techchips">${(m.tech || []).map((t) => `<span>${esc(t)}</span>`).join("")}</div></div>` +
      (m.project ? `<div class="mcard"><h4>${T.ui.moduleProject}</h4><ul><li><b style="color:#f4f6f8">${esc(m.project.name)}</b> — ${esc(m.project.desc)}</li></ul>${projectLink}</div>` : "");
  const pilot = LANG === "ru" && state.mod === 5
    ? `<a class="lrow" href="../m06-pilot/" style="text-decoration:none">
        <span class="lidx" aria-hidden="true">→</span>
        <span class="lbody"><b>Как сеть учится</b><span>Интерактивный маршрут · 5 станций с проверкой на Python</span></span>
      </a>`
    : "";
  const ph = PHASES[m.phase] || PHASES[0];
  return `<button class="back" type="button" data-go="program">${T.ui.backProgram}</button>` +
    head(T.ui.moduleOf(state.mod + 1) + " · " + T.ui.phaseN(ROMAN[m.phase], ph.name), m.title, m.about) +
    `<p class="sub">${T.ui.lessonsPlural(m.lessons.length)} · ${T.ui.ofParts(c.done, c.total)}</p>` +
    `<div class="mgrid"><div>${pilot}${lessons}</div><aside class="mside">${side}</aside></div>`;
}
