import { ORDER_CSV, ORDER_ROWS } from "./content/orders.js?v=34";
import { speechDuration, speechWave } from "./previews/speech-wave.js";
import { audioWaves } from "./previews/audio-waves.js";

const asset = (file) => new URL("./previews/" + file, import.meta.url).href;
const tiles = (stem, ext) => Array.from({ length: 5 }, (_, i) => asset(`${stem}-${i}.${ext}`));
const englishTags = {
  classification: "Classification", regression: "Regression", time: "Time series",
  sentiment: "Sentiment analysis", spam: "Spam detection", qa: "Question answering",
  text: "Text generation", speech: "Speech recognition", video: "Next-frame prediction",
  cleaning: "Data cleaning", aggregation: "Aggregation", image: "Image generation",
  detection: "Object detection", segmentation: "Segmentation",
  keywords: "Keyword spotting", transcription: "Speech to text", ambient: "Environmental sounds", flow: "Optical flow"
};
const russianTags = {
  classification: "Классификация", regression: "Регрессия", time: "Временные ряды",
  sentiment: "Анализ тональности", spam: "Поиск спама", qa: "Ответы на вопросы",
  text: "Генерация текста", speech: "Распознавание речи", video: "Предсказание кадров",
  cleaning: "Очистка данных", aggregation: "Агрегация", image: "Генерация изображений",
  detection: "Детекция объектов", segmentation: "Сегментация",
  keywords: "Голосовые команды", transcription: "Речь в текст", ambient: "Звуки окружения", flow: "Оптический поток"
};

