import { courseLesson, lessonQuiz, lessonPrediction } from "./lesson-kit.js?v=34";

const PT_SETUP = "https://pytorch.org/get-started/locally/";
const PT_FORWARD = "import torch\n\nx = torch.tensor(2.)\nw = torch.tensor(1., requires_grad=True)\nb = torch.tensor(1.)\ny = torch.tensor(5.)\n";
const PT_BATCH = "import torch\n\nX = torch.tensor([[1., 1.], [2., 1.], [3., 1.], [4., 1.]])\nW = torch.tensor([[2.], [3.]])\n";
const PT_MODULE = `import torch
from torch import nn

class SmallNet(nn.Module):
    def __init__(self, width):
        super().__init__()
        self.layers = nn.Sequential(nn.Linear(2, width), nn.ReLU(), nn.Linear(width, 1))

    def forward(self, x):
        return self.layers(x)
`;
const PT_TRAIN = `import torch
from torch import nn

x = torch.tensor([1., 2.])
y = torch.tensor([3., 5.])
w = nn.Parameter(torch.tensor(0.))
loss_fn = nn.MSELoss()
optimizer = torch.optim.SGD([w], lr=0.1)
`;
const PT_DATA = `import torch
from torch.utils.data import DataLoader, TensorDataset

X = torch.arange(5, dtype=torch.float32).reshape(-1, 1)
y = 2 * X + 1
dataset = TensorDataset(X, y)
`;
const PT_DECAY = `import torch
from torch import nn

w = nn.Parameter(torch.tensor(3.))
eta = 0.1
`;
const PT_STATE = `import io
import torch
from torch import nn

model = nn.Linear(1, 1)
with torch.no_grad():
    model.weight.fill_(2.)
    model.bias.fill_(1.)
buffer = io.BytesIO()
torch.save(model.state_dict(), buffer)
`;

