import { loadPy } from "../src/core/pyodide.js?v=34";
import { train, test, short, relu, mse, model, gradient, step, fmt } from "./data.js";
import { prediction, lossCurve, terrain } from "./plots.js";

const key = "tensoria-test-m06-pilot-v1";
const names = ["Вес и прогноз", "Градиентный шаг", "Ошибка назад", "Простая сеть", "Новые данные"];
const fresh = () => ({
  station: 0, reached: 0, weight: 1.6, start: null,
  direction: false, small: null, large: null, focus: null, fit: null,
  sample: 2, checkedInactive: false, checkedActive: false,
  nonlinear: false, tail: 0, code: null, result: null
});

function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && Number.isInteger(saved.station) && saved.station >= 0 && saved.station < names.length) {
      return { ...fresh(), ...saved };
    }
  } catch { /* The pilot is usable without browser storage. */ }
  return fresh();
}
let state = restore();
let feedback = "", kind = "";
let running = false;
const mission = document.getElementById("mission");
const route = document.getElementById("route");
const save = () => { try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* Storage is optional. */ } };
const escape = (text) => String(text).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const action = (id, label, cls = "", extra = "") => `<button type="button" class="${cls}" data-action="${id}" ${extra}>${label}</button>`;
const metric = (name, value, cls = "") => `<div class="metric"><small>${name}</small><b class="${cls}">${value}</b></div>`;
const formula = (body) => `<details><summary>Как это считается</summary><div>${body}</div></details>`;
const slider = (id, label, value, min, max, step) => `<label class="slider" for="${id}">${label}
  <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
const status = () => `<p class="feedback" data-kind="${kind}" id="feedback" role="status">${escape(feedback)}</p>`;
const next = (label) => action("accept", label, "primary");
const legend = (nonlinear = false) => `<div class="legend"><span><b class="amber" aria-hidden="true">━</b> прогноз</span>
  <span><b class="blue" aria-hidden="true">●</b> наблюдение</span>${nonlinear ? '<span>┄ одна прямая</span>' : '<span>┄ разница</span>'}</div>`;
const description = [
  ["Смотри, как двигается прогноз", "Перед тобой одна синтетическая точка: вход 5 ед., наблюдение 15 ед. Смещение уже задано. Подбери вес, чтобы прогноз совпал с точкой."],
  ["Один шаг вниз", "Теперь учим ту же прямую на трёх левых точках. Карта показывает ошибку при разных весах и смещениях. Смещение пока закреплено на 1, поэтому точка движется только по янтарному срезу."],
  ["У какого веса есть вклад в ошибку?", "Добавим вторую ветку. Она получает только часть входа выше 3. Сравни, что получает вес этой ветки на маленьком и большом входе."],
  ["Где прямой не хватает", "На левых точках прямая точна. Справа наблюдения растут быстрее. Включи порог и настрой вес второй ветки, чтобы линия изгибалась там, где это нужно."],
  ["Проверь модель на новых точках", "Перенеси в Python правило второй ветки. Эти пять входов не участвовали в настройке. Проверка вызовет твою функцию отдельно для каждого."]
];

function overview() {
  const predicted = model(5, state.weight);
  return `<div class="metrics">${metric("вес w", fmt(state.weight), "amber")}
    ${metric("прогноз, ед.", fmt(predicted), "amber")}${metric("ошибка, ед.", fmt(predicted - 15), "blue")}</div>
    ${prediction(state.weight, 0, 5)}`;
}

function optimization() {
  const { start, small, large, focus } = state;
  return `<div class="metrics">${metric("потеря на старте", fmt(mse(short, start), 3))}
    ${metric("потеря после малого", small === null ? "—" : fmt(mse(short, small), 3), "amber")}
    ${metric("потеря после большого", large === null ? "—" : fmt(mse(short, large), 3), "blue")}</div>
    <div class="opt-grid"><figure>${terrain(start, focus)}<figcaption>Рельеф · вес и смещение</figcaption></figure>
    <figure>${lossCurve(start, small, large, focus)}<figcaption>Срез · то же положение при b = 1</figcaption></figure></div>`;
}

function layer() {
  const x = state.sample, h = relu(x), w = state.fit, v = .5;
  const target = train.find(([input]) => x === input)[1];
  const output = model(x, w, v);
  const error = output - target;
  const derivative = 2 * error * h;
  return `<div class="metrics">${metric("наблюдение, ед.", fmt(target), "blue")}
    ${metric("прогноз, ед.", fmt(output), "amber")}${metric("ошибка, ед.", fmt(error))}</div>
    <p class="flow-label">Вперёд · от входа к прогнозу</p>
    <div class="flow">
      <div class="node">вход <b>x = ${x}</b></div><span class="arrow" aria-hidden="true">→</span>
      <div class="node">прямая <b>${fmt(1 + w * x)}</b>ветка <b>0,5 × ${fmt(h)}</b></div><span class="arrow" aria-hidden="true">→</span>
      <div class="node">сумма <b class="amber">${fmt(output)}</b></div>
    </div>
    <p class="flow-label">Назад · от потери к весу ветки</p>
    <div class="backward"><b>вклад ${fmt(derivative)}</b>
      <span aria-hidden="true"> ← </span> множитель <b>h = ${fmt(h)}</b>
      <span aria-hidden="true"> ← </span> <b class="blue">2 × ошибка = ${fmt(2 * error)}</b>
    </div>`;
}

function network() {
  const v = state.nonlinear ? state.tail : 0;
  const error = mse(train, state.fit, v);
  return `<div class="metrics">${metric("вес ветки v", fmt(state.tail), "amber")}
    ${metric("потеря на 6 точках", fmt(error, 3), "blue")}${metric("потеря одной прямой", fmt(mse(train, state.fit), 3))}</div>
    ${prediction(state.fit, v, 5, true)}`;
}

function starter() {
  const w = state.fit.toFixed(5);
  return `def predict(x):
    base = 1 + ${w} * x
    # Добавь пороговую ветку с весом ${state.tail.toFixed(2)}.
    return base
