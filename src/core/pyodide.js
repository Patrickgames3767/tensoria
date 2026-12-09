// Pyodide (Python in the browser) loading with a cached promise and a CDN fallback chain
import { T } from "../i18n/index.js?v=32";
import { loadScript } from "./cdn.js?v=32";

const PYODIDE_CDNS = [
  "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/",
  "https://fastly.jsdelivr.net/pyodide/v0.26.4/full/",
  "https://gcore.jsdelivr.net/pyodide/v0.26.4/full/"
];
const PYODIDE_TIMEOUT = 8000; // a mirror that hangs (no error, no load) must not delay the next one

let pyP = null;
export function loadPy(st) {
  if (location.protocol === "file:") {
    return Promise.reject(new Error(T.ui.needLocalServer));
  }
  if (pyP) return pyP;
  st.textContent = T.ui.loadingPython;
  pyP = loadScript(PYODIDE_CDNS, "pyodide.js", PYODIDE_TIMEOUT)
    .then((base) => globalThis.loadPyodide({ indexURL: base }))
    .catch(() => { pyP = null; throw new Error(T.ui.cantLoad); });
  return pyP;
}
