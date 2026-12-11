// Dataset directory. Keep filtering inside the view so typing does not reset focus or scroll.
import { esc } from "../core/dom.js?v=32";
import { LANG } from "../i18n/index.js?v=34";
import { DATASETS } from "../data/datasets.js?v=34";
import { datasetSlug, getCatalog } from "../data/catalog.js";
import { datasetNotes } from "../data/catalog-notes.js";
import { xOrders } from "../components/x/table.js?v=34";

const t = (ru, en) => LANG === "ru" ? ru : en;
const { kinds, tags, entries } = getCatalog(DATASETS, LANG === "ru");
const filters = { category: "all", task: "", query: "" };
const storageKey = "tensoria-datasets-filters-" + LANG;
export const catalogURL = new URL("../../" + LANG + "/datasets/", import.meta.url);
try {
  const saved = JSON.parse(sessionStorage.getItem(storageKey));
  if (saved && Object.hasOwn(kinds, saved.category)) filters.category = saved.category;
  if (saved && Object.hasOwn(tags, saved.task)) filters.task = saved.task;
  if (typeof saved?.query === "string") filters.query = saved.query;
} catch { /* The catalog also works without storage. */ }
const normalize = (value) => value.toLocaleLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const index = entries.map((entry) => normalize([
  entry.name, entry.desc, entry.task, entry.features, kinds[entry.kind],
  ...entry.tag.flatMap((id) => [id, tags[id]])
].filter(Boolean).join(" ")));

const searchIcon = `<span class="ds-search-icon" aria-hidden="true"></span>`;

function preview(view, detailed = false) {
  const badge = view.synthetic ? `<span class="ds-sample">${t("Синтетический пример", "Synthetic example")}</span>` : "";
  let content = "";
  switch (view.kind) {
    case "photo":
      content = `<img class="ds-photo" ${!detailed && view.position ? `style="object-position:${esc(view.position)}"` : ""} ${detailed ? "" : 'loading="lazy"'} src="${esc(view.file)}" alt="${esc(view.alt)}">`;
      break;
    case "gallery":
      content = `<div class="ds-gallery">${view.items.map(({ file, label }) =>
        `<img src="${esc(file)}" alt="${esc(label)}">`).join("")}</div>`;
      break;
    case "satellite":
      content = `<div class="ds-satellite" role="img" aria-label="${esc(view.alt)}" style="--mosaic:url('${esc(view.file)}')">
        ${view.tiles.map(([column, row]) =>
          `<span aria-hidden="true" style="background-position:${column / 19 * 100}% ${row / 8 * 100}%"></span>`).join("")}</div>`;
      break;
    case "tiles":
      content = `<div class="ds-tiles">${view.files.map((file, i) => `<figure>
        <img ${detailed ? "" : 'loading="lazy"'} src="${esc(file)}" alt="${esc(view.labels?.[i] ?? (view.numbered ? t(`Кадр ${i + 1}`, `Frame ${i + 1}`) : t(`Образец ${i + 1}`, `Sample ${i + 1}`)))}">
        ${view.numbered ? `<figcaption>${String(i + 1).padStart(2, "0")}</figcaption>` : ""}
      </figure>`).join("")}</div>`;
      break;
    case "audio":
      content = `<div class="ds-wave" aria-hidden="true">${view.peaks.map((height) => `<i style="--peak:${height}%"></i>`).join("")}</div>
        <div class="ds-transcript"><strong>${esc(view.label)}</strong><span>${new Intl.NumberFormat(LANG, { maximumFractionDigits: 2 }).format(view.duration)} ${t("с", "s")} · WAV</span></div>
        ${detailed ? `<audio controls preload="metadata" src="${esc(view.file)}" aria-label="${t("Прослушать образец", "Listen to sample")}"></audio>` : ""}`;
      break;
    case "csv": {
      const [header, ...rows] = view.value.trim().split("\n").map((row) => row.split(","));
      content = `<div class="ds-csv-wrap"><table class="ds-csv">
        <thead><tr>${header.map((cell) => `<th scope="col">${esc(cell)}</th>`).join("")}</tr></thead>
        <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
        </table></div>`;
      break;
    }
    case "text":
      content = `<div class="ds-excerpt" lang="en">${view.value.split("\n").map((line) => `<p>${esc(line)}</p>`).join("")}</div>`;
      break;
    default:
      content = `<div class="ds-source-only"><strong>${esc(view.value)}</strong>
        <span>${t("Изображения доступны у источника", "Images available at the source")}</span></div>`;
  }
  return `<div class="ds-preview ds-preview-${view.kind}">${content}${badge}</div>`;
}

