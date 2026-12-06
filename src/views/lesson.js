// Lesson screen: seven parts, quiz with explanations, progressive hints, Python runs
import { $, esc } from "../core/dom.js?v=31";
import { head } from "../components/head.js?v=31";
import { T } from "../i18n/index.js?v=31";
import { state, session } from "../core/state.js?v=31";
import { PARTS, XP } from "../data/meta.js?v=31";
import { MODS } from "../data/modules.js?v=31";
import { figureHTML } from "../data/figures.js?v=31";
import { flowHTML, xKnown } from "../components/explain.js?v=31";
import { isDone, key as skey, save, lessonReady, lessonDone } from "../core/store.js?v=31";
import { S } from "../core/store.js?v=31";
import { completePart } from "../core/progress.js?v=31";
import { hasIDE, getCode } from "../components/ide.js?v=31";
import { loadPy } from "../core/pyodide.js?v=31";
import { render } from "../core/render.js?v=31";

export function viewLesson() {
  const m = MODS[state.mod];
  const ls = m.lessons[state.lesson];
  const part = PARTS[state.part];
  const done = isDone(state.mod, state.lesson, state.part);
  session.check = null;
  session.starter = "";
  session.hydrate = null;
  const lkey = state.mod + "-" + state.lesson;
  if (part.id === "quiz" && session.qKey !== lkey) { session.qKey = lkey; session.qa = {}; session.qFirst = {}; }
  if (part.id === "challenge" && session.hKey !== lkey) { session.hKey = lkey; session.hints = 0; }

  const steps = PARTS.map((p, i) => {
    const ok = isDone(state.mod, state.lesson, i);
    const sub = ok ? T.ui.doneWord : "";
    return `<button type="button" data-go="step-${i}" class="${i === state.part ? "on" : ""} ${ok ? "done" : ""}"><i>${i + 1}</i><b>${esc(p.name)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</button>`;
  }).join("");

  let body = "";
  if (part.id === "theory") {
    body = ls.theory && ls.theory.flow ? flowHTML(ls.theory.flow) + (ls.theory.terms && ls.theory.terms.length ? termsHTML(ls.theory.terms) : "") : theoryHTML(ls.theory);
  } else if (part.id === "visual") {
    const v = ls.visual || {};
    body = `<p class="note">${T.ui.simNote}</p>` +
      (v.x && xKnown(v.x) ? `<div class="sim x-sim"><div data-x="${esc(v.x)}"></div></div>` :
       v.sim ? `<div class="sim" data-sim="${esc(v.sim)}"></div>` : figureHTML(v.fig || ""));
  } else if (part.id === "code") {
    session.hydrate = ls.code.source;
    body = `<div class="code"><div class="bar"><span>${esc(ls.code.file)}</span><button class="codecopy" type="button" data-go="copycode">${T.ui.copy}</button></div><div id="src" class="ide" data-ro="1"></div></div>` +
      `<div class="expect" data-label="${T.ui.expectedOutput}">${esc(ls.code.output)}</div>` +
      `<p class="note">${esc(ls.code.note)}</p>`;
  } else if (part.id === "lab") {
    body = labHTML(ls.lab, T.ui.labNote);
  } else if (part.id === "quiz") {
    body = quizHTML(ls.quiz, done);
  } else if (part.id === "challenge") {
    body = challengeHTML(ls.challenge, done);
  } else {
    body = summaryHTML(ls.summary);
  }

  // actions
  let actions = "";
  const offline = (part.id === "lab" && ls.lab && ls.lab.runnable === false) ||
                  (part.id === "challenge" && ls.challenge && ls.challenge.runnable === false);
  const soft = part.id === "theory" || part.id === "visual" || part.id === "code" || part.id === "summary" || offline;
  if (soft) {
    actions = `<button class="primary" type="button" data-go="credit">${part.id === "summary" ? T.ui.completeLesson : T.ui.markDone}</button>`;
  } else if (done) {
    actions = `<button class="primary" type="button" data-go="next">${T.ui.cont}</button>`;
  } else {
    actions = `<button class="ghost" type="button" data-go="next">${T.ui.cont}</button><span class="under">${T.ui.doneAuto}</span>`;
  }
  if (part.id === "quiz") {
    actions = done
      ? `<button class="primary" type="button" data-go="next">${T.ui.cont}</button>`
      : `<button class="primary" id="quizGo" type="button" data-go="credit" hidden>${T.ui.cont}</button>`;
  }

  return `<button class="back" type="button" data-go="module-${state.mod}">← ${esc(m.title)}</button>` +
    head(T.ui.lessonOf(m.title, state.lesson + 1, m.lessons.length, lessonDone()), ls.title, "") +
    `<div class="steps" role="tablist" aria-label="Lesson parts">${steps}</div>` +
    `<article class="lesson${part.id === "theory" && ls.theory && ls.theory.flow ? " has-flow" : ""}">${body}<div class="actions">${actions}</div></article>`;
}

