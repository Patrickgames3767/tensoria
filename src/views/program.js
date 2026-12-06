// "Program" screen: the academy map — five phases, eleven modules
import { esc } from "../core/dom.js?v=31";
import { head } from "../components/head.js?v=31";
import { meter } from "../components/meter.js?v=31";
import { T } from "../i18n/index.js?v=31";
import { PHASES, ROMAN } from "../data/meta.js?v=31";
import { MODS } from "../data/modules.js?v=31";
import { S, moduleDone, moduleUnlocked, partCount, allParts, lessonReady } from "../core/store.js?v=31";
import { pad } from "../core/progress.js?v=31";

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
    `<span class="lidx">${pad(mi + 1)}</span>` +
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
  return head(T.ui.trackPct(pct), T.ui.programTitle, T.ui.programLede) +
    `<p class="sub">${T.ui.ofParts(total.done, total.total)} · ${T.ui.xpTotal(S.xp)}</p>` +
    `<div class="block">${phases}</div>`;
}
