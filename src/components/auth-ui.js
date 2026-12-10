// Auth UI: the modal (Google / email+password) and the account menu in the top bar
import { esc } from "../core/dom.js?v=32";
import { S, save } from "../core/store.js?v=34";
import { authAvailable, signUp, signIn, signInProvider, signOut, currentUser, onAuthChange } from "../core/auth.js?v=34";
import { paintAccount } from "./sidebar.js?v=34";
import { toast } from "./toast.js?v=32";
import { LANG } from "../i18n/index.js?v=34";

const G_LOGO = `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.77 24c0-1.6.27-3.15.76-4.59l-7.98-6.19A23.94 23.94 0 0 0 0 24c0 3.88.93 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;
const D_LOGO = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#5865F2" d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.056 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.873-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.009c.12.099.246.198.373.292a.077.077 0 0 1-.006.128 12.3 12.3 0 0 1-1.873.891.077.077 0 0 0-.041.107c.36.698.772 1.363 1.225 1.993a.076.076 0 0 0 .084.029 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.055c.5-5.177-.838-9.674-3.549-13.66a.06.06 0 0 0-.031-.029zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>`;
// провайдеры входа в один клик; id = имя провайдера в Supabase
const OAUTH = [{ id: "google", logo: G_LOGO }, { id: "discord", logo: D_LOGO }];

const TXT = {
  en: {
    signIn: "Sign in", signUp: "Create account", signOut: "Sign out",
    email: "Email", password: "Password", name: "Your name", magic: "Send a magic link",
    google: "Continue with Google", discord: "Continue with Discord", or: "or sign in with email",
    haveAccount: "Sign in", noAccount: "Create an account",
    close: "Close", errFill: "Enter an email and a password (6+ characters).",
    errShort: "The password needs at least 6 characters.",
    sent: "Check your inbox — the link is on its way.",
    confirm: "Check your inbox to confirm the email, then sign in.",
    welcome: "Signed in. Your progress syncs to the cloud.",
    signedOut: "Signed out.",
    profileHint: "Sync your progress across devices",
    signUpHint: "One account for all devices — your progress follows you",
    authOff: "Auth is not configured on this deployment",
    guest: "Continue without an account",
    badCreds: "Wrong email or password."
  },
  ru: {
    signIn: "Войти", signUp: "Создать аккаунт", signOut: "Выйти",
    email: "Почта", password: "Пароль", name: "Ваше имя", magic: "Отправить волшебную ссылку",
    google: "Продолжить с Google", discord: "Продолжить с Discord", or: "или войти по почте",
    haveAccount: "Войти", noAccount: "Создать аккаунт",
    close: "Закрыть", errFill: "Введите почту и пароль (6+ символов).",
    errShort: "Пароль — минимум 6 символов.",
    sent: "Проверьте почту — ссылка уже в пути.",
    confirm: "Подтвердите почту письмом из ящика и войдите.",
    welcome: "Вход выполнен. Прогресс синхронизируется с облаком.",
    signedOut: "Вы вышли.",
    profileHint: "Синхронизируйте прогресс между устройствами",
    signUpHint: "Один аккаунт для всех устройств — прогресс следует за вами",
    authOff: "Авторизация не настроена на этом сервере",
    guest: "Продолжить без аккаунта",
    badCreds: "Неверная почта или пароль."
  }
};
const L = () => TXT[LANG === "ru" ? "ru" : "en"];