export function datasetSlug(name) {
  return name === "Orders · Tensoria" ? "orders" : name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function getCatalog(existing, ru) {
  const t = (r, e) => ru ? r : e;
  const tags = ru ? russianTags : englishTags;
  const kinds = {
    all: t("Все", "All"), images: t("Изображения", "Images"), video: t("Видео", "Video"),
    audio: t("Аудио и речь", "Audio & speech"), text: t("Текст", "Text"), tables: t("Таблицы", "Tables")
  };
  const sample = (value, credit, url) => ({ kind: "csv", value, credit, url });
  const demo = (kind, value) => ({ kind, value, synthetic: true });
  const illustration = (file, title, alt, credit, rights, position) => ({
    kind: "photo", file: asset(file), alt, credit, rights, position,
    url: "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(title.replaceAll(" ", "_")),
    note: t("Фотоиллюстрация к набору. На витрине возможна обрезка кадра.", "Illustration for the dataset. The card may crop the image.")
  });
  const cc = (code) => "https://creativecommons.org/licenses/" + code + "/";
  const audio = (id, label, credit, url, note = "") => ({
    kind: "audio", file: asset(id + ".wav"), label, credit, url, note,
    ...audioWaves[id]
  });
  const details = {
    Iris: { cover: illustration("iris-cover.jpg", "Southern blue flag iris flower with purple blue accents blossom in long grass.jpg",
      t("Ирис разноцветный", "Blue flag iris"), "Thomas G. Barnes / U.S. Fish and Wildlife Service · Public domain", undefined, "center 86%"),
      preview: sample("sepal_length,sepal_width,petal_length,petal_width,species\n5.1,3.5,1.4,0.2,setosa\n7.0,3.2,4.7,1.4,versicolor\n6.3,3.3,6.0,2.5,virginica",
      "R. A. Fisher · UCI · CC BY 4.0", "https://archive.ics.uci.edu/dataset/53/iris") },
    "Palmer Penguins": { cover: illustration("penguins-cover.jpg", "Adelie Penguin.jpg",
      t("Пингвин Адели на острове Петерман", "Adélie penguin on Petermann Island"), "Stan Shebs · Wikimedia Commons · CC BY-SA 3.0", cc("by-sa/3.0"), "center 5%"),
      preview: sample("species,island,bill_length_mm,flipper_length_mm\nAdelie,Torgersen,39.1,181\nAdelie,Torgersen,39.5,186\nAdelie,Torgersen,40.3,195",
      "Gorman et al. · Horst, Hill & Gorman · CC0", "https://allisonhorst.github.io/palmerpenguins/articles/intro.html") },
    Titanic: {
      cover: { kind: "photo", file: asset("titanic-stuart-1912.jpg"),
        alt: t("RMS Titanic выходит из Саутгемптона, 10 апреля 1912 года", "RMS Titanic departing Southampton, April 10, 1912"),
        credit: "F. G. O. Stuart · Wikimedia Commons · Public domain",
        url: "https://commons.wikimedia.org/wiki/File:RMS_Titanic_3_(cropped_to_ship).jpg",
        note: t("Архивное фото иллюстрирует таблицу пассажиров. Строки ниже показывают формат данных.", "The archival photo illustrates the passenger table. The rows below show the data format.") },
      preview: demo("csv", "pclass,age,fare,survived\n3,25,8.50,0\n1,43,70.00,1\n2,31,16.00,1") },
    "Wine Quality": { cover: illustration("wine-cover.jpg", "Minho Vinho Verde Vineyards.jpg",
      t("Виноградники Винью-Верде в Минью", "Vinho Verde vineyards in Minho"), "Alexandra Vale · Wikimedia Commons · CC BY 2.0", cc("by/2.0")),
      preview: demo("csv", "fixed_acidity,pH,alcohol,quality\n7.1,3.18,10.2,6\n6.5,3.31,9.3,5\n7.8,3.25,12.1,7") },
    "California Housing": { cover: illustration("housing-cover.jpg", "San Francisco (CA, USA), Painted Ladies -- 2022 -- 3055.jpg",
      t("Дома Painted Ladies в Сан-Франциско", "Painted Ladies in San Francisco"), "Dietmar Rabich · Wikimedia Commons · CC BY-SA 4.0", cc("by-sa/4.0")),
      preview: demo("csv", "MedInc,HouseAge,AveRooms,MedHouseVal\n3.6,22,5.1,1.9\n6.4,38,6.8,3.5\n2.8,16,4.5,1.4") },
    "Adult Income": { preview: demo("csv", "age,education,hours_per_week,income\n32,Bachelors,42,>50K\n27,Some-college,26,<=50K\n45,HS-grad,39,<=50K") },
    "Air Passengers": { cover: illustration("air-cover.jpg", "Three Pan Am Boeing 707 awaiting delivery.jpg",
      t("Boeing 707 авиакомпании Pan Am, 1958 год", "Pan Am Boeing 707 aircraft, 1958"), "Smithsonian National Air and Space Museum / Wikimedia Commons · Public domain in the U.S."),
      tag: ["time"], preview: demo("csv", "month,passengers\n1949-01,115\n1949-02,120\n1949-03,128") },
    "Electricity Load": { cover: illustration("power-cover.jpg", "500 kV sunset.jpg",
      t("Опоры линии электропередачи на закате", "Electricity pylons at sunset"), "Uni Taz · Wikimedia Commons · Public domain"),
      tag: ["time"], preview: demo("csv", "timestamp,client_001,client_002\n2012-01-01 00:15,42,18\n2012-01-01 00:30,40,17\n2012-01-01 00:45,39,19") },
    MNIST: { tag: ["classification", "image"], license: t("MIT по карточке Hugging Face", "MIT per Hugging Face dataset card"),
      preview: { kind: "tiles", files: tiles("mnist", "jpg"), labels: ["5", "0", "4", "1", "9"],
        credit: "Yann LeCun, Corinna Cortes, Christopher J. C. Burges · MNIST / Hugging Face",
        url: "https://huggingface.co/datasets/ylecun/mnist#licensing-information" } },
    "Fashion-MNIST": { preview: { kind: "tiles", files: tiles("fashion", "png"),
      credit: t("© 2017 Zalando SE · 5 вырезок из оригинального спрайта · MIT", "© 2017 Zalando SE · 5 crops from the original sprite · MIT"),
      url: asset("Fashion-MNIST-LICENSE.txt") } },
    "CIFAR-10": { preview: { kind: "source", value: "32 × 32 × 3" } },
    "Cats vs Dogs": { preview: { kind: "source", value: "Cat / Dog" } },
    "IMDB Reviews": { tag: ["classification", "sentiment"], preview: demo("text", "“The first scene was slow, but the ending made the whole film worth watching.”\nlabel: positive") },
    "SMS Spam Collection": { tag: ["classification", "spam"], preview: demo("text", "ham  ·  The meeting starts at nine.\nspam ·  Claim your prize before midnight!") },
    SQuAD: { tag: ["qa"], preview: demo("text", "Context · The observatory opened in 1962.\nQuestion · When did it open?\nAnswer · 1962") },
    TinyStories: { tag: ["text"], preview: demo("text", "“Mia put a small seed in a cup. Every morning she gave it a sip of water. One day a green leaf peeked out.”") }
  };
  const fruitSource = "https://github.com/fruits-360/fruits-360-100x100";
  const fruitFiles = fruitSource + "/blob/bed1c24ee70de1569272de3882fbde88211c08b5/Test/";
  const eurosatSource = "https://github.com/phelber/EuroSAT";
  const extra = [
    { name: "Open Images V7", kind: "images", tag: ["detection", "segmentation", "classification"],
      desc: t("Фотографии с метками, рамками и масками. Подходят для поиска объектов на сложных сценах.", "Photographs with labels, boxes, and masks for finding objects in complex scenes."),
      records: t("9,18 млн изображений", "9.18M images"), features: t("Фото и разметка", "Photos and annotations"),
      source: "Google Research · Open Images",
      license: t("Лицензия зависит от фото. Этот кадр — CC BY 2.0.", "Licenses vary by photo. This sample is CC BY 2.0."),
      url: "https://storage.googleapis.com/openimages/web/index.html",
      preview: { kind: "photo", file: asset("open-images-bellingrath.jpg"),
        alt: t("Красный арочный мост над прудом в садах Беллинграт", "Red arched bridge above a pond at Bellingrath Gardens"),
        credit: "C Thomas · img068 · Bellingrath Gardens · CC BY 2.0",
        url: "https://www.flickr.com/photos/madmarlin_/4908677641/",
        rights: "https://creativecommons.org/licenses/by/2.0/",
        note: t("Карточка показывает кадрирование. Здесь — фото целиком.", "The card shows a crop. The full photo is shown here.") } },
    { name: "Fruits-360", kind: "images", tag: ["classification"],
      desc: t("Фотографии плодов на белом фоне. Удобно сравнивать классы по цвету, форме и текстуре.", "Photographs of produce on white backgrounds for comparing classes by color, shape, and texture."),
      records: t("200 201 изображение", "200,201 images"), features: "RGB · 100 × 100 · 278 classes",
      source: "Mihai Oltean · Fruits-360 100×100", license: "CC BY-SA 4.0", url: fruitSource,
      preview: { kind: "gallery", items: [
        ["Strawberry", "321_100.jpg", t("Клубника", "Strawberry")],
        ["Lemon", "321_100.jpg", t("Лимон", "Lemon")],
        ["Kiwi", "33_100.jpg", t("Киви", "Kiwi")],
        ["Orange", "30_100.jpg", t("Апельсин", "Orange")]
      ].map(([name, file, label]) => ({
        file: asset("fruit-" + name + ".jpg"), label, url: fruitFiles + name + "%201/" + file
      })), credit: "© Mihai Oltean · Fruits-360 · CC BY-SA 4.0",
      url: fruitSource + "/blob/bed1c24ee70de1569272de3882fbde88211c08b5/LICENSE",
      rights: "https://creativecommons.org/licenses/by-sa/4.0/" } },
    { name: "EuroSAT", kind: "images", tag: ["classification"],
      desc: t("Спутниковые фрагменты Sentinel-2 для классификации земного покрова: от полей до городской застройки.", "Sentinel-2 satellite patches for land-cover classification, from farmland to built-up areas."),
      records: t("27 000 изображений", "27,000 images"), features: "64 × 64 · RGB / 13 bands",
      source: "Helber, Bischke, Dengel & Borth · EuroSAT",
      license: t("MIT для EuroSAT; условия Copernicus для снимков", "MIT for EuroSAT; Copernicus terms for imagery"), url: eurosatSource,
      preview: { kind: "satellite", file: asset("eurosat-samples.jpg"),
        tiles: [[2, 0], [8, 2], [6, 2], [0, 7], [14, 2], [9, 6]],
        alt: t("Шесть спутниковых фрагментов из официальной подборки EuroSAT", "Six satellite patches from the official EuroSAT overview"),
        credit: "EuroSAT · Contains modified Copernicus Sentinel data (c. 2015–2017)",
        url: eurosatSource + "/blob/353fc2ff01447cbcf84c4496dd98e82f197515bd/eurosat_overview_small.jpg",
        rights: "https://cds.climate.copernicus.eu/licences/ec-sentinel",
        note: t("Шесть вырезок из мозаики авторов. Точные даты съёмки не опубликованы.", "Six crops from the authors’ overview. Exact capture dates are unpublished.") } },
    { name: "Speech Commands v2", kind: "audio", tag: ["keywords", "classification"],
      desc: t("Распознавание коротких голосовых команд вроде yes, no и stop. Можно начать с двух слов.", "Recognize short commands such as yes, no and stop. Start with two words."),
      records: t("105 829 клипов", "105,829 clips"), features: "WAV · 16 kHz",
      source: "Pete Warden / Google TensorFlow", license: "CC BY 4.0", url: "https://www.tensorflow.org/datasets/catalog/speech_commands",
      preview: { ...audio("command-yes", "yes", "Pete Warden and Speech Commands contributors · f2e59fea_nohash_1.wav",
        "https://github.com/tensorflow/tflite-micro/blob/1885d6239edb8058deec799b1bca698967ff5f02/tensorflow/lite/micro/examples/micro_speech/testdata/yes_1000ms.wav"), rights: cc("by/4.0") } },
    { name: "LibriSpeech", kind: "audio", tag: ["transcription", "speech"],
      desc: t("Чтение английских аудиокниг с расшифровками. Подходит для оценки распознавания целых фраз.", "Read English audiobooks paired with transcripts for evaluating full-utterance recognition."),
      records: t("≈ 1 000 часов", "≈1,000 hours"), features: "FLAC · 16 kHz",
      source: "Vassil Panayotov et al. / OpenSLR · LibriVox", license: "CC BY 4.0", url: "https://openslr.org/12",
      preview: { ...audio("librispeech-quilter", "Mister Quilter is the apostle of the middle classes and we are glad to welcome his gospel.",
        "LibriSpeech / LibriVox · 1272-128104-0000",
        "https://huggingface.co/datasets/hf-internal-testing/librispeech_asr_dummy/viewer/clean/validation",
        t("Оригинальная запись FLAC переведена в WAV для плеера.", "The original FLAC clip was converted to WAV for playback.")), rights: cc("by/4.0") } },
    { name: "ESC-10", kind: "audio", tag: ["ambient", "classification"],
      desc: t("Дождь, лай и другие повседневные звуки. Используй готовые фолды, чтобы оценить классификацию звуков.", "Rain, barking, and other everyday sounds. Use the predefined folds to evaluate sound classification."),
      records: t("400 клипов", "400 clips"), features: t("10 классов · 5 с", "10 classes · 5 s"),
      source: "Karol J. Piczak · ESC-50 / Freesound", license: t("ESC-10: CC BY 3.0; исходный звук: CC0", "ESC-10: CC BY 3.0; original recording: CC0"),
      url: "https://github.com/karolpiczak/ESC-50#esc-10-subset",
      preview: { ...audio("esc-rain", t("Дождь по тенту", "Rain on canvas"), "soundmary / Freesound 117625 (CC0) · Karol Piczak, 2-117625-A-10.wav",
        "https://github.com/karolpiczak/ESC-50/blob/master/audio/2-117625-A-10.wav",
        t("Файл ESC-10 приведён к 16 кГц.", "The ESC-10 clip was resampled to 16 kHz.")), rights: cc("by/3.0") } },
    { name: "MPI Sintel", kind: "video", tag: ["flow"],
      desc: t("Последовательности кадров и эталонный оптический поток для оценки движения между кадрами.", "Frame sequences with ground-truth optical flow for evaluating motion between frames."),
      records: t("23 обучающие и 12 тестовых сцен", "23 training and 12 test sequences"), features: t("Кадры и поля потока", "Frames and flow fields"),
      source: "MPI for Intelligent Systems · Butler et al.", license: t("Исследовательские условия MPI; фильм — CC BY 3.0", "MPI research terms; film is CC BY 3.0"),
      url: "https://sintel.is.tue.mpg.de/downloads",
      preview: { kind: "photo", file: asset("sintel-film-frame.jpg"),
        alt: t("Кадр из фильма Sintel", "Frame from the film Sintel"),
        credit: "© Blender Foundation | www.sintel.org · CC BY 3.0",
        url: "https://commons.wikimedia.org/wiki/File:Sintel-screenshot-3.jpg", rights: cc("by/3.0"),
        note: t("Кадр из исходного фильма. Файлы датасета доступны у MPI на отдельных условиях.", "This still is from the source film. MPI provides the dataset under separate terms.") },
      sourceTerms: "https://sintel.is.tue.mpg.de/license" },
    { name: "Bike Sharing", kind: "tables", tag: ["time", "regression"],
      desc: t("Почасовой спрос на велопрокат в Вашингтоне. Проверь, как погода и час влияют на число поездок.", "Hourly bike rental demand in Washington, D.C. Explore the effects of weather and time of day."),
      records: t("17 379 почасовых строк", "17,379 hourly rows"), features: "CSV · 2011–2012",
      source: "Hadi Fanaee-T & João Gama · UCI", license: "CC BY 4.0",
      url: "https://archive.ics.uci.edu/dataset/275/bike+sharing+dataset",
      cover: illustration("bike-cover.jpg", "Capital Bikeshare, a bicycle sharing system regulated in a public place.jpg",
        t("Велосипеды Capital Bikeshare", "Capital Bikeshare bicycles"), "Euan Fisk · Wikimedia Commons · CC BY 2.0", cc("by/2.0")),
      preview: sample("dteday,hr,temp,cnt\n2011-01-01,0,0.24,16\n2011-01-01,1,0.22,40\n2011-01-01,2,0.22,32",
        "Fanaee-T & Gama · UCI · CC BY 4.0", "https://archive.ics.uci.edu/static/public/275/data.csv") },
    { name: "Free Spoken Digit Dataset", kind: "audio", tag: ["speech", "classification"],
      desc: t("Записи английских цифр. Обучи модель распознавать короткие слова и проверь её на другом дикторе.", "Recordings of English digits. Train a recognizer for short words and test it on a different speaker."),
      records: t("3 000 записей", "3,000 recordings"), features: "WAV · 8 kHz",
      source: "Jakobovski / FSDD", license: "CC BY-SA 4.0", url: "https://github.com/Jakobovski/free-spoken-digit-dataset",
      preview: { kind: "audio", label: "seven", file: asset("spoken-seven.wav"), peaks: speechWave, duration: speechDuration,
        credit: "Free Spoken Digit Dataset contributors · 7_jackson_0.wav · CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" } },
    { name: "Moving MNIST", kind: "video", tag: ["video"],
      desc: t("Две цифры движутся по кадру. На первых кадрах можно учиться предсказывать продолжение движения.", "Two digits move across the frame. Use the first frames to learn to predict what comes next."),
      records: t("10 000 последовательностей", "10,000 sequences"), features: t("20 кадров · 64 × 64", "20 frames · 64 × 64"),
      source: "Srivastava, Mansimov & Salakhutdinov · University of Toronto",
      license: t("Лицензия на странице проекта не указана", "No license stated on the project page"),
      url: "https://www.cs.toronto.edu/~nitish/unsupervised_video/",
      preview: { kind: "tiles", files: tiles("motion", "png"), synthetic: true, numbered: true } },
    { name: "Orders · Tensoria", kind: "tables", tag: ["cleaning", "aggregation"],
      desc: t("Учебные заказы с пропуском и дублем. Попробуй фильтрацию и посчитай выручку после очистки.", "Practice orders with a missing value and a duplicate. Try filtering and calculate revenue after cleaning."),
      records: t(`${ORDER_ROWS.length} строк`, `${ORDER_ROWS.length} rows`), features: "CSV · 4",
      source: "Tensoria · Pandas", license: t("Синтетический учебный набор Tensoria", "Synthetic Tensoria teaching dataset"),
      url: new URL("./content/orders.js", import.meta.url).href, preview: demo("csv", ORDER_CSV.trim().split("\n").slice(0, 4).join("\n")), practice: true }
  ];
  const entries = existing.map((entry) => ({
    ...entry,
    kind: entry.cats.includes("cv") ? "images" : entry.cats.includes("nlp") ? "text" : "tables",
    tag: [entry.cats.includes("regression") ? "regression" : "classification"],
    ...details[entry.name]
  }));
  const featured = ["Open Images V7", "Fruits-360", "EuroSAT", "Palmer Penguins", "Titanic", "Wine Quality", "Iris", "MPI Sintel", "Bike Sharing", "Orders · Tensoria"];
  const all = entries.concat(extra);
  return { kinds, tags, entries: featured.map((name) => all.find((entry) => entry.name === name))
    .concat(all.filter((entry) => !featured.includes(entry.name))) };
}
