// IDE: Monaco (VS Code editor) with the tensoria theme; falls back to a plain textarea
import { $ } from "../core/dom.js?v=31";
import { session } from "../core/state.js?v=31";
import { T } from "../i18n/index.js?v=31";
import { loadScript } from "../core/cdn.js?v=31";
import { toast } from "./toast.js?v=31";

let ide = null, fallback = null, monacoP = null, snippetsDone = false, runHandler = null, cur = "";
const MONACO = [
  "https://cdn.jsdelivr.net/npm/monaco-editor@0.52.0/min/",
  "https://fastly.jsdelivr.net/npm/monaco-editor@0.52.0/min/",
  "https://gcore.jsdelivr.net/npm/monaco-editor@0.52.0/min/"
];
const MONACO_TIMEOUT = 6000;

export function setRunHandler(fn) { runHandler = fn; }
export function hasIDE() { return !!(ide || fallback); }
export function getCode() { return ide ? ide.getValue() : fallback ? fallback.value : ""; }
export function disposeIDE() { if (ide) { const m = ide.getModel(); ide.dispose(); if (m) m.dispose(); ide = null; } fallback = null; }
export function resetIDE() {
  const v = session.starter;
  if (ide) ide.setValue(v); else if (fallback) fallback.value = v;
}
export function copyCode() {
  // read-only blocks may still be loading the editor: fall back to the text that was given to it
  const code = getCode() || cur;
  const done = () => toast(T.ui.copied);
  if (code.trim() && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(code).then(done).catch(() => fallbackCopy(code, done));
  } else if (code.trim()) fallbackCopy(code, done);
}
function fallbackCopy(text, done) {
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); done(); } catch (e) {}
  ta.remove();
}

function loadMonaco() {
  if (monacoP) return monacoP;
  monacoP = new Promise((res, rej) => {
    // mirrors: the first one to answer wins (see cdn.js); a hanging mirror costs MIRROR_TIMEOUT and no more
    loadScript(MONACO, "vs/loader.js", MONACO_TIMEOUT).then((base) => {
      // Web workers must be created from a same-origin blob, so we point them at the CDN through a tiny shim
      self.MonacoEnvironment = { getWorkerUrl: () => "data:text/javascript;charset=utf-8," + encodeURIComponent(
        `self.MonacoEnvironment={baseUrl:"${base}"};importScripts("${base}vs/base/worker/workerMain.js");`) };
      require.config({ paths: { vs: base + "vs" } });
      require(["vs/editor/editor.main"], () => res(globalThis.monaco), () => rej(new Error("monaco")));
    }, () => rej(new Error("monaco")));
  }).catch((e) => { monacoP = null; throw e; });
  return monacoP;
}
function setupMonaco(m) {
  if (snippetsDone) return;
  snippetsDone = true;
  // Theme that matches the site: dark surface, cyan cursor, coloured brackets and indent guides
  m.editor.defineTheme("tensoria", {
    base: "vs-dark", inherit: true,
    rules: [
      { token: "comment", foreground: "5c6573", fontStyle: "italic" },
      { token: "keyword", foreground: "a78bfa" },
      { token: "string", foreground: "86efac" },
      { token: "string.escape", foreground: "5ddeaf" },
      { token: "number", foreground: "f0c674" },
      { token: "number.float", foreground: "f0c674" },
      { token: "type.identifier", foreground: "60a5fa" },
      { token: "predefined", foreground: "60a5fa" },
      { token: "tag", foreground: "f0c674" },
      { token: "operator", foreground: "9aa3b2" },
      { token: "delimiter", foreground: "9aa3b2" }
    ],
    colors: {
      "editor.background": "#0c0c0e", "editor.foreground": "#e8e8ec",
      "editor.lineHighlightBackground": "#ffffff0a", "editor.selectionBackground": "#60a5fa30",
      "editorCursor.foreground": "#60a5fa", "editorLineNumber.foreground": "#4b5160", "editorLineNumber.activeForeground": "#9aa3b2",
      "editorIndentGuide.background1": "#ffffff14", "editorIndentGuide.activeBackground1": "#ffffff40",
      "editorBracketHighlight.foreground1": "#60a5fa", "editorBracketHighlight.foreground2": "#a78bfa", "editorBracketHighlight.foreground3": "#f0c674",
      "editorSuggestWidget.background": "#101014", "editorSuggestWidget.border": "#ffffff18", "editorWidget.background": "#101014"
    }
  });
  // Handy Python snippets for the course (for, def, if, common ML imports)
  const SN = [
    ["print", "print(${1})"], ["for", "for ${1:i} in range(${2:10}):\n\t${3:pass}"], ["def", "def ${1:name}(${2}):\n\t${3:pass}"],
    ["if", "if ${1:condition}:\n\t${2:pass}"], ["numpy", "import numpy as np"], ["pandas", "import pandas as pd"],
    ["matplotlib", "import matplotlib.pyplot as plt"], ["train_test_split", "from sklearn.model_selection import train_test_split"],
    ["KNeighborsClassifier", "from sklearn.neighbors import KNeighborsClassifier"], ["LogisticRegression", "from sklearn.linear_model import LogisticRegression"]
  ];
  m.languages.registerCompletionItemProvider("python", { provideCompletionItems: (model, pos) => {
    const w = model.getWordUntilPosition(pos), range = { startLineNumber: pos.lineNumber, endLineNumber: pos.lineNumber, startColumn: w.startColumn, endColumn: w.endColumn };
    return { suggestions: SN.map(([label, insertText]) => ({ label, kind: m.languages.CompletionItemKind.Snippet, insertText, insertTextRules: m.languages.CompletionItemInsertTextRule.InsertAsSnippet, range })) };
  } });
}
// "editor is still loading" must not outlive the loading once the editor (or its fallback) is ready
function clearStale() { const v = $("verdict"); if (v && v.textContent === T.ui.editorLoading) v.textContent = ""; }

