import { courseLesson, lessonQuiz, lessonPrediction } from "./lesson-kit.js?v=34";
import { ORDER_FRAME, ORDER_READ, ORDER_CLEAN } from "./orders.js?v=34";

const ORDER_REVENUE = ORDER_CLEAN + 'orders["revenue"] = orders["units"] * orders["price"]\n';
const ORDER_PLOT = `import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
`;

export function pandasLessons(ru) {
  const t = (r, e) => ru ? r : e;
  const q = lessonQuiz;
  const introDocs = [["pandas · User guide", "https://pandas.pydata.org/docs/user_guide/index.html"]];
  const demo = (mode) => ({ x: "orders", o: { mode } });
  const beat = (mode, prediction, feedback, cap) => [lessonPrediction(prediction, feedback), { ...demo(mode), wide: true, cap }];
  const retry = t("Проверьте на исходных строках, затем повторите попытку.", "Check the source rows and try again.");
  const csvQ = q(t("Покажет ли head(3) повтор заказа 205?", "Will head(3) show the repeated order 205?"),
    [t("Да, оба появления в первых трёх строках", "Yes, both occurrences are in the first three rows"), t("Нет, повтор находится в конце", "No, the repeat is near the end")], 1,
    t("Заказ 205 есть во второй и последней строках. Первые три строки показывают только одно появление.", "Order 205 appears in the second and last rows. The first three rows show one occurrence."));
  const filterQ = q(t("Сколько исходных строк пройдут порог units ≥ 3?", "How many raw rows pass units ≥ 3?"),
    ["2", "3", "4"], 1, t("Оба появления 205 имеют по пять единиц. Заказ 309 добавляет строку с тремя единицами.", "Both occurrences of 205 have five units. Order 309 adds one row with three units."));
  const cleanQ = q(t("Чем заменить пропуск units у заказа 511, если число единиц неизвестно?", "What should replace the missing unit count for order 511 when there is no evidence?"),
    [t("Считать его нулём", "Treat it as zero"), t("Считать его пятёркой", "Treat it as five"), t("Сохранить пропуск и явно исключить строку из расчёта", "Keep it missing and explicitly exclude the row from the calculation")], 2,
    t("Пропуск означает отсутствие измерения. В отчёте нужно указать, что итог посчитан по известным количествам.", "A missing entry means the measurement is absent. Report that the total covers known unit counts."));
  const groupQ = q(t("Какова выручка North после очистки?", "What is North’s revenue after cleaning?"), ["120", "180", "200"], 2,
    t("В North остаются заказы 101 и 309. Их выручка 2 × 40 + 3 × 40 = 200.", "North retains orders 101 and 309. Their revenue is 2 × 40 + 3 × 40 = 200."));
  const chartQ = q(t("Каков разрыв между средними выручками на заказ?", "What is the gap in average revenue per order?"),
    ["80", "40", "20"], 1, t("У North среднее 200 / 2 = 100, у South 120 / 2 = 60. Разница — 40.", "North averages 200 / 2 = 100 and South averages 120 / 2 = 60. The gap is 40."));

  return [
    courseLesson({
      title: t("Загрузка и первичная проверка CSV", "Loading and inspecting a CSV"),
      blurb: t("Почему первые строки дают лишь часть картины", "Why the first rows only tell part of the story"),
      flow: [
        t("Вам прислали выгрузку заказов. Первые строки выглядят аккуратно, но отчёт зависит от всех строк. Прежде чем считать выручку, выясните, что означает одна строка, кто сделал выгрузку и за какой период.",
          "You receive an order export. The first few rows look tidy, but your report depends on every row. Before calculating revenue, find out what one row represents, who exported the data, and what period it covers."),
        t("CSV — текст с заголовками и разделителями. Одна строка учебного файла `101,North,2,40` распадается на четыре поля. `read_csv` читает заголовки и пытается определить типы. Явно задайте `sep` для другого разделителя и `dtype` для идентификаторов с ведущими нулями.",
          "A CSV is text with headers and delimiters. The sample line `101,North,2,40` becomes four fields. `read_csv` reads headers and infers types. Set `sep` for a different delimiter and `dtype` for IDs with leading zeros."),
        ...beat("inspect", csvQ, retry, t("Переключите head и tail. Внизу видны дефекты, которых нет в верхних строках.", "Switch between head and tail. The bottom reveals defects missing from the first rows.")),
        t("Размер выгрузки — 6 × 4. В `units` один пропуск, а номеров заказов пять. Поэтому сначала оставим `order` обычным столбцом. У внешнего датасета проверьте описание полей, единицы и лицензию. Файл можно скачать и прочитать локально без зависимости от сетевого доступа в браузере.",
          "The export has six rows and four columns. There is one missing unit count and five distinct order IDs. Keep order as a regular column for now. Check field documentation, units, and licensing for an external dataset. Download the file and read it locally when browser network access is unavailable.")
      ],
      visual: demo("inspect"),
      code: { file: "inspect.py", source: ORDER_READ + 'print(orders.shape)\nprint(orders["units"].isna().sum())\nprint(orders["order"].nunique())', output: "(6, 4)\n1\n5",
        note: t("StringIO даёт read_csv поток текста, как открытый файл. Для локального файла вызовите pd.read_csv('orders.csv').", "StringIO gives read_csv a text stream like an open file. For a local file, call pd.read_csv('orders.csv').") },
      lab: ["missing.py", t("Напечатайте число пропусков в units. Ожидается 1.", "Print the number of missing unit counts. Expected output is 1."), ORDER_READ + "# TODO\n", "1",
        t("isna даёт по одному True на пропуск. Сложите маску.", "isna gives one True per missing value. Sum the mask.")],
      quiz: [q(t("В выгрузке артикул 0042. Как сохранить ведущие нули?", "How do you preserve the leading zeros in product code 0042?"),
        ["dtype={'sku': str}", "nrows=42", "index_col=0"], 0, t("Текстовый тип сохраняет символы идентификатора.", "A text dtype preserves the characters in the identifier."))],
      challenge: [t("Проверка ключа", "Check the key"), t("Определите, на сколько строк больше, чем уникальных номеров заказов.", "Find how many rows exceed the number of distinct order IDs."), "order",
        t("Напечатайте 1.", "Print 1."), t("Вычислите оба количества по таблице.", "Calculate both counts from the table."),
        [t("len(orders) считает строки.", "len(orders) counts rows."), t("nunique считает различные значения.", "nunique counts distinct values.")], "order_keys.py", ORDER_READ + "# TODO\n", "1"],
      points: [t("Перед анализом проверьте размер, поля, пропуски и ключи. Далее научимся выбирать нужные строки.", "Check shape, fields, missing values, and keys before analysis. Next, select the rows you need.")], libs: ["pandas"], docs: introDocs
    }),
    courseLesson({
      title: t("Выборка, фильтрация и сортировка", "Selection, filtering, and sorting"),
      blurb: t("Отбираем крупные заказы, сохраняя исходные данные", "Find large orders while preserving the source"),
      flow: [
        t("На складе хотят проверить партии из трёх и более единиц. Сначала решите, какие строки подходят. Затем покажите номера этих заказов от самого крупного к самому маленькому.",
          "The warehouse wants to review orders of three or more units. First decide which rows qualify. Then list the order IDs from largest to smallest."),
        t("`iloc` выбирает по порядку, начиная с нуля. `loc` работает с метками или булевой маской. В маске `units >= 3` каждая строка получает ответ True или False. В этой выгрузке пропуск прочитан как NaN и сравнение с порогом даёт False.",
          "`iloc` selects by position, counting from zero. `loc` uses labels or a Boolean mask. The mask `units >= 3` gives one True or False per row. In this export the missing count is read as NaN and its threshold comparison is False."),
        ...beat("filter", filterQ, retry, t("Поднимите порог до пяти. Сортировка оставляет оба появления 205, потому что дубли ещё не удалены.", "Raise the threshold to five. Sorting retains both occurrences of 205 because deduplication has yet to happen.")),
        t("Для двух условий создайте маски `(units >= 3) & (shop == 'North')`. Скобки отделяют сравнения, а `&` соединяет результаты по строкам. Для сортировки используйте `sort_values` после отбора.",
          "Combine conditions with `(units >= 3) & (shop == 'North')`. Parentheses isolate comparisons and `&` combines row-wise results. Use `sort_values` after filtering.")
      ],
      visual: demo("filter"),
      code: { file: "selection.py", source: ORDER_READ + 'large = orders.loc[orders["units"] >= 3, ["order", "units"]]\nlarge = large.sort_values("units", ascending=False)\nprint(large["order"].tolist())',
        output: "[205, 205, 309]", note: t("Список столбцов в loc оставляет таблицу. tolist нужен только для короткого вывода.", "The column list in loc keeps the result tabular. tolist is only for compact output.") },
      lab: ["north.py", t("Выведите список номеров заказов North с units ≥ 2 в исходном порядке. Ожидается [101, 309].", "Print the IDs of North orders with units ≥ 2 in source order. Expected output is [101, 309]."),
        ORDER_READ + "# TODO\n", "[101, 309]", t("Объедините две маски через & и выберите только order.", "Combine two masks with & and select order.")],
      quiz: [q(t("Какая выборка сохранит первые две строки по позиции?", "What selects the first two rows by position?"),
        ["orders.iloc[:2]", "orders.iloc[2]", "orders.loc[2]"], 0, t("У среза iloc правая граница исключается. Получаются позиции 0 и 1.", "The iloc slice excludes the stop, so it selects positions 0 and 1."))],
      challenge: [t("Самая большая партия North", "Largest North order"), t("Отберите строки North с известным количеством и найдите номер самой крупной партии.", "Select North rows with a known unit count and find the ID of the largest order."),
        "shop, units, order", t("Выведите номер заказа 309.", "Print order ID 309."), t("Используйте сортировку по units и выбор по позиции.", "Use sorting by units and positional selection."),
        [t("Маска notna отмечает известные значения.", "A notna mask identifies known values."), t("Убывающая сортировка поднимает максимум на позицию 0.", "Descending order puts the maximum at position 0.")],
        "largest.py", ORDER_READ + "# TODO\n", "309"],
      points: [t("Фильтрация меняет набор строк, сортировка — их порядок. Далее проверим качество самих записей.", "Filtering changes which rows remain. Sorting changes their order. Next, check record quality.")], libs: ["pandas"], docs: introDocs
    }),
    courseLesson({
      title: t("Пропуски, дубли и типы", "Missing values, duplicates, and dtypes"),
      blurb: t("Считаем только заказы с подтверждённым количеством", "Work with orders that have verified unit counts"),
      flow: [
        t("В журнале экспорта выяснилось, что заказ 205 выгрузили дважды после повторной попытки. Количество заказа 511 потерялось. Два дефекта требуют разных действий. Если посчитать всё как есть, выручка первой записи будет задвоена.",
          "The export log confirms that order 205 was written twice after a retry. The unit count for order 511 was lost. These defects need different decisions. Summing raw revenue would count the first order twice."),
        ...beat("clean", cleanQ, retry, t("Включайте этапы последовательно. Число строк меняется с 6 до 5, затем до 4.", "Apply the stages in order. The row count goes from six to five, then four.")),
        t("Удаляем точный повтор с `drop_duplicates()`. Если две записи с одним ID расходятся, нужно выяснить причину. Для суммы выручки оставляем только строки с известным `units`. Используйте `dropna(subset=['units'])`, чтобы отбор зависел от конкретного поля.",
          "Remove the exact repeat with `drop_duplicates()`. If two records with the same ID disagree, investigate. For the revenue total, keep rows with a known unit count. Use `dropna(subset=['units'])` so this choice depends on one specific field."),
        t("Поле units распозналось как float из-за пропуска. Когда для выбранных заказов известны все количества и подтверждена их целочисленность, приводим тип к int. В другом наборе перед приведением проверьте дробные, отрицательные и текстовые значения.",
          "The missing value led pandas to infer a float dtype for units. We can cast the retained values to int after confirming they are whole numbers. Check for fractional, negative, and text values before applying this conversion to another dataset.")
      ],
      visual: demo("clean"),
      code: { file: "clean.py", source: ORDER_CLEAN + 'print(len(orders))\nprint(orders["order"].tolist())', output: "4\n[101, 205, 309, 410]",
        note: t("copy создаёт самостоятельную таблицу для дальнейших изменений.", "copy gives us an independent table for subsequent edits.") },
      lab: ["duplicates.py", t("Удалите только точные дубли и напечатайте оставшееся число строк. Ожидается 5.", "Remove exact duplicates only and print the remaining row count. Expected output is 5."),
        ORDER_READ + "# TODO\n", "5", t("drop_duplicates возвращает новую таблицу.", "drop_duplicates returns a new table.")],
      quiz: [q(t("Почему здесь применяют dropna только к units?", "Why does dropna target only units here?"),
        [t("Для расчёта критично именно количество", "Unit count is the field this calculation requires"), t("dropna умеет работать с одним столбцом", "dropna can only operate on one column")], 0,
        t("Условие отчёта — наличие количества. Пустое необязательное поле само по себе не мешает вычислению.", "The reporting rule requires a known unit count. An empty optional field would not prevent the calculation."))],
      challenge: [t("Учёт исключений", "Audit exclusions"), t("Посчитайте, сколько уникальных заказов потеряется при исключении пропусков units.", "Count how many distinct orders are lost by excluding missing unit counts."), "order, units",
        t("Напечатайте 1.", "Print 1."), t("Используйте исходную выгрузку и исключите двойной счёт.", "Use the raw export and avoid double counting."),
        [t("Сравните уникальные order до и после удаления пропусков.", "Compare distinct order IDs before and after dropping missing counts."), t("Посчитайте разницу двух nunique.", "Subtract the two nunique results.")],
        "excluded.py", ORDER_READ + "# TODO\n", "1"],
      points: [t("Фиксируйте правила очистки и число исключённых строк. Далее сравним магазины на очищенных данных.", "Record cleaning rules and exclusion counts. Next, compare shops on the cleaned data.")], libs: ["pandas"], docs: introDocs
    }),
    courseLesson({
      title: t("Группировка и обогащение таблиц", "Grouping and enriching tables"),
      blurb: t("Превращаем заказы в отчёт по магазинам", "Turn orders into a report by shop"),
      flow: [
        t("В очищенном наборе у каждого магазина два заказа. Руководителю важна выручка, поэтому количество заказов само по себе вопрос не решает.",
          "Each shop has two orders in the cleaned data. The manager cares about revenue, so order count alone cannot answer the question."),
        t("Добавьте столбец `revenue = units * price`. Выручка заказа 101 — 2 × 40 = 80. `groupby('shop')` делит строки на группы и `sum` складывает выручку внутри каждой. При выборе `size` получится число строк, а не сумма единиц.",
          "Add a column `revenue = units * price`. Order 101 contributes 2 × 40 = 80. `groupby('shop')` divides the rows into groups and `sum` adds revenue within each. Choosing `size` yields row counts instead of unit totals."),
        ...beat("group", groupQ, retry, t("Сравните три агрегата. South продал больше единиц, а North получил большую выручку.", "Compare the three aggregates. South sold more units, while North earned more revenue.")),
        t("Чтобы добавить район магазина, присоедините справочник через `merge(..., on='shop', how='left', validate='many_to_one')`. Каждый заказ останется в таблице, а проверка остановит слияние, если справочник по ошибке содержит две строки на магазин.",
          "To add shop districts, join a lookup table with `merge(..., on='shop', how='left', validate='many_to_one')`. Each order stays in the result and validation stops the merge if the lookup has two entries for a shop.")
      ],
      visual: demo("group"),
      code: { file: "group.py", source: ORDER_REVENUE + 'totals = orders.groupby("shop")["revenue"].sum()\nprint(totals.to_dict())',
        output: "{'North': 200, 'South': 120}", note: t("Сначала определяем выручку каждой строки, потом складываем. Сумма цен дала бы другой смысл.", "Calculate revenue per row before summing. Summing unit prices would answer a different question.") },
      lab: ["group_units.py", t("Напечатайте сумму units для South. Ожидается 6.", "Print the sum of South’s units. Expected output is 6."),
        ORDER_CLEAN + "# TODO\n", "6", t("Сгруппируйте по shop, суммируйте units и найдите метку South.", "Group by shop, sum units, and select the South label.")],
      quiz: [q(t("Справочник дважды содержит South. Что выявит проблему перед слиянием?", "The lookup contains South twice. What catches the problem at merge time?"),
        ["validate='many_to_one'", "how='left'", "sort=True"], 0, t("many_to_one требует уникальных ключей справа.", "many_to_one requires unique keys on the right."))],
      challenge: [t("Выручка района", "District revenue"), t("Добавьте район каждому заказу и подсчитайте выручку района Riverside.", "Add a district to each order and calculate Riverside’s revenue."), "North → Riverside, South → Downtown",
        t("Выведите 200.", "Print 200."), t("Проверьте уникальность магазина в справочнике через validate.", "Use validate to check lookup key uniqueness."),
        [t("Свяжите таблицы по shop.", "Join on shop."), t("После слияния агрегируйте по district.", "Aggregate by district after the join.")],
        "district.py", ORDER_REVENUE + 'shops = pd.DataFrame({"shop": ["North", "South"], "district": ["Riverside", "Downtown"]})\n# TODO\n', "200"],
      points: [t("Перед группировкой выберите меру и уровень строки. В следующем уроке используем сводку для исследовательского анализа.", "Choose the measure and row granularity before grouping. Next, use the summary for exploratory analysis.")], libs: ["pandas"], docs: introDocs
    }),
    courseLesson({
      title: t("Разведочный анализ с Matplotlib", "Exploratory analysis with Matplotlib"),
      blurb: t("Один вопрос, две метрики и проверяемый вывод", "One question, two metrics, and a defensible conclusion"),
      flow: [
        t("Какой магазин показал себя лучше? Формулировка расплывчата. Сначала спросим, где выше наблюдаемая выручка, затем сравним выручку в расчёте на один заказ.",
          "Which shop performed better? That question is vague. Start by asking which shop had higher observed revenue. Then compare revenue per order."),
        t("После очистки сумма выручки North — 200, South — 120. Среднюю выручку получаем делением суммы на число заказов. North: 200 / 2 = 100. South: 120 / 2 = 60. В данных по два заказа на магазин. Для вывода о следующем месяце нужна большая и репрезентативная выборка.",
          "After cleaning, North’s total is 200 and South’s is 120. Divide by the order count to calculate mean revenue. North: 200 / 2 = 100. South: 120 / 2 = 60. Each shop has just two orders. A conclusion about next month needs a larger, representative sample."),
        ...beat("eda", chartQ, retry, t("Меняйте метрику. Подписи показывают фактические значения, полосы начинаются с нуля.", "Switch metrics. Labels show actual values and bars start at zero.")),
        t("Для сравнения категорий строим столбцы, подписываем оси и указываем единицы. В коде `ax.bar` рисует столбцы, `savefig` пишет PNG. В практике Tensoria покажет файл `revenue.png`, созданный вашим кодом.",
          "Use bars to compare categories, label the axes, and state the units. In code, `ax.bar` draws the bars and `savefig` writes a PNG. During practice, Tensoria displays the `revenue.png` file created by your code.")
      ],
      visual: demo("eda"),
      code: { file: "eda.py", source: ORDER_PLOT + ORDER_REVENUE + `totals = orders.groupby("shop")["revenue"].sum()
fig, ax = plt.subplots(layout="constrained")
ax.bar(totals.index, totals.values)
ax.set(xlabel="Shop", ylabel="Revenue (currency units)")
fig.savefig("revenue.png")
plt.close(fig)
print(totals.to_dict())`, output: "{'North': 200, 'South': 120}",
        note: t("Индекс сводки хранит категории, values — высоты столбцов. В отчёте укажите, что один заказ исключён из-за неизвестного количества.", "The summary index holds categories and values gives bar heights. Report that one order was excluded because its unit count was unknown.") },
      lab: ["eda_mean.py", t("Вычислите разницу средних выручек North и South. Напечатайте целое число 40.", "Calculate the difference in mean revenue between North and South. Print the integer 40."),
        ORDER_REVENUE + "# TODO\n", "40", t("Возьмите mean по каждой группе, затем вычтите South из North.", "Take the mean within each group, then subtract South from North.")],
      quiz: [q(t("Какой вывод следует из графика?", "Which conclusion follows from the chart?"),
        [t("В очищенной выборке North получил 200 единиц выручки", "North earned 200 currency units in the cleaned sample"), t("North всегда приносит больше денег", "North always earns more money")], 0,
        t("График описывает наблюдаемую выборку. О будущих заказах данных нет.", "The chart describes the observed sample. It has no evidence about future orders."))],
      challenge: [t("Анализ выгрузки", "Analyze the export"), t("Самостоятельно загрузите и очистите выгрузку. По группам посчитайте выручку, постройте столбцы и сформулируйте, какие записи исключены и что ограничивает вывод.", "Load and clean the export yourself. Calculate revenue by group, plot bars, and explain which records were excluded and what limits the conclusion."),
        "order, shop, units, price", t("Сохраните график в revenue.png и напечатайте словарь {'North': 200, 'South': 120}.", "Save the chart as revenue.png and print the dictionary {'North': 200, 'South': 120}."),
        t("Автопроверка сверяет сводку и наличие PNG. Проверьте подписи и нулевую точку шкалы на графике.", "The checker checks the summary and PNG. Review chart labels and the zero baseline yourself."),
        [t("Удалите подтверждённый повтор и исключите отсутствующее количество.", "Remove the confirmed duplicate and exclude the missing count."),
          t("Создайте столбец выручки и агрегируйте его. Передайте категории и суммы в ax.bar.", "Create and aggregate a revenue column. Pass categories and totals to ax.bar.")],
        "orders_report.py", ORDER_PLOT + ORDER_READ + "# TODO\n", "{'North': 200, 'South': 120}"],
      artifact: "revenue.png",
      points: [t("Начинайте EDA с вопроса и связывайте каждый вывод с метрикой, выборкой и очисткой. Дальше применим те же идеи проверки данных к изображениям.", "Anchor EDA in a question and tie each conclusion to a metric, sample, and cleaning rule. Next, apply data inspection to images.")], libs: ["pandas", "Matplotlib"], docs: [...introDocs, ["Matplotlib · Axes.bar", "https://matplotlib.org/stable/api/_as_gen/matplotlib.axes.Axes.bar.html"]]
    })
  ];
}