export function authModalHTML() {
  const l = L();
  return `
  <div id="authModal" class="modal-back" hidden>
    <div class="modal" role="dialog" aria-modal="true" aria-label="${l.signIn}">
      <button class="modal-x" type="button" id="authClose" aria-label="${l.close}">✕</button>
      <div class="modal-body">
        <h3>tensoria</h3>
        <p class="modal-sub" id="authSub">${l.profileHint}</p>
        ${OAUTH.map((o, i) => `<button class="g-btn${i ? " oauth-next" : ""}" type="button" data-oauth="${o.id}">${o.logo}<span>${l[o.id]}</span></button>`).join("")}
        <div class="modal-sep"><span>${l.or}</span></div>
        <label id="authNameRow" hidden><span>${l.name}</span><input id="authName" type="text" autocomplete="name" maxlength="40" placeholder="Ada Lovelace"></label>
        <label><span>${l.email}</span><input id="authEmail" type="email" autocomplete="email" placeholder="you@example.com"></label>
        <label><span>${l.password}</span><input id="authPass" type="password" autocomplete="current-password" placeholder="••••••••"></label>
        <div class="modal-actions">
          <button class="primary" type="button" id="authGo">${l.signIn}</button>
        </div>
        <p class="modal-alt"><button type="button" id="authAlt">${l.noAccount}</button></p>
        <p class="modal-alt" id="authGuestRow" hidden><button type="button" id="authGuest">${l.guest}</button></p>
        <p id="authMsg" class="msg" aria-live="polite"></p>
      </div>
    </div>
  </div>`;
}
export function mountAuthUI() {
  if (!document.getElementById("authModal")) {
    document.body.insertAdjacentHTML("beforeend", authModalHTML());
    const $ = (id) => document.getElementById(id);
    let mode = "in"; // "in" | "up"
    const setMode = (m) => {
      mode = m;
      $("authGo").textContent = mode === "up" ? L().signUp : L().signIn;
      $("authAlt").textContent = mode === "up" ? L().haveAccount : L().noAccount;
      $("authNameRow").hidden = mode !== "up";
      $("authSub").textContent = mode === "up" ? L().signUpHint : L().profileHint;
      $("authPass").autocomplete = mode === "up" ? "new-password" : "current-password";
    };
    const open = (m) => { if (m) setMode(m); $("authModal").hidden = false; $("authMsg").textContent = ""; (mode === "up" ? $("authName") : $("authEmail")).focus(); };
    const close = () => { $("authModal").hidden = true; };
    // landing: "Start learning" and "Sign in" open this window first; without configured auth the guest just enters
    document.addEventListener("click", (e) => {
      const t = e.target.closest('[data-go="auth"], [data-go="app"][data-auth]');
      if (!t || t.closest("#app")) return;
      e.preventDefault(); e.stopPropagation();
      if (!authAvailable()) { document.dispatchEvent(new CustomEvent("tensoria:enter")); return; }
      $("authGuestRow").hidden = t.dataset.go !== "app";
      open("in");
    }, true);
    document.addEventListener("click", (e) => {
      const t = e.target.closest("[data-go]");
      if (t && t.dataset.go === "auth") { open(t.dataset.mode || "in"); return; }
      if (t && t.dataset.go === "logout") { signOut().then(() => toast(L().signedOut)); return; }
    });
    $("authClose").addEventListener("click", close);
    $("authGuest").addEventListener("click", () => { close(); document.dispatchEvent(new CustomEvent("tensoria:enter")); });
    document.querySelectorAll("[data-oauth]").forEach((b) => b.addEventListener("click", async () => {
      if (!authAvailable()) { msg(L().authOff, false); return; }
      b.disabled = true;
      try { await signInProvider(b.dataset.oauth); } // the browser redirects to the provider
      catch (err) { msg(String(err.message), false); b.disabled = false; }
    }));
    $("authModal").addEventListener("click", (e) => { if (e.target === $("authModal")) close(); });
    $("authAlt").addEventListener("click", () => setMode(mode === "in" ? "up" : "in"));
    $("authModal").addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    const msg = (t, ok) => { const m = $("authMsg"); m.textContent = t; m.className = "msg " + (ok ? "ok" : "bad"); };
    $("authGo").addEventListener("click", async () => {
      if (!authAvailable()) { msg(L().authOff, false); return; }
      const email = $("authEmail").value.trim();
      const pass = $("authPass").value;
      const name = $("authName").value.trim();
      if (!email || !pass || (mode === "up" && !name)) { msg(L().errFill, false); return; }
      if (pass.length < 6) { msg(L().errShort, false); return; }
      $("authGo").disabled = true;
      try {
        if (mode === "up") {
          const r = await signUp(email, pass, name);
          if (name) { S.name = name; save(); }
          if (r.session) { msg(L().welcome, true); close(); await currentUser(); document.dispatchEvent(new CustomEvent("tensoria:enter")); }
          else { msg(L().confirm, true); setMode("in"); $("authPass").value = ""; }
        } else {
          await signIn(email, pass);
          msg(L().welcome, true);
          close();
          document.dispatchEvent(new CustomEvent("tensoria:enter"));
          await currentUser();
        }
      } catch (err) {
        msg(/invalid/i.test(String(err.message)) ? L().badCreds : String(err.message), false);
      }
      $("authGo").disabled = false;
    });
    paintAccount();
    onAuthChange(paintAccount);      // sign-in / sign-out / restored session
    // restore an existing session on load
    if (authAvailable()) {
      // offline or every CDN unreachable: the session is simply not restored, no unhandled rejection
      currentUser().then((u) => { if (u) { paintAccount(); document.dispatchEvent(new CustomEvent("tensoria:auth-pull")); } }).catch(() => {});
    }
  }
}