export async function mountIDE(host, value, readOnly) {
  host.textContent = T.ui.loadingEditor;
  cur = value;
  try {
    const m = await loadMonaco().finally(clearStale);
    if (!host.isConnected) return;                       // user navigated away while it loaded
    setupMonaco(m);
    host.textContent = ""; host.style.padding = "0";
    const lines = value.split("\n").length;
    if (readOnly) host.style.height = Math.min(420, lines * 22 + 28) + "px";
    ide = m.editor.create(host, {
      value, language: "python", theme: "tensoria", readOnly,
      fontFamily: "'Geist Mono', 'JetBrains Mono', ui-monospace, monospace", fontSize: 13, lineHeight: 22,
      tabSize: 4, insertSpaces: true, detectIndentation: false, autoIndent: "full",
      guides: { indentation: true, highlightActiveIndentation: true, bracketPairs: true },
      bracketPairColorization: { enabled: true }, autoClosingBrackets: "always", autoClosingQuotes: "always",
      minimap: { enabled: false }, scrollBeyondLastLine: false, automaticLayout: true, smoothScrolling: true,
      cursorBlinking: "smooth", cursorSmoothCaretAnimation: "on", padding: { top: 12, bottom: 12 },
      renderLineHighlight: readOnly ? "none" : "line", overviewRulerLanes: 0, folding: true, lineNumbersMinChars: 3,
      scrollbar: { verticalScrollbarSize: 10, alwaysConsumeMouseWheel: false }, ariaLabel: T.ui.ariaEditor
    });
    if (readOnly) return;
    if (runHandler) ide.addCommand(m.KeyMod.CtrlCmd | m.KeyCode.Enter, runHandler);   // Ctrl/Cmd + Enter runs the code
    ide.onDidChangeCursorPosition(e => { const p = $("pos"); if (p) p.textContent = T.ui.lineCol(e.position.lineNumber, e.position.column); });
  } catch (err) {
    if (!host.isConnected) return;                       // user navigated away while it tried
    // Fallback: plain textarea if the CDN is unreachable
    host.innerHTML = ""; const ta = document.createElement("textarea"); ta.value = value; ta.readOnly = readOnly; ta.spellcheck = false;
    ta.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); if (runHandler) runHandler(); } });
    host.appendChild(ta); fallback = ta;
  }
}