function termsHTML(terms) {
  return `<div class="mcard" style="margin-top:14px"><h4>${T.ui.termsTitle}</h4><ul>` +
    terms.map(([k, v]) => `<li><b style="color:#f4f6f8">${esc(k)}</b> — ${esc(v)}</li>`).join("") + `</ul></div>`;
}

function theoryHTML(t) {
  let out = `<div class="prose"><p class="lead">${esc(t.lead)}</p>`;
  (t.paragraphs || []).forEach((p) => { out += `<p>${esc(p)}</p>`; });
  out += `</div>`;
  if (t.terms && t.terms.length) {
    out += `<div class="mcard" style="margin-top:14px"><h4>${T.ui.termsTitle}</h4><ul>` +
      t.terms.map(([k, v]) => `<li><b style="color:#f4f6f8">${esc(k)}</b> — ${esc(v)}</li>`).join("") +
      `</ul></div>`;
  }
  return out;
}

function labHTML(block, note) {
  if (block.runnable === false) {
    session.hydrate = block.source;
    return `<p class="offnote">${esc(block.note || T.ui.offlineRun)}</p>` +
      `<div class="code"><div class="bar"><span>${esc(block.file)}</span><button class="codecopy" type="button" data-go="copycode">${T.ui.copy}</button></div><div id="src" class="ide" data-ro="1"></div></div>` +
      `<div class="expect" data-label="${T.ui.expectedOutput}">${esc(block.output)}</div>`;
  }
  session.check = block.check;
  session.starter = block.starter;
  session.hydrate = block.starter;
  return `<p class="note">${esc(note)}</p>` +
    `<div class="code"><div class="bar"><span>${esc(block.file)}</span></div><div id="src" class="ide"></div><div class="vsbar"><span id="pos">${T.ui.lineCol(1, 1)}</span><span>Spaces: 4</span><span>Python</span><span>UTF-8</span></div>` +
    `<div class="runbar"><button class="primary" type="button" id="run" data-go="run">${T.ui.run}</button><button class="ghost" type="button" data-go="reset">${T.ui.reset}</button><span id="status">Ctrl + Enter</span></div>` +
    `<pre id="stdout">${T.ui.outputHere}</pre></div>` +
    `<details class="hint"><summary>${T.ui.hint}</summary><p>${esc(block.hint)}</p></details><p id="verdict" class="msg"></p>`;
}

function quizHTML(quiz, done) {
  if (done) {
    return `<p class="note">${T.ui.quizReview}</p>` +
      quiz.map((q, qi) => `<div class="qblock qlocked"><div class="qhead"><span class="qcount">${T.ui.questionShort(qi + 1)}</span></div>` +
        `<p class="lead" style="font-size:15.5px">${esc(q.q)}</p>` +
        q.options.map((o, oi) => `<div class="opt ${oi === q.a ? "why-good" : ""}">${esc(o)}</div>`).join("") +
        `<p class="qwhy">${esc(q.why)}</p></div>`).join("");
  }
  const answered = Object.keys(session.qa).length;
  const scoreLine = answered === quiz.length
    ? `<p class="qscore" id="qscore">${T.ui.quizScore(Object.keys(session.qFirst).filter((k) => session.qFirst[k]).length, quiz.length)} · ${T.ui.quizDoneNote}</p>`
    : "";
  return quiz.map((q, qi) => {
    const chosen = session.qa[qi];
    return `<div class="qblock ${chosen !== undefined ? "qlocked" : ""}" data-q="${qi}">` +
      `<div class="qhead"><span class="qcount">${T.ui.questionShort(qi + 1)}</span></div>` +
      `<p class="lead" style="font-size:15.5px">${esc(q.q)}</p>` +
      q.options.map((o, oi) => `<button class="opt" type="button" data-go="opt-${qi}-${oi}">${esc(o)}</button>`).join("") +
      `<p class="qwhy" ${chosen === undefined ? "hidden" : ""}>${esc(q.why)}</p></div>`;
  }).join("") + scoreLine;
}

