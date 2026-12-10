import { courseLesson, lessonQuiz, lessonPrediction } from "./lesson-kit.js?v=34";

const GEN_DIST = 'from random import Random\n\nsymbols, probabilities = ["A", "B", "C"], [.6, .3, .1]\n';
const GEN_GAN = `import torch
from torch import nn

g = nn.Parameter(torch.tensor(0.))
loss_fn = nn.BCEWithLogitsLoss()
def discriminator(x):
    return x - 1
`;
const GEN_DIFFUSION = `from math import sqrt

x0, eps, alpha_bar = 2., -1., .64
xt = sqrt(alpha_bar) * x0 + sqrt(1 - alpha_bar) * eps
`;
const GEN_STORY_MODEL = `import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

tokenizer = AutoTokenizer.from_pretrained("EleutherAI/gpt-neo-125M")
model = AutoModelForCausalLM.from_pretrained("roneneldan/TinyStories-1M").eval()
`;
const GEN_STORY = GEN_STORY_MODEL + `
batch = tokenizer("Once upon a time", return_tensors="pt")
`;
const GEN_SEARCH = `import json
import sqlite3
from math import sqrt

texts = ["red label waterproof", "blue label paper", "blue part metal"]
vocab = sorted(set(" ".join(texts).split()))

def embed(text):
    words = text.lower().split()
    return [words.count(term) for term in vocab]

def cosine(a, b):
    product = sum(x*y for x,y in zip(a,b))
    denom = sqrt(sum(x*x for x in a) * sum(y*y for y in b))
    return product / denom if denom else 0.

db = sqlite3.connect(":memory:")
db.execute("create table docs(id integer, text text, vector text)")
db.executemany("insert into docs values (?, ?, ?)", [
    (i, text, json.dumps(embed(text))) for i, text in enumerate(texts, 1)
])

def retrieve(query):
    a = embed(query)
    ranked = [(i, text, cosine(a, json.loads(v))) for i, text, v in db.execute("select * from docs")]
    return sorted(ranked, key=lambda row: (-row[2], row[0]))
`;

