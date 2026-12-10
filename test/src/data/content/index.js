// Сборка академии: 11 модулей из content/{en,ru}, выбор по языку
import { LANG } from "../../i18n/index.js?v=34";
import { M01 } from "./en/m01.js?v=32";
import { M02 } from "./en/m02.js?v=34";
import { M03 } from "./en/m03.js?v=34";
import { M04 } from "./en/m04.js?v=34";
import { M05 } from "./en/m05.js?v=34";
import { M06 } from "./en/m06.js?v=34";
import { M07 } from "./en/m07.js?v=34";
import { M08 } from "./en/m08.js?v=34";
import { M09 } from "./en/m09.js?v=34";
import { M10 } from "./en/m10.js?v=34";
import { M11 } from "./en/m11.js?v=34";
import { M01r } from "./ru/m01.js?v=32";
import { FLOW } from "./ru/flow.js?v=34";
import { M02r } from "./ru/m02.js?v=34";
import { M03r } from "./ru/m03.js?v=34";
import { M04r } from "./ru/m04.js?v=34";
import { M05r } from "./ru/m05.js?v=34";
import { M06r } from "./ru/m06.js?v=34";
import { M07r } from "./ru/m07.js?v=34";
import { M08r } from "./ru/m08.js?v=34";
import { M09r } from "./ru/m09.js?v=34";
import { M10r } from "./ru/m10.js?v=34";
import { M11r } from "./ru/m11.js?v=34";
import { lessonPrediction } from "./lesson-kit.js?v=34";

const EN_MODS = [M01, M02, M03, M04, M05, M06, M07, M08, M09, M10, M11];
const RU_MODS = [M01r, M02r, M03r, M04r, M05r, M06r, M07r, M08r, M09r, M10r, M11r];

export const MODS = LANG === "ru" ? RU_MODS : EN_MODS;

MODS[0].lessons[1].tool = "tensor";
MODS[5].lessons[2].tool = "net";
MODS[5].lessons[6].tool = "opt";
MODS[5].lessons[7].tool = "net";

// Preserve the existing lessons and give each one a checkpoint before practice.
for (const [module, key] of [[MODS[0], "m01"], [MODS[5], "m06"]]) {
  for (const [i, lesson] of module.lessons.entries()) {
    const { lead, paragraphs } = lesson.theory;
    const flow = LANG === "ru" ? [...FLOW[key][i]] : [lead, ...paragraphs];
    flow.splice(Math.min(2, flow.length), 0, lessonPrediction(lesson.quiz[0], LANG === "ru"
      ? "Вернитесь к примеру и проверьте ход вычисления." : "Return to the example and check the calculation."));
    lesson.theory.flow = flow;
  }
}