`;
}
function results() {
  const result = state.result;
  if (!result) return '<p class="hint">После запуска здесь появятся прогнозы и ошибки по каждому входу.</p>';
  const rows = result.rows.map(([input, expected, actual]) => `<tr><td>${fmt(input)}</td><td>${fmt(expected)}</td><td>${actual === null ? "—" : fmt(actual)}</td><td>${actual === null ? "—" : fmt(Math.abs(actual - expected))}</td></tr>`).join("");
  return `<table><thead><tr><th>Вход</th><th>Факт</th><th>Прогноз</th><th>|Ошибка|</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="metrics">${metric("твоя MAE", result.mae === null ? "—" : fmt(result.mae, 3), "amber")}
    ${metric("MAE прямой", fmt(result.baseline, 3))}</div>`;
}

function body(index) {
  switch (index) {
    case 0:
      return `<section class="visual"><h2>Одна точка и одна прямая</h2><div id="chart">${overview()}</div>${legend()}<div class="plot-controls">${slider("weight", "Поверни прямую · вес w", state.weight, 0, 3.8, .05)}</div></section>
        <section class="controls"><h2>Поверни прямую</h2><p>Ось x — вход. Янтарная точка — прогноз на том же входе, что и голубое наблюдение.</p>
        ${formula('Нейрон суммирует вход, умноженный на вес, и смещение: <code>ŷ = w × x + 1</code>. Ошибка здесь — <code>ŷ − y</code>.')}
        ${next("Проверить прогноз")}${status()}</section>`;
    case 1:
      return `<section class="visual"><h2>Две проекции одной ошибки</h2><div id="chart">${optimization()}</div></section>
        <section class="controls"><h2>Сначала предскажи</h2><p>Куда изменить вес на старте, чтобы уменьшить потерю?</p>
        <div class="actions">${action("left", "← Уменьшить")}${action("right", "Увеличить →")}</div>
        <p>Проверь оба шага. Они начинаются в одной точке.</p>
        <div class="actions">${action("small", "Малый · 0,10", "", state.direction ? "" : "disabled")}
        ${action("large", "Большой · 0,28", "", state.direction ? "" : "disabled")}</div>
        ${formula('Для каждой точки считаем квадрат ошибки и берём среднее. Затем вычитаем градиент, умноженный на размер шага: <code>w ← w − η × ∂L/∂w</code>.')}
        ${next("Продолжить с малым шагом")}${status()}</section>`;
    case 2:
      return `<section class="visual"><h2>Две ветки, один прогноз</h2>
        <div class="plot-controls actions"><label for="sample">Вход, ед.</label><select id="sample">${[2,4,6].map((x) => `<option value="${x}" ${state.sample === x ? "selected" : ""}>${x} ед.</option>`).join("")}</select></div>
        <div id="chart">${layer()}</div></section>
        <section class="controls"><h2>Проверь вклад второй ветки</h2>
        <p>Как стоит изменить вес ветки, чтобы уменьшить ошибку на выбранном входе?</p>
        <div class="actions">${action("increase", "Увеличить")}${action("decrease", "Уменьшить")}${action("zero", "Нет вклада")}</div>
        <p class="hint">${state.checkedInactive ? "✓ Вход до порога" : "○ Вход до порога"} · ${state.checkedActive ? "✓ Вход после порога" : "○ Вход после порога"}</p>
        ${formula('Прямой проход: <code>h = max(0, x − 3)</code>, <code>ŷ = 1 + w × x + v × h</code>. Обратный проход: <code>∂L/∂v = 2 × (ŷ − y) × h</code>.')}
        ${next("Перейти к настройке сети")}${status()}</section>`;
    case 3:
      return `<section class="visual"><h2>Шесть обучающих точек</h2><div id="chart">${network()}</div>${legend(true)}
        <div class="plot-controls">
          ${action("toggle", state.nonlinear ? "Порог включён" : "Включить порог", "", `aria-pressed="${state.nonlinear}"`)}
          ${slider("tail", "Вес ветки v", state.tail, 0, 3, .05)}
        </div></section>
        <section class="controls"><h2>Подстрой наклон после порога</h2><p>Включи ветку и уменьши средний квадрат ошибки ниже 0,012.</p>
        ${formula('До порога <code>x = 3</code> ветка даёт 0. После порога она прибавляет <code>v × (x − 3)</code>. Поэтому наклон меняется, а разрыва нет.')}
        ${next("Перейти к Python")}${status()}</section>`;
    default:
      return `<section class="visual"><h2>Реальный Python</h2><p class="hint">Допиши <code>predict(x)</code> так, чтобы она возвращала число. В Python можно применить <code>max</code>.</p>
        <label for="code">Код функции</label><textarea id="code" spellcheck="false">${escape(state.code ?? starter())}</textarea></section>
        <section class="controls"><h2>Приёмка на контрольных точках</h2><p>Допуск по каждой точке — 0,35 ед. Сравнение — с обученной прямой без порога.</p>
        ${action("run", running ? "Выполняется…" : "Запустить и проверить", "primary", running ? "disabled" : "")}
        <div id="results">${results()}</div>${status()}
        ${formula('MAE — среднее абсолютное отклонение предсказания от наблюдения. Меньше — лучше.')}
        </section>`;
  }
}

function render(focusHeading = false) {
  const index = state.station;
  const [title, detail] = description[index];
  route.innerHTML = names.map((name, i) => `<button type="button" data-station="${i}" ${i > state.reached || running ? "disabled" : ""}
      ${i === index ? 'aria-current="step"' : ""}><span>${i < state.reached || (i === 4 && state.result?.pass) ? "✓" : `0${i + 1}`}</span>${name}</button>`).join("");
  mission.innerHTML = `<header class="station-head" tabindex="-1">
    <p class="eyebrow">${index === 0 ? "КАК СЕТЬ УЧИТСЯ · СИНТЕТИЧЕСКИЕ ДАННЫЕ" : `СТАНЦИЯ ${index + 1} ИЗ ${names.length}`}</p>
    <h1>${title}</h1><p class="lead">${detail}</p>
    ${index === 0 ? `<details><summary>Обучающие и контрольные данные</summary><div>Обучение: ${train.map(([x, y]) => `(${x}; ${y})`).join(", ")}. Первые три точки задают прямую. Пять отдельных входов проверят модель в финале. Оси показывают условные единицы.</div></details>` : ""}
    </header><div class="workspace">${body(index)}</div>`;
  if (focusHeading) mission.querySelector(".station-head").focus();
}

function say(text, tone = "") {
  feedback = text;
  kind = tone;
  const node = document.getElementById("feedback");
  node.textContent = text;
  node.dataset.kind = tone;
}
function redraw(chart) {
  document.getElementById("chart").innerHTML = chart();
}
function go(index) {
  state.station = index;
  feedback = "";
  kind = "";
  save();
  render(true);
}
function advance() {
  state.reached = Math.max(state.reached, state.station + 1);
  go(state.station + 1);
}

function checkStation() {
  switch (state.station) {
    case 0: {
      if (Math.abs(model(5, state.weight) - 15) > .126) {
        say(model(5, state.weight) < 15 ? "Прогноз ниже наблюдения. Нужен более крутой наклон." : "Прогноз выше наблюдения. Уменьши наклон.", "bad");
        return;
      }
      if (state.start === null) state.start = state.weight;
      break;
    }
    case 1:
      if (!state.direction || state.small === null || state.large === null) {
        say("Сначала выбери направление и сравни два шага с одной стартовой точки.", "bad");
        return;
      }
      state.fit = step(state.small, .10);
      break;
    case 2:
      if (!state.checkedInactive || !state.checkedActive) {
        say("Проверь вклад ветки на входе до порога и после него.", "bad");
        return;
      }
      break;
    case 3:
      if (!state.nonlinear || mse(train, state.fit, state.tail) >= .012) {
        say(!state.nonlinear ? "Сначала включи пороговую ветку." :
          state.tail < 2 ? "Правая часть ещё ниже наблюдений. Добавь вклад ветки." :
            "Правая часть выше наблюдений. Слегка уменьши вклад ветки.", "bad");
        return;
      }
      break;
    default: return;
  }
  advance();
}

async function runPython() {
  if (running) return;
  running = true;
  const button = mission.querySelector('[data-action="run"]');
  button.disabled = true;
  route.querySelectorAll("button").forEach((item) => { item.disabled = true; });
  document.getElementById("reset").disabled = true;
  const editor = document.getElementById("code");
  editor.readOnly = true;
  const code = editor.value;
  state.result = null;
  document.getElementById("results").innerHTML = results();
  say("Готовим Python…");
  try {
    const loaderStatus = document.createElement("span");
    const py = await loadPy(loaderStatus);
    say("Вычисляем прогнозы для пяти входов…");
    await py.loadPackagesFromImports(code);
    const globals = py.toPy({ learner_source: code, control_json: JSON.stringify(test) });
    let raw;
    try {
      raw = await py.runPythonAsync(`
