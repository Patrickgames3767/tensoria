// "Progress" screen — My Learning: continue card, stats, phases, achievements, history
import { esc } from "../core/dom.js?v=32";
import { head } from "../components/head.js?v=32";
import { meter } from "../components/meter.js?v=32";
import { T } from "../i18n/index.js?v=32";
import { PHASES } from "../data/meta.js?v=32";
import { BADGES } from "../data/datasets.js?v=32";
import { MODS } from "../data/modules.js?v=32";
import { S, allParts, partCount, isDone, lessonDone, lessonReady, lessonUnlocked } from "../core/store.js?v=32";
import { level } from "../core/progress.js?v=32";

function findNext() {
  // первый доступный незакрытый урок по порядку трека
  for (let mi = 0; mi < MODS.length; mi++) {
    if (MODS[mi].ready === false) continue;
    for (let li = 0; li < MODS[mi].lessons.length; li++) {
      if (!lessonReady(mi, li)) continue;
      if (!lessonUnlocked(mi, li)) break;
      if (!lessonDone(mi, li)) {
        const d = MODS[mi].lessons[li];
        return { mi, li, title: d.title, mod: MODS[mi].title };
      }
    }
  }
  return null;
}

export function viewProgress() {
  const total = allParts();
  const pct = Math.round(total.done / total.total * 100);
  const next = findNext();
  const doneLessons = MODS.reduce((acc, m, mi) => acc + m.lessons.filter((_, li) => lessonDone(mi, li)).length, 0);
  const labsDone = Object.keys(S.done).filter((k) => k.endsWith("-3") || k.endsWith("-4")).length; // lab=3, challenge=4 части
  const quizzes = Object.keys(S.quiz || {}).map((k) => S.quiz[k]);
  const avgQuiz = quizzes.length ? Math.round(quizzes.reduce((a, q) => a + q.c / q.t, 0) / quizzes.length * 100) : null;

  // собранные библиотеки: из завершённых модулей
  const libs = new Set();
  MODS.forEach((m, mi) => {
    if (lessonDone(mi, 0)) (m.tech || []).forEach((t) => libs.add(t));
  });

  const nextCard = next
    ? `<div class="nextcard"><h3>${T.ui.continueLearning}</h3>` +
      `<p>${esc(next.mod)} · ${esc(next.title)}</p>` +
      `<button class="primary" type="button" data-go="lesson-${next.mi}-${next.li}">${T.ui.goLesson} →</button></div>`
    : `<div class="nextcard"><h3>${T.ui.overallProgress} 100%</h3><p>${T.ui.trackComplete}</p></div>`;
  const certCard = `<div class="nextcard cert-row"><h3>${T.ui.certTitle}</h3><button class="ghost" type="button" data-go="cert">${T.ui.certTitle} →</button></div>`;

  const stats = `<div class="statrow">
    <div class="stat"><b>${pct}%</b><span>${T.ui.overallProgress}</span></div>
    <div class="stat"><b>${S.xp}</b><span>XP · ${T.ui.level(level())}</span></div>
    <div class="stat"><b>${doneLessons}</b><span>${T.ui.lessonsPlural(doneLessons)}</span></div>
    <div class="stat"><b>${labsDone}</b><span>${T.ui.labsTitle}</span></div>
    ${avgQuiz !== null ? `<div class="stat"><b>${avgQuiz}%</b><span>${T.ui.quizScore("", "").split(":")[0] || "Quiz"}</span></div>` : ""}
  </div>`;

  const phases = `<div class="mcard"><h4>${T.ui.phaseProgress}</h4>` + PHASES.map((ph) => {
    let d = 0, t = 0;
    ph.mods.forEach((mi) => { const c = partCount(mi); d += c.done; t += c.total; });
    const p = t ? Math.round(d / t * 100) : 0;
    return `<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px"><span>${esc(ph.name)}</span><span style="color:var(--dim)">${p}%</span></div>${meter(p)}</div>`;
  }).join("") + `</div>`;

  const ach = BADGES.map((b) => `<li class="${S.badges.includes(b.id) ? "on" : ""}"><b>${esc(b.t)}</b><span>${esc(b.d)}</span></li>`).join("");

  const libChips = libs.size
    ? `<div class="techchips">${[...libs].map((l) => `<span>${esc(l)}</span>`).join("")}</div>`
    : `<p style="color:var(--dim);font-size:12.5px;margin:0">${T.ui.noLibsYet}</p>`;

  const history = (S.log || []).slice(0, 10).map((h) =>
    `<div class="histrow"><b>${esc(h.l)} <span style="color:var(--dim)">· ${esc(h.p)}</span></b><span>${esc(h.d)}</span></div>`).join("") ||
    `<p style="color:var(--dim);font-size:12.5px">${T.ui.historyEmpty}</p>`;

  return head(T.ui.trackPct(pct), T.ui.myLearning, "") +
    nextCard + certCard + stats +
    `<div class="mgrid">
      <div>
        ${phases}
        <div class="mcard"><h4>${T.ui.librariesLearned}</h4>${libChips}</div>
        <div class="mcard"><h4>${T.ui.history}</h4>${history}</div>
      </div>
      <aside class="mside">
        <div class="mcard"><h4>${T.ui.achievements}</h4><ul class="ach">${ach}</ul></div>
      </aside>
    </div>`;
}
