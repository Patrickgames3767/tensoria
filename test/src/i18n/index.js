// Выбор языка: window.TENSORIA_LANG ставится до загрузки модулей в /en/ или /ru/ index.html
import { EN } from "./en.js?v=34";
import { RU } from "./ru.js?v=34";

export const LANG = window.TENSORIA_LANG === "ru" ? "ru" : "en";
export const T = LANG === "ru" ? RU : EN;
export const otherLang = () => (LANG === "ru" ? "en" : "ru");