import json
import math
import numbers
scope = {}
exec(learner_source, scope)
predict = scope.get("predict")
if not callable(predict):
    raise ValueError("Нужна функция predict(x).")
values = []
for x, expected in json.loads(control_json):
    val = predict(x)
    number = isinstance(val, numbers.Real) and not isinstance(val, bool)
    values.append(float(val) if number and math.isfinite(val) else None)
json.dumps(values)
`, { globals });
    } finally { globals.destroy(); }
    const predictions = JSON.parse(raw);
    const rows = test.map(([x, expected], index) => [x, expected, predictions[index]]);
    const errors = rows.map(([, expected, value]) => value === null ? Infinity : Math.abs(expected - value));
    const baseline = test.reduce((sum, [x, expected]) => sum + Math.abs(model(x, state.fit) - expected), 0) / test.length;
    const mae = errors.reduce((sum, value) => sum + value, 0) / test.length;
    const pass = errors.every((error) => error <= .35) && mae < baseline;
    state.result = { rows, baseline, mae: Number.isFinite(mae) ? mae : null, pass };
    document.getElementById("results").innerHTML = results();
    if (pass) say("Проверка пройдена: все пять прогнозов в допуске, ошибка ниже базовой.");
    else if (!Number.isFinite(mae)) say("Функция должна возвращать конечное число для каждого входа.", "bad");
    else if (errors.slice(0, 2).some((error) => error > .35)) say("Есть ошибка до порога. Проверь, что ветка там возвращает ноль.", "bad");
    else say("Ошибка после порога слишком велика. Проверь, что ветка использует x − 3 и её вес.", "bad");
  } catch (error) {
    say(String(error.message).trim().split("\n").filter(Boolean).at(-1) || "Python не выполнил функцию.", "bad");
  } finally {
    running = false;
    editor.readOnly = false;
    button.disabled = false;
    document.getElementById("reset").disabled = false;
    route.querySelectorAll("button").forEach((item, index) => {
      item.disabled = index > state.reached;
      if (index === 4 && state.result?.pass) item.querySelector("span").textContent = "✓";
    });
    save();
  }
}

mission.addEventListener("input", (event) => {
  const { id, value } = event.target;
  if (id === "weight") { state.weight = Number(value); redraw(overview); }
  else if (id === "tail") { state.tail = Number(value); redraw(network); }
  else if (id === "sample") { state.sample = Number(value); redraw(layer); }
  else if (id === "code") {
    state.code = value;
    if (state.result) {
      state.result = null;
      document.getElementById("results").innerHTML = results();
      route.querySelector('[data-station="4"] span').textContent = "05";
      say("Код изменился. Запусти проверку снова.");
    }
  } else return;
  save();
});

mission.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const id = button.dataset.action;
  if (id === "accept") checkStation();
  else if (id === "left" || id === "right") {
    const correct = (gradient(state.start) > 0) === (id === "left");
    if (correct) {
      state.direction = true;
      mission.querySelectorAll('[data-action="small"], [data-action="large"]').forEach((item) => { item.disabled = false; });
      say("Верно. Слева от точки на срезе ошибка меньше. Теперь сравни шаги.");
    } else say("Справа кривая идёт вверх. Посмотри, с какой стороны от точки дно.", "bad");
  } else if (id === "small" || id === "large") {
    state[id] = step(state.start, id === "small" ? .10 : .28);
    state.focus = state[id];
    redraw(optimization);
    const value = fmt(mse(short, state[id]), 3);
    say(id === "small" ? `Малый шаг приблизил точку ко дну. Потеря: ${value}.` :
      `Большой шаг проскочил дно. Потеря выросла до ${value}.`);
  } else if (["increase", "decrease", "zero"].includes(id)) {
    const inactive = state.sample <= 3;
    if (id !== (inactive ? "zero" : "increase")) {
      say(inactive ? "Ветка получает ноль: изменение её веса не меняет прогноз." :
        "Прогноз ниже цели, а вход ветки положительный. Этот вес стоит увеличить.", "bad");
    } else {
      if (inactive) state.checkedInactive = true;
      else state.checkedActive = true;
      mission.querySelector(".controls .hint").textContent =
        `${state.checkedInactive ? "✓" : "○"} Вход до порога · ${state.checkedActive ? "✓" : "○"} Вход после порога`;
      say(inactive ? "Верно. До порога вклад этого веса равен нулю." : "Верно. Увеличение веса поднимет прогноз.");
    }
  } else if (id === "toggle") {
    state.nonlinear = !state.nonlinear;
    button.textContent = state.nonlinear ? "Порог включён" : "Включить порог";
    button.setAttribute("aria-pressed", state.nonlinear);
    redraw(network);
  } else if (id === "run") {
    runPython();
    return;
  }
  save();
});

route.addEventListener("click", (event) => {
  const button = event.target.closest("[data-station]");
  if (button && !running && Number(button.dataset.station) <= state.reached) go(Number(button.dataset.station));
});
const reset = document.getElementById("reset-dialog");
document.getElementById("reset").addEventListener("click", () => { reset.returnValue = ""; reset.showModal(); });
reset.addEventListener("close", () => {
  if (reset.returnValue !== "reset") return;
  state = fresh();
  try { localStorage.removeItem(key); } catch { /* Storage is optional. */ }
  go(0);
});
render();
if (state.result?.pass && state.station === 4) say("Проверка пройдена: все пять прогнозов в допуске, ошибка ниже базовой.");