function card(entry) {
  return `<article class="ds-card">
    ${preview(entry.cover ?? entry.preview)}
    <div class="ds-card-copy">
      <div class="ds-records"><span>${kinds[entry.kind]}</span><span>${esc(entry.records)}</span></div>
      <h2><a class="ds-open" href="${new URL(datasetSlug(entry.name) + "/", catalogURL)}">${esc(entry.name)}<span aria-hidden="true">→</span></a></h2>
      ${entry.cover ? `<span class="ds-sample">${t("Фотоиллюстрация к набору", "Dataset illustration")}</span>` : ""}
      <p>${esc(entry.desc)}</p>
      <div class="ds-tags">${entry.tag.map((tag) => `<button type="button" data-task="${tag}" aria-pressed="${filters.task === tag}">${tags[tag]}</button>`).join("")}</div>
    </div>
  </article>`;
}

export function viewData() {
  const categoryButtons = Object.entries(kinds).map(([id, name]) => {
    const count = id === "all" ? entries.length : entries.filter((entry) => entry.kind === id).length;
    return `<button type="button" data-category="${id}" aria-pressed="${id === filters.category}">${name}<span aria-hidden="true">${count}</span></button>`;
  }).join("");
  return `<section class="ds-catalog">
    <header class="ds-heading">
      <h1 id="viewTitle" tabindex="-1">${t("Датасеты", "Datasets")}</h1>
      <p>${t("Найди данные для задачи, посмотри образец и перейди к источнику.", "Find data for your task, inspect a sample, and visit the original source.")}</p>
    </header>
    <div class="ds-search">
      <label>${searchIcon}<input type="search" value="${esc(filters.query)}" aria-label="${t("Поиск по датасетам", "Search datasets")}"
        placeholder="${t("Название, задача или тег", "Dataset name, task or tag")}"></label>
      <button type="button" data-clear>${t("Сбросить", "Reset")}</button>
    </div>
    <div class="ds-layout">
      <aside class="ds-sidebar">
        <h2>${t("Тип данных", "Data type")}</h2>
        <div class="ds-categories" aria-label="${t("Тип данных", "Data type")}">${categoryButtons}</div>
        <label class="ds-task-label">${t("Задача", "Task")}
          <select>
            <option value="">${t("Все задачи", "All tasks")}</option>
            ${Object.entries(tags).map(([id, label]) => `<option value="${id}" ${filters.task === id ? "selected" : ""}>${label}</option>`).join("")}
          </select>
        </label>
      </aside>
      <div class="ds-results">
        <p class="ds-count" role="status"></p>
        <div class="ds-grid"></div>
      </div>
    </div>
  </section>`;
}

export function mountData(root) {
  const catalog = root.querySelector(".ds-catalog");
  if (!catalog) return;
  const input = catalog.querySelector("input");
  const select = catalog.querySelector("select");
  const grid = catalog.querySelector(".ds-grid");
  const count = catalog.querySelector(".ds-count");
  function paint() {
    try { sessionStorage.setItem(storageKey, JSON.stringify(filters)); } catch {}
    const words = normalize(filters.query).trim().split(/\s+/).filter(Boolean);
    const found = entries.flatMap((entry, i) =>
      (filters.category === "all" || entry.kind === filters.category) &&
      (!filters.task || entry.tag.includes(filters.task)) &&
      words.every((word) => index[i].includes(word)) ? [card(entry)] : []);
    grid.innerHTML = found.join("") || `<div class="ds-empty">
      <h2>${t("Ничего не найдено", "No datasets found")}</h2>
      <p>${t("Попробуй другой запрос или сбрось фильтры.", "Try another query or reset the filters.")}</p>
      <button type="button" data-clear>${t("Сбросить фильтры", "Reset filters")}</button>
    </div>`;
    count.textContent = t(`Найдено: ${found.length} из ${entries.length}`, `Showing ${found.length} of ${entries.length}`);
    select.value = filters.task;
    catalog.querySelectorAll("[data-category]").forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.category === filters.category);
    });
  }

  input.addEventListener("input", () => { filters.query = input.value; paint(); });
  select.addEventListener("change", () => { filters.task = select.value; paint(); });
  catalog.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-category")) { filters.category = button.dataset.category; paint(); }
    else if (button.hasAttribute("data-task")) {
      filters.task = filters.task === button.dataset.task ? "" : button.dataset.task;
      paint();
      select.focus();
    } else if (button.hasAttribute("data-clear")) {
      Object.assign(filters, { category: "all", task: "", query: "" });
      input.value = "";
      paint();
      input.focus();
    }
  });
  paint();
}

