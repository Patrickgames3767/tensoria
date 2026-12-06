// Шапка экрана: надпись-бровка, заголовок, подзаголовок
import { esc } from "../core/dom.js?v=31";

export function head(eye, title, lede) {
  return `<p class="eyebrow">${esc(eye)}</p><h1 class="page" id="viewTitle" tabindex="-1">${esc(title)}</h1>${lede ? `<p class="lede">${esc(lede)}</p>` : ""}`;
}
