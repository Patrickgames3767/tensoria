import { courseLesson, lessonQuiz, lessonPrediction } from "./lesson-kit.js?v=34";

const CV_RGB = `import numpy as np

# Synthetic RGB image: 2 rows, 3 columns, 3 channels
rgb = np.array([
    [[255, 0, 0], [0, 255, 0], [0, 0, 255]],
    [[255, 255, 255], [128, 128, 128], [0, 0, 0]],
], dtype=np.uint8)
`;
const CV_BGR = "import cv2\n" + CV_RGB + "\nbgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)\n";
const CV_GRAY = `import cv2
import numpy as np

gray = np.array([[24, 128, 190], [30, 128, 250]], dtype=np.uint8)
`;
const CV_MASK = `import cv2
import numpy as np

# A 3×3 square with a bright isolated pixel in a 9×9 image
gray = np.zeros((9, 9), dtype=np.uint8)
gray[3:6, 3:6] = 220
gray[1, 1] = 220
`;

export function cvLessons(ru) {
  const t = (r, e) => ru ? r : e;
  const q = lessonQuiz;
  const prediction = (test) => lessonPrediction(test,
    t("Выберите нужный режим в демонстрации и проверьте значения.", "Select the relevant mode in the demonstration and inspect the values."));
  const docs = [["OpenCV · Operations with images", "https://docs.opencv.org/4.x/d5/d98/tutorial_mat_operations.html"]];
  const demo = (mode) => ({ x: "pixels", o: { mode } });
  const compare = (mode, cap) => ({ ...demo(mode), wide: true, cap });
  const rgbQ = q(t("В RGB-пикселе [0, 255, 0] какой канал активен?", "Which channel is active in RGB [0, 255, 0]?"), ["R", "G", "B"], 1,
    t("На позиции 1 находится G, яркость зелёного канала равна 255.", "Position 1 is G, with green intensity 255."));
  const bgrQ = q(t("Как красный [255, 0, 0] записан в BGR?", "How is red [255, 0, 0] stored in BGR?"), ["[255, 0, 0]", "[0, 255, 0]", "[0, 0, 255]"], 2,
    t("В BGR красный канал последний. Цвет остаётся красным при правильном прочтении порядка.", "Red is last in BGR. The color stays red when read in the proper order."));
  const toneQ = q(t("Что даёт порог 128 при условии gray > 128 для пикселя 128?", "What does gray > 128 return for a pixel with value 128?"), ["0", "128", "255"], 0,
    t("Строгое сравнение даёт False, поэтому бинарный выход равен нулю.", "The strict comparison is false, so the binary output is zero."));
  const geomQ = q(t("Сколько строк и столбцов в срезе rgb[0:2, 1:3]?", "How many rows and columns are in rgb[0:2, 1:3]?"),
    ["1 × 2", "2 × 2", "3 × 2"], 1, t("Срезы выбирают позиции 0, 1 по высоте и 1, 2 по ширине.", "The slices select rows 0 and 1 and columns 1 and 2."));
  const edgeQ = q(t("Что вернёт Собель по x в однородной области?", "What does the horizontal Sobel filter return in a uniform area?"), ["0", "1", "255"], 0,
    t("Сумма весов равна нулю. Одинаковые вклады слева и справа взаимно сокращаются.", "The weights sum to zero. Equal contributions on the left and right cancel."));

  return [
    courseLesson({
      title: t("Пиксели, RGB и форма изображения", "Pixels, RGB, and image shape"),
      blurb: t("Читаем картинку как массив и выделяем цветовой канал", "Read an image as an array and isolate a color channel"),
      flow: [
        t("На экране вы видите разноцветный знак. Что увидит программа, если попросить её показать самый яркий зелёный участок? Сначала ей нужна таблица измерений света.",
          "You see a colored sign on the screen. What would a program see if you asked for its brightest green area? First it needs a table of light measurements."),
        t("Цветной растр хранит значения красного, зелёного и синего на каждой позиции. В 8-битном канале доступны числа от 0 до 255. В RGB-массиве формы `(H, W, 3)` оси идут в порядке строки, столбцы, каналы. Пиксель `rgb[1, 2]` находится во второй строке, третьем столбце.",
          "A color raster stores red, green, and blue values at each position. An 8-bit channel holds values from 0 to 255. In an RGB array of shape `(H, W, 3)` the axes are rows, columns, and channels. Pixel `rgb[1, 2]` is in the second row and third column."),
        prediction(rgbQ),
        compare("rgb", t("Переключите канал и сравните одну и ту же позицию. В режиме канала белая ячейка означает интенсивность 255.", "Switch channels and inspect the same position. In channel view, a white cell means intensity 255.")),
        t("В учебном массиве `rgb[0, 1]` равен [0, 255, 0]. Зелёный канал целиком — срез `rgb[:, :, 1]`. У него форма (2, 3), поскольку выбор одного канала убирает третью ось.",
          "In the practice array `rgb[0, 1]` is [0, 255, 0]. The full green channel is the slice `rgb[:, :, 1]`. Its shape is (2, 3) because selecting a single channel removes the third axis.")
      ],
      visual: demo("rgb"),
      code: { file: "pixels.py", source: CV_RGB + "\nprint(rgb.shape)\nprint(rgb[0, 1].tolist())\nprint(rgb[:, :, 1].shape)",
        output: "(2, 3, 3)\n[0, 255, 0]\n(2, 3)",
        note: t("tolist переводит массив в компактный список для вывода. Сам пиксель остаётся массивом uint8.", "tolist turns the array into a short printed list. The pixel itself is a uint8 array.") },
      lab: ["blue.py", t("Напечатайте интенсивность B в пикселе [0, 2]. Ожидается 255.", "Print the B intensity of pixel [0, 2]. Expected output is 255."), CV_RGB + "# TODO\n", "255",
        t("Индекс B равен 2.", "B has channel index 2.")],
      quiz: [q(t("Сколько чисел в RGB-изображении 2 × 3?", "How many numbers are in a 2 × 3 RGB image?"), ["6", "18", "24"], 1,
        t("Шесть пикселей по три значения дают 18 чисел.", "Six pixels with three values each give 18 numbers."))],
      challenge: [t("Выбор по одному каналу", "Select by one channel"), t("Посчитайте пиксели с максимальной интенсивностью зелёного.", "Count pixels with maximum green intensity."), "rgb",
        t("Напечатайте 2.", "Print 2."), t("Проверьте зелёный канал у всех позиций.", "Check the green channel at every position."),
        [t("Возьмите срез по оси каналов.", "Slice along the channel axis."), t("Сложите маску значений, равных 255.", "Sum the mask for values equal to 255.")], "green.py", CV_RGB + "# TODO\n", "2"],
      points: [t("Срез по каналу превращает RGB-массив в двумерную таблицу. Дальше прочитаем расположение каналов OpenCV.", "A channel slice gives a two-dimensional array. Next, inspect the channel order used by OpenCV.")],
      libs: ["NumPy"], docs
    }),
    courseLesson({
      title: t("OpenCV и порядок каналов", "OpenCV and channel order"),
      blurb: t("Читаем, преобразуем и сохраняем растровые изображения", "Read, convert, and save raster images"),
      flow: [
        t("Вы открыли изображение в OpenCV и передали его в библиотеку, которая ждёт RGB. Красное и синее поменялись местами. Формат чисел тот же, поменялся смысл позиции.",
          "You open an image in OpenCV and pass it to a library expecting RGB. Red and blue swap. The numbers have the same format, but the channel positions have different meanings."),
        t("При `cv2.imread(path)` цветное изображение обычно приходит как BGR. Если файл не прочитан, результат `None`. Для передачи RGB-визуализатору вызовите `cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)`. Указывайте направление преобразования по порядку каналов входа.",
          "With default `cv2.imread(path)`, color channels arrive in BGR order. A failed read returns `None`. Use `cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)` before passing the array to an RGB viewer. Choose the conversion from the input channel order."),
        prediction(bgrQ),
        compare("bgr", t("Проверьте цветной пиксель в режимах RGB и BGR. Оттенок остаётся тем же, числа R и B меняются местами.", "Inspect a colored pixel in RGB and BGR modes. Its color stays the same while R and B trade places.")),
        t("Серый канал оценивает яркость. Для R = 255, G = B = 0 берём примерно 0,299 × 255 = 76. Разным каналам даны разные веса. `imwrite` сохраняет результат на диск, а в браузере — в файловую систему Pyodide.",
          "A grayscale channel estimates brightness. For R = 255 and G = B = 0, the weighted value is about 0.299 × 255 = 76. Channels get different weights. `imwrite` writes to disk locally, or to the Pyodide filesystem in the browser.")
      ],
      visual: demo("bgr"),
      code: { file: "channels.py", source: CV_BGR + 'gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)\nprint(bgr[0, 0].tolist())\nprint(int(gray[0, 0]))',
        output: "[0, 0, 255]\n76", note: t("У серого изображения две оси. В примере известен порядок RGB исходного массива.", "A grayscale image has two axes. The input array in this example has a known RGB order.") },
      lab: ["roundtrip.py", t("Преобразуйте bgr обратно в RGB. Напечатайте первый пиксель списком [255, 0, 0].", "Convert bgr back to RGB. Print the first pixel as [255, 0, 0]."),
        CV_BGR + "# TODO\n", "[255, 0, 0]", t("Используйте код COLOR_BGR2RGB.", "Use COLOR_BGR2RGB.")],
      quiz: [q(t("Что проверить перед обращением к shape после imread?", "What should you check before accessing shape after imread?"),
        ["img is not None", "len(path) == 3", "img.dtype == float"], 0, t("imread возвращает None при неудачном чтении.", "imread returns None when decoding fails."))],
      challenge: [t("Проверка сохранённого файла", "Check a saved file"), t("Сохраните bgr как sign.png. Загрузите файл через imread и проверьте, что все значения совпали.", "Save bgr as sign.png. Load it with imread and check that all values match."),
        "bgr", t("Напечатайте True.", "Print True."), t("Используйте PNG и сравните массивы.", "Use PNG and compare the arrays."),
        [t("imwrite возвращает признак успеха.", "imwrite returns a success flag."), t("np.array_equal сравнивает форму и значения.", "np.array_equal checks shape and values.")],
        "image_io.py", CV_BGR + "# TODO\n", "True"],
      artifact: "sign.png",
      points: [t("Порядок каналов — часть формата массива. Дальше увидим, как яркость и порог меняют содержимое пикселей.", "Channel order is part of the array format. Next, explore how brightness and thresholding change pixel values.")],
      libs: ["OpenCV", "NumPy"], docs
    }),
    courseLesson({
      title: t("Яркость, контраст и бинарная маска", "Brightness, contrast, and a binary mask"),
      blurb: t("Переводим яркость в решение по каждому пикселю", "Turn brightness into a decision at each pixel"),
      flow: [
        t("Камера снимает светлую наклейку на тёмном фоне. Хотим выделить её пиксели. Для начала проверим, можно ли разделить фон и наклейку по яркости.",
          "A camera shows a bright label on a dark background. We need to isolate its pixels. Start by checking whether brightness separates the label from the background."),
        t("Прибавление константы сдвигает яркость, умножение меняет разницу уровней. Вычисляйте во временном знаковом или вещественном типе, затем ограничивайте диапазон. Например, 250 + 30 = 280, после `clip` получаем 255. Сложение непосредственно в uint8 может обернуться в 24.",
          "Adding a constant shifts brightness and multiplying changes differences between levels. Use a temporary signed or floating-point type, then clip to range. For example, 250 + 30 = 280, which clips to 255. Adding directly in uint8 may wrap to 24."),
        prediction(toneQ),
        compare("tone", t("Поднимайте порог. Белая ячейка показывает решение оставить пиксель. Указано преобразование исходной яркости в 0 или 255.", "Raise the threshold. White cells mark pixels kept by the rule. The readout shows the original brightness and its 0 or 255 result.")),
        t("Порог задаёт правило `gray > T`. Если освещённость сильно меняется по кадру, один общий порог может не отделить объект. Поэтому сравнивайте маску с изображением и следите, что она выделила.",
          "The threshold sets the rule `gray > T`. Strong illumination changes across the frame may prevent one global threshold from isolating the object. Compare the mask with the image and inspect what it selected.")
      ],
      visual: demo("tone"),
      code: { file: "threshold.py", source: CV_GRAY + '_, mask = cv2.threshold(gray, 128, 255, cv2.THRESH_BINARY)\nprint(mask.tolist())\nprint(np.count_nonzero(mask))',
        output: "[[0, 0, 255], [0, 0, 255]]\n2", note: t("threshold возвращает использованный порог и изображение. Символ _ отмечает результат, который здесь пропускаем.", "threshold returns the threshold used and the image. The underscore marks the result we skip here.") },
      lab: ["brightness.py", t("Добавьте 40 к яркости, ограничьте диапазон и напечатайте значение для [0, 2]. Ожидается 230.", "Add 40 to brightness, clip the range, and print the value at [0, 2]. Expected output is 230."),
        CV_GRAY + "# TODO\n", "230", t("До сложения преобразуйте массив через astype(np.int16).", "Use astype(np.int16) before adding.")],
      quiz: [q(t("Какой результат яркости 250 + 40 после clip(0, 255)?", "What is the result of brightness 250 + 40 after clip(0, 255)?"), ["34", "255", "290"], 1,
        t("В промежуточном широком типе сумма 290. Верхняя граница ограничивает её до 255.", "The wider intermediate type holds 290. The upper bound clips it to 255."))],
      challenge: [t("Устойчивость порога", "Threshold sensitivity"), t("Сравните число ярких пикселей при порогах 100 и 200. Выведите, сколько пикселей пропало при повышении порога.", "Compare bright pixel counts at thresholds 100 and 200. Print how many pixels disappear when increasing the threshold."),
        "gray", t("Напечатайте 3.", "Print 3."), t("Используйте строгое сравнение.", "Use strict comparisons."),
        [t("Сделайте две маски из одного кадра.", "Build both masks from the same frame."), t("Из числа True первой маски вычтите число True второй.", "Subtract the true count at the higher threshold from the lower one.")],
        "count_mask.py", CV_GRAY + "# TODO\n", "3"],
      points: [t("Порог меняет значения пикселей. Следующий урок меняет их координаты.", "Thresholding changes pixel values. Next, change their coordinates.")],
      libs: ["OpenCV", "NumPy"], docs
    }),
    courseLesson({
      title: t("Срезы, поворот и изменение размера", "Cropping, rotation, and resizing"),
      blurb: t("Следим за координатами пикселей после преобразования", "Track pixel coordinates after a transform"),
      flow: [
        t("Нужно поместить наклейку в квадратный слот, но исходный кадр прямоугольный. Можно вырезать нужную область, повернуть её или пересчитать размер. Каждый способ по-разному изменяет сетку.",
          "A label must fit a square slot, but the source frame is rectangular. You can crop, rotate, or resize it. Each operation changes the grid differently."),
        t("Срез `rgb[y0:y1, x0:x1]` берёт прямоугольник. Поворот на 90° меняет местами длины осей и переставляет координаты. Масштабирование создаёт новую сетку: метод ближайшего соседа берёт значение исходной ячейки, билинейный использует несколько соседей.",
          "A slice `rgb[y0:y1, x0:x1]` crops a rectangle. A 90° rotation swaps axis lengths and permutes coordinates. Resizing creates a new grid: nearest neighbor picks a source pixel, and bilinear interpolation uses several neighbors."),
        prediction(geomQ),
        compare("geometry", t("Посмотрите на асимметричные красную и синюю части знака. Зеркало, поворот и срез оставляют их в разных местах.", "Follow the asymmetric red and blue parts of the sign. Mirroring, rotation, and cropping put them in different places.")),
        t("У NumPy форма идёт как (высота, ширина, каналы), а `cv2.resize` ожидает `dsize=(ширина, высота)`. У маски классов обычно выбирают ближайшего соседа, чтобы интерполяция не создала промежуточные номера классов.",
          "NumPy shape is ordered (height, width, channels), while `cv2.resize` expects `dsize=(width, height)`. Class masks usually use nearest-neighbor interpolation to preserve class IDs.")
      ],
      visual: demo("geometry"),
      code: { file: "geometry.py", source: CV_BGR + 'crop = bgr[:, 1:3]\nrotated = cv2.rotate(bgr, cv2.ROTATE_90_CLOCKWISE)\nresized = cv2.resize(crop, (4, 2), interpolation=cv2.INTER_NEAREST)\nprint(crop.shape, rotated.shape, resized.shape)',
        output: "(2, 2, 3) (3, 2, 3) (2, 4, 3)", note: t("Сравните размеры до и после поворота. Каналы сохраняются.", "Compare the dimensions before and after the rotation. The channel count stays fixed.") },
      lab: ["crop.py", t("Вырежьте две первые колонки bgr. Напечатайте форму (2, 2, 3).", "Crop the first two columns of bgr. Print the shape (2, 2, 3)."),
        CV_BGR + "# TODO\n", "(2, 2, 3)", t("Меняйте только срез по второй оси.", "Slice only the second axis.")],
      quiz: [q(t("Какой dsize даёт результат формы (6, 4, 3)?", "Which dsize produces shape (6, 4, 3)?"), ["(6, 4)", "(4, 6)", "(4, 6, 3)"], 1,
        t("OpenCV принимает ширину 4, затем высоту 6.", "OpenCV accepts width 4, then height 6."))],
      challenge: [t("Поворот и проверка адреса", "Rotate and verify an address"), t("Поверните bgr по часовой стрелке на 90°. Найдите в результате исходный верхний левый красный пиксель.", "Rotate bgr clockwise by 90°. Locate the original top-left red pixel in the result."),
        "bgr", t("Напечатайте пару координат (0, 1) в порядке строка, столбец.", "Print its coordinates (0, 1) as row, column."),
        t("Определите координаты по полученному изображению.", "Determine the coordinates from the transformed image."),
        [t("При повороте верхний левый угол переносится в верхний правый.", "Clockwise rotation moves the top-left corner to the top-right."), t("Найдите пару индексов через np.argwhere и сравнение трёх каналов.", "Find the coordinates with np.argwhere and a three-channel comparison.")],
        "rotated_pixel.py", CV_BGR + "# TODO\n", "(0, 1)"],
      points: [t("Геометрия требует следить за порядком осей. Далее поменяем каждый пиксель с учётом соседей.", "Track axis order when transforming geometry. Next, transform each pixel using its neighbors.")],
      libs: ["OpenCV", "NumPy"], docs
    }),
    courseLesson({
      title: t("Сглаживание, границы и контуры", "Smoothing, edges, and contours"),
      blurb: t("Подавляем шум и обводим связный объект", "Suppress noise and trace a connected object"),
      flow: [
        t("На тёмном кадре есть яркая наклейка и одна яркая точка от шума. Порог выделил и то и другое. Чтобы различить их, посмотрим на окрестность каждого пикселя.",
          "A dark image contains a bright label and one bright speck of noise. Thresholding selects both. To tell them apart, inspect each pixel’s neighborhood."),
        t("Среднее по окну 3 × 3 уменьшит одинокое значение 220 до 220 / 9 ≈ 24. В центре однородного квадрата все девять значений равны 220, и среднее сохраняет 220. Размытие также снижает контраст на границе.",
          "A 3 × 3 mean reduces an isolated value of 220 to 220 / 9 ≈ 24. At the center of the solid square, all nine values are 220 and the mean stays 220. Blurring also reduces edge contrast."),
        prediction(edgeQ),
        compare("edge", t("Сравните серый канал, среднее и Собель. В режиме Собеля цвет ячейки кодирует модуль отклика, а число сохраняет знак. На краю картинки повторяются крайние пиксели.", "Compare grayscale, the mean, and Sobel. In Sobel mode brightness shows the response magnitude and the readout keeps its sign. The border replicates the nearest pixels.")),
        t("Собель по x вычисляет взвешенную разницу правых и левых соседей. Знак говорит о направлении изменения, поэтому в OpenCV берём знаковый или вещественный выход. Контур — цепочка точек, описывающая границу области на бинарной маске. Можно получить чистую маску через сглаживание и порог, затем выделить её внешний контур.",
          "Horizontal Sobel calculates a weighted difference between right and left neighbors. Its sign encodes the direction of change, so use a signed or floating-point output in OpenCV. A contour is a chain of points tracing a region in a binary mask. Smooth and threshold the image, then retrieve the mask’s outer contour.")
      ],
      visual: demo("edge"),
      code: { file: "contours.py", source: CV_MASK + `smooth = cv2.blur(gray, (3, 3), borderType=cv2.BORDER_REPLICATE)
_, mask = cv2.threshold(smooth, 100, 255, cv2.THRESH_BINARY)
contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
print(int(smooth[1, 1]), int(smooth[4, 4]))
print(len(contours))`, output: "24 220\n1",
        note: t("RETR_EXTERNAL берёт только внешние контуры. Порог 100 оставляет связную часть квадрата и отбрасывает шум.", "RETR_EXTERNAL keeps outer contours only. Threshold 100 retains a connected part of the square and discards the speck.") },
      lab: ["sobel.py", t("Вычислите Sobel по x с CV_32F и напечатайте отклик в центре квадрата [4, 4]. Ожидается 0.0.", "Calculate horizontal Sobel with CV_32F and print its response at the square center [4, 4]. Expected output is 0.0."),
        CV_MASK + "# TODO\n", "0.0", t("Для производной по x задайте dx=1, dy=0, ksize=3.", "For the x derivative, set dx=1, dy=0, ksize=3.")],
      quiz: [q(t("Почему для Sobel полезен знаковый результат?", "Why preserve the sign in a Sobel response?"),
        [t("Знак определяет сторону перехода яркости", "The sign gives the direction of the brightness transition"), t("Знак показывает число объектов", "The sign counts objects")], 0,
        t("Тёмное → светлое и светлое → тёмное дают отклики разных знаков.", "Dark-to-light and light-to-dark transitions produce different signs."))],
      challenge: [t("Мини-студия контуров", "Contour mini-studio"), t("Уберите одиночную точку сглаживанием, выделите внешний контур квадрата и нарисуйте его зелёным на исходном кадре. Сохраните результат как contour.png.", "Smooth away the speck, find the square’s outer contour, and draw it in green over the source image. Save the result as contour.png."),
        "gray", t("Напечатайте число контуров 1 и сохраните PNG.", "Print the contour count 1 and save the PNG."),
        t("Преобразуйте исходный серый кадр в BGR перед отрисовкой.", "Convert the source grayscale frame to BGR before drawing."),
        [t("Возьмите среднее по 3 × 3 и порог 100.", "Apply a 3 × 3 mean and threshold at 100."),
          t("Используйте findContours, cvtColor и drawContours. Сохраните через imwrite.", "Use findContours, cvtColor, and drawContours. Save with imwrite.")],
        "contours_report.py", CV_MASK + "# TODO\n", "1"],
      artifact: "contour.png",
      points: [t("Граница отклика и контур области отвечают на разные вопросы. Готовая цепочка обработки превращает изображения в признаки, которые смогут использовать будущие модели.",
        "An edge response and a region contour answer different questions. Image processing can turn images into features that a later model can use.")],
      libs: ["OpenCV", "NumPy"], docs: [...docs, ["OpenCV · Contours", "https://docs.opencv.org/4.x/df/d0d/tutorial_find_contours.html"]]
    })
  ];
}