function challengeHTML(ch, done) {
  const diff = T.ui.diffNames[(ch.diff || 1) - 1];
  let card = `<div class="chcard">` +
    `<div class="chmeta"><span class="chip accent">${esc(ch.name)}</span><span class="chip">${T.ui.difficulty}: ${esc(diff)}</span><span class="chip">+${XP.challenge} XP</span></div>` +
    `<p class="lead" style="font-size:14.5px;line-height:1.6">${esc(ch.task)}</p>` +
    (ch.data ? `<p class="note">${T.ui.challengeData}: <code>${esc(ch.data)}</code></p>` : "") +
    `<div class="chlists">` +
    `<div><h5>${T.ui.requirements}</h5><ul>${(ch.req || []).map((r) => `<li>${esc(r)}</li>`).join("")}</ul></div>` +
    `<div><h5>${T.ui.constraints}</h5><ul>${(ch.limits || []).map((r) => `<li>${esc(r)}</li>`).join("")}</ul></div>` +
    `</div></div>`;
  // progressive hints
  const hints = ch.hints || [];
  const shown = Math.min(session.hints, hints.length);
  card += `<div class="hintbox">` +
    (shown > 0 ? hints.slice(0, shown).map((h) => `<p class="hintline">${esc(h)}</p>`).join("") : "") +
    (shown < hints.length
      ? `<button class="simbtn" type="button" data-go="hintplus">${T.ui.showHint(shown + 1, hints.length)}</button>`
      : (hints.length ? `<span class="simout">${T.ui.noMoreHints}</span>` : "")) +
    `</div>`;
  return card + labHTML(ch, T.ui.chNote);
}

