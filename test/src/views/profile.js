// "Profile & settings": аккаунт, имя, пароль, язык, экспорт/импорт и сброс прогресса
import { $, esc } from "../core/dom.js?v=32";
import { head } from "../components/head.js?v=32";
import { T, LANG } from "../i18n/index.js?v=34";
import { S, save, resetProgress, allParts, lessonDone, initials, avatarFor } from "../core/store.js?v=34";
import { MODS } from "../data/modules.js?v=34";
import { level } from "../core/progress.js?v=34";
import { toast } from "../components/toast.js?v=32";
import { render } from "../core/render.js?v=34";

export function viewProfile() {
  const P = T.profile;
  const name = (S.name || "").trim();
  const total = allParts();
  const pct = total.total ? Math.round(total.done / total.total * 100) : 0;
  const lessons = MODS.reduce((acc, m, mi) => acc + m.lessons.filter((_, li) => lessonDone(mi, li)).length, 0);


  const photo = avatarFor();
  const init = initials(name || "?");
  const heroAv = `<span class="avatar pf-big${photo ? " photo" : ""}" data-init="${esc(init)}">${photo ? `<img src="${esc(photo)}" alt="" onerror="this.parentNode.textContent=this.parentNode.dataset.init">` : esc(init)}</span>`;
  const hero = `<div class="pf-hero">
    ${heroAv}
    <div class="pf-id"><h2>${esc(name || P.local)}</h2></div>
  </div>`;

  const stats = `<div class="statrow">
    <div class="stat"><b>${esc(T.ui.level(level()))}</b><span>${S.xp} XP</span></div>
    <div class="stat"><b>${S.streak}</b><span>${esc(P.streakLabel)}</span></div>
    <div class="stat"><b>${lessons}</b><span>${esc(P.lessons)}</span></div>
    <div class="stat"><b>${pct}%</b><span>${esc(T.ui.overallProgress)}</span></div>
  </div>`;

  const field = (id, label, ph, type, val) => `<div class="pf-field"><label for="${id}">${esc(label)}</label><input id="${id}" type="${type}" autocomplete="off" placeholder="${esc(ph)}" value="${esc(val || "")}"></div>`;

  const nameCard = `<div class="mcard pf-card"><h4>${esc(P.nameLabel)}</h4>
    <div class="pf-inline">${field("pfName", P.yourName, P.namePh, "text", name)}<button class="primary" type="button" data-go="pf-saveName">${esc(P.save)}</button></div>
    <p class="pf-hint">${esc(P.nameHint)}</p><p class="msg" id="pfMsg" aria-live="polite"></p></div>`;

  const avCard = `<div class="mcard pf-card"><h4>${esc(P.avatarLabel)}</h4>
    <div class="pf-avatrow">${heroAv}
      <div class="pf-stack">
        <label class="pf-file"><input type="file" id="pfAvFile" accept="image/*" onchange="window.__tensoriaAv(this)"><span>${esc(P.avatarUpload)}</span></label>
        <button class="ghost" type="button" data-go="pf-avClear">${esc(P.avatarRemove)}</button>
      </div>
    </div>
    <p class="pf-hint"></p><p class="msg" id="pfAvMsg" aria-live="polite"></p></div>`;

  const langCard = `<div class="mcard pf-card"><h4>${esc(P.language)}</h4>
    <div class="pf-langs">${[["en", "English"], ["ru", "Русский"]].map(([code, label]) =>
      `<button type="button" class="pf-lang ${LANG === code ? "on" : ""}" data-go="lang" data-to="${code}"><span>${label}</span><i>${LANG === code ? "✓" : ""}</i></button>`).join("")}</div>
    <p class="pf-hint">${esc(P.languageHint)}</p></div>`;

  const dataCard = `<div class="mcard pf-card"><h4>${esc(P.data)}</h4>
    <div class="pf-row"><div><b>${esc(P.export)}</b><p class="pf-hint">${esc(P.exportHint)}</p></div><button class="ghost" type="button" data-go="pf-export">${esc(P.export)}</button></div>
    <div class="pf-row"><div><b>${esc(P.import)}</b><p class="pf-hint">${esc(P.importHint)}</p></div><button class="ghost" type="button" data-go="pf-import">${esc(P.import)}</button></div>
    <div class="pf-sep"></div>
    <div class="pf-row"><div><b>${esc(P.reset)}</b><p class="pf-hint">${esc(P.resetHint)}</p></div><button class="ghost pf-danger" type="button" data-go="pf-reset">${esc(P.reset)}</button></div>
  </div>`;

  return head(P.account, P.title) + hero + stats +
    `<div class="pf-grid"><div class="pf-col">${nameCard}${avCard}</div><div class="pf-col">${langCard}${dataCard}</div></div>`;
}


