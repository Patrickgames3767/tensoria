// figureHTML(key): статическая или интерактивная фигура по имени (подписи зависят от языка)
import { FIGS_EN } from "./content/figures-en.js?v=31";
import { FIGS_RU } from "./content/figures-ru.js?v=31";
import { LANG } from "../i18n/index.js?v=31";

const FIGS = LANG === "ru" ? FIGS_RU : FIGS_EN;
export function figureHTML(key) { return FIGS[key] || ""; }
