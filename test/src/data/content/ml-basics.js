import { courseLesson, lessonQuiz, lessonPrediction } from "./lesson-kit.js?v=34";

const ML_LISTS = "# Synthetic drying times in minutes\nx = [1, 2, 3]\ny = [3, 5, 7]\n";
const ML_NUMPY = "import numpy as np\n\nx = np.array([1., 2.])\ny = np.array([3., 5.])\nb = 1.\n";
const ML_SK = `import numpy as np
from sklearn.linear_model import LinearRegression

X_train = np.array([[1], [2], [3]])
y_train = np.array([3, 5, 7])
model = LinearRegression().fit(X_train, y_train)
`;
const ML_SCORE = "scores = [0.10, 0.35, 0.55, 0.72, 0.94]\ny = [0, 1, 0, 1, 1]\n";
const ML_SIGMOID = `from math import exp

def sigmoid(z):
    return 1 / (1 + exp(-z))
`;
const ML_SPLIT = `from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error

# Synthetic rows ordered by collection time
X = [[1], [2], [3], [4], [5], [6], [7], [8]]
y = [3, 5, 7, 9, 12, 14, 15, 18]
X_train, y_train = X[:4], y[:4]
X_valid, y_valid = X[4:6], y[4:6]
X_test, y_test = X[6:], y[6:]
`;