// загрузка своего аватара: файл читается в dataURL и сохраняется в профиль
window.__tensoriaAv = (input) => {
  const f = input.files && input.files[0];
  if (!f) return;
  const P = T.profile;
  const msg = document.getElementById("pfAvMsg");
  const fail = (t) => { if (msg) { msg.textContent = t; msg.className = "msg bad"; } };
  if (!/^image\//.test(f.type)) { fail(P.avatarBad); return; }
  if (f.size > 1200 * 1024) { fail(P.avatarTooBig); return; }
  const r = new FileReader();
  r.onload = () => { S.avatar = String(r.result); save(); render(); toast(P.avatarSet); };
  r.onerror = () => fail(P.avatarBad);
  r.readAsDataURL(f);
};

// действия кнопок страницы (роутер передаёт сюда всё, что начинается с pf-)
export async function profileAction(kind, btn) {
  const P = T.profile;
  if (kind === "saveName") {
    S.name = $("pfName").value.trim().slice(0, 40);
    save(); render();
    toast(P.saved);
  } else if (kind === "avClear") {
    S.avatar = ""; save(); render();
    toast(P.avatarRemoved);
  } else if (kind === "export") {
    const blob = new Blob([JSON.stringify({ app: "tensoria-test", exported: new Date().toISOString(), data: S }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "tensoria-test-progress-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } else if (kind === "import") {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = ".json,application/json";
    inp.addEventListener("change", () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        let obj;
        try { obj = JSON.parse(r.result); } catch (e) { obj = null; }
        const d = obj && obj.app === "tensoria-test" && obj.data;
        if (!d || !d.done || typeof d.done !== "object") { toast(P.importBad); return; }
        // слияние: добавляем недостающее, счётчики берём максимум — существующее не трогаем
        let fresh = 0;
        Object.keys(d.done).forEach((k) => { if (!S.done[k]) { S.done[k] = d.done[k]; fresh++; } });
        Object.keys(d.quiz || {}).forEach((k) => { if (!S.quiz[k]) S.quiz[k] = d.quiz[k]; });
        if (!S.name && typeof d.name === "string") S.name = d.name;
        S.xp = Math.max(S.xp, Number(d.xp) || 0);
        S.streak = Math.max(S.streak, Number(d.streak) || 0);
        S.badges = [...new Set([...(S.badges || []), ...(Array.isArray(d.badges) ? d.badges : [])])];
        save(); render();
        toast(P.imported(fresh));
      };
      r.readAsText(f);
    });
    inp.click();
  } else if (kind === "reset") {
    // два нажатия: первое только взводит кнопку, второе стирает
    if (btn.dataset.armed !== "1") {
      btn.dataset.armed = "1"; btn.dataset.label = btn.textContent; btn.textContent = P.resetAsk;
      setTimeout(() => { if (btn.isConnected) { btn.dataset.armed = ""; btn.textContent = btn.dataset.label; } }, 5000);
      return;
    }
    resetProgress(); render(); toast(P.resetDone);
  }
}
