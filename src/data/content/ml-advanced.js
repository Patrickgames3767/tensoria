import { courseLesson, lessonQuiz, lessonPrediction } from "./lesson-kit.js?v=34";

const ADV_DISTANCE = "from math import hypot\n\na = (0, 0)\nb = (1, 200)\nc = (3, 80)\n";
const ADV_CLUSTER = `import numpy as np
from sklearn.cluster import DBSCAN, KMeans

X = np.array([[0.0], [0.3], [0.5], [3.0], [3.3], [3.5], [8.0]])
`;
const ADV_TREE = `from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier

X = [[1], [2], [3], [4]]
y = [0, 0, 1, 1]
`;
const ADV_BOOST = `import numpy as np
from sklearn.tree import DecisionTreeRegressor

X = [[1], [2], [3], [4]]
y = np.array([2., 4., 8., 10.])
initial = y.mean()
residuals = y - initial
stage = DecisionTreeRegressor(max_depth=1).fit(X, residuals)
`;
const ADV_PREP = `import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

train = pd.DataFrame({"spend": [20, 40, 60], "visits": [2, 0, 3], "shop": ["N", "S", "N"]})
test = pd.DataFrame({"spend": [24], "visits": [2], "shop": ["W"]})

def features(frame):
    per_visit = frame["spend"] / frame["visits"].where(frame["visits"] > 0)
    return frame.assign(per_visit=per_visit)

prep = ColumnTransformer([
    ("numeric", make_pipeline(SimpleImputer(strategy="median"), StandardScaler()), ["per_visit"]),
    ("shop", OneHotEncoder(handle_unknown="ignore", sparse_output=False), ["shop"]),
])
`;
const ADV_SEARCH = `from sklearn.model_selection import GridSearchCV, StratifiedKFold
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

X_train = [[0], [1], [2], [3], [4], [5], [20], [21], [22], [23], [24], [25]]
y_train = [0] * 6 + [1] * 6
X_test, y_test = [[7], [19]], [0, 1]
pipe = Pipeline([("scale", StandardScaler()), ("model", KNeighborsClassifier())])
cv = StratifiedKFold(n_splits=3, shuffle=True, random_state=10)
`;

