// "Program" screen: the academy map — five phases, eleven modules
import { esc } from "../core/dom.js?v=32";
import { head } from "../components/head.js?v=32";
import { meter } from "../components/meter.js?v=32";
import { T } from "../i18n/index.js?v=34";
import { PHASES, ROMAN } from "../data/meta.js?v=34";
import { MODS } from "../data/modules.js?v=34";
import { S, moduleDone, moduleUnlocked, partCount, allParts, lessonDone, lessonUnlocked, lessonReady } from "../core/store.js?v=34";
import { pad } from "../core/progress.js?v=34";

const instruments = ["tensor", "", "cnn", "ml", "vec", "net", "tensor", "cnn", "tf", "sample", "net"];
function illustration(mi) {
  if (mi === 1) return '<span class="sample-table" aria-hidden="true"><code>order_id　 qty　 price</code><code>1001　　　 2　　 12.50</code><code>1002　　　 1　　 24.00</code></span>';
  return '<canvas class="module-art" data-preview="' + instruments[mi] + '" aria-hidden="true"></canvas>';
}

function moduleCard(mi) {
  const m = MODS[mi];
  const c = partCount(mi);
  const pct = Math.round(c.done / c.total * 100);
  const inPrep = m.ready === false;
  const unlocked = moduleUnlocked(mi);
  let status;
  if (inPrep) status = `<span class="lstat lock">${T.ui.lessonStatus[4]}</span>`;
  else if (moduleDone(mi)) status = `<span class="lstat done">${T.ui.lessonStatus[2]}</span>`;
  else if (c.done > 0) status = `<span class="lstat now">${pct}%</span>`;
  else if (!unlocked) status = `<span class="lstat lock">${T.ui.lessonStatus[3]}</span>`;
  else status = `<span class="lstat">${T.ui.lessonStatus[0]}</span>`;
  return `<button class="mod" type="button" data-go="module-${mi}">` +
    `<span class="module-thumb">${illustration(mi)}</span><span class="lidx">${pad(mi + 1)}</span>` +
    `<span><span class="mt">${esc(m.title)}</span><span class="mb">${esc(m.blurb)}</span>${meter(pct)}</span>` +
    `<span class="mchip">${T.ui.lessonsPlural(m.lessons.length)}</span>` +
    status + `</button>`;
}

export function viewProgram() {
  const total = allParts();
  const pct = Math.round(total.done / total.total * 100);
  const phases = PHASES.map((ph, i) => {
    let d = 0, t = 0, nready = 0;
    ph.mods.forEach((mi) => {
      const c = partCount(mi);
      d += c.done; t += c.total;
      if (lessonReady(mi, 0)) nready++;
    });
    const p = t ? Math.round(d / t * 100) : 0;
    return `<section class="phase">
      <div class="phhead"><b>${T.ui.phaseN(ROMAN[i], ph.name)}</b><span>${esc(ph.result)}</span><span>${p}%</span></div>
      <div class="mcards">${ph.mods.map(moduleCard).join("")}</div>
    </section>`;
  }).join("");
  const ru = document.documentElement.lang === "ru";
  let next = "";
  for (const [mi, mod] of MODS.entries()) {
    const li = mod.lessons.findIndex((ls, index) => lessonReady(mi, index) && lessonUnlocked(mi, index) && !lessonDone(mi, index));
    if (li < 0) continue;
    next = `<section class="next-lesson"><div><p class="eyebrow">${ru ? "Следующий урок" : "Next lesson"} · ${pad(mi+1)}</p>
      <h2>${esc(mod.lessons[li].title)}</h2><p>${esc(mod.title)}</p>
      <button class="primary" data-go="lesson-${mi}-${li}">${ru ? "Открыть урок" : "Open lesson"} →</button></div>
      <div class="next-art">${mi === 0 ? '<div class="array-sheet" aria-hidden="true">'+Array.from({length:12},(_,i)=>'<i>'+i+'</i>').join('')+'</div><code>np.arange(12).reshape(3, 4)</code>' : illustration(mi)}</div></section>`;
    break;
  }
  return head(T.ui.trackPct(pct), T.ui.programTitle, T.ui.programLede) + next +
    `<div class="course-heading"><h2>${ru ? "Программа курса" : "Curriculum"}</h2><span>${T.ui.ofParts(total.done, total.total)} · ${T.ui.xpTotal(S.xp)}</span></div>${phases}`;
}