// Всплывающее уведомление о зачёте и XP
import { $ } from "../core/dom.js?v=31";

let toastTimer = 0;
export function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("on"), 2400);
}
