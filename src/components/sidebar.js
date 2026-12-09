// Верхняя шапка приложения: активный раздел, XP/уровень/серия и меню аккаунта
import { $, esc } from "../core/dom.js?v=32";
import { state } from "../core/state.js?v=32";
import { S, displayName, initials, avatarFor } from "../core/store.js?v=32";
import { level } from "../core/progress.js?v=32";
import { getUser } from "../core/auth.js?v=32";
import { T, otherLang } from "../i18n/index.js?v=32";

export function paintChrome() {
  document.querySelectorAll(".topnav nav button").forEach((b) => {
    const on = b.dataset.go === state.view || (b.dataset.go === "program" && (state.view === "module" || state.view === "lesson"));
    b.classList.toggle("on", on);
    if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  const lv = level();
  const streak = S.streak ? S.streak + " " + T.profile.days : "";
  $("lvlLabel").textContent = T.ui.level(lv);
  $("xpText").textContent = S.xp + " XP";
  $("xpBar").style.width = (S.xp >= 1800 ? 100 : (S.xp % 180) / 180 * 100) + "%";
  $("xpPill").title = T.ui.level(lv) + " · " + S.xp + " XP" + (streak ? " · " + streak : "");
  const st = $("streakText");
  st.textContent = streak;
  st.hidden = !streak;
  paintAccount();
}

// меню аккаунта: аватар всегда справа; содержимое зависит от того, вошёл ли пользователь
export function paintAccount() {
  const menu = $("acctMenu"), av = $("avatar");
  if (!menu || !av) return;
  const user = getUser();
  const P = T.profile;
  const name = displayName(user);
  av.textContent = initials(name) || "?";
  const photo = avatarFor(user);
  if (photo) {
    const im = document.createElement("img");
    im.alt = "";
    im.onerror = () => { av.textContent = initials(name) || "?"; };
    im.src = photo;
    av.appendChild(im);
  }
  const home = `<div class="acct-sep"></div><button type="button" data-go="intro">${esc(T.ui.backHome)}</button>`;
  menu.innerHTML = user
    ? `<div class="acct-head"><b>${esc(name || user.email || "")}</b><span>${esc(user.email || "")}</span></div>` +
      `<div class="acct-sep"></div><button type="button" data-go="profile">${esc(P.title)}</button>` +
      `<div class="acct-sep"></div><button type="button" data-go="logout">${esc(P.signOut)}</button>` + home
    : `<div class="acct-head"><b>${esc(P.local)}</b><span>${esc(P.guest.split(".")[0])}</span></div>` +
      `<button type="button" class="acct-signin" data-go="auth">${esc(P.signIn)}</button>` +
      `<div class="acct-sep"></div><button type="button" data-go="profile">${esc(P.title)}</button>` +
      `<button type="button" data-go="auth" data-mode="up">${esc(P.create)}</button>` + home;
}

// Language switch: keep the current screen across the reload
export function switchLang(to) {
  to = to || otherLang();
  try {
    localStorage.setItem("tensoria-lang", to);
    sessionStorage.setItem("tensoria-restore", JSON.stringify({ view: state.view, mod: state.mod, lesson: state.lesson, part: state.part, labcat: state.labcat, lab: state.lab, project: state.project }));
  } catch (e) {}
  location.href = "../" + to + "/";
}
