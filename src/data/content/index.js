// Сборка академии: 11 модулей из content/{en,ru}, выбор по языку
import { LANG } from "../../i18n/index.js?v=31";
import { M01 } from "./en/m01.js?v=31";
import { M02 } from "./en/m02.js?v=31";
import { M03 } from "./en/m03.js?v=31";
import { M04 } from "./en/m04.js?v=31";
import { M05 } from "./en/m05.js?v=31";
import { M06 } from "./en/m06.js?v=31";
import { M07 } from "./en/m07.js?v=31";
import { M08 } from "./en/m08.js?v=31";
import { M09 } from "./en/m09.js?v=31";
import { M10 } from "./en/m10.js?v=31";
import { M11 } from "./en/m11.js?v=31";
import { M01r } from "./ru/m01.js?v=31";
import { FLOW } from "./ru/flow.js?v=31";
import { M02r } from "./ru/m02.js?v=31";
import { M03r } from "./ru/m03.js?v=31";
import { M04r } from "./ru/m04.js?v=31";
import { M05r } from "./ru/m05.js?v=31";
import { M06r } from "./ru/m06.js?v=31";
import { M07r } from "./ru/m07.js?v=31";
import { M08r } from "./ru/m08.js?v=31";
import { M09r } from "./ru/m09.js?v=31";
import { M10r } from "./ru/m10.js?v=31";
import { M11r } from "./ru/m11.js?v=31";

const EN_MODS = [M01, M02, M03, M04, M05, M06, M07, M08, M09, M10, M11];
const RU_MODS = [M01r, M02r, M03r, M04r, M05r, M06r, M07r, M08r, M09r, M10r, M11r];

export const MODS = LANG === "ru" ? RU_MODS : EN_MODS;

// Russian lessons: the theory as a flow with live explainers
if (LANG === "ru") {
  [["m01", M01r], ["m06", M06r]].forEach(([k, m]) => {
    (FLOW[k] || []).forEach((flow, i) => { if (m.lessons[i]) m.lessons[i].theory.flow = flow; });
  });
}