export function generativeLessons(ru) {
  const t = (r, e) => ru ? r : e;
  const q = lessonQuiz;
  const lesson = (mode, prediction, config) => {
    const visual = { x: "generative", o: { mode } };
    const [opening, principle, extra, closing] = config.flow;
    return courseLesson({ ...config, visual, flow: [opening, principle,
      lessonPrediction(prediction, t("Сверьте расчёт, изменив параметр в демонстрации.", "Change the control and check the calculation.")),
      { ...visual, wide: true, cap: config.caption }, extra, ...(closing ? [closing] : [])
    ] });
  };
  const test = t("Подтвердите результат вычислением.", "Confirm the result by computing it.");
  return [
    lesson("sample", q(t("Почему C с вероятностью 0,1 иногда не появляется за десять запусков?", "Why can C with probability 0.1 fail to appear in ten draws?"),
      [t("Вероятность не требует точной частоты в малой выборке", "Probability does not require an exact frequency in a small sample"), t("Вероятности всегда меняются после одного запуска", "Probabilities always change after one draw")], 0,
      t("Каждый независимый выбор имеет вероятность 0,9 не выбрать C.", "Each independent draw has a 0.9 chance of missing C.")), {
      title: t("Распределения и генеративные модели", "Distributions and generative models"), blurb: t("Выбираем результат из вероятностной модели", "Draw outcomes from a probability model"),
      flow: [t("После слова «добрый» возможны разные продолжения. Классификатор выбирает метку для готового входа, генеративная модель описывает возможные новые данные, из которых можно взять пример.",
        "Several continuations are possible after ‘good’. A classifier assigns a label to a given input, while a generative model describes possible new data that can be sampled."),
      t("В учебном распределении A = 0,6, B = 0,3, C = 0,1. Разбейте отрезок [0,1) на интервалы этих длин. Число 0,73 лежит между 0,6 и 0,9, поэтому выбираем B.",
        "In the sample distribution, A = 0.6, B = 0.3, and C = 0.1. Divide [0,1) into intervals of those lengths. The point 0.73 lies between 0.6 and 0.9, so it selects B."),
      t("При обучении генеративная модель оценивает структуру данных. При генерации конкретный результат зависит от условий и случайного выбора. Seed позволяет повторить вычисление, сохраняя различие между распределением и одной выборкой.",
        "During training, a generative model estimates the data structure. At generation time, one output depends on conditioning and sampling. A seed makes a calculation reproducible without equating a distribution with one sample.")],
      caption: t("Меняйте seed. Значения p зафиксированы, счётчики пересчитываются по 30 псевдослучайным выборкам.", "Change the seed. The probabilities stay fixed and the counts reflect 30 seeded draws."),
      code: { file: "draw.py", source: GEN_DIST + 'samples = Random(4).choices(symbols, weights=probabilities, k=30)\nprint(len(samples))\nprint(sum(samples.count(item) for item in symbols))', output: "30\n30",
        note: t("choices берёт выборку с возвращением. Частота C измеряется числом появлений, делённым на 30.", "choices samples with replacement. Estimate C’s frequency by dividing its count by 30.") },
      lab: ["missing_c.py", t("Посчитайте вероятность ни разу не выбрать C за два независимых выбора. Напечатайте 0.81.", "Calculate the chance of no C in two independent draws. Print 0.81."),
        GEN_DIST + "# TODO\n", "0.81", t("Умножьте вероятности двух независимых неудач.", "Multiply the two independent miss probabilities.")],
      quiz: [q(t("Что меняет seed?", "What does the seed change?"), [t("Реализацию выборки", "The sample sequence"), t("Истинные p сами по себе", "The probabilities themselves")], 0,
        t("Распределение задано весами, seed задаёт последовательность псевдослучайных чисел.", "Weights determine the distribution. A seed sets the pseudorandom number sequence."))],
      challenge: [t("Хотя бы один редкий исход", "At least one rare outcome"), t("Посчитайте вероятность хотя бы одного C за три выбора.", "Find the probability of at least one C in three draws."),
        "p(C)=0.1", t("Напечатайте 0.271.", "Print 0.271."), test, [t("Сначала найдите вероятность нуля событий C.", "Find the chance of zero C events."), t("Вычтите её из единицы.", "Subtract it from one.")],
        "at_least_one.py", GEN_DIST + "# TODO\n", "0.271"],
      points: [t("Генерация создаёт выборки из модели. Далее разделим реконструкцию и обучение генератора.", "Generation samples from a model. Next, distinguish reconstruction and generator training.")], libs: ["Python"],
      docs: [["Python · random.choices", "https://docs.python.org/3/library/random.html#random.choices"]]
    }),
    lesson("autoencode", q(t("Что потеряется при замене пары [3, 1] одним средним?", "What information is lost when replacing [3, 1] by its mean?"),
      [t("Различие между компонентами", "Differences between components"), t("Среднее", "The mean")], 0,
      t("[3, 1] и [2, 2] кодируются как 2, а декодер вернёт [2, 2] для обеих пар.", "[3, 1] and [2, 2] both encode to 2, so the decoder returns [2, 2] for both.")), {
      title: t("Автоэнкодеры и GAN", "Autoencoders and GANs"), blurb: t("Сравниваем реконструкцию и состязательное обучение", "Compare reconstruction with adversarial training"),
      flow: [t("Сожмём пару чисел в одно, а затем восстановим пару. Если код хранит только среднее, две разные пары могут стать неразличимыми.",
        "Compress a pair of numbers to one and reconstruct the pair. Keeping only the mean can make different inputs indistinguishable."),
      t("Энкодер отображает x в латентный z, декодер восстанавливает x̂. Для [3, 1] учебный z=2, x̂=[2,2], MSE=1. Обычный автоэнкодер учится восстанавливать вход. Чтобы надёжно генерировать из произвольного шума, нужно дополнительно организовать распределение кодов или использовать другую цель.",
        "The encoder maps x to latent z and the decoder reconstructs x̂. For [3, 1], toy z=2, x̂=[2,2], and MSE=1. A plain autoencoder learns reconstruction. Sampling reliably from arbitrary noise requires structure in the latent distribution or a different objective."),
      t("В GAN генератор преобразует шум в пример, а дискриминатор оценивает реальные и сгенерированные примеры. Дискриминатор тренируется на метках real=1, fake=0. В распространённой цели генератор обновляется так, чтобы его выход получил высокую оценку real.",
        "In a GAN, the generator turns noise into a sample and a discriminator scores real and generated samples. The discriminator trains on real=1 and fake=0. A common generator objective updates its output toward a high real score."),
      t("В примере генератор сводится к обучаемому скаляру g, а дискриминатор на шаге генератора фиксирован. Градиент через дискриминатор возвращается к g. В полном GAN эти шаги чередуются. Генератор может выпускать мало разнообразных результатов даже при хороших оценках.",
        "The generator is a trainable scalar g in this example, with the discriminator fixed for the generator’s step. Its gradient flows back through the discriminator to g. A full GAN alternates the steps. A generator may produce low diversity even with good discriminator scores.")],
      caption: t("У трёх пар одинаковый код. Сравните ошибки восстановления.", "All three pairs have the same code. Compare their reconstruction errors."),
      code: { file: "generator_step.py", source: GEN_GAN + 'x = torch.tensor([3., 1.])\nz = x.mean()\nprint(nn.functional.mse_loss(z.repeat(2), x).item())\nopt = torch.optim.SGD([g], lr=.1)\nloss = loss_fn(discriminator(g), torch.ones(()))\nloss.backward()\nopt.step()\nprint(g.item() > 0)',
        output: "1.0\nTrue", note: t("Первый вывод относится к реконструкции. Второй показывает направление шага генератора при фиксированном D.", "The first line reports reconstruction error. The second reports the direction of a generator update with fixed D.") },
      lab: ["reconstruct.py", t("Сожмите [4, 0] средним и посчитайте MSE восстановления. Напечатайте 4.0.", "Encode [4, 0] using the mean and print its reconstruction MSE, 4.0."),
        "import torch\nfrom torch import nn\n\nx = torch.tensor([4., 0.])\n# TODO\n", "4.0", t("Декодируйте z повторением в две позиции.", "Decode z by repeating it twice.")],
      quiz: [q(t("Какая цель у шага генератора с BCE в примере?", "Which target is used for the generator BCE step?"), ["0", "1"], 1,
        t("Генератор хочет получить высокую оценку real для своего результата.", "The generator seeks a high real score for its output."))],
      challenge: [t("Градиент через дискриминатор", "Gradient through the discriminator"), t("Вычислите loss генератора при g=0 и выполните backward. Напечатайте, отрицателен ли g.grad.", "Calculate generator loss at g=0 and run backward. Print whether g.grad is negative."),
        "g, discriminator", t("Напечатайте True.", "Print True."), test, [t("Дискриминатор выдаёт логит, поэтому BCEWithLogitsLoss уже включает сигмоиду.", "The discriminator emits a logit, so BCEWithLogitsLoss already includes the sigmoid."), t("Проверяйте знак после backward.", "Check the sign after backward.")],
        "gan_gradient.py", GEN_GAN + "# TODO\n", "True"], local: "https://pytorch.org/get-started/locally/",
      points: [t("Реконструкция и состязательная генерация задают разные цели. В диффузии модель учится убирать шум по этапам.", "Reconstruction and adversarial generation use different objectives. In diffusion, a model learns to denoise in stages.")], libs: ["PyTorch"],
      docs: [["Generative Adversarial Nets", "https://arxiv.org/abs/1406.2661"]]
    }),
    lesson("diffuse", q(t("Что остаётся в формуле при ᾱₜ = 0?", "What remains in the formula when ᾱₜ = 0?"),
      ["x₀", "ε", "0"], 1, t("Вклад x₀ обнуляется, коэффициент при ε становится единицей.", "The clean signal term vanishes and the coefficient of ε becomes one.")), {
      title: t("Диффузионные модели", "Diffusion models"), blurb: t("Шумовой процесс, цель обучения и обратный шаг", "Noise process, training objective, and reverse steps"),
      flow: [t("Можно постепенно испортить изображение шумом до потери структуры. Чтобы генерировать новые изображения, обучим сеть оценивать составляющую шума в промежуточных состояниях.",
        "Noise can gradually overwhelm an image’s structure. To generate new images, train a network to estimate the noise component at intermediate states."),
      t("Прямое зашумление в DDPM: xₜ = √ᾱₜ · x₀ + √(1 − ᾱₜ) · ε. ᾱₜ — накопленное сохранение сигнала, ε — стандартный нормальный шум. Для x₀=2, ε=−1, ᾱₜ=0,64 получаем 0,8 × 2 + 0,6 × (−1) = 1.",
        "DDPM forward noising uses xₜ = √ᾱₜ · x₀ + √(1 − ᾱₜ) · ε. ᾱₜ is cumulative signal retention and ε is standard Gaussian noise. With x₀=2, ε=−1, ᾱₜ=0.64, this gives 0.8 × 2 + 0.6 × (−1) = 1."),
      t("На обучении известен добавленный ε. По xₜ и t модель предсказывает ε̂ и минимизирует ошибку между ε̂ и ε. На генерации настоящего ε для каждой стадии нет. Стартуем с шума и по оценке модели рассчитываем следующий менее шумный шаг.",
        "At training time the injected ε is known. The model predicts ε̂ from xₜ and t and minimizes its error against ε. During generation the true noise is unavailable at each stage. Start from noise and use the prediction to compute a less noisy step."),
      t("В примере используем известный шум только для проверки алгебры восстановления x₀. Это контрольная точка формулы. В реальной модели результат зависит от качества ε̂, расписания и метода обратных шагов.",
        "Here the known noise verifies the algebra for estimating x₀. It provides a control for the formula. Real generation depends on the quality of ε̂, the schedule, and the reverse solver.")],
      caption: t("Уменьшайте сохранение сигнала. Значение меняется из-за обоих коэффициентов, а не только добавленного шума.", "Lower signal retention. Both coefficients change the result, including the clean signal term."),
      code: { file: "diffusion_math.py", source: GEN_DIFFUSION + 'recover = (xt - sqrt(1-alpha_bar)*eps) / sqrt(alpha_bar)\nprint(round(xt, 3), round(recover, 3))',
        output: "1.0 2.0", note: t("Восстановление делит на √ᾱₜ и определено для ᾱₜ > 0.", "The reconstruction divides by √ᾱₜ and is defined for ᾱₜ > 0.") },
      lab: ["noise_level.py", t("Вычислите xₜ при ᾱₜ = 0,25. Напечатайте 0.134 с тремя знаками.", "Compute xₜ at ᾱₜ = 0.25. Print 0.134 to three decimals."),
        GEN_DIFFUSION + "# TODO\n", "0.134", t("Сигнал равен 1, шум примерно −0,866.", "The signal equals 1, and the noise term is about −0.866.")],
      quiz: [q(t("Что предсказывает модель в варианте DDPM с параметризацией через шум?", "What does the model predict in the noise-parameterized DDPM?"),
        [t("Добавленную шумовую составляющую", "The injected noise component"), t("Номер класса каждого пикселя", "A class ID for each pixel")], 0,
        t("Оценка ε̂ используется для построения обратного шага.", "The estimate ε̂ is used to construct the reverse step."))],
      challenge: [t("Ошибка оценки шума", "Noise-estimation error"), t("Вычислите оценку x₀ при ε̂=0 вместо известного ε=−1. Выведите абсолютную ошибку восстановления.", "Estimate x₀ using ε̂=0 instead of the known ε=−1. Print absolute reconstruction error."),
        "x₀=2, xt=1, ᾱₜ=.64", t("Напечатайте 0.75.", "Print 0.75."), test, [t("Оценка при нулевом шуме равна xₜ / √ᾱₜ.", "The estimate at zero noise is xₜ / √ᾱₜ."), t("Сравните с истинным x₀.", "Compare with true x₀.")],
        "diffusion_error.py", GEN_DIFFUSION + "# TODO\n", "0.75"],
      points: [t("Диффузия преобразует шум в данные постепенно. Текстовый decoder обычно выпускает данные по одному токену.", "Diffusion transforms noise gradually. A text decoder usually emits one token at a time.")], libs: ["Python"],
      docs: [["Denoising Diffusion Probabilistic Models", "https://arxiv.org/abs/2006.11239"]]
    }),
    lesson("decode", q(t("Каким становится распределение при повышении температуры?", "What happens as temperature rises?"),
      [t("Более равномерным", "More uniform"), t("Более резким", "More peaked")], 0, t("Разность логитов делится на большее число, и вероятности сближаются.", "Logit differences are divided by a larger number, bringing probabilities closer.")), {
      title: t("LLM и генерация следующего токена", "LLMs and next-token generation"), blurb: t("От логитов к выбору токена и продолжению", "Turn logits into a token and extend the context"),
      flow: [t("Модель получила начало фразы. Сначала она выдаёт оценку каждому токену словаря для следующей позиции. Выбранный токен становится частью входа следующего шага.",
        "A model receives the start of a phrase. First it scores each vocabulary token for the next position. The chosen token joins the input at the next step."),
      t("Обучение decoder сравнивает логиты с фактическим следующим токеном на множестве позиций. При генерации правильное продолжение неизвестно. Greedy берёт argmax, sampling выбирает из распределения softmax(logits/T). Так температура меняет выбор, не меняя веса модели.",
        "Decoder training compares logits with actual next tokens at many positions. At generation time the true continuation is unknown. Greedy chooses argmax, while sampling draws from softmax(logits/T). Temperature changes the selection without changing model weights."),
      t("При top-k остаются k самых вероятных токенов. При top-p ищем минимальный префикс сортированных вероятностей с суммой не ниже p и перенормируем. Контекст ограничен длиной окна, а EOS или max_new_tokens останавливают вывод.",
        "Top-k retains the k highest-scoring tokens. Top-p keeps the smallest sorted prefix whose mass reaches p and renormalizes. The context window limits available history, and EOS or max_new_tokens ends generation."),
      t("Здесь используем небольшой предобученный decoder TinyStories для проверки механики. Он обучен продолжать простые английские истории. Качество ответа на вопросы или выполнение инструкций этим примером не измеряются.",
        "Use the small pretrained TinyStories decoder to inspect generation. It was trained to continue simple English stories. This exercise measures neither question-answering nor instruction following.")],
      caption: t("При T=0,5 вероятность лидера больше, чем при T=2. Сравните числа и проверьте, где меняется только уверенность.", "At T=0.5 the leading token is likelier than at T=2. Compare the values and check that the ranking stays fixed."),
      code: { file: "generate.py", source: GEN_STORY + 'with torch.inference_mode():\n    tokens = model.generate(**batch, max_new_tokens=4, do_sample=False, pad_token_id=tokenizer.eos_token_id)\nprint(tokens.shape[-1] - batch.input_ids.shape[-1])',
        output: "4", note: t("generate возвращает вход вместе с продолжением. Вычитание показывает длину только новых токенов.", "generate returns the input and continuation. Subtract the input length to count the new tokens.") },
      lab: ["logit_positions.py", t("Получите логиты для входной фразы. Напечатайте число позиций логитов, 4.", "Get logits for the input phrase. Print the number of logit positions, 4."),
        GEN_STORY + "# TODO\n", "4", t("Вызовите model(**batch).logits и проверьте ось последовательности.", "Call model(**batch).logits and inspect the sequence axis.")],
      quiz: [q(t("Какой токен появится в greedy при логитах [2, 1, 0]?", "Which token does greedy choose at logits [2, 1, 0]?"), ["A", "B", "C"], 0,
        t("Greedy всегда выбирает максимальную оценку.", "Greedy selects the highest current score."))],
      challenge: [t("Первый шаг вручную", "First step by hand"), t("Сравните argmax логитов на последней позиции с одним шагом greedy generate.", "Compare the last-position logit argmax with a single greedy generate step."),
        "batch, model", t("Напечатайте True.", "Print True."), test,
        [t("Логиты следующего токена лежат в logits[:, -1, :].", "Next-token logits are logits[:, -1, :]."), t("Последний ID из generate должен совпасть с argmax.", "The final generated ID should match argmax.")],
        "one_token.py", GEN_STORY + "# TODO\n", "True"], local: "https://huggingface.co/docs/transformers/installation",
      points: [t("Модель предсказывает продолжение, а выбор токена задаёт decoding. Далее добавим внешние источники в контекст.", "The model predicts continuations and decoding selects tokens. Next, add external sources to the context.")],
      libs: ["PyTorch", "Transformers"], docs: [["Generation strategies", "https://huggingface.co/docs/transformers/main/en/generation_strategies"], ["TinyStories", "https://huggingface.co/roneneldan/TinyStories-1M"]], tool: "sample"
    }),
    lesson("retrieve", q(t("Какой источник ближе к запросу metal part?", "Which source is closest to metal part?"),
      ["red label waterproof", "blue label paper", "blue part metal"], 2, t("Оба термина запроса есть в третьем источнике.", "Both query terms appear in source three.")), {
      title: t("RAG, эмбеддинги и векторные базы", "RAG, embeddings, and vector databases"), blurb: t("Ищем источники и формируем проверяемый контекст", "Retrieve sources and assemble verifiable context"),
      flow: [t("Ответ о деталях каталога зависит от последней версии описания. Обновлять веса модели для каждого текста дорого. RAG подбирает нужные фрагменты на момент запроса и передаёт их в контекст генерации.",
        "A catalog answer depends on the current description. Retraining weights for each document is expensive. RAG retrieves useful passages at request time and feeds them into the generation context."),
      t("Сначала разбейте документы на фрагменты с ID, вычислите векторы и сохраните их с метаданными. Запрос преобразуйте той же моделью. В примере используем счётчики слов и точный косинус в SQLite. При двух совпадениях, длинах √2 и √3, косинус 2/√6 ≈ 0,816.",
        "Chunk documents with stable IDs, embed them, and store vectors with metadata. Embed the query with the same model. This example uses word-count vectors and exact cosine over rows in SQLite. With two matches and lengths √2 and √3, cosine is 2/√6 ≈ 0.816."),
      t("При большом корпусе векторная база индексирует векторы и может искать приближённых соседей быстрее полного перебора. Дальше формируем сообщения с цитатами и ID фрагментов, затем передаём выбранный контекст текстовой модели. Для инструкции генератору используйте модель, пригодную для выполнения инструкций.",
        "For large collections, vector databases index vectors and may use approximate neighbors to beat a full scan. Assemble messages with passages and their IDs and pass the result to a text model. Use an instruction-capable model for instructions."),
      t("Измеряйте полноту поиска: попал ли нужный источник в top-k? Для ответа отдельно проверяйте, подтверждаются ли утверждения показанными источниками. При нулевом сигнале не передавайте случайный фрагмент как доказательство.",
        "Measure retrieval coverage: did the needed source enter top-k? Separately audit whether retrieved sources support generated claims. A zero match should not be presented as evidence.")],
      caption: t("Переключите запрос. Смотрите сначала на подходящий документ и его ID, затем на число совпадений.", "Switch queries and inspect the selected document and ID before comparing scores."),
      code: { file: "retrieval_then_generate.py", source: GEN_SEARCH + GEN_STORY_MODEL + `source, passage, score = retrieve("metal part")[0]
context = f"[{source}] {passage}"
prompt = f"Once upon a time, a child read this label: {context}. The child found"
batch = tokenizer(prompt, return_tensors="pt")
with torch.inference_mode():
    tokens = model.generate(**batch, max_new_tokens=1, do_sample=False, pad_token_id=tokenizer.eos_token_id)
new_tokens = tokens[:, batch.input_ids.shape[-1]:]
print(context)
print(round(score,3))
print(new_tokens.shape[-1])
# Remove the comment marker to examine the exact generated continuation:
# print(tokenizer.decode(new_tokens[0]))
`, output: "[3] blue part metal\n0.816\n1",
        note: t("Запустите пример локально с PyTorch и Transformers из предыдущего урока. TinyStories продолжает историю с найденным фрагментом. Число токенов проверяет выполнение, а не достоверность текста. Задания поиска ниже запускаются в браузере.", "Run the example locally with PyTorch and Transformers from the previous lesson. TinyStories continues a story conditioned on the retrieved passage. Token count checks execution. Audit the text separately. The retrieval exercises below run in the browser.") },
      lab: ["context.py", t("Найдите первый источник для paper label. Напечатайте его ID 2.", "Find the first source for paper label. Print its ID, 2."),
        GEN_SEARCH + "# TODO\n", "2", t("Первый элемент строки результата хранит ID.", "The first value in a result row is the ID.")],
      quiz: [q(t("Гарантирует ли наличие правильного фрагмента точность ответа?", "Does retrieval of the right passage guarantee a correct answer?"),
        [t("Нет, генерацию проверяют отдельно", "No, generation is evaluated separately"), t("Да, top-k заменяет проверку", "Yes, top-k replaces validation")], 0,
        t("Модель может проигнорировать или неверно использовать фрагмент.", "A model can ignore or misread a retrieved passage."))],
      challenge: [t("Проверка retrieval@1", "Check retrieval@1"), t("Сверьте три учебных запроса с ожидаемыми источниками и посчитайте долю попаданий top-1.", "Compare three sample queries with expected sources and calculate the top-1 hit rate."),
        "red label → 1, paper label → 2, metal part → 3", t("Напечатайте 1.0.", "Print 1.0."), test,
        [t("Сначала получите top-1 для каждого запроса.", "Compute each query’s top-1 result."), t("Поделите число совпадений на три.", "Divide the number of matches by three.")],
        "retrieval_metric.py", GEN_SEARCH + "# TODO\n", "1.0"],
      points: [t("Разделяйте индекс, сбор контекста и генерацию. Далее превратим модель в обслуживаемый продукт.", "Separate the index, context assembly, and generation. Next, turn a model into a service.")], libs: ["Python", "SQLite"],
      docs: [["Retrieval-Augmented Generation", "https://arxiv.org/abs/2005.11401"]]
    })
  ];
}
