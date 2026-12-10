// "Dataset Library" screen: real datasets with categories, licenses and sources
import { esc } from "../core/dom.js?v=32";
import { head } from "../components/head.js?v=32";
import { T } from "../i18n/index.js?v=34";
import { DATASETS, DATA_CATS } from "../data/datasets.js?v=34";
import { state } from "../core/state.js?v=34";

export function viewData() {
  const cat = state.dcat || 0;
  const active = DATA_CATS[cat][0];
  const list = DATASETS.filter((d) => active === "all" || (d.cats || []).includes(active));
  const cats = DATA_CATS.map(([id, label], i) =>
    `<button class="simbtn ${i === cat ? "on" : ""}" type="button" data-go="dcat" data-i="${i}">${esc(label)}</button>`).join("");
  const cards = list.map((d) => `<article class="dcard">
    <h4>${esc(d.name)}</h4>
    <p class="ddesc">${esc(d.desc)}</p>
    <div class="dmeta">
      <b>records</b><span>${esc(d.records)}</span>
      <b>features</b><span>${esc(d.features)}</span>
      <b>task</b><span>${esc(d.task)}</span>
      <b>level</b><span>${esc(d.level)}</span>
      <b>source</b><span>${esc(d.source)}</span>
    </div>
    <a href="${esc(d.url)}" target="_blank" rel="noopener">Open dataset ↗</a>
    <span class="dlic">${esc(d.license)}</span>
  </article>`).join("");
  return head(T.ui.dataTitle, T.ui.dataKicker, T.ui.dataLede) +
    `<div class="dcats">${cats}</div><div class="dgrid">${cards}</div>`;
}
