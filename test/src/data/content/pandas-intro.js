import { isText } from "../checks.js?v=32";
import { ORDER_FRAME } from "./orders.js?v=34";

export function pandasIntro(ru) {
  const t = (r, e) => ru ? r : e;
  const say = (r, e) => t(r, e);
  const table = { x: "table" };
  const labelQuestion = {
    q: t("Какой адрес вернёт количество единиц в заказе 205?", "Which address retrieves the unit count for order 205?"),
    options: [
      [`orders.loc[205, "units"]`, t("Верно. 205 — метка строки, units — имя столбца. В ячейке 5.", "Correct. 205 is the row label, units is the column name, and the cell contains 5.")],
      [`orders.loc[1, "units"]`, t("1 — позиция строки. loc ищет метку 1, которой здесь нет.", "1 is the row position. loc looks for a label of 1, which is absent here.")],
      [`orders.loc[205, "price"]`, t("Этот адрес вернёт цену за единицу, 20.", "This address retrieves the unit price, 20.")]
    ]
  };
  return {
    title: t("Series, DataFrame и адрес ячейки", "Series, DataFrames, and cell addresses"),
    blurb: t("Ищем заказ по идентификатору и выбираем нужный столбец", "Look up an order by ID and select the column you need"),
    theory: {
      flow: [
        say("На складе спрашивают, сколько единиц в заказе №205. В учебной таблице три заказа с номерами 101, 205 и 309. Заказ №205 стоит во второй строке. Как найти его, если строки завтра переставят?",
          "The warehouse asks how many units are in order 205. The sample table has three orders with IDs 101, 205, and 309. Order 205 happens to be the second row. How can you find it after the rows are rearranged?"),
        say("В Pandas таблица называется **DataFrame**. Здесь каждая строка описывает заказ, а столбцы хранят магазин, количество единиц и цену. **Индекс** хранит метки строк. В этой таблице мы сами назначили метки из номеров заказов. У индекса могут быть и повторяющиеся метки, поэтому уникальность номера заказа проверяется отдельно.",
          "A table in pandas is a **DataFrame**. Here each row describes an order and the columns hold a shop, a unit count, and a price. The **index** holds row labels. We chose the order IDs as labels. An index can contain repeated labels, so order ID uniqueness needs its own check."),
        say("Один столбец `orders[\"units\"]` — это **Series**. В ней остались и значения, и метки: 101 → 2, 205 → 5, 309 → 3. С двойными скобками `orders[[\"units\"]]` мы передаём список имён и получаем таблицу с одним столбцом. Это удобно, когда следующая операция ожидает двумерный вход.",
          "A single column, `orders[\"units\"]`, is a **Series**. It keeps both values and labels: 101 → 2, 205 → 5, 309 → 3. With double brackets, `orders[[\"units\"]]` passes a list of column names and returns a one-column table. That helps when the next operation expects two-dimensional input."),
        { predict: labelQuestion },
        { ...table, wide: true, cap: t("Выберите метку и столбец. По выделенной ячейке можно проверить, что обращение через `loc` вернуло нужное измерение.",
          "Choose a label and a column. Use the highlighted cell to verify that `loc` retrieves the intended measurement.") },
        say("Индекс отвечает на вопрос «какая строка», имя столбца — «какое измерение». Размер `orders.shape` равен (3, 3): три заказа и три поля. Метки индекса помогают находить строки и в число столбцов не входят.",
          "The index identifies the row and the column name identifies the measurement. The value of `orders.shape` is (3, 3): three orders and three fields. The index labels identify rows and contribute no data columns.")
      ]
    },
    visual: table,
    code: {
      file: "orders.py",
      source: ORDER_FRAME + `\nunits = orders["units"]
print(orders.shape)
print(units.loc[205])
print(orders.loc[205, "price"])`,
      output: "(3, 3)\n5\n20",
      note: t("pd.Index задаёт метки в том же порядке, что и данные. После выбора столбца units осталась только одна ось, поэтому у units.loc один аргумент.",
        "pd.Index assigns the labels in data order. Selecting units leaves one axis, so units.loc takes one argument.")
    },
    lab: {
      runnable: true, file: "lookup.py",
      task: t("Из Series цен извлеките цену товара из заказа 309. Напечатайте одно число. Ожидается 40.",
        "Look up the unit price for order 309 from the price Series. Print one number. Expected output is 40."),
      starter: ORDER_FRAME + "\n# TODO: select the price Series and look up order 309\n",
      hint: t("Сначала выберите столбец price одинарными квадратными скобками. Примените loc к полученной Series.",
        "Select price with single square brackets, then use loc on the resulting Series."),
      check: isText("40")
    },
    quiz: [
      { q: t("Таблицу отсортировали по цене. Что вернёт orders.loc[205, \"units\"]?", "The table has been sorted by price. What does orders.loc[205, \"units\"] return?"),
        options: ["5", "2", "20"], a: 0,
        why: t("Сортировка перемещает строку вместе с меткой 205. Выбор столбца units по-прежнему даёт 5.",
          "Sorting moves the row along with label 205. Selecting its units column still gives 5.") },
      { q: t("Следующей функции нужна таблица из одного столбца. Что передать?", "The next function needs a one-column table. What should you pass?"),
        options: [`orders["units"]`, `orders.loc[205, "units"]`, `orders[["units"]]`], a: 2,
        why: t("Список имён столбцов задаёт табличную выборку. Одно имя даёт Series, а пара меток здесь даёт число.",
          "A list of column names requests a table. One name yields a Series, and the pair of labels here yields a number.") }
    ],
    challenge: {
      name: t("Стоимость заказа", "Order value"),
      task: t("Извлеките количество единиц и цену за единицу для заказа 205. Посчитайте выручку от этого заказа.",
        "Retrieve the unit count and unit price of order 205. Calculate the revenue from that order."),
      data: "order = 205",
      req: [t("Напечатайте одно целое число. Ожидаемый результат 100.", "Print one integer. Expected output is 100.")],
      limits: [t("Получите оба множителя из DataFrame по метке 205.", "Retrieve both factors from the DataFrame using label 205.")],
      hints: [
        t("Выберите в одной строке ячейки столбцов units и price.", "Select cells from the units and price columns of the same row."),
        t("Количество × цена за единицу даёт выручку за весь заказ.", "Unit count × unit price gives the revenue from the whole order.")
      ],
      diff: 1, runnable: true, file: "revenue.py",
      starter: ORDER_FRAME + "\norder = 205\n# TODO: calculate and print revenue\n",
      check: isText("100")
    },
    summary: {
      points: [
        t("DataFrame — таблица. Series — одна последовательность значений с индексом.", "A DataFrame is a table. A Series is a single sequence with an index."),
        t("loc обращается к меткам, которые перемещаются вместе со строками.", "loc selects by labels, which move with their rows."),
        t("В следующем уроке откроем CSV и проверим, можно ли использовать номера заказов как индекс.", "Next, open a CSV and check whether order IDs can serve as its index.")
      ],
      libs: ["pandas"], docs: [["pandas · DataFrame.loc", "https://pandas.pydata.org/pandas-docs/stable/reference/api/pandas.DataFrame.loc.html"]]
    }
  };
}
