// Editorial notes for detail pages. The catalog cards continue to use their short summaries.
export const datasetNotes = {
  "adult-income": {
    ru: ["Записи переписи с возрастом, образованием, профессией и рабочими часами. Цель — годовой доход выше 50 000 долларов.",
      "Обучи логистическую регрессию. Сравни полноту для класса высоких доходов по группам, а не только общую точность.",
      "В некоторых полях знак ? означает пропуск. Исторический порог и распределение доходов не описывают современный рынок труда."],
    en: ["Census records include age, education, occupation, and hours worked. The label marks annual income above $50,000.",
      "Fit logistic regression and compare recall for the higher-income class across groups as well as overall accuracy.",
      "A question mark denotes missing data in some columns. The historical threshold and population do not describe today’s labor market."]
  },
  "air-passengers": {
    ru: ["Box и Jenkins собрали месячные итоги международных авиаперевозок за 1949–1960 годы. Значения указаны в тысячах пассажиров.",
      "Оставь 1960 год для проверки. Сравни прогноз «как в тот же месяц прошлого года» с моделью тренда и сезонности.",
      "Не перемешивай месяцы: модель иначе увидит будущее. Сезонные колебания растут вместе с уровнем ряда."],
    en: ["The Box–Jenkins series records monthly totals of international airline passengers from 1949 through 1960, in thousands.",
      "Hold out 1960. Compare a same-month-last-year baseline with a model that accounts for trend and seasonality.",
      "Shuffling months leaks future information. Seasonal swings also grow as the overall level rises."]
  },
  "bike-sharing": {
    ru: ["Почасовые и суточные итоги Capital Bikeshare за 2011–2012 годы, с календарём и погодой. В таблице отдельно есть обычные и зарегистрированные пользователи.",
      "Предскажи общее число поездок по часу, типу дня и погоде. Для проверки оставь конец периода.",
      "Исключи casual и registered из признаков: их сумма уже равна целевому cnt."],
    en: ["Capital Bikeshare totals from 2011–2012 are available by hour and day, alongside calendar and weather columns. Casual and registered riders are counted separately.",
      "Predict total rentals from hour, day type, and weather. Keep the end of the series for evaluation.",
      "Exclude casual and registered from the features: together they already sum to the target, cnt."]
  },
  "california-housing": {
    ru: ["Одна строка — переписной блок, а цель — медианная стоимость жилья в этом блоке. Есть координаты, медианный доход и усреднённые характеристики жилья.",
      "Сравни линейную регрессию с прогнозом по медиане. Проверь обе модели на отдельной географической области.",
      "Соседние блоки похожи. Случайное разбиение может завысить качество на новом районе. Цены относятся к переписи 1990 года."],
    en: ["Each row describes a census block group, and the target is its median house value. Inputs include location, median income, and average housing characteristics.",
      "Compare linear regression with a median-value baseline, holding out a geographic area.",
      "Nearby groups tend to resemble each other, so random splits may overstate performance on new areas. The prices come from the 1990 census."]
  },
  "cats-vs-dogs": {
    ru: ["Фотографии кошек и собак с одним классом на изображение. Снимки отличаются размером, фоном и положением животного.",
      "Дообучи небольшой классификатор и изучи ошибки на кадрах с частично закрытым животным или шумным фоном.",
      "Класс не задаёт рамку объекта. Перед обучением проверь, что файлы декодируются, и исключи дубли между выборками."],
    en: ["Photos carry one cat-or-dog label per image. Size, background, and where the animal appears vary across the collection.",
      "Fine-tune a small classifier. Inspect errors on partly occluded animals or busy backgrounds.",
      "The label gives no bounding box. Check that files decode and keep duplicates out of different splits."]
  },
  "cifar-10": {
    ru: ["Цветные изображения 32×32 относятся к десяти классам. Среди них есть самолёты, грузовики и животные.",
      "Обучи компактную CNN и посмотри на матрицу ошибок. Например, сравни путаницу между автомобилем и грузовиком.",
      "На таком разрешении теряются мелкие детали. Качество на тесте CIFAR-10 не измеряет качество на полноразмерных новых фотографиях."],
    en: ["These 32×32 color images have ten labels, including aircraft, trucks, and several animals.",
      "Train a small CNN and inspect its confusion matrix, for example to see how often it mixes up cars and trucks.",
      "Fine detail disappears at this resolution. CIFAR-10 test scores do not measure performance on new, full-size photographs."]
  },
  "electricity-load": {
    ru: ["Каждый столбец — клиент, каждая строка — 15-минутная отметка. Значения даны в кВт; для энергии за интервал раздели их на четыре.",
      "Выбери один столбец и сравни прогноз на сутки вперёд с нагрузкой в те же часы предыдущего дня.",
      "Ноль не всегда означает отсутствие потребления: так отмечены периоды до подключения клиента и некоторые интервалы перевода часов."],
    en: ["Each column represents a client and each timestamp is 15 minutes apart. Values are in kW; divide by four for interval energy in kWh.",
      "Pick one client and compare a day-ahead forecast with the previous day’s load at the same times.",
      "Some zeros represent time before the client joined or daylight-saving placeholders, rather than actual zero demand."]
  },
  "esc-10": {
    ru: ["Поднабор ESC-50 из пятисекундных фрагментов полевых записей. Метки описывают события вроде дождя, лая или тиканья часов.",
      "Посчитай мел-спектрограммы и сравни классификаторы на готовых фолдах.",
      "Фрагменты одной записи специально держат в одном фолде. Случайное перемешивание может дать модели почти одинаковый звук при обучении и проверке."],
    en: ["This ESC-50 subset contains five-second extracts from field recordings, labeled with events such as rain, barking, and a ticking clock.",
      "Compute mel spectrograms and compare classifiers using the published folds.",
      "Extracts from one source recording stay in the same fold. Random reshuffling can let the model learn and test on nearly identical audio."]
  },
  "eurosat": {
    ru: ["Фрагменты Sentinel-2 размечены по типу земного покрова, например лес, промышленная зона или река. Доступны RGB и многоспектральный вариант.",
      "Начни с RGB: попробуй различать лес, реку и жилую застройку небольшой CNN. Если используешь координаты, выдели отдельные районы для проверки.",
      "Соседние фрагменты могут выглядеть почти одинаково. Качество случайного разбиения не показывает, насколько модель переносится на новый регион."],
    en: ["Sentinel-2 patches are labeled by land cover, including forests, industrial areas, and rivers. The authors provide RGB and multispectral versions.",
      "Start with RGB and use a small CNN to distinguish forest, river, and residential areas. If using the georeferenced data, hold out whole areas.",
      "Neighboring patches can look nearly identical. A random split does not tell you how well the classifier transfers to a new region."]
  },
  "fashion-mnist": {
    ru: ["Квадратные чёрно-белые изображения товаров Zalando, например футболок, обуви и сумок. Размер и формат удобны для сравнения с MNIST.",
      "Запусти один и тот же классификатор на MNIST и Fashion-MNIST. В матрице ошибок посмотри, какие виды одежды сложнее различать.",
      "На изображении обычно один товар. Такой тест не проверяет работу со сложным фоном или одеждой на человеке."],
    en: ["Zalando product images are grayscale squares labeled as items such as shirts, shoes, and bags. Their format makes them easy to compare with MNIST.",
      "Run the same classifier on MNIST and Fashion-MNIST, then look at which garment types are hardest to separate.",
      "A sample usually shows a single product. The benchmark does not test cluttered scenes or clothing worn by a person."]
  },
  "free-spoken-digit-dataset": {
    ru: ["Короткие WAV-записи английских цифр, произнесённых разными людьми. В имени файла закодированы цифра, диктор и номер записи.",
      "Сравни классификацию по мел-спектрограммам на знакомых и незнакомых дикторах.",
      "Случайное разбиение часто оставляет одного диктора с обеих сторон. Для проверки переноса выдели его записи целиком."],
    en: ["Short WAV recordings contain English digits spoken by several people. Each filename encodes the digit, speaker, and recording index.",
      "Compare mel-spectrogram classification on familiar and held-out speakers.",
      "A random split often puts the same speaker on both sides. Hold out entire speakers when measuring transfer."]
  },
  "fruits-360": {
    ru: ["Авторы снимали вращающиеся плоды, затем отделяли объект от фона. В версии 100×100 похожие сорта яблок могут иметь разные метки.",
      "Выбери несколько сходных классов. Сравни классификацию по цветовой гистограмме и небольшой CNN на официальном Test.",
      "Соседние кадры одного вращения очень похожи. Не смешивай их случайно и не переноси результат напрямую на фото из магазина."],
    en: ["The authors filmed rotating produce and isolated it from the background. In the 100×100 release, similar apple varieties may have different labels.",
      "Choose a few close classes. Compare color-histogram classification with a small CNN on the official Test split.",
      "Adjacent frames of a rotation are very similar. Avoid randomly mixing them, and do not assume the score transfers to photos taken in a store."]
  },
  "imdb-reviews": {
    ru: ["Англоязычные отзывы о фильмах с меткой положительной или отрицательной тональности. Размеченная часть отбирает выраженные оценки.",
      "Сравни TF-IDF с логистической регрессией и простой прогноз самого частого класса. Разбери примеры, где модель пропустила отрицание.",
      "Нейтральных оценок в размеченной задаче нет. Результат нельзя считать проверкой нейтрального тона или переносом на отзывы о товарах."],
    en: ["English movie reviews are labeled positive or negative. Labeled examples were selected from strongly rated reviews.",
      "Compare TF-IDF with logistic regression against a majority-class baseline, then inspect mistakes involving negation.",
      "The labeled task omits neutral ratings. It does not evaluate neutral sentiment or transfer to product reviews."]
  },
  iris: {
    ru: ["Четыре измерения длины и ширины чашелистика и лепестка для трёх видов ириса.",
      "Построй диаграмму двух признаков лепестка и сравни k-NN с простым деревом решений на стратифицированном разбиении.",
      "Выборка мала. Один удачный split может завысить оценку, поэтому полезна повторная кросс-валидация."],
    en: ["Each record has four measurements: sepal and petal length and width. The label identifies one of three iris species.",
      "Plot two petal measurements and compare k-NN with a shallow decision tree on a stratified split.",
      "The sample is small. One favorable split can inflate the score, so use repeated cross-validation."]
  },
  librispeech: {
    ru: ["Англоязычное чтение аудиокниг LibriVox с текстовыми расшифровками. Есть разделы clean и other разной сложности.",
      "Запусти распознавание на test-clean и test-other и сравни долю ошибок по словам (WER).",
      "Чтение вслух отличается от разговора. До подсчёта WER одинаково нормализуй регистр и пунктуацию в прогнозе и эталоне."],
    en: ["English LibriVox audiobook speech is paired with transcripts. The clean and other splits differ in difficulty.",
      "Run a recognizer on test-clean and test-other, then compare word error rate (WER).",
      "Read speech differs from conversation. Normalize punctuation and case consistently in reference and model output before computing WER."]
  },
  mnist: {
    ru: ["Рукописные цифры от 0 до 9 приведены к центрированным изображениям 28×28. Авторы разделили обучающих и тестовых авторов цифр.",
      "Сравни линейный классификатор по пикселям с маленькой CNN на официальном тесте. Затем просмотри ошибочные цифры, например похожие пары 4 и 9.",
      "Цифры уже центрированы и очищены. Высокая точность не обещает распознавание текста или цифр на фотографиях."],
    en: ["Handwritten digits from 0 to 9 are centered in 28×28 images. The authors kept different writers in training and testing.",
      "Compare a linear classifier on pixels with a small CNN on the official test set, then inspect errors such as confusions between 4 and 9.",
      "The digits are already centered and cleaned. High accuracy does not establish recognition of text or digits in photographs."]
  },
  "moving-mnist": {
    ru: ["В каждой последовательности две цифры MNIST перемещаются и отскакивают от границ кадра. Задача — увидеть движение, а не распознать отдельную цифру.",
      "Сравни прогноз следующих кадров с правилом «повторить последний входной кадр». Посмотри, где модель теряет направление.",
      "Разбивай по целым последовательностям. Соседние кадры одной сцены в обучении и проверке дают утечку."],
    en: ["Two MNIST digits move and bounce within each frame sequence. This benchmark tests modeling motion rather than recognizing individual digits.",
      "Compare your next-frame prediction against repeating the last input frame. Inspect where the model loses movement direction.",
      "Split by sequence, not by frame. Neighboring frames from one scene in both sets leak information."]
  },
  "mpi-sintel": {
    ru: ["Кадры анимационного фильма и эталонный оптический поток между соседними кадрами. Версии Clean и Final показывают сцены с разными эффектами рендера.",
      "Сравни один алгоритм на Clean и Final. Проверь ошибки на границах движущихся объектов и в участках с размытием.",
      "Разделяй целые сцены. Для файлов MPI действуют отдельные условия, даже если исходный фильм открыт."],
    en: ["Animated sequences are paired with ground-truth optical flow. The Clean and Final passes show scenes with different rendering effects.",
      "Run the same algorithm on Clean and Final. Inspect errors at motion boundaries and in blurred areas.",
      "Keep whole scenes together when splitting. MPI’s dataset terms are separate from the open film license."]
  },
  "open-images-v7": {
    ru: ["У изображений есть многоклассовые метки. Для подмножеств доступны рамки, маски объектов и другие виды разметки.",
      "Выбери несколько классов с рамками и сравни небольшой детектор на официальной валидации. Проверь, какие ошибки связаны с размером объектов.",
      "Отсутствие метки не всегда означает отсутствие объекта. Разметка неоднородна, а лицензии на фотографии проверяются отдельно."],
    en: ["Images carry multi-label annotations. Subsets also provide boxes, object masks, and other annotation types.",
      "Choose a few boxed classes, evaluate a small detector on the official validation split, and check errors by object size.",
      "An absent label does not always mean an absent object. Annotation coverage varies, and photo licenses must be checked separately."]
  },
  orders: {
    ru: ["В учебном CSV есть номер заказа, магазин, количество и цена. Один заказ продублирован, у одной строки отсутствует количество.",
      "В интерактиве Pandas сравни число заказов и выручку по магазинам. Затем воспроизведи очистку и группировку в коде.",
      "Сумма количества и выручка отвечают на разные вопросы. Для выручки сначала умножь количество на цену по каждой строке."],
    en: ["The teaching CSV includes an order ID, store, quantity, and price. One order is duplicated and one row has a missing quantity.",
      "Compare order counts and revenue by store in the Pandas interactive, then reproduce the cleaning and grouping in code.",
      "Units and revenue measure different things. Compute revenue per row as quantity times price before grouping."]
  },
  "palmer-penguins": {
    ru: ["Измерения клюва, ласт и массы пингвинов трёх видов. Также указаны остров и другие поля наблюдения.",
      "Построй диаграмму длины ласты и массы, раскрасив точки по виду. Проверь, как классификация меняется при добавлении острова.",
      "Виды представлены на островах не одинаково. Остров может стать подсказкой модели, которая не сработает в другом месте."],
    en: ["The table contains bill, flipper, and body-mass measurements for three species, plus island and other observation fields.",
      "Plot flipper length against body mass by species, then see how adding island changes a classifier.",
      "The species are not equally represented across islands. Island can become a shortcut that does not transfer elsewhere."]
  },
  "sms-spam-collection": {
    ru: ["Короткие сообщения с меткой спам или обычное сообщение. Дан текст, без современной истории переписки или ссылочной репутации.",
      "Сравни словесные и символьные n-граммы. Для спама смотри отдельно точность и полноту.",
      "Обычных сообщений больше. Высокая общая точность может скрывать фильтр, который пропускает почти весь спам."],
    en: ["Short messages carry a spam or ham label. The data consists of text, without modern conversation history or link-reputation signals.",
      "Compare word and character n-grams, and report precision and recall specifically for spam.",
      "Ham is more common. High overall accuracy can hide a filter that misses nearly all spam."]
  },
  "speech-commands-v2": {
    ru: ["Односекундные английские команды. В типовой задаче есть целевые слова, категория неизвестных слов и тишина.",
      "Возьми yes, no и фон. Сравни мел-спектрограммы на официальных разбиениях, затем проверь ложные срабатывания на других словах.",
      "Записи одного диктора не должны попадать в обучающий и тестовый наборы. Хороший результат на отдельных командах не равен распознаванию фраз."],
    en: ["Short English recordings last about a second. A standard keyword-spotting task distinguishes target words, unknown words, and silence.",
      "Start with yes, no, and background audio using log-mel features and the published splits. Check false triggers on other words.",
      "Avoid putting one speaker into both training and evaluation. Keyword spotting is not a test of full-sentence transcription."]
  },
  squad: {
    ru: ["Вопросы к абзацам Википедии. Ответом служит отрезок текста; в версии 2.0 есть вопросы без ответа в данном абзаце.",
      "Попробуй извлечение границ ответа. Сравни точное совпадение и F1 по словам, отдельно проверь пустые ответы.",
      "Ответ ищется в переданном абзаце. Это не проверка фактов, для которых нужно искать сведения в других документах."],
    en: ["Questions are paired with Wikipedia passages. Answers are text spans; version 2.0 also contains questions with no answer in the passage.",
      "Try a span extractor. Compare exact match and token F1, and evaluate abstention separately.",
      "The benchmark supplies the passage. It does not test fact finding that requires retrieval from other documents."]
  },
  tinystories: {
    ru: ["Короткие истории на упрощённом английском, сгенерированные для обучения небольших языковых моделей.",
      "Обучи маленькую модель продолжать истории. Сравни связность и повторения на нескольких одинаковых началах.",
      "Узкий словарь и синтетические сюжеты упрощают задачу. Результат не доказывает умение работать со сложными реальными текстами."],
    en: ["Short stories in simple English were generated to train small language models.",
      "Train a small next-token model and compare coherence and repetition across several fixed story openings.",
      "The restricted vocabulary and synthetic plots simplify the task. Results do not establish competence on complex real-world text."]
  },
  titanic: {
    ru: ["Kaggle даёт таблицы пассажиров с классом билета, возрастом, тарифом и родственниками на борту. Метка Survived есть только в train.csv.",
      "Сравни прогноз самого частого класса и логистическую регрессию по классу, полу, возрасту и тарифу. Заполняй возраст отдельно внутри каждого обучающего фолда.",
      "Пассажиры с общим билетом могут оказаться по разные стороны случайного разбиения. Для более строгой проверки попробуй группировать по билету."],
    en: ["Kaggle supplies passenger tables with ticket class, age, fare, and family counts. Only train.csv includes the Survived label.",
      "Compare a majority-class baseline with logistic regression using class, sex, age, and fare. Fit age imputation inside each training fold.",
      "Passengers sharing a ticket can end up on opposite sides of a random split. Try grouping by ticket for a stricter check."]
  },
  "wine-quality": {
    ru: ["Две таблицы португальских красных и белых вин. Химические измерения, включая кислотность и алкоголь, сопоставлены с сенсорной оценкой качества.",
      "Сравни регрессию с прогнозом медианной оценки и посмотри ошибки отдельно для красных и белых вин.",
      "Крайних оценок мало, поэтому хорошая средняя ошибка может скрывать плохие прогнозы именно на них."],
    en: ["Two tables cover Portuguese red and white wines. Chemical measurements such as acidity and alcohol are paired with sensory quality scores.",
      "Compare regression with a median-score baseline and break down errors by red and white wine.",
      "Extreme ratings are uncommon. A good average error may conceal poor predictions at those extremes."]
  }
};
