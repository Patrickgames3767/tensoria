// Control-panel builders shared by every lab tool. Each builder returns { el, set }.
export function mk(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}
const mono = (v, d = 3) => (+v).toPrecision(d).replace(/\.?0+$/, "");

// slider with a live value read-out; fmt formats the number shown on the right
export function ctlSlider(label, min, max, step, value, onInput, fmt = (v) => v) {
  const box = mk("label", "lc", `<span class="lc-head"><span>${label}</span><b></b></span>`);
  const out = box.querySelector("b");
  const input = mk("input");
  input.type = "range"; input.min = min; input.max = max; input.step = step; input.value = value;
  input.addEventListener("input", () => { out.textContent = fmt(+input.value); onInput(+input.value); });
  out.textContent = fmt(value);
  box.appendChild(input);
  return { el: box, set(v) { input.value = v; out.textContent = fmt(+v); } };
}
// dropdown
export function ctlSelect(label, options, value, onChange) {
  const box = mk("label", "lc", `<span class="lc-head"><span>${label}</span></span>`);
  const sel = mk("select");
  options.forEach(([v, text]) => { const o = mk("option", "", text); o.value = v; sel.appendChild(o); });
  sel.value = value;
  sel.addEventListener("change", () => onChange(sel.value));
  box.appendChild(sel);
  return { el: box, set(v) { sel.value = v; } };
}
// segmented switch: options = [[value, text], …]; with a label it gets a head row like the other controls
export function ctlSeg(options, value, onChange, label) {
  const box = label ? mk("div", "lc", `<span class="lc-head"><span>${label}</span></span>`) : mk("div");
  const seg = mk("div", "seg");
  const paint = () => seg.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === String(value)));
  options.forEach(([v, text]) => {
    const b = mk("button", "", text); b.type = "button"; b.dataset.v = String(v);
    b.addEventListener("click", () => { value = v; paint(); onChange(v); });
    seg.appendChild(b);
  });
  paint();
  box.appendChild(seg);
  return { el: box, seg, set(v) { value = v; paint(); } };
}
// number box
export function ctlNumber(label, value, min, max, step, onChange) {
  const box = mk("label", "lc", `<span class="lc-head"><span>${label}</span></span>`);
  const input = mk("input", "ctl-num");
  input.type = "number"; input.min = min; input.max = max; input.step = step; input.value = value;
  input.addEventListener("change", () => { const v = +input.value; if (isFinite(v)) onChange(Math.max(min, Math.min(max, v))); });
  box.appendChild(input);
  return { el: box, set(v) { input.value = v; } };
}
// checkbox row
export function ctlToggle(label, checked, onChange) {
  const box = mk("label", "lc-row");
  const input = mk("input"); input.type = "checkbox"; input.checked = checked;
  input.addEventListener("change", () => onChange(input.checked));
  box.appendChild(input); box.appendChild(mk("span", "", label));
  return { el: box, set(v) { input.checked = v; } };
}
// compact button
export function btn(text, cls, onClick) {
  const b = mk("button", "btn" + (cls ? " " + cls : ""), text); b.type = "button";
  b.addEventListener("click", onClick);
  return b;
}
// key numbers row: kpis(["step", "loss"]) → { el, set(i, text) }
export function kpis(labels) {
  const el = mk("div", "kpis"), outs = [];
  labels.forEach((l) => {
    const k = mk("div", "kpi", `<span>${l}</span><b>·</b>`);
    el.appendChild(k); outs.push(k.querySelector("b"));
  });
  return { el, set(i, text) { outs[i].textContent = text; } };
}
// titled stage panel; cls = "fill" lets the canvas take all the height the row gives the panel
export function panel(title, extra, cls = "") {
  const el = mk("section", "panel" + (cls ? " " + cls : ""));
  if (title || extra) el.appendChild(mk("div", "panel-head", `<h4>${title || ""}</h4><span>${extra || ""}</span>`));
  const body = mk("div", "panel-body");
  el.appendChild(body);
  return { el, body };
}
// two-column workspace: control column on the left, stage on the right
export function toolShell(root) {
  root.innerHTML = `<div class="lab-body"><aside class="lab-aside"></aside><section class="lab-stage"></section></div>`;
  return { aside: root.querySelector(".lab-aside"), stage: root.querySelector(".lab-stage") };
}
export const fmt = mono;
