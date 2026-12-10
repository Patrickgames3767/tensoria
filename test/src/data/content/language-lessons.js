import { courseLesson, lessonQuiz, lessonPrediction } from "./lesson-kit.js?v=34";

const TEXT_IDS = 'vocab = {"red": 0, "blue": 1, "label": 2, "part": 3}\n';
const TEXT_SUBWORD = `vocab = {"red", "label", "lab", "##el", "##s", "##ing"}

def tokenize_word(word):
    pieces, start = [], 0
    while start < len(word):
        prefix = "##" if start else ""
        for end in range(len(word), start, -1):
            part = prefix + word[start:end]
            if part in vocab:
                pieces.append(part)
                start = end
                break
        else:
            return ["[UNK]"]
    return pieces
`;
const TEXT_VECTORS = `import numpy as np

E = np.array([[2., 1.], [1., 1.], [-1., 2.]])
names = {"tea": 0, "coffee": 1, "wrench": 2}
`;
const TEXT_RNN = "import torch\nfrom torch import nn\n\nx = torch.zeros(2, 4, 2)\n";
const TEXT_ATTN = `import numpy as np

Q = K = np.eye(3)
V = np.array([[2.], [4.], [8.]])
scores = Q @ K.T / np.sqrt(K.shape[1])

def softmax(values):
    shifted = values - values.max(axis=-1, keepdims=True)
    weights = np.exp(shifted)
    return weights / weights.sum(axis=-1, keepdims=True)
`;
const TEXT_BLOCK = `import torch
import torch.nn.functional as F

q = k = torch.eye(3).reshape(1, 1, 3, 3)
v = torch.tensor([2., 4., 8.]).reshape(1, 1, 3, 1)
`;
const TEXT_HF = `import torch
from transformers import AutoModel, AutoTokenizer

name = "google/bert_uncased_L-2_H-128_A-2"
tokenizer = AutoTokenizer.from_pretrained(name)
model = AutoModel.from_pretrained(name, use_safetensors=True).eval()
`;
const NLP_HF_SETUP = "https://huggingface.co/docs/transformers/installation";
const NLP_TORCH_SETUP = "https://pytorch.org/get-started/locally/";

