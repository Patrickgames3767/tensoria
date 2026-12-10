import { courseLesson, lessonQuiz, lessonPrediction } from "./lesson-kit.js?v=34";

const CNN_CONV = `import torch
import torch.nn.functional as F

x = torch.arange(1., 10.).reshape(1, 1, 3, 3)
k = torch.tensor([[[[1., 0.], [0., -1.]]]])
`;
const CNN_POOL = 'import torch\nimport torch.nn.functional as F\n\nx = torch.tensor([[[[1., 5.], [2., 4.]]]])\n';
const CNN_DATA = `import torch
from torch import nn

def stripes(positions):
    images = torch.zeros(2 * len(positions), 1, 8, 8)
    labels = torch.tensor([0, 1] * len(positions))
    for i, p in enumerate(positions):
        images[2*i, 0, p, :] = 1
        images[2*i+1, 0, :, p] = 1
    return images, labels

train_x, train_y = stripes([1, 3, 5, 6])
test_x, test_y = stripes([2, 4])
torch.manual_seed(7)
model = nn.Sequential(
    nn.Conv2d(1, 4, 3, padding=1), nn.ReLU(),
    nn.AdaptiveMaxPool2d(1), nn.Flatten(), nn.Linear(4, 2),
)
`;
const CNN_LOOP = `opt = torch.optim.Adam(model.parameters(), lr=0.02)
for _ in range(60):
    opt.zero_grad()
    loss = nn.functional.cross_entropy(model(train_x), train_y)
    loss.backward()
    opt.step()
model.eval()
with torch.inference_mode():
    predicted = model(test_x).argmax(dim=1)
`;
const CNN_AUG = 'import torch\n\nimage = torch.tensor([[0, 1, 0, 0], [0, 1, 0, 0]])\nbox = [1, 0, 2, 2]\n';
const CNN_BOXES = `import torch
from torchvision.ops import box_iou, nms

a = torch.tensor([[0., 0., 3., 2.]])
b = torch.tensor([[1., 0., 4., 2.]])
`;
const CNN_TRANSFER = `from torch import nn
from torchvision.models import resnet18, ResNet18_Weights

weights = ResNet18_Weights.DEFAULT
model = resnet18(weights=weights)
model.requires_grad_(False)
width = model.fc.in_features
model.fc = nn.Linear(width, 3)
`;

