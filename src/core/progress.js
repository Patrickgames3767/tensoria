// XP, уровни, серии, зачёт частей урока и история обучения
import { S, save, key } from "./store.js?v=34";
import { state } from "./state.js?v=34";
import { PARTS } from "../data/meta.js?v=34";
import { MODS } from "../data/modules.js?v=34";
import { BADGES, PROJECTS } from "../data/datasets.js?v=34";
import { PJ_XP } from "../data/projectlabs.js?v=34";
import { toast } from "../components/toast.js?v=32";
import { pushProgressSoon } from "./auth.js?v=34";
import { T } from "../i18n/index.js?v=34";

export const LEVEL_STEP = 730; // ~6 полных уроков на уровень, максимум 12
export function level() { return Math.min(12, Math.floor(S.xp / LEVEL_STEP) + 1); }
export function pad(n) { return String(n).padStart(2, "0"); }
export function plural(n, one, few, many) {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 10 || b >= 20)) return few;
  return many;
}
function touchStreak() {
  const today = new Date().toISOString().slice(0, 10);
  const yest = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  if (S.last !== today) {
    S.streak = S.last === yest ? S.streak + 1 : 1;
    S.last = today;
  }
}
function award() {
  let fresh = "";
  BADGES.forEach((b) => {
    if (!S.badges.includes(b.id) && b.test()) { S.badges.push(b.id); fresh = b.t; }
  });
  return fresh;
}
export function completePart(xp) {
  const k = key(state.mod, state.lesson, state.part);
  if (S.done[k]) return false;
  S.done[k] = 1;
  S.xp += xp;
  touchStreak();
  // история обучения: последними идут самые свежие
  try {
    const m = MODS[state.mod];
    S.log.unshift({ d: new Date().toISOString().slice(0, 10), m: m.title, l: m.lessons[state.lesson].title, p: PARTS[state.part].name });
    if (S.log.length > 40) S.log.length = 40;
  } catch (e) {}
  const badge = award();
  save();
  pushProgressSoon();
  toast(badge ? badge + "  ·  +" + xp + " XP" : "+" + xp + " XP");
  return true;
}
// проект сдан (автопроверка или самостоятельно отмеченные этапы): XP выдаётся один раз,
// повторная сдача только обновляет записанный результат → false
export function completeProject(i) {
  const rec = S.projects[i] && typeof S.projects[i] === "object" ? S.projects[i] : (S.projects[i] = {});
  const first = !rec.done;
  rec.done = 1;
  rec.date = rec.date || new Date().toISOString().slice(0, 10);
  if (!first) { save(); return false; }
  S.xp += PJ_XP;
  touchStreak();
  try {
    S.log.unshift({ d: rec.date, m: MODS[PROJECTS[i].mod - 1].title, l: PROJECTS[i].name, p: T.pj.logPart });
    if (S.log.length > 40) S.log.length = 40;
  } catch (e) {}
  const badge = award();
  save();
  pushProgressSoon();
  toast(badge ? badge + "  ·  +" + PJ_XP + " XP" : "+" + PJ_XP + " XP");
  return true;
}
