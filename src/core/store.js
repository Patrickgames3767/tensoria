// Персистентный прогресс ученика (localStorage), счётчики и разблокировка уроков
import { PARTS } from "../data/meta.js?v=34";
import { MODS } from "../data/modules.js?v=34";

export let S = { done: {}, xp: 0, streak: 0, last: "", badges: [], quiz: {}, log: [], name: "", avatar: "", projects: {} };
try {
  const saved = JSON.parse(localStorage.getItem("tensoria-os") || "null");
  if (saved && typeof saved === "object") S = Object.assign(S, saved);
  if (!S.done || typeof S.done !== "object" || Array.isArray(S.done)) S.done = {};
  if (!Array.isArray(S.badges)) S.badges = [];
  if (!S.quiz || typeof S.quiz !== "object" || Array.isArray(S.quiz)) S.quiz = {};
  if (!S.projects || typeof S.projects !== "object" || Array.isArray(S.projects)) S.projects = {};
  if (!Array.isArray(S.log)) S.log = [];
  S.xp = Number(S.xp) || 0;
  S.streak = Number(S.streak) || 0;
  S.name = typeof S.name === "string" ? S.name.slice(0, 40) : "";
  S.avatar = typeof S.avatar === "string" ? S.avatar.slice(0, 1500000) : "";
} catch (e) { /* оставляем пустой прогресс */ }

export function save() { try { localStorage.setItem("tensoria-os", JSON.stringify(S)); } catch (e) {} }
// полный сброс прогресса: объект S не заменяется, так как на него уже есть ссылки
export function resetProgress() {
  Object.keys(S.done).forEach((k) => delete S.done[k]);
  Object.keys(S.quiz).forEach((k) => delete S.quiz[k]);
  Object.assign(S, { xp: 0, streak: 0, last: "", badges: [], log: [], projects: {} });
  save();
}
// имя для аватара: имя ученика, иначе начало почты, иначе прочерк
export function displayName(user) { return (S.name || ((user && user.email) || "").split("@")[0] || "").trim(); }
// инициалы для аватара: первые буквы двух слов, либо две первые буквы одного
export function initials(name) {
  const w = (name || "").split(/\s+/).filter(Boolean);
  return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || "").slice(0, 2)).toUpperCase();
}
// аватар: своя картинка из настроек важнее, иначе фото из профиля Google/Discord
export function avatarFor(user) {
  if (S.avatar) return S.avatar;
  const m = (user && user.user_metadata) || {};
  return m.avatar_url || m.picture || "";
}
export function key(mi, li, pi) { return mi + "-" + li + "-" + pi; }
export function isDone(mi, li, pi) { return !!S.done[key(mi, li, pi)]; }
export function lessonDone(mi, li) { return PARTS.every((_, pi) => isDone(mi, li, pi)); }
export function moduleDone(mi) { return MODS[mi].lessons.every((_, li) => lessonDone(mi, li)); }
// Урок готов к показу (контент написан)
export function lessonReady(mi, li) {
  const m = MODS[mi];
  return Boolean(m?.lessons[li]?.theory);
}
// Модуль открыт, когда завершены все предыдущие ГОТОВЫЕ модули трека
// (модули «в подготовке» не блокируют движение вперёд)
export function moduleUnlocked(mi) {
  // Earlier releases skipped unpublished modules. Keep access for learners who already started here.
  if (MODS[mi].lessons.some((_, li) => PARTS.some((_, pi) => isDone(mi, li, pi)))) return true;
  for (let i = 0; i < mi; i++) {
    if (MODS[i].ready === false) continue;
    if (!moduleDone(i)) return false;
  }
  return true;
}
// Уроки внутри модуля открываются последовательно
export function lessonUnlocked(mi, li) {
  if (!moduleUnlocked(mi)) return false;
  if (li === 0) return true;
  return lessonReady(mi, li - 1) && lessonDone(mi, li - 1);
}
export function partCount(mi) {
  let done = 0, total = 0;
  MODS[mi].lessons.forEach((_, li) => PARTS.forEach((_, pi) => { total++; if (isDone(mi, li, pi)) done++; }));
  return { done, total };
}
export function allParts() {
  let done = 0, total = 0;
  MODS.forEach((_, mi) => { const c = partCount(mi); done += c.done; total += c.total; });
  return { done, total };
}