export function languageLessons(ru) {
  const t = (r, e) => ru ? r : e;
  const q = lessonQuiz;
  const docs = (label, url) => [[label, url]];
  const lesson = (mode, prediction, config) => {
    const visual = { x: "language", o: { mode } };
    const [opening, principle, extra, closing] = config.flow;
    return courseLesson({ ...config, visual, flow: [opening, principle,
      lessonPrediction(prediction, t("Сверьте преобразование на учебном примере.", "Check the transformation on the example.")),
      { ...visual, wide: true, cap: config.caption }, extra, ...(closing ? [closing] : [])
    ] });
  };
  const test = t("Проверьте вывод вашего кода на заданном входе.", "Check your program’s output for the given input.");
  return [
    lesson("text", q(t("Что сохраняет порядок red label и label red?", "Which representation preserves the difference between red label and label red?"),
      [t("Последовательность ID", "The ID sequence"), t("Счётчики слов", "Word counts")], 0,
      t("Слова одинаковы, порядок индексов различается.", "The words are the same, but the ID order changes.")), {
      title: t("Текст как числовые данные", "Text as numerical data"), blurb: t("Собираем словарь, последовательность и признаки", "Build a vocabulary, sequence, and features"),
      flow: [t("Хотим отличать запрос «red label» от переставленного «label red». Для программы строка пока состоит из символов. Выберем единицы, присвоим им ID и решим, важен ли порядок.",
        "We want to distinguish ‘red label’ from ‘label red’. The program sees characters. Choose units, map them to IDs, and decide whether order matters."),
      t("В учебном словаре red → 0, blue → 1, label → 2, part → 3. Последовательность red label становится [0, 2]. ID обозначает строку словаря, поэтому разница 2 − 0 не описывает смысловой разницы.",
        "In our sample vocabulary red → 0, blue → 1, label → 2, part → 3. The sequence red label becomes [0, 2]. IDs identify vocabulary entries, so 2 − 0 carries no semantic distance."),
      t("Если хранить счётчики слов, обе перестановки дают [1, 0, 1, 0]. Это пригодно для простого поиска по словам. Для порядка, отрицания и контекста пригодится последовательность.",
        "Word counts map both permutations to [1, 0, 1, 0]. This is useful for simple word retrieval. Order, negation, and context need a sequence.")],
      caption: t("Переставьте слова. ID меняют позиции, а счётчики остаются прежними.", "Swap the words. Their IDs change position while the counts stay the same."),
      code: { file: "text_ids.py", source: TEXT_IDS + 'words = "red label emery".split()\nprint([vocab.get(word, -1) for word in words])',
        output: "[0, 2, -1]", note: t("−1 — выделенная учебная отметка неизвестного слова. Для lookup обычно резервируют отдельный неотрицательный ID.", "−1 is a toy marker for an unknown word. An embedding lookup usually reserves a separate nonnegative ID.") },
      lab: ["word_order.py", t("Закодируйте label red. Напечатайте [2, 0].", "Encode label red. Print [2, 0]."), TEXT_IDS + "# TODO\n", "[2, 0]",
        t("Обходите слова в порядке появления.", "Visit words in occurrence order.")],
      quiz: [q(t("Можно ли считать ID 3 в три раза значимее ID 1?", "Is ID 3 three times as meaningful as ID 1?"), [t("Да", "Yes"), t("Нет, ID — адрес", "No, an ID is an address")], 1,
        t("Произвольное перенумерование с соответствующей заменой словаря не меняет содержимое текста.", "Consistent renumbering changes neither the words nor the text’s content."))],
      challenge: [t("Неизвестное слово", "Unknown word"), t("Закодируйте blue gear part по заданному словарю с резервным −1.", "Encode blue gear part with the vocabulary and fallback −1."),
        "blue gear part", t("Напечатайте [1, -1, 3].", "Print [1, -1, 3]."), test, [t("gear отсутствует в vocab.", "gear is absent from vocab."), t("Порядок важен.", "Preserve order.")],
        "unknown.py", TEXT_IDS + "# TODO\n", "[1, -1, 3]"],
      points: [t("Токены и их адреса — первый шаг. Далее разложим редкие слова на знакомые части.", "Token IDs are the first step. Next, split rare words into familiar pieces.")], libs: ["Python"],
      docs: docs("Hugging Face · Tokenizer", "https://huggingface.co/docs/transformers/main_classes/tokenizer")
    }),
    lesson("tokens", q(t("Что вернёт учебный токенизатор для labels?", "What does this sample tokenizer return for labels?"), ["lab + ##el + ##s", "label + ##s", "[UNK]"], 1,
      t("Первой выбирается самая длинная известная часть label.", "The longest available initial piece is label.")), {
      title: t("Токенизация и подслова", "Tokenization and subwords"), blurb: t("Разбираем слово жадным поиском по словарю", "Split a word using longest-match search"),
      flow: [t("Словарь может знать label, но не labels. Вместо отдельной записи для каждого склонения или окончания модель может работать с часто встречающимися частями.",
        "A vocabulary may contain label but not labels. Subword tokenizers reuse common pieces instead of requiring a separate entry for every variant."),
      t("Учебный алгоритм WordPiece ищет самую длинную подходящую часть с текущей позиции. В середине слова добавляем префикс ##, обозначающий продолжение. При labels находим label, затем ##s. Если часть подобрать нельзя, возвращаем [UNK] для целого слова.",
        "The sample WordPiece lookup takes the longest vocabulary match at the current position. Inside a word, ## means a continuation. For labels, select label and then ##s. When no match is possible, emit [UNK] for the entire word."),
      t("В готовой модели используйте её собственный токенизатор. Словарь, правила нормализации, специальные токены и padding привязаны к весам. Один и тот же текст может давать разное количество токенов в разных моделях.",
        "Use the tokenizer that belongs to a pretrained model. Its vocabulary, normalization, special tokens, and padding are tied to the weights. Different tokenizers can produce different lengths for the same text.")],
      caption: t("Сравните label и labeling. Учебный словарь складывает известный корень и суффикс.", "Compare label with labeling. The sample vocabulary combines a familiar stem and suffix."),
      code: { file: "wordpiece.py", source: TEXT_SUBWORD + 'print(tokenize_word("labels"))\nprint(tokenize_word("blue"))',
        output: "['label', '##s']\n['[UNK]']", note: t("Это только жадное разбиение готовым словарём, без обучения словаря и нормализации.", "This implements greedy lookup with a fixed vocabulary, without vocabulary training or normalization.") },
      lab: ["labeling.py", t("Токенизируйте labeling. Напечатайте ['label', '##ing'].", "Tokenize labeling. Print ['label', '##ing']."),
        TEXT_SUBWORD + "# TODO\n", "['label', '##ing']", t("Вызовите tokenize_word.", "Call tokenize_word.")],
      quiz: [q(t("Почему нельзя произвольно заменить токенизатор предобученной модели?", "Why can’t you swap in an arbitrary tokenizer?"),
        [t("Номера токенов связаны с рядами эмбеддингов", "Token IDs are tied to embedding rows"), t("Модель использует исходные строки напрямую", "The model consumes raw strings directly")], 0,
        t("Другой словарь может дать тот же ID совсем другому фрагменту.", "A different vocabulary can assign the same ID to a different piece."))],
      challenge: [t("Укороченный словарь", "A reduced vocabulary"), t("Уберите label, но оставьте lab и ##el. Разбейте labels.", "Remove label while keeping lab and ##el. Split labels."),
        "vocab", t("Напечатайте ['lab', '##el', '##s'].", "Print ['lab', '##el', '##s']."), test,
        [t("Измените множество через remove.", "Use remove on the set."), t("После lab остаётся els.", "After lab, els remains.")],
        "short_vocab.py", TEXT_SUBWORD + "# TODO\n", "['lab', '##el', '##s']"],
      points: [t("Токенизация определяет входные адреса модели. Далее посмотрим, какие векторы можно хранить по этим адресам.", "Tokenization determines the model’s input addresses. Next, inspect the vectors stored at those addresses.")], libs: ["Python"],
      docs: docs("Hugging Face · Tokenizers", "https://huggingface.co/docs/transformers/main_classes/tokenizer")
    }),
    lesson("embedding", q(t("Чему равно скалярное произведение tea = [2, 1] и coffee = [1, 1]?", "What is the dot product of tea = [2, 1] and coffee = [1, 1]?"), ["1", "3", "5"], 1,
      t("2 × 1 + 1 × 1 = 3.", "2 × 1 + 1 × 1 = 3.")), {
      title: t("Bag of Words, TF-IDF и эмбеддинги", "Bag of Words, TF-IDF, and embeddings"), blurb: t("Сравниваем частоты и плотные векторы", "Compare term counts and dense vectors"),
      flow: [t("Хотим найти документы про label, но слово part встречается почти в каждом. Простые счётчики Bag of Words отражают частоту. Для поиска стоит снизить влияние общих терминов.",
        "We want documents about label, but part appears nearly everywhere. Bag-of-words counts capture frequency. For search, downweight common terms."),
      t("TF-IDF умножает число появлений термина на обратную частоту по документам. В простом варианте idf = 1 + ln(N/df). Для N=3 и df=1 получаем примерно 2,099, а для df=3 ровно 1. Это признаки словоупотребления, порядок теряется.",
        "TF-IDF multiplies term frequency by inverse document frequency. A simple variant uses idf = 1 + ln(N/df). At N=3 and df=1, idf is about 2.099. At df=3 it is 1. These features describe word use without order."),
      t("Embedding — строка обучаемой матрицы. Вместо одного адреса ID получаем несколько чисел, которые могут отражать отношения, полезные для задачи. Вектор из демонстрации задан руками. Косинус делит скалярное произведение на длины, чтобы сравнить направления.",
        "An embedding is a row of a trainable matrix. Lookup turns an ID into several values that can capture relationships useful for training. The demo vectors are hand-built. Cosine divides the dot product by both lengths to compare directions.")],
      caption: t("Выберите второй вектор. Одинаковое направление даёт косинус 1, одинаковая длина сама по себе этого не гарантирует.", "Choose another vector. Identical directions give cosine 1, which equal lengths alone do not guarantee."),
      code: { file: "text_vectors.py", source: TEXT_VECTORS + 'a, b = E[names["tea"]], E[names["coffee"]]\nprint(round(float((a @ b) / (np.linalg.norm(a) * np.linalg.norm(b))), 3))',
        output: "0.949", note: t("Знаменатель равен √5 × √2. Округление применяем только для вывода.", "The denominator is √5 × √2. Round only for display.") },
      lab: ["idf.py", t("Для N=3 и df=1 вычислите idf с тремя знаками. Ожидается 2.099.", "For N=3 and df=1 calculate idf to three decimals. Expected output is 2.099."),
        "from math import log\nN, df = 3, 1\n# TODO\n", "2.099", t("Используйте натуральный логарифм.", "Use the natural logarithm.")],
      quiz: [q(t("Что возвращает lookup при ID токена?", "What does embedding lookup return for a token ID?"),
        [t("Строку обучаемой матрицы", "A row of the trainable matrix"), t("Частоту всех слов под одним числом", "All word counts as one number")], 0,
        t("Один адрес выбирает целый вектор обученных параметров.", "One ID selects an entire parameter vector.") )],
      challenge: [t("Два угла", "Two angles"), t("Сравните косинусы tea с coffee и wrench. Напечатайте имя ближнего по углу.", "Compare tea’s cosine with coffee and wrench. Print the closer word by angle."),
        "E, names", t("Напечатайте coffee.", "Print coffee."), test,
        [t("Скалярное произведение tea и wrench равно нулю.", "The dot product of tea and wrench is zero."), t("Большее значение косинуса соответствует меньшему углу.", "Higher cosine means a smaller angle.")],
        "cosine_neighbors.py", TEXT_VECTORS + "# TODO\n", "coffee"],
      points: [t("Эмбеддинги становятся входами моделей последовательностей. Далее добавим память о предыдущих токенах.", "Embeddings feed sequence models. Next, remember previous tokens.")], libs: ["Python", "NumPy"],
      docs: docs("scikit-learn · TF-IDF", "https://scikit-learn.org/1.4/modules/feature_extraction.html#tfidf-term-weighting")
    }),
    lesson("memory", q(t("Если состояние 1 сохраняется с f=0,5, сколько останется через три шага без новой записи?", "With retention f=0.5 and initial state 1, what remains after three steps without new writes?"),
      ["0.125", "0.5", "1.5"], 0, t("Каждый шаг умножает состояние на 0,5. 0,5³ = 0,125.", "Each step multiplies by 0.5. After three steps, 0.5³ = 0.125.")), {
      title: t("RNN и LSTM", "RNNs and LSTMs"), blurb: t("Измеряем, как сигнал проходит через состояние", "Track how a signal survives in recurrent state"),
      flow: [t("Слово «not» в начале фразы влияет на смысл позже. Модель, которая читает токены по очереди, должна передавать сведения через внутреннее состояние.",
        "The word ‘not’ early in a phrase can affect meaning much later. A sequential model needs to carry information through its internal state."),
      t("RNN обновляет hₜ = tanh(Wxₜ + Uhₜ₋₁ + b). Один и тот же переход повторяется для каждого токена. При обратном проходе перемножаются местные производные. Много малых множителей уменьшают далёкий сигнал.",
        "An RNN updates hₜ = tanh(Wxₜ + Uhₜ₋₁ + b). It uses the same transition at every token. Backpropagation multiplies local derivatives across time. Many small factors attenuate a distant signal."),
      t("В LSTM отдельное состояние c обновляется через cₜ = fₜcₜ₋₁ + iₜgₜ. f контролирует сохранение, i — запись, g — новое содержание. Ещё один вентиль влияет на выход h. Это помогает управлять переносом сигнала, но зависимость по времени остаётся последовательной.",
        "An LSTM updates a separate cell state cₜ = fₜcₜ₋₁ + iₜgₜ. f controls retention, i controls writing, and g is candidate content. An output gate controls h. This helps manage long-range signals, while time steps remain sequential.")],
      caption: t("Подберите f так, чтобы через три шага осталось больше половины исходного сигнала.", "Choose f so more than half of the initial signal survives three steps."),
      code: { file: "lstm.py", source: TEXT_RNN + 'lstm = nn.LSTM(input_size=2, hidden_size=3, batch_first=True)\noutputs, (h, c) = lstm(x)\nprint(tuple(outputs.shape), tuple(h.shape), tuple(c.shape))',
        output: "(2, 4, 3) (1, 2, 3) (1, 2, 3)", note: t("У outputs оси батч, время, состояние. У h и c сначала ось слоёв и направлений.", "outputs is batch, time, then hidden features. h and c start with the layer/direction axis.") },
      lab: ["rnn_last.py", t("Запустите LSTM и выделите последний шаг. Напечатайте его форму (2, 3).", "Run the LSTM and select its last time step. Print its shape (2, 3)."),
        TEXT_RNN + "# TODO\n", "(2, 3)", t("Возьмите outputs[:, -1, :].", "Take outputs[:, -1, :].")],
      quiz: [q(t("Какой вентиль напрямую регулирует вклад старой ячейки?", "Which gate directly scales the previous cell?"), ["input", "forget", "output"], 1,
        t("Старое c умножается на forget gate f.", "The previous c is multiplied by forget gate f."))],
      challenge: [t("Проверка формы LSTM", "Verify LSTM shape"), t("Создайте двухслойную однонаправленную LSTM. Напечатайте форму последнего h.", "Build a two-layer one-directional LSTM. Print the final h shape."),
        "batch=2, time=4, hidden_size=3", t("Напечатайте (2, 2, 3).", "Print (2, 2, 3)."), test, [t("Укажите num_layers=2.", "Set num_layers=2."), t("Первая ось h содержит два слоя.", "h’s first axis contains two layers.")],
        "stacked_lstm.py", TEXT_RNN + "# TODO\n", "(2, 2, 3)"],
      local: NLP_TORCH_SETUP, points: [t("RNN передаёт информацию через соседние шаги. Внимание позволит каждому токену обратиться к другим напрямую.", "An RNN passes information through adjacent time steps. Attention will let a token look directly at others.")], libs: ["PyTorch"],
      docs: docs("PyTorch · LSTM", "https://docs.pytorch.org/docs/stable/generated/torch.nn.LSTM.html")
    }),
    lesson("attention", q(t("Что суммируется после softmax: ключи или значения?", "What is summed after softmax: keys or values?"),
      ["K", "V", "Q"], 1, t("Ключи дают оценки сходства, веса применяются к значениям.", "Keys determine matching scores. The weights act on values.")), {
      title: t("Self-Attention по шагам", "Self-attention step by step"), blurb: t("Выводим веса Q·K и собираем контекст из V", "Derive Q·K weights and collect context from V"),
      flow: [t("Когда в контексте «red label near blue part» встречается label, легко связать его с цветом. Внимание строит для каждой позиции свой взвешенный сбор информации из всей доступной последовательности.",
        "In ‘red label near blue part’, the position of label can gather information about its color. Attention builds a separate weighted mixture of the available sequence for every position."),
      t("Для Self-Attention Q, K и V строятся из одной последовательности разными обучаемыми проекциями. Qᵢ задаёт, что ищет позиция i. Kⱼ участвует в оценке совпадения. Vⱼ несёт то, что попадёт в итоговый контекст. На первом учебном запросе сырые оценки 1, 0, 0.",
        "In self-attention, different learned projections build Q, K, and V from the same sequence. Qᵢ specifies what position i looks for. Kⱼ helps score the match. Vⱼ supplies content to the context. The first toy query has raw scores 1, 0, 0."),
      t("Делим оценки на √dₖ, чтобы их масштабы не росли с размерностью ключа. Затем softmax строки: aᵢⱼ = exp(sᵢⱼ)/Σⱼ exp(sᵢⱼ). При dₖ=3 веса примерно [0.471, 0.264, 0.264]. Для V=[2, 4, 8] итог первого запроса около 4,116.",
        "Scale scores by √dₖ to control their magnitude as key dimension grows. Apply row softmax: aᵢⱼ = exp(sᵢⱼ)/Σⱼ exp(sᵢⱼ). At dₖ=3 the weights are approximately [0.471, 0.264, 0.264]. For V=[2, 4, 8], the first context is about 4.116."),
      t("Здесь заданные проекции маленькие и не обучались. У реальной сети разные головы внимания учат разные проекции. В следующем уроке добавим маску и сведения о порядке.", "These tiny projections are hand-set. In real networks, different attention heads learn different projections. Next, add masking and position information.")],
      caption: t("Переключите запрос. Вы увидите, как одни и те же V смешиваются с другими весами.", "Switch queries and watch the same V values mix with different weights."),
      code: { file: "attention.py", source: TEXT_ATTN + 'a = softmax(scores)\nprint(np.round(a[0], 3).tolist())\nprint(round(float(a[0] @ V[:, 0]), 3))', output: "[0.471, 0.264, 0.264]\n4.116",
        note: t("Вычитаем максимум каждой строки до exp. Отношения softmax сохраняются, а экспоненты остаются в безопасном диапазоне.", "Subtract each row’s maximum before exp. This leaves softmax ratios intact and keeps exponentials bounded.") },
      lab: ["attention_sum.py", t("Выведите сумму весов первого запроса с округлением до одного знака: 1.0.", "Print the first query’s weight sum to one decimal: 1.0."),
        TEXT_ATTN + "# TODO\n", "1.0", t("Посчитайте softmax по строке scores.", "Compute the row softmax for scores.")],
      quiz: [q(t("Какую форму имеет Q @ K.T для трёх токенов?", "What shape does Q @ K.T have for three tokens?"), ["(3,)", "(3, 3)", "(1, 3)"], 1,
        t("Каждый запрос сравнивается с каждым ключом.", "Each query is compared with every key."))],
      challenge: [t("Третий запрос", "Third query"), t("Получите контекст для последнего токена из softmax(scores) @ V.", "Obtain the last token’s context from softmax(scores) @ V."),
        "Q, K, V", t("Напечатайте 5.355 с тремя знаками.", "Print 5.355 to three decimals."), test,
        [t("В последней строке повышенный вес у последнего значения 8.", "The last row gives higher weight to value 8."), t("В коде используйте веса до округления.", "Use unrounded weights in the calculation.")],
        "third_context.py", TEXT_ATTN + "# TODO\n", "5.355"],
      points: [t("Внимание выбирает смесь значений для каждого запроса. Дальше ограничим доступные ключи.", "Attention mixes values for each query. Next, restrict which keys are available.")], libs: ["NumPy"],
      docs: docs("Attention Is All You Need", "https://arxiv.org/abs/1706.03762"), tool: "vec"
    }),
    lesson("transformer", q(t("Может ли первый токен увидеть последний при причинной маске?", "Can the first token see the last under a causal mask?"),
      [t("Да", "Yes"), t("Нет", "No")], 1, t("Скор будущей позиции исключают до softmax, её вес равен нулю.", "The future score is excluded before softmax, giving zero weight.")), {
      title: t("Блок Transformer, позиции и маски", "Transformer blocks, positions, and masks"), blurb: t("Собираем один блок и проверяем доступное окно", "Build one block and inspect available context"),
      flow: [t("У attention из прошлого урока было три токена. Если переставить их без признаков позиции, переставятся и выходы. Чтобы различать порядок, подайте сведения о позиции в вычисления.",
        "The previous attention used three tokens. Reordering them without positional information simply reorders the outputs. Feed positions into the computation so order can matter."),
      t("Один вариант добавляет вектор позиции к эмбеддингу: [1, 2] + [0, 0.1] = [1, 2.1]. Другие варианты кодируют относительные позиции внутри внимания. Причинная маска запрещает смотреть на будущие токены, а padding mask исключает заполняющие позиции.",
        "One approach adds a position vector to the embedding: [1, 2] + [0, 0.1] = [1, 2.1]. Other approaches encode relative position inside attention. A causal mask blocks future tokens and a padding mask blocks padding positions."),
      t("После внимания блок обрабатывает каждый токен небольшой MLP. Остаточные связи добавляют вход подслоя к выходу, LayerNorm стабилизирует масштаб. В encoder допустим двусторонний контекст. Авторегрессионный decoder использует причинное внимание.",
        "After attention, a block processes each token with a small MLP. Residual connections add the sublayer input back to its output, and LayerNorm stabilizes scale. An encoder can use bidirectional context. An autoregressive decoder uses causal attention."),
      t("При [B, H, L, D] одна и та же операция выполняется для каждой головы H. Уже умея считать одну строку внимания, можно читать блок по частям.", "With [B, H, L, D], each head H runs the same kind of calculation. One attention row is enough to start reading the full block piecemeal.")],
      caption: t("Включите причинную маску. Сумма весов оставшихся ключей по-прежнему равна единице.", "Enable the causal mask. The remaining key weights still sum to one."),
      code: { file: "causal.py", source: TEXT_BLOCK + 'out = F.scaled_dot_product_attention(q,k,v,is_causal=True)\nprint(tuple(out.shape))\nprint(out[0,0,0,0].item())',
        output: "(1, 1, 3, 1)\n2.0", note: t("Первый запрос имеет доступ только к первому ключу. Его контекст равен V₀.", "The first query may see only the first key. Its context equals V₀.") },
      lab: ["causal_shape.py", t("Запустите полное внимание и напечатайте форму (1, 1, 3, 1).", "Run full attention and print (1, 1, 3, 1)."),
        TEXT_BLOCK + "# TODO\n", "(1, 1, 3, 1)", t("Выключите is_causal.", "Disable is_causal.")],
      quiz: [q(t("Уничтожает ли позиционная информация необходимость причинной маски?", "Does positional information replace a causal mask?"),
        [t("Да, если позиции уникальны", "Yes, with unique positions"), t("Нет, позиции и доступ к ключам решают разные задачи", "No, positions and key access serve different purposes")], 1,
        t("Знать положение токена и иметь право видеть его — разные свойства.", "Knowing where a token sits differs from allowing it to be attended.") )],
      challenge: [t("Сверка последнего токена", "Compare the last token"), t("Сравните контекст последнего токена с причинной маской и без неё.", "Compare the last token’s context with and without a causal mask."),
        "q, k, v", t("Напечатайте True при совпадении.", "Print True if they agree."), test, [t("У последней позиции нет будущих ключей.", "The last position has no future keys."), t("Используйте torch.allclose.", "Use torch.allclose.")],
        "last_token.py", TEXT_BLOCK + "# TODO\n", "True"], local: NLP_TORCH_SETUP,
      points: [t("Позиции задают порядок, маски задают доступ, остаточные связи и MLP дополняют attention. Далее загрузим настоящий encoder.", "Positions describe order, masks control access, and residuals and MLPs complete attention. Next, load a real encoder.")],
      libs: ["PyTorch"], docs: docs("PyTorch · Scaled dot product attention", "https://docs.pytorch.org/docs/stable/generated/torch.nn.functional.scaled_dot_product_attention.html"), tool: "tf"
    }),
    lesson("pretrained", q(t("Какая ось last_hidden_state хранит ширину эмбеддинга?", "Which last_hidden_state axis holds the embedding width?"), ["0", "1", "2"], 2,
      t("Форма [батч, токены, признаки]. Последняя ось хранит 128 чисел для каждого токена.", "Shape is [batch, tokens, features]. The last axis holds 128 values per token.")), {
      title: t("Предобученные модели и Hugging Face", "Pretrained models and Hugging Face"), blurb: t("Получаем контекстные векторы из BERT", "Extract contextual vectors from BERT"),
      flow: [t("Нужны признаки коротких английских надписей, но нет ресурсов для предобучения encoder. Загрузим компактный BERT, сверим его карту модели и размеры входов.",
        "We need features for short English labels without training an encoder from scratch. Load a compact BERT and inspect its model card and input shapes."),
      t("AutoTokenizer возвращает input_ids и attention_mask. AutoModel загружает базовый encoder с совместимыми весами. У BERT Tiny два слоя, скрытая ширина 128. Фраза a red label с [CLS] и [SEP] даёт пять позиций, последняя карта имеет форму [1, 5, 128].",
        "AutoTokenizer returns input_ids and attention_mask. AutoModel loads the base encoder with compatible weights. BERT Tiny has two layers and width 128. The phrase a red label with [CLS] and [SEP] gives five positions and output shape [1, 5, 128]."),
      t("Вектор одного слова зависит от соседних токенов. Если усреднить значения по токенам для учебной сводки, исключите padding маской. Для смыслового поиска позже понадобится модель, специально обученная сопоставлять смыслы фраз, и оценка на реальных запросах.",
        "A word’s output vector depends on its neighbors. For a toy mean over token vectors, exclude padding with the mask. Semantic retrieval later calls for a model trained for sentence similarity and evaluation on real queries."),
      t("Установите CPU-версию PyTorch и Transformers. Первый запуск скачивает веса и словарь. Для воспроизводимости в сервисе закрепите версию библиотеки, ID модели и ревизию артефакта.",
        "Install CPU PyTorch and Transformers. The first run downloads weights and vocabulary. For a service, pin the library version, model ID, and artifact revision.")],
      caption: t("Измените форму входа. Padding увеличивает длину батча, но не число реальных токенов в короткой фразе.", "Change the input shape. Padding extends the batch sequence length, not the number of real tokens in the shorter phrase."),
      code: { file: "bert_encoder.py", source: TEXT_HF + 'batch = tokenizer("a red label", return_tensors="pt")\nwith torch.inference_mode():\n    states = model(**batch).last_hidden_state\nprint(tuple(states.shape))',
        output: "(1, 5, 128)", note: t("Здесь читаем только выход encoder. AutoModel не добавляет задачу классификации.", "Inspect the encoder output. AutoModel does not add a classification task head.") },
      lab: ["attention_mask.py", t("Токенизируйте a red label и a label вместе с padding. Напечатайте число непустых токенов [5, 4].", "Tokenize a red label and a label with padding. Print valid token counts [5, 4]."),
        TEXT_HF + "# TODO\n", "[5, 4]", t("Суммируйте attention_mask по последней оси.", "Sum attention_mask along the last axis.")],
      quiz: [q(t("Откуда берётся attention_mask для короткой фразы в батче?", "Where does attention_mask come from for a short phrase in the batch?"),
        [t("Из токенизатора с настройкой padding", "From the tokenizer with padding enabled"), t("Из числа классов", "From the number of classes")], 0,
        t("Токенизатор знает, какие позиции добавлены для выравнивания.", "The tokenizer knows which positions were added as padding.") )],
      challenge: [t("Среднее по действительным токенам", "Mean over valid tokens"), t("Закодируйте две фразы и вычислите средний вектор каждой, исключая padding.", "Encode two phrases and take a mean vector per phrase, excluding padding."),
        '"a red label", "a label"', t("Напечатайте форму (2, 128).", "Print shape (2, 128)."), test,
        [t("Добавьте ось признаков к маске через unsqueeze(-1).", "Add a feature axis to the mask with unsqueeze(-1)."), t("Поделите сумму векторов на число действительных токенов.", "Divide each vector sum by its valid token count.")],
        "masked_mean.py", TEXT_HF + "# TODO\n", "(2, 128)"],
      local: NLP_HF_SETUP, points: [t("Предобученный encoder строит представления входа. Далее рассмотрим модели, которые обучены создавать продолжение.", "A pretrained encoder builds input representations. Next, consider models trained to generate continuations.")],
      libs: ["PyTorch", "Transformers"], docs: docs("Google · BERT Miniatures", "https://huggingface.co/google/bert_uncased_L-2_H-128_A-2")
    })
  ];
}
