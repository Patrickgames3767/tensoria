import { LANG } from "../../i18n/index.js?v=34";
import { ORDER_ROWS } from "../../data/content/orders.js?v=34";
import { esc } from "../../core/dom.js?v=32";

export function xTable(host, { mode = "select" }) {
  const ru = LANG === "ru";
  const text = (r, e) => ru ? r : e;
  const rows = ORDER_ROWS.slice(0, 3);
  const fields = ["shop", "units", "price"];
  const orderOptions = rows.map(({ id }, index) => `<option value="${id}">${id} · ${text("позиция", "position")} ${index}</option>`).join("");
  host.innerHTML = `<div class="table-controls">
    <label>${text("Метка заказа", "Order label")} <select name="order">${orderOptions}</select></label>
    <label>${text("Столбец", "Column")} <select name="field">${fields.map((field) => `<option>${field}</option>`).join("")}</select></label>
  </div>
  <div class="table-scroll"><table class="study-table">
    <caption>${text("Учебные заказы", "Sample orders")}</caption>
    <thead><tr><th scope="col">order</th>${fields.map((field) => `<th scope="col">${field}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((row) => `<tr><th scope="row">${row.id}</th>${fields.map((field) =>
    `<td data-order="${row.id}" data-field="${field}">${esc(row[field])}</td>`).join("")}</tr>`).join("")}</tbody>
  </table></div>
  <output class="table-result" aria-live="polite"></output>`;

  const order = host.querySelector('[name="order"]');
  const field = host.querySelector('[name="field"]');
  const result = host.querySelector("output");
  order.value = "205";
  field.value = "units";
  const update = () => {
    const position = rows.findIndex((row) => row.id === Number(order.value));
    const row = rows[position];
    host.querySelectorAll("td").forEach((cell) => {
      cell.classList.toggle("selected", cell.dataset.order === order.value && cell.dataset.field === field.value);
    });
    result.textContent = mode === "positions"
      ? `orders.iloc[${position}, ${fields.indexOf(field.value)}] → ${row[field.value]}`
      : `orders.loc[${row.id}, "${field.value}"] → ${row[field.value]}`;
  };
  host.addEventListener("change", update);
  update();
}

export function xOrders(host, { mode }) {
  const t = (r, e) => LANG === "ru" ? r : e;
  const modes = {
    inspect: [t("Вид таблицы", "Table view"), [[0, t("Все строки", "All rows")], [3, "head(3)"], [5, "tail(2)"]]],
    filter: [t("Минимум единиц", "Minimum units"), [[1, "≥ 1"], [2, "≥ 2"], [3, "≥ 3"], [5, "≥ 5"]]],
    clean: [t("Этап очистки", "Cleaning step"), [[0, t("Исходные", "Raw")], [1, t("Без дублей", "Deduplicated")], [2, t("Известное количество", "Known unit counts")]]],
    group: [t("Агрегация", "Aggregation"), [[0, t("Заказы", "Orders")], [1, t("Единицы", "Units")], [2, t("Выручка", "Revenue")]]],
    eda: [t("Единица сравнения", "Comparison unit"), [[0, t("Общая выручка", "Total revenue")], [1, t("Выручка на заказ", "Revenue per order")]]]
  };
  const [caption, options] = modes[mode];
  host.innerHTML = `<div class="table-controls"><label>${caption}
      <select>${options.map(([value, name]) => `<option value="${value}">${name}</option>`).join("")}</select></label></div>
    <div class="table-scroll"></div><output class="table-result" aria-live="polite"></output>`;
  const content = host.querySelector(".table-scroll");
  const readout = host.querySelector("output");
  const select = host.querySelector("select");
  const unique = ORDER_ROWS.filter((row, i) => ORDER_ROWS.findIndex((other) =>
    row.id === other.id && row.shop === other.shop && row.units === other.units && row.price === other.price) === i);
  const known = unique.filter(({ units }) => units !== null);
  const paint = () => {
    const option = Number(select.value);
    if (mode === "group" || mode === "eda") {
      const shops = [...new Set(known.map(({ shop }) => shop))];
      const series = shops.map((shop) => {
        const entries = known.filter((row) => row.shop === shop);
        const total = entries.reduce((sum, { units, price }) => sum + units * price, 0);
        const units = entries.reduce((sum, row) => sum + row.units, 0);
        const metric = mode === "eda" ? (option === 0 ? total : total / entries.length) : [entries.length, units, total][option];
        return [shop, metric];
      });
      const max = Math.max(...series.map(([, value]) => value));
      content.innerHTML = `<div class="order-bars">${series.map(([shop, value]) => `<div>
        <span>${shop}</span><meter min="0" max="${max}" value="${value}" aria-label="${shop}: ${value}"></meter><b>${value}</b>
        </div>`).join("")}</div>`;
      readout.textContent = series.map(([shop, value]) => `${shop}: ${value}`).join(" · ");
      return;
    }
    let rows = ORDER_ROWS;
    if (mode === "inspect") rows = option === 5 ? rows.slice(-2) : rows.slice(0, option || rows.length);
    if (mode === "filter") rows = rows.filter(({ units }) => units !== null && units >= option).sort((a, b) => b.units - a.units);
    if (mode === "clean") rows = [rows, unique, known][option];
    content.innerHTML = `<table class="study-table">
      <caption>${t("Учебные заказы", "Sample orders")}</caption>
      <thead><tr>${["order", "shop", "units", "price"].map((col) => `<th scope="col">${col}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(({ id, shop, units, price }) => `<tr><th scope="row">${id}</th><td>${shop}</td><td>${units ?? "—"}</td><td>${price}</td></tr>`).join("")}</tbody>
      </table>`;
    readout.textContent = `${t("Показано строк", "Visible rows")}: ${rows.length} / ${ORDER_ROWS.length}`;
  };
  select.addEventListener("change", paint);
  paint();
}
