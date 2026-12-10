// Навигационное состояние приложения и контекст текущего урока
export const state = { view: "program", mod: 0, lesson: 0, part: 0, quiz: 0, dcat: 0, labcat: "ds", lab: "", labReturn: "", project: -1 };
// session: гидратация редактора, чекер лаборатории и состояние теста/подсказок
export const session = {
  hydrate: null, check: null, starter: "",
  artifact: null, artifactURL: null,
  qa: {},        // quiz: qi -> выбран вариант (после верного ответа)
  qFirst: {},    // quiz: qi -> верна ли первая попытка
  qKey: "",      // ключ урока, чтобы тест сбрасывался при входе в новый
  hints: 0,     // сколько подсказок практики открыто
  hKey: ""
};
