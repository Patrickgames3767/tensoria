// Lesson structure, XP prices and academy phases — texts come from i18n
import { T } from "../i18n/index.js?v=31";

export const PARTS = T.parts;
export const XP = Object.fromEntries(T.parts.map((p) => [p.id, p.xp]));
export const PHASES = T.phases;
export const ROMAN = ["I", "II", "III", "IV", "V"];   // phase numerals, shared by the program map and the module page