export function torchLessons(ru) {
  const t = (r, e) => ru ? r : e;
  const q = lessonQuiz;
  const docs = (name, path) => [[name, "https://docs.pytorch.org/tutorials/beginner/basics/" + path]];
  const lesson = (mode, prediction, config) => {
    const visual = { x: "torch", o: { mode } };
    const [opening, explanation, after] = config.flow;
    return courseLesson({ ...config, local: PT_SETUP, visual, flow: [
      opening, explanation,
      lessonPrediction(prediction, t("Сверьте вычисления в таблице.", "Check the arithmetic in the table.")),
      { ...visual, wide: true, cap: config.caption },
      after
    ] });
  };
  const verify = t("Проверьте вывод в терминале после локального запуска.", "Check the terminal output after running locally.");
  return [
    lesson("forward", q(t("Чему равна производная при w = 1?", "What is the derivative at w = 1?"), ["−8", "−4", "0"], 0,
      t("ŷ = 3, поэтому 2(3 − 5) × 2 = −8.", "ŷ = 3, so 2(3 − 5) × 2 = −8.")), {
      title: t("От NumPy-сети к PyTorch", "From a NumPy network to PyTorch"), blurb: t("Те же операции с автоматическим учётом зависимостей", "The same operations with recorded dependencies"),
      flow: [t("В модуле 06 мы вручную хранили промежуточные значения и писали обратный проход. Что нужно изменить, если между умножением и функцией потерь добавляется новый слой?",
        "In Module 06 we stored intermediate values and wrote the backward pass ourselves. What changes if we insert another layer between a multiplication and the loss?"),
      t("В PyTorch вычисления записываются при прямом проходе, когда выход зависит от тензора с requires_grad=True. Простейшая модель всё ещё считает ŷ = wx + b и L = (ŷ − y)². При x = 2, b = 1, y = 5 и w = 1 имеем ŷ = 3, L = 4.",
        "PyTorch records computations during the forward pass when outputs depend on a tensor with requires_grad=True. The simplest model still computes ŷ = wx + b and L = (ŷ − y)². At x = 2, b = 1, y = 5 and w = 1, ŷ = 3 and L = 4."),
      t("Наша демонстрация вычисляет формулу напрямую. В локальном PyTorch t.backward() проходит по записанным зависимостям. Небольшие задачи этого модуля работают на CPU. Установите CPU-версию по ссылке в практике.",
        "The demonstration evaluates the formula directly. In local PyTorch, t.backward() traverses the recorded dependencies. The small exercises work on a CPU. Use the CPU install option linked in practice.")],
      caption: t("Измените w. Нулевая ошибка даёт нулевой градиент в этой задаче.", "Change w. Zero residual gives zero gradient here."),
      code: { file: "torch_first.py", source: PT_FORWARD + "pred = w * x + b\nloss = (pred - y)**2\nloss.backward()\nprint(pred.item(), w.grad.item())", output: "3.0 -8.0",
        note: t("item извлекает число для печати. Вызывайте его после вычисления потерь.", "item extracts a number for display. Call it after calculating loss.") },
      lab: ["torch_prediction.py", t("Напечатайте ŷ при w = 1. Ожидается 3.0.", "Print ŷ at w = 1. Expected output is 3.0."), PT_FORWARD + "# TODO\n", "3.0",
        t("Умножьте w на x, прибавьте b и извлеките item().", "Multiply w by x, add b, then extract item().")],
      quiz: [q(t("За что отвечает backward?", "What does backward calculate?"), [t("Градиенты", "Gradients"), t("Новые веса без оптимизатора", "New weights without an optimizer")], 0,
        t("backward заполняет grad, а обновление весов выполняется отдельно.", "backward populates grad. Applying updates is a separate step."))],
      challenge: [t("Нулевой градиент", "Zero gradient"), t("Поставьте w = 2 и вычислите градиент той же потери.", "Set w = 2 and compute the gradient of the same loss."), "x = 2, b = 1, y = 5",
        t("Выведите 0.0.", "Print 0.0."), verify, [t("Установите новое значение при создании листового тензора.", "Set the value when creating the leaf tensor."), t("Проверьте w.grad после backward.", "Check w.grad after backward.")],
        "zero_gradient.py", PT_FORWARD + "# TODO\n", "0.0"],
      points: [t("Фреймворк записывает зависимости от параметров. Далее разберём формы входных тензоров.", "The framework records dependencies on parameters. Next, inspect input tensor shapes.")], libs: ["PyTorch"], docs: docs("PyTorch · Autograd", "autogradqs_tutorial.html")
    }),
    lesson("tensor", q(t("Какова форма результата (4, 2) @ (2, 1)?", "What shape results from (4, 2) @ (2, 1)?"), ["(2, 2)", "(4, 1)", "(4, 2)"], 1,
      t("На каждый из четырёх объектов получается один выход.", "Each of the four examples gets one output.")), {
      title: t("Тензоры, формы и устройства", "Tensors, shapes, and devices"), blurb: t("Переносим матричное умножение и broadcasting", "Carry over matrix multiplication and broadcasting"),
      flow: [t("В NumPy мы складывали строки и применяли одну матрицу весов ко всему набору. В PyTorch сохраним ту же раскладку: строки — примеры, столбцы — признаки.",
        "In NumPy we used one weight matrix across a dataset. Keep the same layout in PyTorch: examples in rows, features in columns."),
      t("Тензор хранит значения, форму, dtype и устройство. X @ W повторяет скалярное произведение для каждой строки: [1, 1] · [2, 3] = 5. Смещение формы (1,) прибавляется ко всем выходам через broadcasting.",
        "A tensor has values, shape, dtype, and a device. X @ W takes a dot product for each row: [1, 1] · [2, 3] = 5. A bias of shape (1,) broadcasts across outputs."),
      t("Для одной операции приведите вход и веса к совместимым dtype и устройству. .to(device) возвращает тензор на выбранном устройстве. Размер батча умножение меняет только по оси строк.",
        "Bring inputs and weights to compatible dtypes and devices for an operation. .to(device) returns a tensor on the selected device. Varying the batch size changes only the row axis here.")],
      caption: t("Добавьте строки и проверьте, как растёт первый размер. Матрица W остаётся (2, 1).", "Add rows and inspect the first dimension. W stays (2, 1)."),
      code: { file: "tensor_shapes.py", source: PT_BATCH + 'out = X @ W + torch.tensor([1.])\nprint(tuple(out.shape))\nprint(out.flatten().tolist())', output: "(4, 1)\n[6.0, 8.0, 10.0, 12.0]",
        note: t("flatten нужен только для вывода. Результат слоя сохраняет ось выходов.", "flatten is only for display. The layer output preserves its output axis.") },
      lab: ["tensor_first.py", t("Возьмите первые две строки X, умножьте на W, напечатайте форму (2, 1).", "Take the first two X rows, multiply by W, and print shape (2, 1)."),
        PT_BATCH + "# TODO\n", "(2, 1)", t("X[:2] сохраняет обе оси.", "X[:2] preserves both axes.")],
      quiz: [q(t("Какая ось отвечает за число объектов в X?", "Which axis holds the number of examples in X?"), ["0", "1", "2"], 0,
        t("На первой оси находятся строки батча.", "The first axis indexes batch rows."))],
      challenge: [t("Broadcasting смещения", "Broadcast the bias"), t("Умножьте X на W, затем прибавьте смещение −1.", "Multiply X by W, then apply bias −1."), "X, W",
        t("Выведите [4.0, 6.0, 8.0, 10.0].", "Print [4.0, 6.0, 8.0, 10.0]."), verify, [t("Вычтите 1 из каждого элемента.", "Subtract 1 from each element."), t("Объедините результат в ряд через flatten().", "Flatten the result for display.")],
        "tensor_bias.py", PT_BATCH + "# TODO\n", "[4.0, 6.0, 8.0, 10.0]"],
      points: [t("Формы и оси остаются теми же, что в NumPy. Теперь проследим накопление градиента.", "Shapes and axes carry over from NumPy. Next, trace gradient accumulation.")], libs: ["PyTorch"], docs: docs("PyTorch · Tensors", "tensorqs_tutorial.html"), tool: "tensor"
    }),
    lesson("autograd", q(t("Два новых обратных прохода дают вклад −8 каждый. Что останется в grad без очистки?", "Two fresh backward passes contribute −8 each. What remains in grad without clearing?"),
      ["−16", "−8", "0"], 0, t("Градиенты складываются в существующий буфер.", "Gradients add into the existing buffer.")), {
      title: t("Autograd и цепное правило", "Autograd and the chain rule"), blurb: t("Сопоставляем w.grad с ручным вычислением", "Match w.grad to a manual calculation"),
      flow: [t("В ручном обратном проходе мы умножали три местные производные. В PyTorch их перемножает движок autograd, двигаясь от скалярной потери к параметрам.",
        "In the manual backward pass we multiplied local derivatives. PyTorch’s autograd engine does the same as it works from the scalar loss back to parameters."),
      t("Для ŷ = wx + b и L = (ŷ − y)² получаем ∂L/∂w = 2(ŷ − y) × x. При w = 1, x = 2, b = 1, y = 5 это 2 × (−2) × 2 = −8. Если параметр используется по нескольким путям, вклады складываются.",
        "For ŷ = wx + b and L = (ŷ − y)², ∂L/∂w = 2(ŷ − y) × x. At w = 1, x = 2, b = 1, y = 5 this is 2 × (−2) × 2 = −8. Contributions add when a parameter is used along multiple paths."),
      t("В следующем батче выполняется новый forward. Буфер .grad при этом сохраняется: его очищают перед очередным шагом оптимизации, если накопление не задумано.",
        "The next batch gets a fresh forward pass. Its parameter .grad buffers persist, so clear them before the next optimization step unless accumulation is intended.")],
      caption: t("Проследите, где складываются два вклада −8 и как сброс возвращает −8.", "Follow where the two −8 contributions add and how a reset restores −8."),
      code: { file: "autograd.py", source: PT_FORWARD + 'for _ in range(2):\n    loss = (w * x + b - y).square()\n    loss.backward()\n    print(w.grad.item())', output: "-8.0\n-16.0",
        note: t("Внутри цикла каждый forward строит новый граф. Дважды запускать backward по одному графу обычно нельзя без retain_graph.", "Each forward builds a fresh graph. Reusing the same graph for a second backward generally needs retain_graph.") },
      lab: ["one_backward.py", t("Вычислите один backward и напечатайте w.grad = −8.0.", "Compute one backward and print w.grad of -8.0."),
        PT_FORWARD + "# TODO\n", "-8.0", t("Сначала соберите скалярную потерю через square().", "Build the scalar loss with square() first.")],
      quiz: [q(t("Где хранится градиент параметра?", "Where is a parameter’s gradient kept?"), ["w.grad", "w.shape", "w.dtype"], 0,
        t("grad — отдельный буфер, связанный с параметром.", "grad is a separate buffer associated with the parameter."))],
      challenge: [t("Независимые проходы", "Separate backward passes"), t("Сделайте два прохода, между ними очистите w.grad. Напечатайте итоговый градиент.", "Run two passes and clear w.grad between them. Print the final gradient."), "w, x, b, y",
        t("Выведите -8.0.", "Print -8.0."), verify, [t("Присвойте w.grad = None после первого backward.", "Set w.grad = None after the first backward."), t("Для второго прохода заново вычислите loss.", "Build loss again for the second pass.")],
        "reset_grad.py", PT_FORWARD + "# TODO\n", "-8.0"],
      points: [t("Автоматический backward применяет то же цепное правило. Теперь соберём параметры и forward в одном объекте.", "Automatic backward applies the same chain rule. Next, package parameters and forward in one object.")], libs: ["PyTorch"], docs: docs("PyTorch · Autograd", "autogradqs_tutorial.html"), tool: "net"
    }),
    lesson("module", q(t("Сколько параметров у сети 2 → 4 → 1?", "How many parameters are in a 2 → 4 → 1 network?"),
      ["12", "17", "21"], 1, t("Первый Linear содержит 2×4 + 4 = 12, второй 4×1 + 1 = 5.", "The first Linear has 2×4 + 4 = 12 and the second 4×1 + 1 = 5.")), {
      title: t("Слои, nn.Module и forward", "Layers, nn.Module, and forward"),
      blurb: t("Собираем сеть из зарегистрированных параметров", "Compose a network from registered parameters"),
      flow: [t("В NumPy веса и смещения мы заводили вручную. В PyTorch связываем их со слоями: nn.Linear хранит матрицу weight и вектор bias, а nn.Module объединяет слои и определяет forward.",
        "In NumPy we created weights and biases manually. In PyTorch they belong to layers: nn.Linear stores weight and bias, and nn.Module combines layers and defines forward."),
      t("nn.Linear(2, 4) принимает строку с двумя признаками и выдаёт четыре числа. Weight хранится как (выходы, входы), поэтому выражение слоя — X @ weight.T + bias. ReLU между двумя линейными слоями делает итоговое правило нелинейным.",
        "nn.Linear(2, 4) maps each two-feature row to four values. Weight is stored as (outputs, inputs), so the operation is X @ weight.T + bias. ReLU between two linear layers makes the overall rule nonlinear."),
      t("Когда слой присвоен полю nn.Module, его параметры зарегистрированы. Оптимизатор получает их через model.parameters(). Вызов model(x) запускает заданный forward с механизмами модуля.",
        "Assigning a layer to an nn.Module attribute registers its parameters. The optimizer receives them through model.parameters(). Calling model(x) runs forward through the module interface.")],
      caption: t("Сравните число параметров при удвоении ширины. У ReLU обучаемых параметров нет.", "Compare parameter counts when doubling the hidden width. ReLU has no trainable parameters."),
      code: { file: "small_net.py", source: PT_MODULE + 'model = SmallNet(4)\nprint(tuple(model(torch.zeros(3, 2)).shape))\nprint(sum(p.numel() for p in model.parameters()))',
        output: "(3, 1)\n17", note: t("Три примера остаются тремя строками. numel считает скалярные элементы.", "Three examples remain three rows. numel counts scalar elements.") },
      lab: ["width.py", t("Создайте SmallNet(2) и напечатайте число параметров 9.", "Create SmallNet(2) and print its parameter count of 9."),
        PT_MODULE + "# TODO\n", "9", t("Суммируйте numel() для всех зарегистрированных параметров.", "Sum numel() over registered parameters.")],
      quiz: [q(t("Почему веса Linear транспонированы в формуле X @ weight.T?", "Why transpose Linear’s weight in X @ weight.T?"),
        [t("Для совпадения осей признаков", "To align input-feature axes"), t("Для уменьшения числа параметров", "To reduce parameter count")], 0,
        t("Вес хранит выходы строками, а X имеет признаки в столбцах.", "Weight stores outputs as rows, while X stores features as columns."))],
      challenge: [t("Размер батча и ширина", "Batch size and width"), t("Создайте SmallNet(8), пропустите батч из пяти строк и выведите форму.", "Create SmallNet(8), pass five input rows, and print its shape."), "(5, 2)",
        t("Выведите (5, 1).", "Print (5, 1)."), verify, [t("Создайте вход через torch.zeros(5, 2).", "Use torch.zeros(5, 2)."), t("Ширина скрытого слоя не меняет число выходов.", "Hidden width does not change the output count.")],
        "forward_batch.py", PT_MODULE + "# TODO\n", "(5, 1)"],
      points: [t("nn.Module связывает структуру, параметры и вычисления. Далее обучим параметр полным циклом.", "nn.Module ties architecture, parameters, and computation together. Next, train through the complete loop.")], libs: ["PyTorch"], docs: docs("PyTorch · Build the model", "buildmodel_tutorial.html"), tool: "net"
    }),
    lesson("loop", q(t("Чему равен новый w при η = 0,1 и градиенте −10?", "What is the new w at η = 0.1 with gradient −10?"), ["−1", "0", "1"], 2,
      t("Из начального w = 0 вычитаем 0,1 × (−10), получаем 1.", "Starting from w = 0, subtract 0.1 × (−10) to get 1.")), {
      title: t("Функция потерь, оптимизатор и цикл обучения", "Loss, optimizer, and the training loop"),
      blurb: t("Переписываем один шаг NumPy-спуска", "Translate one NumPy descent step"),
      flow: [t("Вернёмся к двум точкам из модуля 04. С b = 1 и w = 0 предсказания равны 1 и 1. Наша цель — повторить тот же шаг, сохранив значение градиента −10.",
        "Return to the two data points from Module 04. With b = 1 and w = 0, predictions are 1 and 1. Reproduce the same update with a gradient of −10."),
      t("Цикл разделяет вычисления: forward даёт прогноз, MSELoss усредняет квадраты, backward вычисляет .grad, optimizer.step применяет формулу спуска. Перед обратным проходом zero_grad очищает предыдущий вклад.",
        "The loop separates the calculations: forward predicts, MSELoss averages squared errors, backward computes .grad, and optimizer.step applies the descent update. zero_grad clears previous contributions."),
      t("После шага пересчитайте прогноз и потерю на новых параметрах, если хотите измерить изменение. Потеря, сохранённая до step, описывает старые веса.",
        "Calculate a fresh prediction and loss after the step to measure its effect. A loss saved before step describes the old weights.")],
      caption: t("При η = 0,2 один шаг точно попадает в w = 2. Это особенность нашего квадратичного примера.", "At η = 0.2 one step lands exactly on w = 2. That is specific to this quadratic example."),
      code: { file: "sgd.py", source: PT_TRAIN + 'optimizer.zero_grad()\nloss = loss_fn(w * x + 1, y)\nloss.backward()\noptimizer.step()\nprint(loss.item(), w.item())', output: "10.0 1.0",
        note: t("Параметр w зарегистрирован у оптимизатора. b = 1 оставлен константой.", "The optimizer owns w. b = 1 stays fixed.") },
      lab: ["two_steps.py", t("Запустите два шага SGD и напечатайте 1.5.", "Run two SGD steps and print 1.5."),
        PT_TRAIN + "# TODO\n", "1.5", t("На каждой итерации очистите градиент и повторите весь прямой и обратный проход.", "On every iteration, clear the gradient and perform fresh forward and backward passes.")],
      quiz: [q(t("Какой вызов непосредственно меняет w?", "Which call directly changes w?"), ["loss.backward()", "optimizer.step()", "optimizer.zero_grad()"], 1,
        t("step обновляет параметр по вычисленному градиенту.", "step applies the calculated gradient to the parameter."))],
      challenge: [t("Сравните две скорости", "Compare two step sizes"), t("Установите η = 0,5 и выполните ровно один шаг. Вычислите MSE на новых весах.", "Set η = 0.5 and take exactly one step. Calculate MSE using the new weight."), "x, y",
        t("Напечатайте 22.5.", "Print 22.5."), verify, [t("Создайте SGD с lr=0.5 или измените его param_groups.", "Create SGD with lr=0.5 or change its param_groups."), t("Посчитайте MSE после optimizer.step().", "Compute MSE after optimizer.step().")],
        "overshoot.py", PT_TRAIN + "# TODO\n", "22.5"],
      points: [t("Порядок цикла влияет на вычисление и накопление градиентов. Далее будем подавать данные батчами.", "Loop order determines what gradients measure and how they accumulate. Next, feed data in batches.")], libs: ["PyTorch"], docs: docs("PyTorch · Optimization", "optimization_tutorial.html"), tool: "opt"
    }),
    lesson("batch", q(t("Сколько объектов в последнем батче из пяти строк при batch_size=2?", "How many examples are in the last batch of five at batch_size=2?"), ["0", "1", "2"], 1,
      t("Два полных батча используют четыре строки, остаётся одна.", "Two full batches use four rows, leaving one.")), {
      title: t("Dataset и DataLoader", "Dataset and DataLoader"), blurb: t("Собираем батчи без потери пар X и y", "Build batches that preserve input–target pairs"),
      flow: [t("Весь учебный XOR помещается в одну таблицу. Большой датасет подаётся порциями, но метка должна остаться рядом со своим объектом.",
        "All training examples of XOR fit in a tiny table. Larger data arrive in batches, with each label kept beside its example."),
      t("Dataset отвечает за один объект по индексу. TensorDataset хранит пары строк X, y. DataLoader собирает пары в батчи, может перемешивать индексы и передаёт тензоры циклу обучения.",
        "A Dataset retrieves one example by index. TensorDataset keeps paired rows of X and y. DataLoader assembles batches, optionally shuffles indices, and feeds tensors to the training loop."),
      t("Последний батч может быть меньше. Для оценки суммируйте потери по объектам и делите на их число. Простое среднее по батчам одинаково взвесит маленький и полный батч.",
        "The last batch can be smaller. For evaluation, sum losses across examples and divide by their count. Averaging batch means weights a short batch equally with a full one.")],
      caption: t("Сравните размеры батчей 2, 3 и 4. Все варианты используют пять объектов.", "Compare batch sizes 2, 3, and 4. All three cover five examples."),
      code: { file: "dataloader.py", source: PT_DATA + 'loader = DataLoader(dataset, batch_size=2, shuffle=False)\nprint([len(xb) for xb, yb in loader])',
        output: "[2, 2, 1]", note: t("Каждый xb и yb имеет одинаковое число строк. Последняя размерность хранит признак или цель.", "xb and yb have the same number of rows. The last dimension carries a feature or target.") },
      lab: ["big_batches.py", t("Создайте батчи размера 3 и выведите [3, 2].", "Create batches of size 3 and print [3, 2]."),
        PT_DATA + "# TODO\n", "[3, 2]", t("Используйте len(xb) для каждого батча.", "Use len(xb) for each batch.")],
      quiz: [q(t("Что делает drop_last=True для размера 2 и пяти примеров?", "What does drop_last=True do with size 2 and five examples?"),
        [t("Удаляет последний неполный батч", "Drops the final incomplete batch"), t("Добавляет копию последнего примера", "Pads with a copy of the last example")], 0,
        t("Итератор отдаст только два полных батча.", "The iterator yields only two full batches."))],
      challenge: [t("Обход без пропусков", "Cover every example"), t("Просуммируйте все yb у батчей размера 2 без drop_last.", "Sum all yb values from batches of size 2 without drop_last."), "dataset",
        t("Напечатайте 25.0.", "Print 25.0."), verify, [t("Каждая цель равна 2x + 1.", "Each target is 2x + 1."), t("Добавляйте yb.sum().item() для каждого батча.", "Add yb.sum().item() for each batch.")],
        "batch_totals.py", PT_DATA + "# TODO\n", "25.0"],
      points: [t("Размер батча влияет на число шагов за эпоху. Далее рассмотрим управление обновлением и обобщением.", "Batch size affects steps per epoch. Next, manage updates and generalization.")], libs: ["PyTorch"], docs: docs("PyTorch · Datasets and DataLoaders", "data_tutorial.html")
    }),
    lesson("decay", q(t("Какой вклад добавляет SGD weight_decay = 0,5 при w = 3?", "What does SGD weight_decay = 0.5 add at w = 3?"), ["0.5", "1.5", "3"], 1,
      t("К градиенту прибавляется λw = 0,5 × 3 = 1,5.", "Add λw = 0.5 × 3 = 1.5 to the gradient.")), {
      title: t("Оптимизация и регуляризация", "Optimization and regularization"),
      blurb: t("Регулируем обновление и наблюдаем validation", "Control updates and monitor validation"),
      flow: [t("Сеть продолжает снижать потери на train, а validation перестала улучшаться. Увеличение числа эпох теперь может усиливать подгонку. Рассмотрим, как изменить поведение оптимизатора.",
        "Training loss keeps falling while validation stops improving. More epochs can strengthen overfitting. Consider how to modify the optimizer’s behavior."),
      t("У SGD с weight_decay=λ градиент для параметра w становится g + λw при стандартном обновлении без momentum. Для w = 3, g = 2, η = 0,1, λ = 0,5 получаем 3 − 0,1 × 3,5 = 2,65. В AdamW затухание отделено от адаптивного градиентного шага.",
        "For standard SGD without momentum, weight_decay=λ changes the gradient at w to g + λw. With w = 3, g = 2, η = 0.1, λ = 0.5, the update gives 3 − 0.1 × 3.5 = 2.65. AdamW decouples decay from the adaptive gradient step."),
      t("Регуляризация включает также dropout и раннюю остановку. Dropout в режиме train отключает отдельные активации и масштабирует оставшиеся, eval отключает эту случайность. При ранней остановке сохраняйте вариант с лучшей validation-метрикой.",
        "Other regularizers include dropout and early stopping. In train mode dropout zeroes selected activations and rescales the rest, while eval disables that randomness. Early stopping saves the checkpoint with the best validation metric.")],
      caption: t("Сравните итоговый вес с затуханием и без него при том же градиенте данных.", "Compare the updated weight with and without decay under the same data gradient."),
      code: { file: "decay.py", source: PT_DECAY + 'opt = torch.optim.SGD([w], lr=eta, weight_decay=0.5)\nopt.zero_grad()\n(2 * w).backward()\nopt.step()\nprint(round(w.item(), 2))',
        output: "2.65", note: t("Потеря 2w нужна здесь для простого контролируемого градиента 2.", "The loss 2w gives a simple, controlled gradient of 2.") },
      lab: ["no_decay.py", t("Повторите шаг без weight_decay и напечатайте 2.8 после округления.", "Repeat with no weight_decay and print a rounded 2.8."),
        PT_DECAY + "# TODO\n", "2.8", t("Начните с того же w и той же функции потерь.", "Use the same starting w and loss.")],
      quiz: [q(t("По какой выборке сравнивать коэффициенты регуляризации?", "Which split should compare regularization strengths?"), ["train", "validation", "test"], 1,
        t("Коэффициент — гиперпараметр. Test оставляем для финальной оценки.", "The coefficient is a hyperparameter. Reserve test for final evaluation."))],
      challenge: [t("Смена режима Dropout", "Switch Dropout mode"), t("Создайте Dropout(p=0.5), переведите в eval и проверьте, что выход для torch.ones(4) совпадает со входом.", "Create Dropout(p=0.5), set eval mode, and verify that the output equals torch.ones(4)."),
        "torch.ones(4)", t("Напечатайте True.", "Print True."), verify, [t("Вызовите .eval() до прямого прохода.", "Call .eval() before the forward pass."), t("Для сравнения используйте torch.equal.", "Compare the tensors with torch.equal.")],
        "dropout_eval.py", "import torch\nfrom torch import nn\n# TODO\n", "True"],
      points: [t("Выбирайте регуляризацию по независимой метрике. Далее сохраним полученные веса и восстановим прогноз.", "Choose regularization using independent evaluation. Next, save the learned weights and restore predictions.")], libs: ["PyTorch"], docs: [["PyTorch · SGD", "https://docs.pytorch.org/docs/stable/generated/torch.optim.SGD.html"]]
    }),
    lesson("checkpoint", q(t("Что получится у сохранённого правила w = 2, b = 1 при x = 3?", "What does the restored rule w = 2, b = 1 produce at x = 3?"), ["5", "6", "7"], 2,
      t("Подставляем 2 × 3 + 1 = 7.", "Substitute 2 × 3 + 1 = 7.")), {
      title: t("Оценка, сохранение и загрузка", "Evaluation, saving, and loading"),
      blurb: t("Восстанавливаем веса и сверяем инференс", "Restore weights and compare inference"),
      flow: [t("Модель обучена, но после перезапуска процесса параметры исчезнут. Нужно восстановить тот же прогноз в новом объекте и проверить совпадение.",
        "Training is finished, but model parameters vanish when the process exits. Recreate predictions in a fresh object and check they agree."),
      t("state_dict хранит зарегистрированные параметры и буферы. Создайте модель той же архитектуры, загрузите веса, вызовите eval. Режим eval меняет поведение Dropout и BatchNorm. Контекст inference_mode отдельно отключает запись градиентов.",
        "state_dict stores registered parameters and buffers. Create the same architecture, load the state, and call eval. Eval changes Dropout and BatchNorm behavior. The inference_mode context separately disables autograd tracking."),
      t("Для итоговой оценки применяйте ту же подготовку признаков, что при обучении, к отложенным данным. Для возобновления тренировки чекпоинт дополнительно содержит состояние оптимизатора, эпоху и настройки. Загружайте только доверенные файлы.",
        "For final evaluation, use the training preprocessing on held-out data. To resume training, checkpoint optimizer state, epoch, and settings too. Load files from trusted sources.")],
      caption: t("Меняйте вход. В обоих процессах правило использует одни и те же сохранённые числа.", "Change the input. Both processes use the same stored coefficients."),
      code: { file: "restore.py", source: PT_STATE + 'restored = nn.Linear(1, 1)\nbuffer.seek(0)\nrestored.load_state_dict(torch.load(buffer, map_location="cpu", weights_only=True))\nrestored.eval()\nwith torch.inference_mode():\n    print(restored(torch.tensor([[3.]])).item())',
        output: "7.0", note: t("BytesIO заменяет диск учебным буфером. На компьютере torch.save может принять путь к файлу.", "BytesIO replaces a disk file with an in-memory buffer. Locally torch.save also accepts a file path.") },
      lab: ["restored_value.py", t("Восстановите модель и выведите её прогноз для x = -2. Ожидается -3.0.", "Restore the model and print its prediction at x = -2. Expected output is -3.0."),
        PT_STATE + "# TODO\n", "-3.0", t("До torch.load верните позицию буфера к началу.", "Seek to the start of the buffer before torch.load.")],
      quiz: [q(t("Что должно совпасть у восстановленной модели?", "What must match for the restored model?"),
        [t("Архитектура и формы параметров", "Architecture and parameter shapes"), t("Произвольное имя файла", "An arbitrary filename")], 0,
        t("load_state_dict сопоставляет ключи и формы тензоров.", "load_state_dict matches tensor keys and shapes."))],
      challenge: [t("Проверка воспроизводимости", "Reproducibility check"), t("Создайте копию архитектуры, загрузите веса и сравните выходы на трёх отложенных входах.", "Recreate the architecture, load weights, and compare outputs on three held-out inputs."),
        "x = [[-2.], [0.], [3.]]", t("Напечатайте True при совпадении.", "Print True when outputs match."), verify,
        [t("Вычислите ответы обеих моделей в inference_mode.", "Evaluate both models in inference_mode."), t("Используйте torch.allclose.", "Use torch.allclose.")],
        "roundtrip.py", PT_STATE + "# TODO\n", "True"],
      points: [t("Сохраните веса, архитектуру и подготовку данных. В следующем модуле применим слои к изображениям.", "Preserve weights, architecture, and preprocessing. Next, apply layers to images.")], libs: ["PyTorch"], docs: docs("PyTorch · Save and load", "saveloadrun_tutorial.html")
    })
  ];
}
