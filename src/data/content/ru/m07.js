import { torchLessons } from "../torch-lessons.js?v=34";
export const M07r = {
  title: "PyTorch и глубокое обучение", phase: 2, ready: true, prereq: [5],
  blurb: "От сетей на NumPy — к настоящему фреймворку",
  about: "Перенесите обратный проход с NumPy в PyTorch. Проследите градиенты в интерактиве и выполните лаборатории в локальном Python.",
  outcomes: ["Мыслить тензорами и устройствами", "Понимать autograd, потому что строили его сами", "Писать циклы обучения профессионально", "Строить датасеты и пайплайны с DataLoader", "Сохранять, загружать и оценивать модели"],
  prereqs: ["Модуль 6 закрыт: forward, backward, цикл обучения на NumPy"],
  tech: ["PyTorch", "torchvision"],
  project: { name: "Классификатор MNIST", desc: "Первая настоящая глубокая сеть: 784-128-10 на рукописных цифрах, 95%+ своим циклом обучения." },
  lessons: torchLessons(true)
};