export function mlAdvanced(ru) {
  const t = (r, e) => ru ? r : e;
  const q = lessonQuiz;
  const doc = (name, path) => [[name, "https://scikit-learn.org/1.4/" + path]];
  const modes = (mode) => ({ x: "advanced", o: { mode } });
  const tryIt = (mode, test, cap) => [
    lessonPrediction(test, t("Измените настройку и проверьте таблицу вычислений.", "Change the control and check the calculation table.")),
    { ...modes(mode), wide: true, cap }
  ];
  const scaleQ = q(t("Какой объект ближе к A при масштабе второй оси ×0,01?", "Which point is closer to A at second-axis scale ×0.01?"),
    ["B", "C"], 0, t("Расстояния равны √5 ≈ 2,24 и √9,64 ≈ 3,10. Ближе B.", "The distances are √5 ≈ 2.24 and √9.64 ≈ 3.10. B is closer."));
  const clusterQ = q(t("Сколько соседей у точки 0 при ε = 0,5?", "How many neighbors does point 0 have at ε = 0.5?"),
    ["2", "3", "7"], 1, t("Точки 0, 0,3 и 0,5 укладываются в окно. Сама точка считается.", "Points 0, 0.3, and 0.5 are within range. The point itself counts."));
  const treeQ = q(t("Какой порог разделит метки 0, 0, 1, 1 для толщин 1…4 без смешения?", "Which threshold cleanly splits labels 0, 0, 1, 1 at thicknesses 1…4?"),
    ["1.5", "2.5", "3.5"], 1, t("Слева окажутся два нуля, справа — две единицы.", "Two zeros land on the left and two ones on the right."));
  const boostQ = q(t("При прогнозе 6 и цели 2 чему равен остаток y − ŷ?", "For prediction 6 and target 2, what is the residual y − ŷ?"),
    ["−4", "0", "4"], 0, t("Наблюдение меньше прогноза на четыре. Следующий шаг должен тянуть прогноз вниз.", "The observation is four below the prediction. The next update should pull it down."));
  const prepQ = q(t("Что получим для x = 10 после центрирования средним train [2, 4, 6]?", "What is x = 10 after centering on train [2, 4, 6]?"),
    ["4.5", "6", "10"], 1, t("Среднее train равно 4. Преобразование даёт 10 − 4 = 6.", "The train mean is 4. The transformation gives 10 − 4 = 6."));
  const foldQ = q(t("Что оценивается на заново обученном наборе в каждом проходе CV?", "What must be fit again on each cross-validation training split?"),
    [t("Только модель", "The model only"), t("Преобразования и модель", "Transformations and the model"), t("Только порог", "The threshold only")], 1,
    t("Масштаб и заполнение пропусков оцениваются по своей обучающей части каждого прохода.", "Scaling and imputation are estimated from each fold’s training portion."));
  return [
    courseLesson({
      title: t("Структура данных без меток", "Finding structure without labels"),
      blurb: t("Проверяем, как выбор шкалы меняет сходство", "Test how a scale choice changes similarity"),
      flow: [
        t("У магазина есть частота покупок и расходы, но покупатели не размечены по группам. Можно поискать похожие профили, если сначала договориться, что означает «похожий».",
          "A shop has purchase frequency and spending but no customer group labels. Look for similar profiles by first deciding what similar should mean."),
        t("Возьмём учебные точки A=(0, 0), B=(1, 200), C=(3, 80). Евклидово расстояние — длина диагонали из разниц координат: d = √(Δx² + Δy²). Без масштабирования 200 почти полностью определяет расстояние до B.",
          "Take sample points A=(0, 0), B=(1, 200), C=(3, 80). Euclidean distance is the diagonal length from coordinate differences: d = √(Δx² + Δy²). Before scaling, 200 nearly determines the distance to B."),
        ...tryIt("scale", scaleQ, t("Измените масштаб денежных значений. Точки остались теми же, а ближайший сосед сменился.", "Change the spending scale. The points are the same, but the nearest neighbor changes.")),
        t("Кластер — группа согласно выбранным измерениям и правилу близости. Для сегментации проверьте, устойчивы ли группы при другом масштабе и на новых данных. Подпись группы придумывает аналитик после просмотра её состава.",
          "A cluster is a group under a chosen representation and notion of proximity. For segmentation, check whether groups persist under rescaling and on new data. The analyst interprets each group after inspecting its members.")
      ],
      visual: modes("scale"),
      code: { file: "distance.py", source: ADV_DISTANCE + 'for scale in (1, 0.01):\n    distances = [hypot(x - a[0], (y - a[1]) * scale) for x, y in (b, c)]\n    print(["B", "C"][distances.index(min(distances))])', output: "C\nB",
        note: t("hypot считает длину из двух разностей координат. Масштаб применяется в одной и той же оси для всех точек.", "hypot computes length from coordinate differences. The same scale applies along the axis for every point.") },
      lab: ["scale.py", t("Напечатайте расстояние A–B после масштаба 0,01 с двумя знаками, 2.24.", "Print the A–B distance at scale 0.01 to two decimals, 2.24."), ADV_DISTANCE + "# TODO\n", "2.24",
        t("После масштабирования разницы координат равны 1 и 2.", "After scaling, coordinate differences are 1 and 2.")],
      quiz: [q(t("Гарантирует ли кластер наличие реального типа покупателей?", "Does a cluster guarantee a real customer type?"),
        [t("Да, любой устойчивый номер истинный", "Yes, every stable cluster ID is a true class"), t("Требуется независимая проверка смысла группы", "Its meaning needs independent validation")], 1,
        t("Алгоритм выделяет структуру согласно своему правилу. Проверка смысла опирается на внешние наблюдения.", "The algorithm identifies structure under its rule. Interpretation requires outside evidence."))],
      challenge: [t("Инверсия близости", "Reverse the nearest neighbor"), t("По тем же координатам вычислите ближайшего соседа при ×0,1 и при ×0,01.", "Find the nearest neighbor at ×0.1 and ×0.01 using the same coordinates."), "a, b, c",
        t("Напечатайте C B в одной строке.", "Print C B on one line."), t("Оба ответа выведите из вычисленных расстояний.", "Derive both answers from calculated distances."),
        [t("Сравните hypot для B и C.", "Compare hypot for B and C."), t("Повторите сравнение с другим множителем.", "Repeat at the other scale.")], "compare_scale.py", ADV_DISTANCE + "# TODO\n", "C B"],
      points: [t("Группы зависят от признаков и расстояния. Далее сравним группировку по центрам и плотности.", "Groups depend on features and distance. Next, compare center-based and density-based grouping.")], libs: ["Python"], docs: doc("Clustering", "modules/clustering.html")
    }),
    courseLesson({
      title: t("K-Means и DBSCAN", "K-Means and DBSCAN"),
      blurb: t("Сравниваем центры кластеров и плотные окрестности", "Compare cluster centers with dense neighborhoods"),
      flow: [
        t("На числовой оси две плотные группы и один одинокий покупатель. Если заставить алгоритм присвоить группу каждому, крайняя точка может сильно сдвинуть среднее группы.",
          "On a number line fall two dense groups and one isolated customer. If every point must be assigned, the isolated point can pull a group mean far away."),
        t("K-Means начинает с k центров. Каждый объект идёт к ближайшему центру. Затем новый центр — среднее объектов группы. Если там 0, 0,3 и 0,5, среднее равно 0,8 / 3 ≈ 0,267. Цель — уменьшать сумму квадратов расстояний до собственных центров. Метод удобен для компактных групп примерно одинакового масштаба.",
          "K-Means starts with k centers. Assign each point to the nearest center, then move each center to its assigned points’ mean. For 0, 0.3, and 0.5, the mean is 0.8 / 3 ≈ 0.267. The objective reduces squared distances to assigned centers. It suits compact groups of similar scale."),
        ...tryIt("neighbors", clusterQ, t("Увеличьте ε и сравните число соседей по строкам. Особая точка 8 остаётся изолированной при ε = 0,5.", "Increase ε and compare neighbor counts. The point at 8 remains isolated at ε = 0.5.")),
        t("DBSCAN расширяет группы по связанным плотным окрестностям. У ядра есть не меньше min_samples точек в радиусе ε. Граничные точки могут лежать рядом с ядром. Одиночные точки без связи получают метку −1. При резко разной плотности сложно найти одно ε для всех групп.",
          "DBSCAN expands groups through connected dense neighborhoods. A core has at least min_samples points within ε, and border points may sit next to a core. Unconnected points receive label −1. Widely different cluster densities make one ε difficult to choose.")
      ],
      visual: modes("neighbors"), tool: "ml",
      code: { file: "clusters.py", source: ADV_CLUSTER + 'km = KMeans(n_clusters=2, n_init=10, random_state=4).fit(X)\nlabels = DBSCAN(eps=0.51, min_samples=3).fit_predict(X)\nprint(len(km.cluster_centers_))\nprint(labels.tolist())',
        output: "2\n[0, 0, 0, 1, 1, 1, -1]", note: t("0 и 1 — условные идентификаторы. Сравнивайте состав групп, отдельно считайте шум.", "0 and 1 are arbitrary IDs. Compare group membership and count noise separately.") },
      lab: ["noise.py", t("При ε = 0,51 и min_samples = 3 посчитайте шумовые точки. Напечатайте 1.", "With ε = 0.51 and min_samples = 3, count noise points. Print 1."),
        ADV_CLUSTER + "# TODO\n", "1", t("После fit_predict посчитайте значения −1.", "Count values of −1 after fit_predict.")],
      quiz: [q(t("Что нужно задать заранее для K-Means?", "What does K-Means require in advance?"), ["k", "eps", "min_samples"], 0,
        t("k определяет число центров. eps и min_samples управляют плотностью в DBSCAN.", "k determines the number of centers. eps and min_samples control density in DBSCAN."))],
      challenge: [t("Чувствительность DBSCAN", "DBSCAN sensitivity"), t("Найдите число шумовых точек при ε = 0,1 и min_samples = 3.", "Find the noise count at ε = 0.1 and min_samples = 3."), "X",
        t("Напечатайте 7.", "Print 7."), t("Проверьте вывод, учитывая соседство самой точки.", "Check the output knowing that points are their own neighbors."),
        [t("Минимальный шаг между разными точками больше 0,1.", "The smallest gap between distinct points exceeds 0.1."), t("При одном соседе и min_samples = 3 ни одна точка не образует ядро.", "One neighbor is insufficient for a core with min_samples = 3.")],
        "dbscan_eps.py", ADV_CLUSTER + "# TODO\n", "7"],
      points: [t("K-Means ищет центры, DBSCAN — связанные плотные области. Далее вернёмся к размеченным данным и правилам дерева.", "K-Means finds centers and DBSCAN finds connected dense regions. Next, return to labeled data and tree rules.")], libs: ["scikit-learn", "NumPy"], docs: doc("DBSCAN", "modules/generated/sklearn.cluster.DBSCAN.html")
    }),
    courseLesson({
      title: t("Дерево решений и случайный лес", "Decision trees and random forests"),
      blurb: t("Выбираем разбиение и сравниваем прогнозы деревьев", "Choose a split and combine tree predictions"),
      flow: [
        t("Инженер хочет простое правило для отправки детали на повторную сушку. Можно проверить один порог по толщине и посмотреть, насколько хорошо он разделяет два исхода.",
          "An engineer wants a simple rule for sending a part back to drying. Try a thickness threshold and measure how well it separates the two outcomes."),
        t("У бинарного узла с долей единиц p мера смешения Gini равна 2p(1 − p). Два нуля и две единицы дают p = 1/2 и Gini = 0,5. После разбиения берём среднее Gini ветвей с весами по их размерам. Чистая ветвь имеет Gini = 0.",
          "For a binary node with positive share p, Gini impurity is 2p(1 − p). Two zeros and two ones give p = 1/2 and Gini = 0.5. After a split, average child impurities weighted by their sizes. A pure child has Gini = 0."),
        ...tryIt("tree", treeQ, t("Сравните оба крайних порога с 2,5. Порог с нулевой примесью побеждает на обучающих точках.", "Compare both outer thresholds with 2.5. The zero-impurity split wins on the training points.")),
        t("Глубокое дерево способно подобрать правила даже под отдельные ошибки в данных. Случайный лес обучает много деревьев на случайных выборках строк с возвращением и рассматривает случайные подмножества признаков в узлах. В scikit-learn прогноз получается из среднего вероятностей деревьев. Лес полезен для нелинейных таблиц, но отдельное дерево проще разобрать.",
          "A deep tree can fit rules to individual quirks in the data. A random forest trains trees on bootstrap samples and considers random feature subsets at splits. In scikit-learn the prediction comes from averaging tree probabilities. Forests help on nonlinear tabular data, while an individual tree is easier to inspect.")
      ],
      visual: modes("tree"), tool: "ml",
      code: { file: "tree_forest.py", source: ADV_TREE + 'tree = DecisionTreeClassifier(max_depth=1).fit(X, y)\nforest = RandomForestClassifier(n_estimators=31, max_depth=1, random_state=5).fit(X, y)\nprint(float(tree.tree_.threshold[0]))\nprint(forest.predict([[1], [4]]).tolist())',
        output: "2.5\n[0, 1]", note: t("max_depth=1 оставляет одно разбиение. threshold[0] — порог в корне.", "max_depth=1 allows one split. threshold[0] is the root threshold.") },
      lab: ["stump.py", t("Обучите дерево max_depth=1 и напечатайте предсказания для [[2], [3]] как список [0, 1].", "Fit a depth-1 tree and print predictions for [[2], [3]] as [0, 1]."),
        ADV_TREE + "# TODO\n", "[0, 1]", t("Порог 2,5 отделяет два объекта.", "The threshold 2.5 separates the two objects.")],
      quiz: [q(t("Для чего случайному лесу разные выборки и признаки?", "Why do forests vary samples and features?"),
        [t("Чтобы деревья делали менее сходные ошибки", "To make tree errors less correlated"), t("Чтобы каждое дерево было одинаковым", "To make every tree identical")], 0,
        t("Усреднение сглаживает ошибки лучше, если отдельные модели ошибаются по-разному.", "Averaging smooths noise better when individual models make different mistakes."))],
      challenge: [t("Вероятность из леса", "Forest probability"), t("Обучите заданный лес. Для x = 4 сравните predict_proba класса 1 со средним по всем деревьям.", "Fit the specified forest. At x = 4, compare class-1 predict_proba with the mean across its trees."),
        "n_estimators=31, max_depth=1, random_state=5", t("Напечатайте True при совпадении с допуском 1e-10.", "Print True if they agree within 1e-10."),
        t("Используйте все estimators_.", "Use every estimator in estimators_."),
        [t("predict_proba даёт по столбцу на класс.", "predict_proba returns one column per class."), t("Возьмите значение [0, 1] для каждого дерева и для леса.", "Take [0, 1] for each tree and the forest.")],
        "forest_mean.py", ADV_TREE + "# TODO\n", "True"],
      points: [t("Ансамбль леса усредняет независимо построенные деревья. В бустинге каждое следующее дерево зависит от прошлых ошибок.", "A forest averages separately built trees. In boosting, each later tree depends on previous errors.")], libs: ["scikit-learn"], docs: doc("Ensembles", "modules/ensemble.html")
    }),
    courseLesson({
      title: t("Градиентный бустинг", "Gradient boosting"),
      blurb: t("Поверх базового прогноза строим коррекцию", "Build a correction on top of a baseline"),
      flow: [
        t("Базовый прогноз равен 6 для каждой детали. В двух тонких деталях реальное время 2 и 4, в двух толстых 8 и 10. Посмотрим, какое правило могло бы сдвинуть прогноз вниз с одной стороны и вверх с другой.",
          "The baseline predicts six for each part. Thin parts take two and four minutes and thick parts take eight and ten. Look for a rule that moves predictions down on one side and up on the other."),
        ...tryIt("boost", boostQ, t("Проверьте η = 0, затем 0,5, затем 1. В этом примере дерево поправок выдаёт −3 и +3.", "Try η = 0, then 0.5, then 1. The correction tree outputs −3 and +3 here.")),
        t("При квадратичной потере берём остатки r = y − ŷ как учебные цели следующего дерева. При η = 0,5 для тонкой детали новый прогноз равен 6 + 0,5 × (−3) = 4,5. Параметр η регулирует вклад нового дерева. На следующем шаге остатки уже другие.",
          "For squared loss, use residuals r = y − ŷ as targets for the next tree. With η = 0.5, the new forecast for a thin part is 6 + 0.5 × (−3) = 4.5. η scales the contribution of the new tree. Recompute residuals at the next stage."),
        t("Для других дифференцируемых потерь дерево приближает отрицательный градиент по прогнозам. Бустинг строится последовательно. Чем больше шагов или глубже деревья, тем важнее отслеживать качество на отложенных данных.",
          "For other differentiable losses, the tree approximates the negative gradient with respect to predictions. Boosting builds stages sequentially. More steps or deeper trees make held-out monitoring especially important.")
      ],
      visual: modes("boost"),
      code: { file: "boost_step.py", source: ADV_BOOST + 'pred = initial + 0.5 * stage.predict(X)\nprint(pred.tolist())\nprint(float(np.mean((y - pred) ** 2)))',
        output: "[4.5, 4.5, 7.5, 7.5]\n3.25", note: t("Один неглубокий регрессор учим на остатках. GradientBoostingRegressor повторяет эту идею много раз.", "Fit one shallow regressor to residuals. GradientBoostingRegressor repeats this idea across stages.") },
      lab: ["boost_eta.py", t("При η = 1 вычислите MSE после одного дерева. Напечатайте 1.0.", "At η = 1 calculate MSE after one tree. Print 1.0."),
        ADV_BOOST + "# TODO\n", "1.0", t("К базовому прогнозу добавьте stage.predict(X).", "Add stage.predict(X) to the baseline.")],
      quiz: [q(t("На каких целях обучается второе дерево при квадратичной потере?", "What does the second tree fit under squared loss?"),
        [t("На исходных y", "Original targets y"), t("На остатках после первого дерева", "Residuals after the first tree")], 1,
        t("В каждом проходе корректируются текущие ошибки ансамбля.", "Each stage corrects the current ensemble’s residuals."))],
      challenge: [t("Сверка с бустингом", "Verify against gradient boosting"), t("Обучите GradientBoostingRegressor с одним деревом глубины 1 и learning_rate=0.5. Сравните с ручным шагом.",
        "Fit GradientBoostingRegressor with one depth-1 tree and learning_rate=0.5. Compare it with the manual update."),
        "X, y", t("Напечатайте True, если предсказания совпадают.", "Print True if the predictions agree."),
        t("Сохраните loss по умолчанию squared_error.", "Keep the default squared_error loss."),
        [t("Параметр n_estimators равен 1.", "Set n_estimators to 1."), t("np.allclose сравнивает значения с небольшим допуском.", "Use np.allclose to compare with a tolerance.")],
        "boost_check.py", ADV_BOOST + "from sklearn.ensemble import GradientBoostingRegressor\n# TODO\n", "True"],
      points: [t("Бустинг последовательно учит поправки. Далее посмотрим, как входные признаки меняют задачу до выбора алгоритма.", "Boosting learns sequential corrections. Next, explore how feature choices shape the task before selecting an algorithm.")],
      libs: ["scikit-learn", "NumPy"], docs: doc("Gradient tree boosting", "modules/ensemble.html#gradient-boosting")
    }),
    courseLesson({
      title: t("Признаки и подготовка данных", "Features and preprocessing"),
      blurb: t("Обрабатываем числа, категории и неизвестные значения", "Handle numbers, categories, and missing values"),
      flow: [
        t("У двух клиентов одинаковые расходы 40, но у одного два визита, у другого четыре. Цена за визит 20 и 10 даёт модели другой сигнал. Если визитов ноль, отношение неизвестно и нужно осознанное правило.",
          "Two customers both spend 40, but one visits twice and the other four times. Spending per visit, 20 and 10, gives the model a different signal. At zero visits the ratio is undefined and needs an explicit rule."),
        t("Для непрерывных признаков часто центрируют и масштабируют значения. При стандартизации z = (x − μ) / σ. Если μ = 4, σ = 2 и x = 10, результат равен 3. Для категорий one-hot создаёт отдельную колонку на каждое значение, не задавая искусственный порядок.",
          "Continuous features are often centered and scaled. Standardization gives z = (x − μ) / σ. With μ = 4, σ = 2, and x = 10, the result is 3. One-hot encoding gives each category its own column without assigning an artificial order."),
        ...tryIt("prep", prepQ, t("Сравните две настройки. Включение test меняет преобразование даже для обучающих строк.", "Compare the settings. Including test changes the transformation even for training rows.")),
        t("ColumnTransformer применяет разные преобразования к столбцам. Для числового отношения сначала восстанавливаем пропуск медианой train, затем масштабируем. Для магазина используем OneHotEncoder. При неизвестной категории handle_unknown='ignore' даёт нули в соответствующем блоке.",
          "ColumnTransformer applies different transformations to subsets of columns. For the ratio, impute with the train median and then scale. For shop, use OneHotEncoder. An unknown category with handle_unknown='ignore' gives zeros in that block.")
      ],
      visual: modes("prep"),
      code: { file: "preprocess.py", source: ADV_PREP + 'A = prep.fit_transform(features(train))\nB = prep.transform(features(test))\nprint(A.shape, B.shape)\nprint(B[0, 1:].tolist())',
        output: "(3, 3) (1, 3)\n[0.0, 0.0]", note: t("Одна числовая колонка и две категории N, S дают три признака. W не добавляет столбца.", "One numeric column and categories N and S give three features. W does not add a column.") },
      lab: ["ratio.py", t("Из features(train) посчитайте пропуски per_visit. Напечатайте 1.", "Count missing per_visit entries in features(train). Print 1."),
        ADV_PREP + "# TODO\n", "1", t("Для значения visits=0 знаменатель становится NaN.", "For visits=0 the denominator becomes NaN.")],
      quiz: [q(t("Зачем один раз выучить категории на train?", "Why learn category columns once on train?"),
        [t("Признаки при прогнозе должны иметь те же позиции", "Inference features must have the same positions"), t("Чтобы test улучшил словарь", "So test can improve the vocabulary")], 0,
        t("Переобучение кодировщика на test изменит схему колонок.", "Refitting on test can change the column schema."))],
      challenge: [t("Медиана обучающего набора", "Train median"), t("Обучите prep на features(train). Прочитайте statistics_ SimpleImputer в числовой ветви.", "Fit prep on features(train). Read statistics_ from its numeric SimpleImputer."),
        "prep, train", t("Напечатайте медиану 15.0.", "Print the median 15.0."),
        t("Не используйте test для оценки медианы.", "Keep test out of median estimation."),
        [t("Из prep.named_transformers_ выберите numeric.", "Select numeric from prep.named_transformers_."), t("В named_steps выберите simpleimputer и возьмите statistics_[0].", "Select simpleimputer from named_steps and read statistics_[0].")],
        "train_median.py", ADV_PREP + "# TODO\n", "15.0"],
      points: [t("Схема признаков обучается только на доступных данных. Далее встроим её в подбор гиперпараметров.", "Fit the feature schema on available training data. Next, include it in hyperparameter selection.")],
      libs: ["pandas", "scikit-learn"], docs: doc("ColumnTransformer", "modules/generated/sklearn.compose.ColumnTransformer.html")
    }),
    courseLesson({
      title: t("Кросс-валидация и GridSearchCV", "Cross-validation and GridSearchCV"),
      blurb: t("Подбираем модель и преобразования в одном эксперименте", "Tune models and transformations within one experiment"),
      flow: [
        t("У нас мало размеченных данных. Оценка по одной небольшой validation-части сильно зависит от случайного разбиения. Повторим обучение так, чтобы у каждой строки была роль независимой проверки ровно в одном проходе.",
          "We have limited labels. A single small validation split depends heavily on which rows it contains. Repeat training so every row serves as a held-out check once."),
        t("В 3-fold CV делим train на три части. Две обучают, одна оценивает. В первом учебном проходе цели train равны [6, 8, 10, 12], средний прогноз 9. У validation [2, 4] абсолютные ошибки 7 и 5, MAE = 6. Затем роли меняются.",
          "In 3-fold CV, divide train into three parts. Two fit and one evaluates. In the first sample fold, train targets are [6, 8, 10, 12], giving mean prediction 9. Validation [2, 4] has absolute errors 7 and 5, MAE = 6. Then rotate roles."),
        ...tryIt("folds", foldQ, t("Переключите три прохода. Один и тот же метод получает три разных оценки на разных строках.", "Switch among three folds. The same method gets three different scores on different rows.")),
        t("GridSearchCV сравнивает кандидатов на одних разбиениях. Передавайте Pipeline целиком. В каждом проходе масштабирование обучится внутри train-части, а validation получит только transform. При классификации StratifiedKFold помогает сохранить доли классов. Для последовательностей и групп выбирайте разбиения, которые отражают будущую эксплуатацию.",
          "GridSearchCV compares candidates on the same splits. Pass the whole Pipeline. Scaling is fitted inside each training fold and only transformed on validation. StratifiedKFold helps preserve class proportions for classification. For time series or groups, choose splits reflecting future use."),
        t("После выбора GridSearchCV по умолчанию обучит лучшую конфигурацию на всём входе fit. Отдельный test нужен для финальной оценки. Многократный поиск может переобучиться на CV, особенно на маленькой выборке.",
          "By default GridSearchCV refits the best configuration on the complete fit input. Keep a separate test for final evaluation. An extensive search can overfit CV, especially with few observations.")
      ],
      visual: modes("folds"),
      code: { file: "search.py", source: ADV_SEARCH + 'search = GridSearchCV(pipe, {"model__n_neighbors": [1, 3]}, cv=cv, scoring="accuracy")\nsearch.fit(X_train, y_train)\nprint(search.best_params_)\nprint(search.predict(X_test).tolist())',
        output: "{'model__n_neighbors': 1}\n[0, 1]", note: t("model__n_neighbors обращается к параметру шага model. Оба кандидата идеально делят учебные группы, поэтому при равенстве выбирается первый.", "model__n_neighbors addresses a parameter of the model step. Both candidates separate these toy groups, so the first wins the tie.") },
      lab: ["folds.py", t("Создайте разбиения cv для X_train, y_train и напечатайте длины частей validation. Ожидается [4, 4, 4].", "Generate cv splits for X_train, y_train and print their validation sizes. Expected output is [4, 4, 4]."),
        ADV_SEARCH + "# TODO\n", "[4, 4, 4]", t("cv.split возвращает пару массивов индексов для каждого прохода.", "cv.split yields a pair of index arrays per fold.")],
      quiz: [q(t("Можно ли смотреть test при выборе числа соседей?", "Should you use test to choose the number of neighbors?"),
        [t("Да, если моделей всего две", "Yes, when there are only two candidates"), t("Выбор делайте по validation / CV", "Choose using validation or CV")], 1,
        t("Test имитирует ещё невиданные данные. Пусть он остаётся независимым до итоговой оценки.", "Test represents unseen data. Keep it independent until final evaluation."))],
      challenge: [t("Настройка классификатора", "Tune a classifier"), t("На X_train и y_train сравните 3 и 5 соседей. С лучшей конфигурацией оцените accuracy на test.", "Compare 3 and 5 neighbors on X_train and y_train. Evaluate the selected configuration on test."),
        "pipe, cv, X_test, y_test", t("Напечатайте accuracy 1.0.", "Print accuracy 1.0."), t("Выберите конфигурацию через GridSearchCV и оцените test один раз.", "Select via GridSearchCV and evaluate test once."),
        [t("Передайте список [3, 5] для model__n_neighbors.", "Pass [3, 5] for model__n_neighbors."), t("После fit используйте search.score(X_test, y_test).", "After fit, use search.score(X_test, y_test).")],
        "tuned.py", ADV_SEARCH + "# TODO\n", "1.0"],
      points: [t("Оценивайте весь pipeline на независимых строках. Далее будем подбирать параметры модели, слои которой учатся представлять признаки сами.", "Evaluate the full pipeline on independent examples. Next, train layers that learn their own feature representations.")],
      libs: ["scikit-learn"], docs: doc("GridSearchCV", "modules/generated/sklearn.model_selection.GridSearchCV.html")
    })
  ];
}