function summaryHTML(s) {
  let out = `<div class="mcard"><h4>${T.ui.keyPoints}</h4><ul>${s.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>`;
  if (s.formulas && s.formulas.length)
    out += `<div class="mcard"><h4>${T.ui.formulas}</h4><div class="expect" data-label="math">${s.formulas.map(esc).join("\n")}</div></div>`;
  if (s.libs && s.libs.length)
    out += `<div class="mcard"><h4>${T.ui.techUsed}</h4><div class="techchips">${s.libs.map((l) => `<span>${esc(l)}</span>`).join("")}</div></div>`;
  if (s.canDo && s.canDo.length)
    out += `<div class="mcard"><h4>${T.ui.canDo}</h4><ul>${s.canDo.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>`;
  if (s.docs && s.docs.length)
    out += `<div class="mcard"><h4>${T.ui.docs}</h4><ul>${s.docs.map(([label, url]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener" style="color:#f0c674">${esc(label)} ↗</a></li>`).join("")}</ul></div>`;
  return out;
}

async function runCode() {
  const area = $("src");
  const out = $("stdout");
  const st = $("status");
  const btn = $("run");
  if (!area || !session.check) return;
  if (!hasIDE()) { if ($("verdict")) { $("verdict").textContent = T.ui.editorLoading; $("verdict").className = "msg"; } return; }
  if (btn) btn.disabled = true;
  if ($("verdict")) { $("verdict").textContent = ""; $("verdict").className = "msg"; }   // no stale verdict from an earlier attempt
  try {
    const py = await loadPy(st);
    const lines = [];
    py.setStdout({ batched: (s) => lines.push(s) });
    py.setStderr({ batched: (s) => lines.push(s) });
    st.textContent = T.ui.loadingPackages;
    await py.loadPackagesFromImports(getCode());
    st.textContent = T.ui.running;
    await py.runPythonAsync(getCode());
    const text = lines.join("\n");
    out.textContent = text.trim() ? text : T.ui.emptyOutput;
    st.textContent = "Ctrl + Enter";
    let ok = false;
    try { ok = !!session.check(text); } catch (e) { ok = false; }
    if (ok) {
      // зачёт без перерисовки: вывод и решение ученика остаются на экране
      completePart(XP[PARTS[state.part].id]);
      const chip = document.querySelector(`.steps [data-go="step-${state.part}"]`);
      if (chip) chip.classList.add("done");
      document.querySelector(".actions").innerHTML = `<button class="primary" type="button" data-go="next">${T.ui.cont}</button>`;
      out.classList.add("passed");
      $("verdict").textContent = T.ui.passed;
      $("verdict").className = "msg ok";
      return;
    }
    $("verdict").textContent = T.ui.notMatch;
    $("verdict").className = "msg bad";
  } catch (e) {
    const msg = String((e && e.message) || e);
    if (out) out.textContent = msg.split("\n").slice(-8).join("\n");
    if ($("verdict")) {
      $("verdict").textContent = msg === T.ui.cantLoad ? msg : msg.includes("local server") ? T.ui.needServer : T.ui.runtimeError;
      $("verdict").className = "msg bad";
    }
    if (st) st.textContent = "";
  }
  const again = $("run");
  if (again) again.disabled = false;
}

// quiz answer: mark, explain, lock; score counts first tries
function onOpt(qi, oi) {
  const quiz = MODS[state.mod].lessons[state.lesson].quiz;
  const q = quiz[qi];
  if (session.qa[qi] !== undefined) return;
  const box = document.querySelector(`.qblock[data-q="${qi}"]`);
  if (!box) return;
  const opts = box.querySelectorAll(".opt");
  if (oi !== q.a) {
    if (session.qFirst[qi] === undefined) session.qFirst[qi] = false;
    opts[oi].classList.add("why-bad");
    const why = box.querySelector(".qwhy");
    why.hidden = false;
    why.innerHTML = `<b>✗</b> ${esc(q.why)}`;
    return;
  }
  session.qa[qi] = oi;
  if (session.qFirst[qi] === undefined) session.qFirst[qi] = true;
  box.classList.add("qlocked");
  opts[q.a].classList.add("why-good");
  const why = box.querySelector(".qwhy");
  why.hidden = false;
  why.innerHTML = `<b>✓</b> ${esc(q.why)}`;
  if (Object.keys(session.qa).length === quiz.length) {
    // store the score
    const c = Object.keys(session.qFirst).filter((k) => session.qFirst[k]).length;
    S.quiz[skey(state.mod, state.lesson)] = { c, t: quiz.length };
    save();
    const btn = $("quizGo");
    if (btn) btn.hidden = false;
    let score = $("qscore");
    if (!score) {
      score = document.createElement("p");
      score.id = "qscore";
      score.className = "qscore";
      document.querySelector(".actions").before(score);
    }
    score.textContent = T.ui.quizScore(c, quiz.length) + " · " + T.ui.quizDoneNote;
  }
}

// reveal the next challenge hint without re-render (keeps the editor content)
function revealHint() {
  const ch = MODS[state.mod].lessons[state.lesson].challenge;
  const hints = ch.hints || [];
  if (session.hints >= hints.length) return;
  const box = document.querySelector(".hintbox");
  if (!box) return;
  const line = document.createElement("p");
  line.className = "hintline";
  line.textContent = hints[session.hints];
  box.insertBefore(line, box.querySelector(".simbtn, .simout"));
  session.hints++;
  const btn = box.querySelector(".simbtn[data-go='hintplus']");
  if (session.hints >= hints.length && btn) {
    btn.outerHTML = `<span class="simout">${T.ui.noMoreHints}</span>`;
  } else if (btn) {
    btn.textContent = T.ui.showHint(session.hints + 1, hints.length);
  }
}

export { runCode, onOpt, revealHint };
