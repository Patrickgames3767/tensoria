// "Certificate" screen: the track's result
import { esc } from "../core/dom.js?v=32";
import { head } from "../components/head.js?v=32";
import { T } from "../i18n/index.js?v=34";
import { MODS } from "../data/modules.js?v=34";
import { moduleDone, S } from "../core/store.js?v=34";
import { pad } from "../core/progress.js?v=34";

export function viewCert() {
  const done = MODS.every((_, i) => moduleDone(i));
  const locale = window.TENSORIA_LANG === "ru" ? "ru-RU" : "en-US";
  const when = new Date().toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  const list = MODS.map((m, i) => `<li><span>${pad(i + 1)}  ${esc(m.title)}</span><i class="${moduleDone(i) ? "ok" : ""}">${moduleDone(i) ? T.ui.doneWord : T.ui.notYet}</i></li>`).join("");
  return head(T.ui.certTitle, T.ui.certKicker, T.ui.certLede) +
    `<article class="sheet ${done ? "issued" : ""}"><div class="top"><span class="brand" style="cursor:default"><svg class="mark"><use href="#mark"/></svg><span class="word">tensoria<i></i></span></span><span class="stamp">${done ? T.ui.issued : T.ui.inProgress}</span></div>` +
    `<h2>${T.ui.certTrack}</h2><p class="role">${esc(S.name ? S.name + " · " : "")}${T.ui.certRole.split(" · ").slice(-1)[0]}</p><ul class="clist">${list}</ul>` +
    `<p class="sign">${done ? esc(T.ui.certDate(when)) : T.ui.certDatePending} · Tensoria Learning System</p></article>`;
}