export function visionLessons(ru) {
  const t = (r, e) => ru ? r : e;
  const q = lessonQuiz;
  const doc = (name, url) => [[name, url]];
  const convDocs = doc("PyTorch · Conv2d", "https://docs.pytorch.org/docs/stable/generated/torch.nn.Conv2d.html");
  const build = (mode, prediction, config) => {
    const visual = { x: "vision", o: { mode } };
    const [opening, principle, link] = config.flow;
    return courseLesson({ ...config, local: "https://pytorch.org/get-started/locally/", visual, flow: [
      opening, principle,
      lessonPrediction(prediction, t("Проверьте значения в эксперименте.", "Check the values in the experiment.")),
      { ...visual, wide: true, cap: config.caption },
      link
    ] });
  };
  const run = t("Проверьте результат реального запуска на CPU.", "Use the output from an actual CPU run.");
  return [
    build("sharing", q(t("Что меняет число параметров Conv2d при удвоении ширины и высоты входа?", "What happens to Conv2d’s parameter count when input height and width double?"),
      [t("Не меняется", "Stays the same"), t("Увеличивается в четыре раза", "Quadruples")], 0, t("Те же веса используются в каждом окне.", "The same weights are used at every window.")), {
      title: t("Почему изображению нужны локальные признаки", "Why images need local features"), blurb: t("Сравниваем параметры Linear и Conv2d", "Compare parameters in Linear and Conv2d"),
      flow: [t("На кадре нужно найти край детали. Один и тот же край может появиться в любом месте. Если каждый пиксель получает независимый вес, узнавать похожий край в другой части кадра приходится заново.",
        "A model needs to identify a part’s edge. The same edge can appear anywhere. With independent weights for every pixel, a similar edge at a different location requires separate weights."),
      t("Сверточное ядро имеет небольшой размер, например 3×3, и скользит по всему изображению. Один фильтр с одним входным каналом использует девять весов и одно смещение. Шестнадцать фильтров дают 160 параметров. Linear с 784 входами и 16 выходами содержит 784 × 16 + 16 = 12 560.",
        "A convolutional kernel, such as a 3×3 window, scans the image. One filter with one input channel uses nine weights and one bias. Sixteen filters use 160 parameters. A Linear layer with 784 inputs and 16 outputs has 784 × 16 + 16 = 12,560."),
      t("Сравниваем количество параметров при разных типах выхода: Conv2d сохраняет карту позиций. Сдвиг признака обычно сдвигает отклик, а края, padding и stride вносят исключения.",
        "These parameter counts correspond to different outputs: Conv2d preserves a map of locations. Moving a feature generally shifts the response, with exceptions from borders, padding, and stride.")],
      caption: t("Увеличьте кадр. Conv2d применяет те же 160 параметров к большему числу окон.", "Increase the image size. Conv2d applies the same 160 parameters to more windows."),
      code: { file: "shared_weights.py", source: 'from torch import nn\n\ndense = nn.Linear(28 * 28, 16)\nconv = nn.Conv2d(1, 16, 3)\nprint(sum(p.numel() for p in dense.parameters()))\nprint(sum(p.numel() for p in conv.parameters()))',
        output: "12560\n160", note: t("Conv2d хранит параметры как [выход, вход, высота ядра, ширина ядра].", "Conv2d stores weights as [output, input, kernel height, kernel width].") },
      lab: ["conv_params.py", t("Создайте четыре ядра 3×3 для одного канала. Выведите 40 параметров.", "Create four 3×3 kernels for one channel. Print its 40 parameters."),
        "from torch import nn\n# TODO\n", "40", t("Смещение добавляет по одному параметру на фильтр.", "Bias adds one parameter per filter.")],
      quiz: [q(t("Зачем использовать общие веса в разных положениях?", "Why share weights across positions?"),
        [t("Один признак можно искать везде", "One feature can be detected anywhere"), t("Пиксели становятся независимыми", "Pixels become independent")], 0,
        t("Один шаблон применяется к каждой локальной области.", "One template is applied to every local region."))],
      challenge: [t("Три входных канала", "Three input channels"), t("Посчитайте параметры Conv2d с тремя входами, четырьмя выходами и ядром 3×3.", "Count parameters of Conv2d with three input channels, four outputs, and a 3×3 kernel."),
        "3 → 4, kernel=3", t("Напечатайте 112.", "Print 112."), run,
        [t("У каждого выходного фильтра 3 × 3 × 3 весов.", "Each output filter has 3 × 3 × 3 weights."), t("Прибавьте четыре смещения.", "Add four biases.")], "rgb_conv.py", "from torch import nn\n# TODO\n", "112"],
      points: [t("Локальность и общие веса удерживают число параметров. Дальше посчитаем ячейку карты.", "Locality and sharing control parameter count. Next, calculate a map cell.")], libs: ["PyTorch"], docs: convDocs
    }),
    build("convolution", q(t("Что даст верхнее левое окно с ядром [[1,0],[0,−1]]?", "What does the top-left window give with kernel [[1,0],[0,−1]]?"), ["−4", "0", "4"], 0,
      t("В окне числа 1 и 5 стоят под ненулевыми весами. 1 − 5 = −4.", "The nonzero weights select 1 and 5, giving 1 − 5 = −4.")), {
      title: t("Свёртка, шаг и отступ", "Convolution, stride, and padding"), blurb: t("Читаем карту выходов как локальные скалярные произведения", "Read a map as local dot products"),
      flow: [t("Как быстро найти перепад яркости по диагонали? Окно берёт два диагональных пикселя и вычитает второй из первого. Перемещая окно, получаем карту откликов.",
        "How can we locate diagonal brightness changes? A window subtracts one diagonal pixel from the other. Slide the window to produce a response map."),
      t("В PyTorch Conv2d прикладывает ядро без переворота. Для входа ширины W, ядра K, отступа P и шага S при dilation=1 размер выхода равен floor((W+2P−K)/S)+1. Для 3, 2, 0, 1 получаем 2. Для 3, 2, 1, 1 получаем 4.",
        "PyTorch Conv2d applies the kernel without flipping it. With input width W, kernel K, padding P, and stride S at dilation=1, output size is floor((W+2P−K)/S)+1. Sizes 3, 2, 0, 1 give 2. Sizes 3, 2, 1, 1 give 4."),
      t("Синие клетки содержат отрицательные ответы, жёлтые — положительные. Значение у края зависит от способа дополнения. При stride > 1 отдельные положения пропускаются.",
        "Blue cells have negative responses and yellow cells positive ones. Border values depend on how padding is filled. A stride above 1 skips some positions.")],
      caption: t("Переключите шаг и отступ. При p = 1 в левом верхнем окне нули соседствуют с исходным пикселем 1.", "Change stride and padding. At p = 1 the top-left window contains zeros next to source pixel 1."),
      code: { file: "convolution.py", source: CNN_CONV + 'out = F.conv2d(x, k)\nprint(tuple(out.shape[-2:]))\nprint(out[0, 0].tolist())',
        output: "(2, 2)\n[[-4.0, -4.0], [-4.0, -4.0]]", note: t("F.conv2d получает явно заданные веса k. На входе оси N, C, H, W.", "F.conv2d takes explicit weights k and an N, C, H, W input.") },
      lab: ["stride.py", t("Поставьте stride=2, выведите пространственную форму (1, 1).", "Set stride=2 and print spatial shape (1, 1)."), CNN_CONV + "# TODO\n", "(1, 1)", t("Рассчитайте форму с помощью out.shape[-2:].", "Use out.shape[-2:] for the spatial dimensions.")],
      quiz: [q(t("Как изменится карта в примере при padding=1, stride=1?", "How does the map change at padding=1, stride=1?"), ["2 × 2", "3 × 3", "4 × 4"], 2,
        t("Вход становится 5 × 5, число стартов окна 5 − 2 + 1 = 4.", "The padded input is 5 × 5, giving 5 − 2 + 1 = 4 windows along an axis."))],
      challenge: [t("Значение на границе", "Border response"), t("Вычислите свёртку с padding=1 и напечатайте первую ячейку.", "Apply convolution with padding=1 and print the first cell."),
        "x, k", t("Напечатайте -1.0.", "Print -1.0."), run, [t("Окно начинается в добавленном нуле.", "The window starts in the zero padding."), t("Элемент [0, 0, 0, 0] — первая позиция карты.", "Index [0, 0, 0, 0] gives the first map position.")],
        "padding.py", CNN_CONV + "# TODO\n", "-1.0"],
      points: [t("Каждая ячейка на карте — реакция ядра в одном окне. Далее уменьшим карту пулингом.", "Each map cell is the kernel response in one window. Next, shrink maps with pooling.")], libs: ["PyTorch"], docs: convDocs, tool: "cnn"
    }),
    build("pool", q(t("Чем max pooling сведёт значения [1, 5, 2, 4]?", "What does max pooling return for [1, 5, 2, 4]?"), ["3", "5", "12"], 1,
      t("Остаётся наибольшая активация в окне.", "The window retains its largest activation.")), {
      title: t("Карты признаков, пулинг и CNN", "Feature maps, pooling, and CNNs"), blurb: t("Фильтруем, активируем и уменьшаем карту", "Filter, activate, and downsample a map"),
      flow: [t("После свёртки хотим сохранить факт сильного отклика в маленькой области, даже если его пиксель немного сдвинулся.",
        "After convolution, preserve the presence of a strong response in a small region even if its exact pixel shifts."),
      t("Каждый фильтр даёт отдельный канал карты. ReLU обнуляет отрицательные ответы. MaxPool оставляет максимальное значение окна, AveragePool — среднее. Для 1, 5, 2, 4 результаты 5 и (1+5+2+4)/4 = 3.",
        "Each filter yields a map channel. ReLU removes negative responses. MaxPool retains each window’s maximum, while AveragePool computes its mean. For 1, 5, 2, 4 the results are 5 and (1+5+2+4)/4 = 3."),
      t("Пулинг теряет точные позиции. В классификации это часто приемлемо, в детекции слишком сильное уменьшение мешает найти маленькие объекты. Глубокие карты видят более широкие области, потому что следующий слой комбинирует соседние признаки предыдущего.",
        "Pooling loses precise positions. Classification can often afford that, while detection may miss small objects with too much downsampling. Deeper maps see wider regions because each layer combines neighboring features from the preceding layer.")],
      caption: t("Сравните среднее и максимум ровно одного окна. Форма результата одинакова.", "Compare the mean and maximum of one window. Their output shapes agree."),
      code: { file: "pooling.py", source: CNN_POOL + 'print(F.max_pool2d(x, 2).item(), F.avg_pool2d(x, 2).item())', output: "5.0 3.0", note: t("Каждая операция сохраняет оси батча и каналов.", "Both operations preserve batch and channel axes.") },
      lab: ["pool_shape.py", t("Примените max_pool2d к x и выведите (1, 1, 1, 1).", "Max-pool x and print (1, 1, 1, 1)."), CNN_POOL + "# TODO\n", "(1, 1, 1, 1)", t("Ядро 2 покрывает всю карту 2×2.", "A size-2 kernel covers the whole 2×2 map.")],
      quiz: [q(t("Где пулинг особенно легко теряет нужную информацию?", "Where is pooling particularly likely to lose needed information?"),
        [t("При локализации маленького объекта", "When localizing a small object"), t("При подсчёте числа каналов", "When counting channels")], 0,
        t("Грубая сетка скрывает мелкие изменения положения.", "A coarse grid hides small shifts in position."))],
      challenge: [t("Проверка двух фильтров", "Compare two pooling rules"), t("Найдите разницу максимум минус среднее.", "Compute maximum pooling minus average pooling."), "x",
        t("Напечатайте 2.0.", "Print 2.0."), run, [t("Примените обе функции к одним данным.", "Apply both functions to the same input."), t("Извлеките единственное значение разницы через item().", "Extract the scalar difference with item().")],
        "pool_compare.py", CNN_POOL + "# TODO\n", "2.0"],
      points: [t("CNN преобразует карты признаков шаг за шагом. Далее обучим небольшую модель на учебных полосах.", "A CNN transforms feature maps in stages. Next, train a model on sample stripes.")], libs: ["PyTorch"], docs: convDocs, tool: "cnn"
    }),
    build("cnn", q(t("Какой формы выход для четырёх изображений и двух классов?", "What is the output shape for four images and two classes?"), ["(2, 4)", "(4, 2)", "(4, 8, 8)"], 1,
      t("На каждый объект модель выдаёт два логита.", "The model emits two logits for each example.")), {
      title: t("Первая обучаемая CNN", "A first trainable CNN"), blurb: t("Распознаём ориентацию учебных полос", "Classify the orientation of synthetic stripes"),
      flow: [t("На учебном кадре 8×8 одна белая полоса. Требуется выбрать горизонталь или вертикаль, даже если полоса сдвинута из обученных положений.",
        "An 8×8 synthetic image contains one white stripe. Classify it as horizontal or vertical, even at positions excluded from training."),
      t("Модель получает [N, 1, 8, 8]. Четыре фильтра 3×3 с padding=1 дают [N, 4, 8, 8]. Глобальный максимум оставляет по одному отклику на карту, независимо от положения полосы. Linear получает четыре числа и выдаёт два логита для CrossEntropyLoss.",
        "The model receives [N, 1, 8, 8]. Four 3×3 filters with padding=1 give [N, 4, 8, 8]. Global max pooling retains one response per map regardless of where the stripe sits. Linear receives four numbers and emits two logits for cross-entropy."),
      t("На обучении подаём исходные логиты в cross_entropy. Для прогноза выбираем argmax. Отложенные положения проверяют только узкую форму обобщения, поэтому результат нельзя переносить на фотографии.",
        "Feed raw logits to cross_entropy during training. Predict with argmax. Held-out positions only test a narrow kind of generalization, so the result does not transfer directly to photographs.")],
      caption: t("Меняйте батч и следите, какая ось остаётся общей для всех слоёв.", "Change the batch and track the axis preserved through every layer."),
      code: { file: "stripe_cnn.py", source: CNN_DATA + CNN_LOOP + 'print(tuple(model(test_x).shape))\nprint((predicted == test_y).float().mean().item())',
        output: "(4, 2)\n1.0", note: t("В train и test используют разные позиции. Фиксированный seed нужен для воспроизводимой учебной проверки.", "Train and test use different positions. A fixed seed makes the exercise reproducible.") },
      lab: ["cnn_shapes.py", t("Сделайте прямой проход для train_x до обучения и напечатайте форму (8, 2).", "Run a forward pass for train_x before training and print (8, 2)."),
        CNN_DATA + "# TODO\n", "(8, 2)", t("torch.Size приведите к tuple.", "Convert torch.Size to tuple.")],
      quiz: [q(t("Зачем сохранять отдельные позиции для test?", "Why hold back some positions for test?"),
        [t("Проверить прогноз на новых рисунках", "To test predictions on new inputs"), t("Обновить фильтры по test", "To update filters with test")], 0,
        t("Во время обучения доступна только train-часть.", "Only the train split is available during fitting."))],
      challenge: [t("Оценка CNN", "Evaluate the CNN"), t("Обучите модель по разобранному циклу и выведите число верных прогнозов на test.", "Train the model using the demonstrated loop and print the count of correct test predictions."),
        "train_x, test_x", t("Напечатайте 4.", "Print 4."), run, [t("Оценка использует argmax по оси классов.", "Evaluation takes argmax along the class axis."), t("Сложите булевы совпадения.", "Sum the boolean matches.")],
        "stripes_eval.py", CNN_DATA + "# TODO\n", "4"],
      points: [t("Форма карт, метки и loss согласованы. Далее научимся менять тренировочные картинки вместе с разметкой.", "Map shapes, labels, and loss agree. Next, transform training images along with annotations.")], libs: ["PyTorch"], docs: convDocs
    }),
    build("flip", q(t("Каковы x-границы [1, 2] после отражения кадра ширины 4?", "Where do x bounds [1, 2] move after mirroring a frame of width 4?"), ["[1, 2]", "[2, 3]", "[3, 4]"], 1,
      t("Левая граница становится 4 − 2 = 2, правая — 4 − 1 = 3.", "The left bound becomes 4 − 2 = 2 and the right becomes 4 − 1 = 3.")), {
      title: t("Аугментация и согласованная разметка", "Augmentation and consistent labels"), blurb: t("Отражаем картинку и пересчитываем рамку", "Mirror the image and transform its box"),
      flow: [t("В тренировке одну деталь можно показать зеркально, если её класс не меняется. Но метка «левая сторона» или координаты рамки должны преобразоваться вместе с кадром.",
        "A part can be mirrored for training when its class stays valid. Labels such as left side or box coordinates must transform with the image."),
      t("У рамки в непрерывных координатах границ x1 → W − x2 и x2 → W − x1. Для кадра ширины 4 и рамки [1, 0, 2, 2] зеркальный результат [2, 0, 3, 2]. Для индексов пикселей формула x → W − 1 − x.",
        "For a box in continuous edge coordinates, x1 becomes W − x2 and x2 becomes W − x1. In a width-4 frame, [1, 0, 2, 2] becomes [2, 0, 3, 2]. Pixel indices instead use x → W − 1 − x."),
      t("Случайные аугментации добавляйте после разбиения и только в train. У близких копий сохраняйте общий split. Проверяйте, не изменило ли преобразование целевой смысл примера.",
        "Add random augmentation after splitting and only to train. Keep near-duplicates in the same split. Check whether a transform changes the semantic target.")],
      caption: t("Следите за столбцом полосы и за рамкой. Они должны согласованно переместиться вправо.", "Track the stripe column and the box. They should move right together."),
      code: { file: "flip.py", source: CNN_AUG + 'flipped = image.flip(dims=(-1,))\nw = image.shape[-1]\nx1, y1, x2, y2 = box\nprint(flipped[0].tolist())\nprint([w-x2, y1, w-x1, y2])',
        output: "[0, 0, 1, 0]\n[2, 0, 3, 2]", note: t("Последняя ось — ширина. Координаты y остаются прежними.", "The last axis is width. The y coordinates stay fixed.") },
      lab: ["flip_sum.py", t("Отразите image и напечатайте сумму значений 2.", "Mirror image and print pixel sum 2."),
        CNN_AUG + "# TODO\n", "2", t("Отражение переставляет пиксели, сохраняя значения.", "Reflection permutes pixels but preserves their values.")],
      quiz: [q(t("Где применять случайное отражение?", "Where should random mirroring run?"), ["train", "test"], 0,
        t("При обычной оценке test должен отражать целевые условия и быть воспроизводимым.", "Standard evaluation keeps test representative and reproducible."))],
      challenge: [t("Возврат рамки", "Box round trip"), t("Примените формулу отражения рамки дважды и напечатайте, совпал ли результат.", "Mirror the box twice and print whether it matches the original."),
        "box, image", t("Напечатайте True.", "Print True."), run, [t("Оба отражения используют одинаковую ширину.", "Both flips use the same width."), t("Проверьте все четыре координаты.", "Compare all four coordinates.")],
        "flip_roundtrip.py", CNN_AUG + "# TODO\n", "True"],
      points: [t("Аугментация меняет данные внутри train и сохраняет смысл разметки. Далее сравним рамки по перекрытию.", "Augment inside train while preserving label meaning. Next, compare boxes by overlap.")], libs: ["PyTorch"], docs: [["TorchVision · Transforms", "https://docs.pytorch.org/vision/stable/transforms.html"]]
    }),
    build("iou", q(t("Каков IoU у двух одинаковых рамок ненулевой площади?", "What is the IoU of two identical nonempty boxes?"), ["0", "0.5", "1"], 2,
      t("Пересечение и объединение равны площади одной рамки.", "The intersection and union equal the area of one box.")), {
      title: t("Детекция, IoU и знакомство с YOLO", "Detection, IoU, and an introduction to YOLO"), blurb: t("Оцениваем рамки и убираем дубли", "Score boxes and suppress duplicates"),
      flow: [t("Классификация отвечает, есть ли деталь на кадре. Детектор должен вернуть отдельные рамки, классы и оценки уверенности для каждой детали.",
        "A classifier says whether a part appears in an image. A detector returns separate boxes, classes, and confidence scores for individual parts."),
      t("Для рамок площадью по 6 с пересечением 4 объединение равно 6 + 6 − 4 = 8. IoU = 4 / 8 = 0,5. NMS оставляет рамку с высокой оценкой и подавляет достаточно перекрывающиеся рамки в том же классе.",
        "Two boxes of area 6 with overlap 4 have union 6 + 6 − 4 = 8. IoU is 4 / 8 = 0.5. NMS keeps a high-score box and suppresses other sufficiently overlapping boxes of the same class."),
      t("YOLO объединяет предсказание рамок и классов в одном проходе сети. Для самостоятельного запуска YOLO11 установите ultralytics и выполните `yolo predict model=yolo11n.pt source=frame.jpg` на своём кадре. Здесь проверяем геометрию и подавление дублей на контролируемых рамках TorchVision.",
        "YOLO predicts boxes and classes in one network pass. To try YOLO11, install ultralytics and run `yolo predict model=yolo11n.pt source=frame.jpg` on your own image. Here we verify geometry and duplicate suppression using controlled TorchVision boxes.")],
      caption: t("Перемещайте рамку B. Яркие клетки показывают пересечение, нулевой IoU означает отсутствие площади перекрытия.", "Shift box B. Bright cells indicate overlap, and zero IoU means no overlapping area."),
      code: { file: "box_iou.py", source: CNN_BOXES + 'print(box_iou(a,b).item())\nprint(nms(torch.cat((a,b)), torch.tensor([.9,.8]), .4).tolist())',
        output: "0.5\n[0]", note: t("NMS получает оценки одного класса. Порог 0,4 ниже нашего IoU 0,5.", "NMS receives scores for one class. The threshold 0.4 is below our IoU of 0.5.") },
      lab: ["identical.py", t("Сравните a с собой и напечатайте 1.0.", "Compare a with itself and print 1.0."), CNN_BOXES + "# TODO\n", "1.0", t("Передайте a дважды в box_iou.", "Pass a twice to box_iou.")],
      quiz: [q(t("Что изменит более высокий порог NMS?", "What does a higher NMS threshold do?"),
        [t("Сохранит больше перекрывающихся кандидатов", "Allows more overlapping candidates"), t("Всегда оставит одну рамку", "Always keeps one box")], 0,
        t("Для подавления теперь требуется большее перекрытие.", "Suppression now requires greater overlap."))],
      challenge: [t("Порог подавления", "Suppression threshold"), t("Подайте a, b с оценками 0,9 и 0,8 в nms при пороге 0,6.", "Feed a and b with scores 0.9 and 0.8 to nms at threshold 0.6."),
        "a, b", t("Напечатайте индексы [0, 1].", "Print indices [0, 1]."), run, [t("IoU равен 0,5.", "IoU is 0.5."), t("Порог выше текущего перекрытия, поэтому обе рамки остаются.", "The threshold exceeds the overlap, so both boxes stay.")],
        "keep_boxes.py", CNN_BOXES + "# TODO\n", "[0, 1]"],
      points: [t("Обнаружение сочетает класс, уверенность и координаты. Далее переиспользуем предобученное основание для новой задачи.", "Detection combines class, confidence, and coordinates. Next, reuse a pretrained backbone.")], libs: ["PyTorch", "TorchVision"],
      docs: [["YOLO11", "https://docs.ultralytics.com/models/yolo11/"], ["TorchVision · box_iou", "https://docs.pytorch.org/vision/stable/generated/torchvision.ops.box_iou.html"]]
    }),
    build("transfer", q(t("Сколько параметров содержит Linear(512, 3) со смещением?", "How many parameters are in Linear(512, 3) with bias?"), ["512", "1536", "1539"], 2,
      t("Три выхода по 512 весов и по одному смещению дают 1539.", "Three outputs with 512 weights and one bias each give 1539.")), {
      title: t("Transfer Learning и Fine-Tuning", "Transfer learning and fine-tuning"), blurb: t("Переносим выученные признаки и меняем голову", "Reuse learned features and replace the head"),
      flow: [t("У нас мало снимков новых деталей. Обучение всей CNN с нуля потребует много данных. Начнём с ResNet18, уже обученной извлекать признаки изображений, и заменим последний слой.",
        "We have few photos of new parts. Training an entire CNN from scratch takes a lot of data. Start with ResNet18’s learned image features and replace the final layer."),
      t("Замораживаем параметры основания через requires_grad_(False). Новая голова получает 512 признаков и выдаёт логиты наших классов. Передавайте в модель изображения после преобразований, связанных с выбранными весами. При первом запуске TorchVision скачивает официальные веса.",
        "Freeze backbone parameters with requires_grad_(False). The new head receives 512 features and emits logits for our classes. Use the preprocessing tied to the selected weights. TorchVision downloads the official weights on first use."),
      t("На первом этапе тренируйте голову, сохраняя замороженные блоки BatchNorm в eval. Для fine-tuning откройте часть основания, заново включите её параметры в оптимизатор, используйте меньший шаг и сравните validation.",
        "First train the head and keep frozen BatchNorm blocks in eval mode. For fine-tuning, unfreeze part of the backbone, include its parameters in the optimizer at a smaller step size, and compare validation scores.")],
      caption: t("Меняйте число новых классов. Обучаемые параметры появляются только в новой голове.", "Change the number of new classes. Trainable parameters remain in the new head."),
      code: { file: "transfer.py", source: CNN_TRANSFER + 'print(width)\nprint(sum(p.numel() for p in model.parameters() if p.requires_grad))',
        output: "512\n1539", note: t("Заморозку выполняем до создания новой головы. Её параметры остаются обучаемыми.", "Freeze existing blocks before replacing the head. The new head remains trainable.") },
      lab: ["new_head.py", t("Замените голову на два класса и напечатайте число обучаемых параметров 1026.", "Replace the head for two classes and print the trainable parameter count of 1026."),
        CNN_TRANSFER + "# TODO\n", "1026", t("Сохраните width и задайте два выхода.", "Keep width and set two outputs.")],
      quiz: [q(t("Что ещё нужно настроить при замороженных BatchNorm?", "What else needs attention when freezing BatchNorm?"),
        [t("Перевести блоки в eval, чтобы не обновлять статистики", "Use eval to keep running statistics fixed"), t("Заменить все входы нулями", "Replace all inputs with zeros")], 0,
        t("requires_grad управляет параметрами, а режим модуля — обновлением буферов.", "requires_grad controls parameters, while module mode controls running-statistic buffers."))],
      challenge: [t("Частичная разморозка", "Partial unfreezing"), t("Откройте блок layer4 и проверьте, что число обучаемых параметров выросло.", "Unfreeze layer4 and check that trainable parameter count increases."),
        "model.layer4", t("Выведите True.", "Print True."), run, [t("Посчитайте numel обучаемых параметров до изменения.", "Count trainable numel before unfreezing."), t("Включите requires_grad_(True) для layer4 и пересчитайте.", "Set requires_grad_(True) on layer4 and count again.")],
        "unfreeze.py", CNN_TRANSFER + "# TODO\n", "True"],
      points: [t("При переносе различайте новую голову, веса основания и preprocessing. Принцип использования предобученных представлений пригодится для NLP.", "Distinguish the new head, backbone weights, and preprocessing. Reusing learned representations carries over to NLP.")], libs: ["PyTorch", "TorchVision"],
      docs: doc("PyTorch · Transfer learning", "https://docs.pytorch.org/tutorials/beginner/transfer_learning_tutorial.html")
    })
  ];
}