function credits(media) {
  if (!media.credit && !media.items) return "";
  return `<div class="ds-credit">
    ${media.credit ? `<p><a href="${esc(media.url)}" target="_blank" rel="noopener">${esc(media.credit)} ↗</a>
      ${media.rights ? ` · <a href="${esc(media.rights)}" target="_blank" rel="noopener">${t("Условия использования", "Usage terms")} ↗</a>` : ""}
      ${media.note ? `<span class="ds-credit-note">${esc(media.note)}</span>` : ""}</p>` : ""}
    ${media.items ? `<p>${media.items.map(({ label, url }) =>
      `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`).join(" · ")}</p>` : ""}
  </div>`;
}

export function mountDatasetPage(root, slug) {
  const entry = entries.find((item) => datasetSlug(item.name) === slug);
  if (!entry) {
    root.innerHTML = viewData();
    mountData(root);
    return;
  }
  const cover = entry.cover ?? entry.preview;
  const guide = datasetNotes[slug]?.[LANG];
  const headings = [t("Что внутри", "What’s inside"), t("Первый эксперимент", "First experiment"), t("На что обратить внимание", "What to watch for")];
  root.innerHTML = `<article class="ds-catalog ds-detail">
    <a class="ds-back" href="${catalogURL}">← ${t("Назад к датасетам", "Back to datasets")}</a>
    <header class="ds-heading">
      <p class="ds-detail-type">${kinds[entry.kind]} · ${esc(entry.records)}</p>
      <h1>${esc(entry.name)}</h1>
      <p>${esc(entry.desc)}</p>
    </header>
    <div class="ds-detail-layout">
      <div class="ds-detail-data">
        <section class="ds-detail-media" aria-label="${t("Превью", "Preview")}">
          ${preview(cover, true)}
          ${credits(cover)}
        </section>
        ${entry.cover ? `<section class="ds-detail-media"><h2>${t("Фрагмент данных", "Data sample")}</h2>
          ${preview(entry.preview, true)}${credits(entry.preview)}</section>` : ""}
        ${guide ? `<section class="ds-detail-media" data-dataset-guide>
          <h2>${t("Как работать с набором", "Working with this dataset")}</h2>
          <ul>${guide.map((note, i) => `<li><strong>${headings[i]}.</strong> ${esc(note)}</li>`).join("")}</ul>
        </section>` : ""}
        ${entry.practice ? '<section id="ds-practice-panel" hidden></section>' : ""}
      </div>
      <aside class="ds-detail-info">
        <h2>${t("О наборе", "About this dataset")}</h2>
        <dl>
          <dt>${t("Источник", "Source")}</dt><dd>${esc(entry.source)}</dd>
          <dt>${t("Лицензия", "License")}</dt><dd>${esc(entry.license)}
            ${entry.sourceTerms ? `<br><a href="${esc(entry.sourceTerms)}" target="_blank" rel="noopener">${t("Условия источника", "Source terms")} ↗</a>` : ""}</dd>
          <dt>${t("Формат / признаки", "Format / features")}</dt><dd>${esc(entry.features)}</dd>
          <dt>${t("Задачи", "Tasks")}</dt><dd>${entry.tag.map((tag) => tags[tag]).join(" · ")}</dd>
        </dl>
        <div class="ds-detail-actions">
          <a href="${esc(entry.url)}" target="_blank" rel="noopener">${t("Открыть оригинал", "Open original")} ↗</a>
          ${entry.practice ? `<button class="ds-practice" type="button" aria-controls="ds-practice-panel" aria-expanded="false">${t("Открыть в практике", "Open in practice")}</button>` : ""}
        </div>
      </aside>
    </div>
  </article>`;
  if (!entry.practice) return;
  const button = root.querySelector(".ds-practice");
  const panel = root.querySelector("#ds-practice-panel");
  button.addEventListener("click", () => {
    if (!panel.hasChildNodes()) {
      panel.innerHTML = `<h2>${t("Агрегации в Pandas", "Aggregations in Pandas")}</h2>
        <p>${t("Сравни количество заказов и выручку по магазинам после удаления дубля и строки с пропуском.", "Compare order counts and revenue by store after dropping the duplicate and the row with a missing value.")}</p>
        <div class="ds-exercise"></div>`;
      xOrders(panel.querySelector(".ds-exercise"), { mode: "group" });
    }
    panel.hidden = !panel.hidden;
    button.setAttribute("aria-expanded", String(!panel.hidden));
    if (!panel.hidden) panel.querySelector("select").focus();
  });
}
