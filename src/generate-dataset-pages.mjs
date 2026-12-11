import { mkdir, writeFile } from "node:fs/promises";
import { getCatalog, datasetSlug } from "../src/data/catalog.js";
import { RU } from "../src/i18n/ru.js";
import { EN } from "../src/i18n/en.js";

for (const [lang, existing] of [["ru", RU.datasets], ["en", EN.datasets]]) {
  const prefix = lang === "ru" ? "Датасеты" : "Datasets";
  const { entries } = getCatalog(existing, lang === "ru");
  for (const [slug, title] of [["", prefix], ...entries.map(({ name }) => [datasetSlug(name), name])]) {
    const folder = new URL(`../${lang}/datasets/${slug ? slug + "/" : ""}`, import.meta.url);
    const path = slug ? "../../../" : "../../";
    const home = slug ? "../../" : "../";
    const escape = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    const navItems = lang === "ru"
      ? [["academy", "Академия"], ["progress", "Моё обучение"], ["labs", "Лаборатории"], ["projects", "Проекты"]]
      : [["academy", "Academy"], ["progress", "My learning"], ["labs", "Labs"], ["projects", "Projects"]];
    const nav = navItems.map(([view, label]) => `<a href="${home}?view=${view}">${label}</a>`).join("");
    await mkdir(folder, { recursive: true });
    await writeFile(new URL("index.html", folder), `<!doctype html>
<html lang="${lang}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · Tensoria</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${path}src/styles/tokens.css?v=32">
<link rel="stylesheet" href="${path}src/styles/base.css?v=32">
<link rel="stylesheet" href="${path}src/styles/components.css?v=34">
<link rel="stylesheet" href="${path}src/styles/dataset-nav.css">
<body class="ds-page">
<header class="ds-site"><a href="${home}" class="ds-brand">tensoria<span>_</span></a><nav class="ds-nav" aria-label="${lang === "ru" ? "Разделы Tensoria" : "Tensoria sections"}">${nav}<a href="${slug ? "../" : "./"}" aria-current="${slug ? "location" : "page"}">${prefix}</a></nav></header>
<main data-dataset="${slug}"></main>
<script>window.TENSORIA_LANG = "${lang}";</script>
<script type="module" src="${path}src/views/dataset-page.js"></script>
`);
  }
}
