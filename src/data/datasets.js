// Dataset Library, Project Lab и достижения — данные приходят из i18n
import { T } from "../i18n/index.js?v=31";
import { S, moduleDone } from "../core/store.js?v=31";

export const DATASETS = T.datasets;
export const PROJECTS = T.projects;
export const DATA_CATS = T.dataCats;

const TESTS = [
  () => Object.keys(S.done).length >= 1,
  () => S.streak >= 3,
  () => moduleDone(0),
  () => moduleDone(3),
  () => moduleDone(5),
  () => moduleDone(7),
  () => moduleDone(9),
  () => { let all = true; for (let i = 0; i < 11; i++) if (!moduleDone(i)) all = false; return all; }
];
export const BADGES = T.badges.map((b, i) => ({ id: b.id, t: b.t, d: b.d, test: TESTS[i] }));