export function mlBasics(ru) {
  const t = (r, e) => ru ? r : e;
  const q = lessonQuiz;
  const docs = [["scikit-learn · LinearRegression", "https://scikit-learn.org/1.4/modules/generated/sklearn.linear_model.LinearRegression.html"]];
  const pitfalls = ["scikit-learn · Data leakage", "https://scikit-learn.org/1.4/common_pitfalls.html#data-leakage"];
  const linear = (mode = "fit") => ({ x: "linear", o: { mode } });
  const threshold = { x: "threshold" };
  const show = (v, cap) => ({ ...v, wide: true, cap });
  const predict = (item) => lessonPrediction(item, t("Подставьте числа из примера и попробуйте снова.", "Substitute the numbers from the example and try again."));
  const base = q(t("Как ошибётся постоянный прогноз 5 при истинном ответе 7?", "What is the residual of a constant prediction of 5 when the target is 7?"),
    ["+2", "−2", "0"], 1, t("При соглашении e = ŷ − y получаем 5 − 7 = −2. Прогноз занижен.", "With e = ŷ − y, this is 5 − 7 = −2. The prediction is too low."));
  const feature = q(t("Какое поле доступно при прогнозе до начала сушки?", "Which field is available when predicting before drying begins?"),
    [t("Толщина детали", "Part thickness"), t("Фактическое время сушки", "Actual drying time"), t("Отметка об окончании сушки", "Drying completion time")], 0,
    t("Толщину измеряем до запуска. Два других значения появятся только после процесса.", "Thickness is measured before the run. The other fields appear only afterward."));
  const slope = q(t("Если w = 2 и b = 1, что прогнозируем для x = 4?", "If w = 2 and b = 1, what is the prediction for x = 4?"), ["8", "9", "10"], 1,
    t("Прогноз равен 2 × 4 + 1 = 9.", "The prediction is 2 × 4 + 1 = 9."));
  const lossQ = q(t("Как изменится вклад ошибки 2 в квадрат при удвоении ошибки?", "What happens to the squared contribution of an error of 2 when the error doubles?"),
    ["4 → 8", "4 → 16", "2 → 4"], 1, t("Квадрат ошибки 2 равен 4, квадрат ошибки 4 равен 16.", "The square of error 2 is 4, while the square of error 4 is 16."));
  const gdQ = q(t("При w = 0 производная равна −10. Каков новый w при η = 0,1?", "At w = 0 the derivative is −10. What is the next w for η = 0.1?"),
    ["−1", "0", "1"], 2, t("Вычитаем η × (−10), то есть прибавляем 1.", "Subtract η × (−10), which adds 1."));
  const shape = q(t("Какая форма подходит для трёх новых объектов с одним признаком?", "Which shape fits three new examples with one feature?"),
    ["(3,)", "(3, 1)", "(1, 3)"], 1, t("Строка — объект. Три строки с одним столбцом дают форму (3, 1).", "Each row is one example. Three rows and one column give shape (3, 1)."));
  const probability = q(t("Станет ли объект с p(1) = 0,55 положительным при пороге 0,7?", "Is a case with p(1) = 0.55 positive at a threshold of 0.7?"),
    ["1", "0"], 1, t("0,55 меньше 0,7, поэтому предсказанный класс равен 0.", "0.55 is below 0.7, so the predicted class is 0."));
  const metrics = q(t("Модель дала TP = 2 и FN = 1. Какова полнота?", "A model has TP = 2 and FN = 1. What is recall?"),
    ["2 / 3", "1 / 3", "2 / 5"], 0, t("Из трёх реальных положительных случаев распознаны два. Полнота = TP / (TP + FN).", "Two of three actual positives were found. Recall = TP / (TP + FN)."));
  return [
    courseLesson({
      title: t("Зачем машине учиться по примерам", "Why learn from examples?"),
      blurb: t("Сравниваем базовый прогноз и правило, меняющееся с входом", "Compare a baseline with a rule that responds to the input"),
      flow: [
        t("В мастерской нужно заранее оценить время сушки деталей. Среднее по старым деталям даёт 5 минут для любой толщины. Тонкие детали сохнут быстрее, толстые — медленнее. Проверим, насколько постоянный прогноз промахивается.",
          "A workshop needs drying time estimates before each run. Historical times average five minutes, regardless of thickness. Thin pieces dry faster and thick pieces take longer. Measure where the constant prediction goes wrong."),
        t("В учебном наборе три толщины 1, 2, 3 и время 3, 5, 7. Постоянный прогноз 5 даёт ошибки +2, 0, −2. Средняя ошибка со знаком равна нулю, потому что промахи взаимно сокращаются. Чтобы оценить размер ошибок, посмотрим на модули.",
          "The synthetic set has thicknesses 1, 2, 3 and times 3, 5, 7. A constant prediction of 5 gives residuals +2, 0, −2. Their signed mean is zero because misses cancel. Use absolute values to measure their sizes."),
        predict(base),
        show(linear(), t("Поставьте w = 0 и b = 5, чтобы воспроизвести базовый прогноз. Затем поставьте w = 2 и b = 1, чтобы прогноз менялся с толщиной.", "Set w = 0 and b = 5 to reproduce the baseline. Then set w = 2 and b = 1 to make the prediction respond to thickness.")),
        t("Модель — правило, превращающее вход в прогноз. Обучение — подбор правила или его чисел по примерам. Базовый прогноз нужен как точка отсчёта. Если на новых данных сложная модель проигрывает среднему, нужно разобраться, откуда взялась ошибка.",
          "A model is a rule that maps input to a prediction. Training selects a rule or its numbers using examples. A baseline gives you a reference point. If a complex model loses to the mean on new data, investigate the source of error.")
      ],
      visual: linear(),
      code: { file: "baseline.py", source: ML_LISTS + 'baseline = sum(y) / len(y)\nerrors = [baseline - actual for actual in y]\nprint(baseline)\nprint(errors)', output: "5.0\n[2.0, 0.0, -2.0]",
        note: t("Правило хранит одно число, среднее. Список ошибок сохраняет знак и позволяет заметить систематический промах.", "The rule stores one number, the mean. Signed residuals show whether errors systematically go in one direction.") },
      lab: ["abs_error.py", t("Напечатайте сумму модулей ошибок постоянного прогноза 5. Ожидается 4.", "Print the sum of absolute errors of the constant prediction 5. Expected output is 4."),
        ML_LISTS + "baseline = 5\n# TODO\n", "4", t("Возьмите abs для каждой разницы и сложите.", "Take abs of each difference and sum them.")],
      quiz: [q(t("Зачем проверять базовый прогноз на новых данных?", "Why evaluate the baseline on new data?"),
        [t("Чтобы было с чем сравнить модель в тех же условиях", "To compare the model under the same conditions"), t("Чтобы подобрать параметры по тесту", "To tune parameters on the test data")], 0,
        t("Оба прогноза сравниваем по одинаковым наблюдениям и метрике.", "Compare both predictors on the same observations and metric."))],
      challenge: [t("Две базовые модели", "Two baselines"), t("Сравните суммы абсолютных ошибок постоянных прогнозов 4 и 5. Выведите, на сколько ошибка прогноза 4 больше.", "Compare the sums of absolute errors of constant predictions 4 and 5. Print the excess error of prediction 4."),
        "y = [3, 5, 7]", t("Напечатайте 1.", "Print 1."), t("Посчитайте обе суммы по y.", "Compute both sums from y."),
        [t("Используйте одинаковую меру ошибки.", "Use the same error measure."), t("Суммы равны 5 и 4.", "The sums are 5 and 4.")], "baseline_compare.py", ML_LISTS + "# TODO\n", "1"],
      points: [t("Базовый прогноз помогает понять, чему учится модель. В следующем уроке определим, какие поля ей доступны.", "The baseline helps identify what a model learns. Next, decide which fields it can use.")], libs: ["Python"], docs
    }),
    courseLesson({
      title: t("Признаки, цели и параметры", "Features, targets, and parameters"),
      blurb: t("Определяем, что известно до прогноза и что учится на примерах", "Identify available inputs and learned quantities"),
      flow: [
        t("Заказчик хочет предсказать время сушки до запуска. Таблица содержит толщину, температуру, время окончания и фактическую длительность. Из каких полей получится честный прогноз?",
          "A customer wants a drying time prediction before the run. The table contains thickness, temperature, completion time, and actual duration. Which fields can honestly enter the prediction?"),
        predict(feature),
        t("**Признак** — измерение, доступное при прогнозе. Здесь это толщина и заданная температура. **Цель** — фактические минуты сушки, известные для прошлых наблюдений. В обучении с учителем у нас есть пары «вход, ответ». Для кластеризации позже понадобятся входы без готовых ответов.",
          "A **feature** is a measurement available at prediction time. Here the inputs are thickness and the planned temperature. The **target** is actual drying time, known for past runs. Supervised learning has input–answer pairs. Later, clustering will use inputs without supplied answers."),
        t("Когда правило принимает вид `ŷ = wx + b`, обучение сохраняет числа w и b. Это **параметры**. Скорость спуска или максимальная глубина дерева задаются перед подбором параметров. Это **гиперпараметры**, их сравнивают по validation.",
          "With the rule `ŷ = wx + b`, training stores w and b. These are **parameters**. Step size or maximum tree depth is configured before learning parameters. Those are **hyperparameters**, compared on validation data."),
        show(linear(), t("Меняйте w и b. Эти значения определяют прогноз после выбора модели.", "Change w and b. These are the values that determine the model’s predictions once chosen."))
      ],
      visual: linear(),
      code: { file: "xy.py", source: 'rows = [(1, 25, 3), (2, 25, 5), (3, 25, 7)]\nX = [[thickness, temperature] for thickness, temperature, minutes in rows]\ny = [minutes for thickness, temperature, minutes in rows]\nprint(X)\nprint(y)', output: "[[1, 25], [2, 25], [3, 25]]\n[3, 5, 7]",
        note: t("Каждой строке X соответствует одна цель в y на той же позиции. Постоянная температура этой выборки не показывает влияние её изменения.", "Each row of X has one corresponding answer in y at the same position. Since temperature is constant here, the sample cannot reveal its effect.") },
      lab: ["features.py", t("По rows соберите X только с толщиной и напечатайте [[1], [2], [3]].", "Build X using thickness only and print [[1], [2], [3]]."),
        "rows = [(1, 25, 3), (2, 25, 5), (3, 25, 7)]\n# TODO\n", "[[1], [2], [3]]", t("Оставьте вложенный список для каждой строки.", "Keep one nested list per row.")],
      quiz: [q(t("Что из перечисленного настраивают до градиентного спуска?", "Which quantity is configured before gradient descent?"),
        [t("Обученное смещение", "Fitted intercept"), t("Скорость обучения", "Learning rate")], 1, t("Скорость обучения задаёт размер шага. Смещение может изменяться на каждом шаге.", "Learning rate controls each step. The intercept may change at each step."))],
      challenge: [t("Две постановки", "Two problem formulations"), t("Создайте цель для классификации: 1, если сушка длится больше четырёх минут, иначе 0.", "Create a classification target: 1 if drying lasts more than four minutes, otherwise 0."),
        "y = [3, 5, 7]", t("Напечатайте [0, 1, 1].", "Print [0, 1, 1]."), t("Сохраните соответствие исходным строкам.", "Preserve the source row order."),
        [t("Сравните каждое наблюдение с 4.", "Compare each observation with 4."), t("int преобразует True и False в 1 и 0.", "int converts True and False to 1 and 0.")], "labels.py", ML_LISTS + "# TODO\n", "[0, 1, 1]"],
      points: [t("Доступность признака определяется моментом прогноза. У линейной модели будем учить наклон и смещение.", "Feature availability is determined at prediction time. Next, fit a slope and intercept.")], libs: ["Python"], docs: [...docs, pitfalls]
    }),
    courseLesson({
      title: t("Линейная регрессия руками", "Linear regression by hand"),
      blurb: t("Предсказываем время через наклон и смещение", "Predict time from a slope and intercept"),
      flow: [
        t("На учебных данных каждая дополнительная единица толщины увеличивает время сушки на две минуты. Можно выразить наблюдение коротким правилом и проверить его на всех трёх известных точках.",
          "In the sample, each extra unit of thickness adds two drying minutes. Express this pattern as a short rule and check it on all three observed points."),
        t("Запишем `ŷ = w × x + b`. x — толщина, ŷ — прогноз минут. w говорит, сколько минут добавляет единица толщины. b задаёт значение линии при x = 0. Из точек (1, 3) и (2, 5) получаем w = (5 − 3)/(2 − 1) = 2 и b = 3 − 2 × 1 = 1.",
          "Write `ŷ = w × x + b`. x is thickness and ŷ is predicted minutes. w gives the additional minutes per unit of thickness. b is the line’s value at x = 0. Points (1, 3) and (2, 5) give w = (5 − 3)/(2 − 1) = 2 and b = 3 − 2 × 1 = 1."),
        predict(slope),
        show(linear(), t("Подгоните линию вручную. Жёлтые отрезки показывают остатки. Измените b, чтобы увидеть одинаковый вертикальный сдвиг.", "Fit the line by hand. Yellow segments show residuals. Change b to see a uniform vertical shift.")),
        t("Если третья точка лежит вне прямой, двух точек уже мало, чтобы описать весь набор. Нужно заранее решить, как сравнивать ошибки разных линий. Кроме того, правило за пределами наблюдаемого диапазона — предположение.",
          "If the third point falls off the line, two points cannot describe the whole set perfectly. Decide how to compare errors across candidate lines. Applying the rule beyond the observed range also requires an assumption.")
      ],
      visual: linear(),
      code: { file: "line.py", source: ML_LISTS + 'w = (y[1] - y[0]) / (x[1] - x[0])\nb = y[0] - w * x[0]\nprint(w, b)\nprint([w * value + b for value in x])', output: "2.0 1.0\n[3.0, 5.0, 7.0]",
        note: t("Две разные координаты x задают прямую. Третья точка проверяет согласованность примера.", "Two distinct x coordinates define a line. The third point checks consistency in this example.") },
      lab: ["line_predict.py", t("Для w = 2, b = 1 напечатайте прогноз при x = 6. Ожидается 13.", "For w = 2 and b = 1, print the prediction at x = 6. Expected output is 13."),
        "w, b, x = 2, 1, 6\n# TODO\n", "13", t("Сначала произведение w на x, затем прибавьте b.", "Multiply w by x, then add b.")],
      quiz: [q(t("Что происходит при увеличении b на 1 при фиксированном w?", "What happens when b increases by 1 while w stays fixed?"),
        [t("Все прогнозы растут на 1", "All predictions increase by 1"), t("Наклон увеличивается на 1", "Slope increases by 1")], 0,
        t("К любому произведению w × x добавляется одна и та же поправка.", "The same amount is added to every w × x product."))],
      challenge: [t("Числа из двух точек", "Read a line from two points"), t("Найдите w и b по (1, 4) и (3, 10), затем предскажите y при x = 5.", "Derive w and b from (1, 4) and (3, 10), then predict y at x = 5."),
        "(1, 4), (3, 10)", t("Напечатайте целое число 16.", "Print the integer 16."), t("Вычислите наклон из двух точек.", "Calculate the slope from the two points."),
        [t("Наклон — изменение y, делённое на изменение x.", "Slope is the change in y divided by the change in x."), t("Найдите b через первую точку.", "Use the first point to recover b.")], "fit_two_points.py", "x1, y1 = 1, 4\nx2, y2 = 3, 10\n# TODO\n", "16"],
      points: [t("Наклон управляет реакцией на вход, смещение задаёт общий сдвиг. Далее измерим промах по всем данным.", "Slope sets the input response and intercept shifts the whole line. Next, measure error across the dataset.")], libs: ["Python"], docs
    }),
    courseLesson({
      title: t("Функции потерь: MAE и MSE", "Loss functions: MAE and MSE"),
      blurb: t("Смотрим, как единичный промах влияет на оценку линии", "See how a single large miss changes a line’s score"),
      flow: [
        t("Одна линия отклоняется на одну минуту почти всегда, другая точна на двух примерах и ошибается на четыре минуты на третьем. Чтобы выбрать линию для обучения, зададим цену промаха.",
          "One line is off by a minute on most examples. Another is correct twice and misses by four minutes on the third. Set a cost for misses before choosing a line to train."),
        t("MAE — среднее абсолютных ошибок. Для остатков [−1, 0, 4] это (1 + 0 + 4) / 3 = 5 / 3 минуты. MSE — среднее квадратов: (1 + 0 + 16) / 3 = 17 / 3 минуты². Большой промах получает больший относительный вес у MSE.",
          "MAE is mean absolute error. Residuals [−1, 0, 4] give (1 + 0 + 4) / 3 = 5 / 3 minutes. MSE is mean squared error: (1 + 0 + 16) / 3 = 17 / 3 minutes squared. A large miss gets greater relative weight in MSE."),
        predict(lossQ),
        show(linear("loss"), t("Выставьте точный наклон w = 2, затем добавьте выброс. Сравните, как меняются абсолютное и квадратичное средние.", "Set the exact slope w = 2, then add an outlier. Compare the changes in the absolute and squared means.")),
        t("Для обучения выбирают функцию потерь, которая подсказывает, как менять параметры. Метрика отчёта может быть другой. MAE удобна для объяснения среднего промаха в минутах. MSE гладкая по весам для линейной модели, поэтому далее посчитаем её наклон.",
          "A training loss guides parameter updates. Reporting can use a separate metric. MAE communicates average magnitude in minutes. MSE is smooth in the weights of a linear model, so next we calculate its slope.")
      ],
      visual: linear("loss"),
      code: { file: "loss.py", source: 'predicted, actual = [2, 5, 11], [3, 5, 7]\nerrors = [p - a for p, a in zip(predicted, actual)]\nmae = sum(abs(e) for e in errors) / len(errors)\nmse = sum(e ** 2 for e in errors) / len(errors)\nprint(f"{mae:.3f} {mse:.3f}")',
        output: "1.667 5.667", note: t("zip сопоставляет прогноз с целью на той же позиции. Усредняем по числу объектов.", "zip matches each prediction with its target in the same position. Average over examples.") },
      lab: ["mse.py", t("Посчитайте MSE для errors = [−2, 0, 2]. Выведите 2.667 с тремя знаками.", "Compute MSE for errors = [−2, 0, 2]. Print 2.667 to three decimals."),
        "errors = [-2, 0, 2]\n# TODO\n", "2.667", t("Квадраты ошибок равны 4, 0 и 4.", "The squared errors are 4, 0, and 4.")],
      quiz: [q(t("Какая величина остаётся в исходных единицах цели?", "Which metric stays in the target’s original units?"), ["MSE", "MAE"], 1,
        t("Модуль ошибки меняет знак, но сохраняет единицы измерения.", "Taking absolute value removes the sign while preserving units."))],
      challenge: [t("Сравнение двух линий", "Compare two candidate lines"), t("Найдите, на сколько MSE для ошибок [0, 0, 6] больше MSE ошибок [2, 2, 2].", "Find how much greater the MSE for errors [0, 0, 6] is than for [2, 2, 2]."),
        "A = [0, 0, 6], B = [2, 2, 2]", t("Напечатайте целое число 8.", "Print the integer 8."), t("Оцените оба набора одним и тем же правилом.", "Use the same rule for both sets."),
        [t("Модели имеют одинаковую MAE.", "Both models have the same MAE."), t("MSE равны 36 / 3 и 12 / 3.", "The MSE values are 36 / 3 and 12 / 3.")], "compare_losses.py", "a, b = [0, 0, 6], [2, 2, 2]\n# TODO\n", "8"],
      points: [t("Функция потерь переводит набор ошибок в одно измерение. Далее выясним, как уменьшить MSE изменением веса.", "A loss turns a set of errors into one measurement. Next, lower MSE by changing a weight.")], libs: ["Python"], docs
    }),
    courseLesson({
      title: t("Производная и градиентный спуск", "Derivatives and gradient descent"),
      blurb: t("От ручного шага к обновлению веса на NumPy", "From a hand-calculated step to a NumPy update"),
      flow: [
        t("На двух учебных точках (1, 3), (2, 5) зафиксируем b = 1. При w = 0 прогнозы [1, 1], ошибки [−2, −4], MSE = (4 + 16) / 2 = 10. Попробуем слегка увеличить w и посмотрим, куда изменится ошибка.",
          "For the sample points (1, 3), (2, 5), fix b = 1. At w = 0, predictions are [1, 1], residuals are [−2, −4], and MSE = (4 + 16) / 2 = 10. Increase w slightly and see which way the error moves."),
        t("При w = 0,1 MSE становится 9,025. На малом шаге наклон оценивается как изменение потерь, делённое на изменение веса: (9,025 − 10) / 0,1 = −9,75. Точная производная — предел такой оценки при стремлении шага к нулю.",
          "At w = 0.1, MSE falls to 9.025. A small-step slope estimate divides the loss change by the weight change: (9.025 − 10) / 0.1 = −9.75. The derivative is the limit of such estimates as the step approaches zero."),
        t("Остатки здесь равны w − 2 и 2(w − 2). Поэтому L(w) = 2,5(w − 2)², а наклон dL/dw = 5(w − 2). Для MSE в коде удобно сложить вклады `2 × ошибка × x` и усреднить: изменение веса сдвигает прогноз на x на единицу веса.",
          "The residuals are w − 2 and 2(w − 2). Thus L(w) = 2.5(w − 2)² and dL/dw = 5(w − 2). To differentiate MSE in code, average `2 × residual × x`: each unit change in weight changes the prediction by x."),
        predict(gdQ),
        show(linear("gd"), t("Один шаг с η = 0,1 снижает потерю с 10 до 2,5. Сбросьте и попробуйте η = 0,5. Как слишком большой шаг меняет потерю?", "One step with η = 0.1 lowers loss from 10 to 2.5. Reset and try η = 0.5. How does a large step change the loss?")),
        t("Правило обновления `w ← w − η × dL/dw` идёт против наклона. При нескольких параметрах градиент — набор наклонов по каждому параметру. Каждый частный наклон измеряют при фиксированных остальных параметрах.",
          "The update `w ← w − η × dL/dw` goes against the slope. With multiple parameters, the gradient collects the slope for each parameter while the other parameters are held fixed.")
      ],
      visual: linear("gd"), tool: "opt",
      code: { file: "descent.py", source: ML_NUMPY + 'w, eta = 0., 0.1\nfor _ in range(2):\n    error = w * x + b - y\n    slope = np.mean(2 * error * x)\n    w -= eta * slope\n    print(f"{w:.2f}")',
        output: "1.00\n1.50", note: t("error и x — массивы одинаковой формы. Их поэлементное произведение собирает вклад каждого наблюдения.", "error and x have the same shape. Their elementwise product captures each example’s contribution.") },
      lab: ["gradient.py", t("Вычислите наклон dL/dw при w = 1. Напечатайте −5.0.", "Calculate dL/dw at w = 1. Print -5.0."),
        ML_NUMPY + "w = 1.\n# TODO\n", "-5.0", t("Подставьте текущий w, вычислите ошибки и усредните 2 * error * x.", "Substitute the current w, calculate residuals, and average 2 * error * x.")],
      quiz: [q(t("Какая ошибка будет после одного шага из w = 0 при η = 0,5?", "What is the loss after one step from w = 0 at η = 0.5?"),
        ["0", "2.5", "22.5"], 2, t("Новый w равен 5. Подстановка даёт 2,5 × (5 − 2)² = 22,5, больше исходных десяти.", "The new w is 5. Its loss is 2.5 × (5 − 2)² = 22.5, greater than the initial 10."))],
      challenge: [t("Четыре шага", "Four gradient steps"), t("Выполните четыре шага с w = 0, η = 0,1 и фиксированным b = 1.", "Take four steps starting from w = 0 using η = 0.1 and fixed b = 1."),
        "x = [1, 2], y = [3, 5]", t("Напечатайте итоговый w с тремя знаками: 1.875.", "Print the final w to three decimals: 1.875."), t("Пересчитывайте градиент после каждого обновления.", "Recalculate the gradient after each update."),
        [t("На каждой итерации заново найдите остаток из текущего веса.", "Each iteration computes residuals using the current weight."), t("Первые два веса после обновления равны 1 и 1,5.", "The first two updated weights are 1 and 1.5.")],
        "train_numpy.py", ML_NUMPY + "w, eta = 0., 0.1\n# TODO\n", "1.875"],
      points: [t("Градиент сообщает направление локального роста, η задаёт шаг. Далее сравним ручной результат с библиотечной регрессией.", "The gradient measures local increase and η controls the step size. Next, compare the hand result with library regression.")], libs: ["NumPy"], docs
    }),
    courseLesson({
      title: t("Первая модель в scikit-learn", "First model with scikit-learn"),
      blurb: t("Связываем fit и predict с уже знакомой формулой", "Connect fit and predict to the familiar equation"),
      flow: [
        t("Мы уже вручную подогнали прямую. В настоящей таблице много строк и признаков. Возьмём библиотечную модель, чтобы получить коэффициенты тем же критерием минимального квадрата ошибки.",
          "We’ve fitted a line by hand. A real table has many rows and features. Use a library model to obtain coefficients under the same least-squares objective."),
        t("`fit(X_train, y_train)` находит коэффициенты `coef_` и смещение `intercept_`. Обычная `LinearRegression` решает задачу наименьших квадратов линейной алгеброй. Обновления из нашего цикла спуска — другой вычислительный путь к тому же минимуму для этого примера.",
          "`fit(X_train, y_train)` finds `coef_` and `intercept_`. Ordinary `LinearRegression` solves least squares with linear algebra. Our gradient loop is a different computational route to the same minimum in this example."),
        predict(shape),
        show(linear(), t("Найдите линию с MSE 0. Посмотрите, совпадают ли найденные w и b с выводом программы.", "Find the line with MSE 0. Compare its w and b with the program’s output.")),
        t("`predict` использует сохранённые числа. Для нового x = 4 он подставляет 2 × 4 + 1 = 9. Передавайте двумерную матрицу `[[4]]`. После обучения форма и смысл столбцов должны оставаться теми же.",
          "`predict` uses the stored coefficients. At x = 4 it substitutes 2 × 4 + 1 = 9. Pass the two-dimensional matrix `[[4]]`. Preserve the feature count, order, and meaning after training.")
      ],
      visual: linear(),
      code: { file: "sklearn_line.py", source: ML_SK + 'print(round(float(model.coef_[0]), 3), round(float(model.intercept_), 3))\nprint(round(float(model.predict([[4]])[0]), 3))',
        output: "2.0 1.0\n9.0", note: t("Округляем только отображение результата. Вычисленные коэффициенты хранятся как вещественные числа.", "Round only for display. Coefficients are stored as floating-point values.") },
      lab: ["predict_two.py", t("Предскажите время для x = 4 и 5 в одном predict. Напечатайте список целых [9, 11].", "Predict the times for x = 4 and 5 in one predict call. Print the integer list [9, 11]."),
        ML_SK + "# TODO\n", "[9, 11]", t("Передайте две строки по одному числу. Округлите массив перед преобразованием в целочисленный список.", "Pass two one-number rows. Round the array before converting to an integer list.")],
      quiz: [q(t("Что делает predict на новом объекте?", "What does predict do on a new example?"),
        [t("Применяет уже обученные коэффициенты", "Applies coefficients already learned"), t("Изменяет коэффициенты под новый объект", "Updates the coefficients for that object")], 0,
        t("Во время inference цель обычно неизвестна. Формула использует параметры fit.", "The target is usually unknown at inference time. The formula uses parameters learned by fit."))],
      challenge: [t("Сверка с ручным расчётом", "Check against a hand calculation"), t("Обучите модель на [(1, 4), (3, 10), (4, 13)] и предскажите y для x = 5.", "Fit a model to [(1, 4), (3, 10), (4, 13)] and predict y at x = 5."),
        "X_train, y_train", t("Напечатайте целое 16 после округления.", "Round the result and print 16."),
        t("Создайте LinearRegression и обучите только по указанным точкам.", "Create LinearRegression and fit it only to the listed observations."),
        [t("X_train содержит по одной толщине на строку.", "X_train contains one thickness per row."), t("В результате predict для [[5]] возьмите элемент 0.", "Take element 0 of predict for [[5]].")],
        "sklearn_new.py", 'from sklearn.linear_model import LinearRegression\n\nX_train = [[1], [3], [4]]\ny_train = [4, 10, 13]\n# TODO\n', "16"],
      points: [t("fit оценивает параметры, predict применяет их. Далее будем получать вероятность класса вместо числа минут.", "fit estimates parameters and predict applies them. Next, predict a class probability instead of a time.")], libs: ["scikit-learn", "NumPy"], docs
    }),
    courseLesson({
      title: t("Классификация, вероятности и порог", "Classification, probabilities, and thresholds"),
      blurb: t("Из оценки риска получаем решение о проверке", "Turn a risk score into a review decision"),
      flow: [
        t("Пусть цель — отправить деталь на дополнительную проверку, если она может не высохнуть в срок. Прогнозируем вероятность события, а затем выбираем, при какой вероятности действовать.",
          "Suppose the goal is to flag a part for extra inspection if it may miss its drying deadline. Predict a probability, then choose the probability at which to act."),
        t("Логистическая модель сначала считает число z = w × x + b. Сигмоида `p = 1 / (1 + exp(−z))` отображает его в диапазон 0…1. При z = 0 знаменатель равен 1 + 1, значит p = 0,5. Большие положительные z приближают p к 1.",
          "A logistic model first calculates z = w × x + b. The sigmoid `p = 1 / (1 + exp(−z))` maps it into 0…1. At z = 0 the denominator is 1 + 1, giving p = 0.5. Large positive z brings p close to 1."),
        predict(probability),
        show(threshold, t("Понизьте порог с 0,5 до 0,3. В какой строке пропуск исправился? Проверьте, остались ли ложные срабатывания.", "Lower the threshold from 0.5 to 0.3. Which missed case is recovered? Check whether false positives remain.")),
        t("Порог управляет решением даже при неизменных параметрах. Вероятности модели оценивают по наблюдениям. Чтобы проверить, означает ли прогноз около 0,7 примерно семь событий из десяти, нужна проверка калибровки на большой отложенной выборке.",
          "A decision threshold changes actions while model parameters stay fixed. Evaluate model probabilities against observed outcomes. To tell whether predictions near 0.7 correspond to about seven events out of ten, check calibration on a large held-out sample.")
      ],
      visual: threshold, tool: "ml",
      code: { file: "logistic.py", source: ML_SIGMOID + 'z = [-2, 0, 2]\np = [sigmoid(value) for value in z]\nprint([round(value, 3) for value in p])\nprint([int(value >= 0.7) for value in p])',
        output: "[0.119, 0.5, 0.881]\n[0, 0, 1]", note: t("Округляем вероятность для вывода. Порог применяем к полной точности.", "Round probabilities for display. Apply the decision threshold at full precision.") },
      lab: ["threshold.py", t("Через sigmoid найдите p при z = 0 и напечатайте 0.5.", "Apply sigmoid at z = 0 and print 0.5."),
        ML_SIGMOID + "# TODO\n", "0.5", t("Вызовите функцию с нулевым аргументом.", "Call the function with a zero argument.")],
      quiz: [q(t("Что происходит при повышении порога при тех же вероятностях?", "What happens when the threshold rises while probabilities stay fixed?"),
        [t("Число положительных решений не растёт", "The number of positive decisions cannot rise"), t("Сигмоида меняет форму", "The sigmoid changes shape")], 0,
        t("Требование p ≥ порог становится строже. Вероятности остались прежними.", "The condition p ≥ threshold gets stricter. The probabilities stay the same."))],
      challenge: [t("Пропущенные детали", "Missed cases"), t("Используйте scores и y. Посчитайте реальные случаи класса 1, пропущенные при пороге 0,7.", "Use scores and y. Count actual class-1 cases missed at threshold 0.7."),
        "scores, y", t("Напечатайте 1.", "Print 1."), t("Сопоставьте каждую вероятность со своей меткой.", "Pair each probability with its label."),
        [t("У ложного отрицательного истинная метка равна 1.", "A false negative has a true label of 1."),
          t("Прогноз отрицателен, если score < 0.7.", "A prediction is negative if score < 0.7.")],
        "false_negatives.py", ML_SCORE + "# TODO\n", "1"],
      points: [t("Классификация сочетает оценку вероятности с правилом решения. Далее проверим качество на отложенных данных.", "Classification combines an estimated probability with a decision rule. Next, evaluate performance on held-out data.")],
      libs: ["Python"], docs: [["scikit-learn · LogisticRegression", "https://scikit-learn.org/1.4/modules/generated/sklearn.linear_model.LogisticRegression.html"]]
    }),
    courseLesson({
      title: t("Train, validation, test и оценка", "Train, validation, test, and evaluation"),
      blurb: t("Проверяем качество, не подглядывая в итоговую выборку", "Measure quality while keeping the final holdout independent"),
      flow: [
        t("Модель прекрасно объясняет все старые заказы. Будет ли она работать завтра? Имитируем реальный запуск: сначала обучаемся на прошлых данных, потом проверяем прогноз на более поздних.",
          "A model explains every historical order. Will it work tomorrow? Simulate a launch: train on past observations and then assess predictions on later data."),
        t("Train используется для обучения параметров. Validation выбирает модель, признаки и порог. Test остаётся закрытым до финальной оценки. При временной зависимости разделяйте по времени. При повторах одного клиента может понадобиться разбиение по клиенту, чтобы его записи не попали в обе части.",
          "Train fits parameters. Validation selects models, features, and thresholds. Test stays untouched until final evaluation. Split by time when time matters. If customers repeat, consider splitting by customer so the same customer does not appear on both sides."),
        t("Утечка бывает и без использования самой цели. Например, если вы вычислили среднее всего датасета для заполнения пропусков, test повлиял на преобразование train. Сначала делите данные, потом обучайте преобразования на train и применяйте их без переобучения.",
          "Leakage can happen without using the target directly. When a missing-value fill is estimated on the whole dataset, test influences the train transformation. Split first, fit transformations on train, and apply them without refitting."),
        predict(metrics),
        show(threshold, t("Проверьте TP, FP и FN на отложенном учебном списке. Precision = TP/(TP+FP) показывает долю верных срабатываний. Recall = TP/(TP+FN) показывает долю найденных событий.", "Inspect TP, FP, and FN for a sample holdout. Precision = TP/(TP+FP) measures the share of alerts that are correct. Recall = TP/(TP+FN) measures the share of actual events found.")),
        t("Переобучение заметно, когда train стабильно выглядит лучше независимой проверки. Высокая accuracy иногда возникает из-за перевеса простого класса. Для времени сушки сравнивайте MAE в минутах, для решений — precision и recall с выбранным порогом и размером выборки.",
          "Overfitting shows up when training performance consistently exceeds independent evaluation. Accuracy can look high because one class dominates. Report MAE in minutes for drying time, or precision and recall with the chosen threshold and sample size for decisions.")
      ],
      visual: threshold, tool: "ml",
      code: { file: "holdout.py", source: ML_SPLIT + 'model = LinearRegression().fit(X_train, y_train)\nvalid_predictions = model.predict(X_valid)\nprint(round(mean_absolute_error(y_valid, valid_predictions), 2))\nfinal_predictions = model.predict(X_test)\nprint(round(mean_absolute_error(y_test, final_predictions), 2))',
        output: "1.0\n0.5", note: t("В учебном примере модель заранее выбрана. В рабочем эксперименте test открывают только после завершения отбора.", "This example selects the model in advance. In a real experiment, open test only after selection is finished.") },
      lab: ["recall.py", t("При пороге 0,5 вычислите полноту по учебному набору меток. Напечатайте 0.67 с двумя знаками.", "At threshold 0.5, calculate recall on the sample labels. Print 0.67 to two decimals."),
        ML_SCORE + "# TODO\n", "0.67", t("Из трёх положительных строк порог проходят две.", "Two of the three positive cases cross the threshold.")],
      quiz: [q(t("На какой части обучается заполнение пропусков в признаках?", "Which split should fit feature imputation?"),
        ["train", "validation", "test"], 0, t("Каждая статистика преобразования может переносить информацию. Её оценивают на train.", "Transformation statistics can carry information. Estimate them on train."))],
      challenge: [t("Сравнение с базовым прогнозом", "Compare with a constant baseline"), t("На train вычислите среднее как постоянный прогноз. Оцените его MAE на test и сравните с линейной моделью. Напечатайте разницу baseline MAE − linear MAE.", "Fit a constant baseline using the train mean. Compare its test MAE with linear regression. Print baseline MAE minus linear MAE."),
        "X_train, X_test, y_train, y_test", t("Напечатайте 10.0 с одним десятичным знаком.", "Print 10.0 to one decimal."),
        t("Оба прогноза проверяйте на одних и тех же тестовых строках.", "Evaluate both predictions on the same test rows."),
        [t("Средняя цель train равна 6.", "The train target mean is 6."), t("Базовые абсолютные ошибки равны 9 и 12. У линейной модели — 0 и 1.", "The baseline errors are 9 and 12. The linear model errors are 0 and 1.")],
        "test_baseline.py", ML_SPLIT + "# TODO\n", "10.0"],
      points: [t("Границы разбиения входят в постановку задачи, а не только в код. В следующем модуле сравним разные алгоритмы в едином процессе оценки.", "Data split boundaries are part of the task design. Next, compare different algorithms in a common evaluation workflow.")],
      libs: ["scikit-learn"], docs: [pitfalls, ["scikit-learn · train_test_split", "https://scikit-learn.org/1.4/modules/generated/sklearn.model_selection.train_test_split.html"]]
    })
  ];
}
