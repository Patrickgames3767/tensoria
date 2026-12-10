import { courseLesson, lessonQuiz, lessonPrediction } from "./lesson-kit.js?v=34";
import { CAPSTONE_STARTER, CAPSTONE_DOCKERFILE, CAPSTONE_REQUIREMENTS } from "./capstone.js?v=34";

const OPS_ARTIFACT = `import json
from pathlib import Path

path = Path("model.json")
artifact = {"w": 2., "b": 1., "version": "dry-v1", "input": "thickness_mm"}
path.write_text(json.dumps(artifact, allow_nan=False), encoding="utf-8")
`;
const OPS_QUANT = `weights = [1., .34, -.66]

def quantize(weights, scale):
    return [max(-127, min(127, round(w / scale))) for w in weights]
`;
const OPS_API = `from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field

app = FastAPI()

class Reading(BaseModel):
    thickness: float = Field(gt=0, le=10, allow_inf_nan=False)

@app.post("/predict")
def predict(reading: Reading):
    return {"minutes": 2 * reading.thickness + 1, "model": "dry-v1"}
`;
const OPS_RELEASE = `from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

def service(model):
    app = FastAPI()

    @app.get("/health")
    def health():
        return {"alive": True}

    @app.get("/ready")
    def ready():
        if model is None:
            raise HTTPException(503, "Model unavailable")
        return {"ready": True, "model": model["version"]}

    return app
`;
const OPS_MONITOR = `from math import ceil
from statistics import mean

reference = [1, 2, 3]
current = [3, 4, 5]
latencies_ms = [11, 12, 12, 14, 31]

def percentile95(values):
    return sorted(values)[ceil(.95 * len(values)) - 1]
`;
const OPS_EVAL = `from statistics import mean

train_y = [3, 5, 7, 9]
truth = [15, 18]
line_predictions = [15, 17]

def mae(actual, predicted):
    return mean(abs(a-b) for a,b in zip(actual, predicted, strict=True))
`;

export function engineeringLessons(ru) {
  const t = (r, e) => ru ? r : e;
  const q = lessonQuiz;
  const setup = "https://fastapi.tiangolo.com/tutorial/testing/";
  const lesson = (mode, prediction, config) => {
    const visual = { x: "engineering", o: { mode } };
    const [opening, principle, extra, closing] = config.flow;
    return courseLesson({ ...config, visual, flow: [opening, principle,
      lessonPrediction(prediction, t("Проверьте правило на числах из примера.", "Check the rule against the example numbers.")),
      { ...visual, wide: true, cap: config.caption }, extra, ...(closing ? [closing] : [])
    ] });
  };
  const test = t("Подтвердите результат запуском.", "Verify the result by running the code.");
  return [
    lesson("artifact", q(t("Что нужно загрузить вместе с числами w и b?", "What should travel with w and b?"),
      [t("Версию и схему входного признака", "The version and input feature schema"), t("Только имя автора", "Only the author’s name")], 0,
      t("Схема фиксирует смысл, порядок и единицы входа, версия связывает артефакт с обучением.", "The schema records feature meaning, order, and units. Version links the artifact to training.")), {
      title: t("Сохранение и версия модели", "Model artifacts and versioning"), blurb: t("Восстанавливаем тот же прогноз после перезапуска", "Reproduce the prediction after a restart"),
      flow: [t("Вы обучили модель сушки в ноутбуке. Сервис запустится в другом процессе. Какие данные и правила должны совпасть, чтобы для толщины 5 мм он вернул те же 11 минут?",
        "You trained the drying model in a notebook. The service runs in another process. Which data and rules must match to return the same 11 minutes for 5 mm?"),
      t("Для линейной модели достаточно w, b и правила ŷ = wx + b, если указаны единицы входа и версия. JSON хорошо подходит для нескольких чисел. Для нейросети state_dict хранит тензоры, а архитектура и preprocessing поставляются рядом.",
        "A line needs w, b and ŷ = wx + b, with feature units and version. JSON works for a few numbers. A neural-network state_dict stores tensors, with architecture and preprocessing supplied separately."),
      t("Форматы обмена наподобие ONNX полезны, когда модель запускают в другой среде. Сравните результаты на контрольных входах до выпуска, а также проверьте формы и допуск ошибок. В журнале сохраняйте версию модели, конфигурацию и разбиение.",
        "Interchange formats such as ONNX help when serving in a different runtime. Compare both runtimes on control inputs before release, including shapes and numerical tolerance. Record the model version, configuration, and split.")],
      caption: t("Переключите версию. Входы одинаковые, изменились сохранённые коэффициенты.", "Switch versions. Inputs stay fixed and the saved coefficients change."),
      code: { file: "artifact.py", source: OPS_ARTIFACT + 'loaded = json.loads(path.read_text(encoding="utf-8"))\nprint(loaded["w"] * 5 + loaded["b"], loaded["version"])',
        output: "11.0 dry-v1", note: t("allow_nan=False запрещает нестандартные NaN и Infinity при сохранении.", "allow_nan=False rejects nonstandard NaN and Infinity on serialization.") },
      lab: ["artifact_version.py", t("Прочитайте model.json и напечатайте версию dry-v1.", "Read model.json and print version dry-v1."), OPS_ARTIFACT + "# TODO\n", "dry-v1",
        t("json.loads преобразует текст в словарь.", "json.loads converts JSON text to a dictionary.")],
      quiz: [q(t("Толщину заменили с мм на см. Что сделать до запуска старой модели?", "Thickness units changed from mm to cm. What must happen before using the old model?"),
        [t("Преобразовать значения к мм или выпустить совместимую новую модель", "Convert to mm or release a compatible new model"), t("Послать исходное значение без изменений", "Pass the numeric value unchanged")], 0,
        t("Размерность входа входит в контракт признака и сказывается на прогнозе.", "Feature units are part of the contract and affect predictions."))],
      challenge: [t("Проверка round-trip", "Round-trip check"), t("Загрузите сохранённую модель и сравните её прогнозы с исходным словарём на толщинах 1, 3 и 5.", "Reload the artifact and compare with the original model at thicknesses 1, 3, and 5."),
        "artifact, path", t("Напечатайте True.", "Print True."), test,
        [t("Посчитайте оба списка прогнозов по одной формуле.", "Calculate both prediction lists using the same rule."), t("Проверьте равенство списков.", "Compare the lists.")],
        "artifact_check.py", OPS_ARTIFACT + "# TODO\n", "True"],
      points: [t("Версия и входная схема — часть модели. Далее сравним точность выбранного представления чисел.", "Version and input schema travel with the model. Next, compare numerical representations.")], libs: ["Python"], docs: [["Python · JSON", "https://docs.python.org/3/library/json.html"]]
    }),
    lesson("quantize", q(t("При шаге 0,1 число 0,34 восстанавливается как…", "At scale 0.1, 0.34 is reconstructed as…"), ["0.3", "0.34", "0.4"], 0,
      t("round(0,34 / 0,1) = 3, затем умножаем на 0,1.", "round(0.34 / 0.1) = 3, then multiply by 0.1.")), {
      title: t("Оптимизация инференса", "Inference optimization"), blurb: t("Сравниваем компактность и ошибку после округления", "Compare compactness with rounding error"),
      flow: [t("Сервис отвечает верно, но память и задержка ограничены. Сначала измерьте базовый размер, пропускную способность и p95. Затем поменяйте только одну часть и проверьте качество на прежнем holdout.",
        "The service gives correct results but memory and latency are limited. Measure baseline size, throughput, and p95. Then change one part and evaluate on the same holdout."),
      t("В упрощённой симметричной квантизации q = clip(round(w/s), −127, 127), а ŵ = q × s. При s=0,1 вес 0,34 становится целым 3 и восстанавливается в 0,3. Большой шаг теряет точность, слишком маленький может вызывать насыщение.",
        "In simple symmetric quantization, q = clip(round(w/s), −127, 127) and ŵ = q × s. At s=0.1, weight 0.34 becomes integer 3 and reconstructs to 0.3. A coarse scale loses precision while a tiny scale can cause clipping."),
      t("Реальный выигрыш зависит от операций и поддержки целочисленных ядер. Наш пример измеряет ошибку представления. Батчинг повышает пропускную способность, но ожидание батча иногда повышает задержку отдельного запроса.",
        "Actual speed depends on supported integer kernels and operations. This example measures representation error. Batching increases throughput but waiting for a batch can increase per-request latency.")],
      caption: t("Сравните шаги 0,01, 0,1 и 0,5 на одних весах.", "Compare scales 0.01, 0.1, and 0.5 on the same weights."),
      code: { file: "int8_demo.py", source: OPS_QUANT + 's = .1\nq = quantize(weights, s)\nrestored = [round(v*s, 2) for v in q]\nprint(q)\nprint(restored)', output: "[10, 3, -7]\n[1.0, 0.3, -0.7]",
        note: t("Список целых в Python не имитирует выигрыш памяти или ядро int8. Здесь видна арифметика квантизации.", "Python integers expose the arithmetic. Memory and kernel throughput require an actual int8 representation.") },
      lab: ["quantized_error.py", t("Сравните веса со значениями после q × 0,1. Напечатайте максимальную ошибку 0.04.", "Compare weights with q × 0.1 and print the maximum error of 0.04."),
        OPS_QUANT + "# TODO\n", "0.04", t("Сравните элементы попарно и возьмите максимум модуля.", "Compare values pairwise and take the largest absolute difference.")],
      quiz: [q(t("Как сравнивать задержку двух сборок?", "How do you compare latency of two builds?"),
        [t("На одинаковых запросах и условиях", "Under the same inputs and conditions"), t("По одному произвольному запуску", "Using one arbitrary run")], 0,
        t("Учитывайте прогрев, нагрузку, окружение и перцентили, а также изменение качества.", "Control warm-up, workload, environment, and percentiles, and check model quality too."))],
      challenge: [t("Мелкий шаг", "Finer scale"), t("Квантуйте веса шагом 0,01 и вычислите максимальную ошибку с округлением.", "Quantize weights at scale 0.01 and print the rounded maximum error."),
        "weights", t("Напечатайте 0.0.", "Print 0.0."), test, [t("Все числа в окне int8 при этом шаге.", "All scaled values fit within the chosen integer range."), t("Округлите только вывод сравнения.", "Round only the reported error.")],
        "fine_scale.py", OPS_QUANT + "# TODO\n", "0.0"],
      points: [t("Оптимизация требует проверки качества и измерения на целевом железе. Далее зафиксируем API модели.", "Optimization needs a quality check and target-device benchmarks. Next, define the model API.")], libs: ["Python"],
      docs: [["PyTorch · Quantization", "https://docs.pytorch.org/docs/stable/quantization.html"]]
    }),
    lesson("contract", q(t("Какой код получит запрос с толщиной 0 при Field(gt=0)?", "What status does thickness 0 get under Field(gt=0)?"), ["200", "422", "500"], 1,
      t("FastAPI отклоняет невалидное тело до вызова предсказания.", "FastAPI rejects the invalid body before invoking prediction.")), {
      title: t("ML API через FastAPI", "An ML API with FastAPI"), blurb: t("Проверяем контракт, прогноз и ошибки", "Validate the contract, predictions, and errors"),
      flow: [t("К модели обращается другой процесс. Клиенту важно понять формат входа и отличить ошибку своего запроса от сбоя сервиса.",
        "Another process calls the model. The client needs a request format and a clear distinction between invalid input and a service failure."),
      t("POST /predict получает JSON. Pydantic проверяет наличие thickness и допустимый диапазон 0 < thickness ≤ 10. Модель выдаёт минуты и версию артефакта. Для thickness=3 формула даёт 2×3+1=7.",
        "POST /predict receives JSON. Pydantic checks thickness and its range 0 < thickness ≤ 10. The service returns minutes and an artifact version. At thickness=3, the model gives 2×3+1=7."),
      t("TestClient вызывает приложение без сетевого сервера. Проверяйте успешный ответ, отсутствующий признак и выход за разрешённый диапазон. Модель загружается один раз при старте, а не читается заново для каждого запроса.",
        "TestClient calls the application without a network server. Check success, missing features, and out-of-range values. Load the model at startup once rather than reading it per request.")],
      caption: t("Сравните валидный объект с нулевой толщиной и отсутствующим полем.", "Compare valid input with zero thickness and a missing field."),
      code: { file: "request.py", source: OPS_API + 'with TestClient(app) as client:\n    response = client.post("/predict", json={"thickness":3})\n    bad = client.post("/predict", json={"thickness":0})\n    print(response.json())\n    print(bad.status_code)',
        output: "{'minutes': 7.0, 'model': 'dry-v1'}\n422", note: t("Установите fastapi и httpx для запуска теста.", "Install fastapi and httpx to run this test.") },
      lab: ["contract_check.py", t("Проверьте, что при толщине 5 API возвращает minutes = 11.0. Напечатайте это число.", "Check that thickness 5 returns minutes = 11.0. Print the value."),
        OPS_API + "# TODO\n", "11.0", t("Прочитайте response.json()['minutes'].", "Read response.json()['minutes'].")],
      quiz: [q(t("Когда загружать модель для API?", "When should the API load its model?"), [t("При старте процесса", "At process startup"), t("После каждого JSON-запроса", "After every JSON request")], 0,
        t("Один экземпляр модели обслуживает много запросов. Это уменьшает лишний ввод-вывод.", "One model instance serves multiple requests, avoiding repeated file reads."))],
      challenge: [t("Проверка ошибочного поля", "Validate a wrong key"), t("Отправьте {'width': 3} вместо {'thickness': 3}. Напечатайте код ответа.", "Send {'width': 3} instead of {'thickness': 3}. Print the response status."),
        "POST /predict", t("Напечатайте 422.", "Print 422."), test, [t("Это поле не заменяет thickness.", "width does not satisfy the thickness field."), t("Печатайте response.status_code.", "Print response.status_code.")],
        "bad_request.py", OPS_API + "# TODO\n", "422"],
      local: setup, points: [t("API задаёт входные границы и версию ответа. Далее включим проверку готовности при выпуске.", "An API defines input boundaries and response version. Next, add deployment readiness.")], libs: ["FastAPI", "httpx"], docs: [["FastAPI · Testing", setup]]
    }),
    lesson("release", q(t("Что должен сказать /ready, если процесс жив, а модель не загрузилась?", "What should /ready return if the process lives but model loading failed?"),
      ["200", "422", "503"], 2, t("Трафик следует направить только в готовый экземпляр.", "Send traffic only to ready instances.")), {
      title: t("Развёртывание ML-приложения", "Deploy an ML application"), blurb: t("Упаковываем среду и переключаем версию по готовности", "Package the environment and route to a ready release"),
      flow: [t("Сервис работает локально, но при выпуске должен запускаться с теми же версиями библиотек и артефактом. Контейнерный образ фиксирует содержимое, а конфигурация окружения задаётся при запуске.",
        "The service runs locally, but a release must start with the same dependencies and artifact. A container image packages the contents, and runtime configuration is supplied when it starts."),
      t("В Dockerfile используйте базовый Python-образ, WORKDIR, установку зависимостей, COPY приложения и артефакта, затем CMD с uvicorn. Слушайте 0.0.0.0 внутри контейнера. Для локальной проверки публикуйте порт на 127.0.0.1. При публичном выпуске TLS и доступ настраивает инфраструктура.",
        "A Dockerfile specifies a Python base, WORKDIR, dependency installation, application and artifact COPY, then a uvicorn CMD. Bind to 0.0.0.0 inside the container. Publish to 127.0.0.1 during local testing. Public deployments set up TLS and access in their infrastructure."),
      t("Разведите /health и /ready. Первый отвечает за жизнь процесса. Второй показывает, готов ли он выдавать прогнозы. Перед переключением трафика проверьте /ready и контрольный прогноз, сохраните предыдущую версию для отката.",
        "Separate /health from /ready. The first reports a live process, and the second reports whether it can predict. Before shifting traffic, probe readiness and a known prediction, and keep the previous version for rollback."),
      t("Для итогового проекта проверьте локальный путь `uvicorn app:app --host 127.0.0.1 --port 8000`. Контейнерный путь использует `docker build -t drying:v1 .` и `docker run --rm -p 127.0.0.1:8000:8000 drying:v1` из каталога проекта.",
        "For the capstone, test the local path with `uvicorn app:app --host 127.0.0.1 --port 8000`. For a container, run `docker build -t drying:v1 .` and `docker run --rm -p 127.0.0.1:8000:8000 drying:v1` in the project directory.")],
      caption: t("Отключите артефакт. Процесс остаётся жив, но готовность и прогноз сменят статус.", "Make the artifact unavailable. The process stays alive while readiness and prediction change status."),
      code: { file: "readiness.py", source: OPS_RELEASE + 'with TestClient(service(None)) as client:\n    print(client.get("/health").status_code, client.get("/ready").status_code)\nwith TestClient(service({"version": "dry-v1"})) as client:\n    print(client.get("/ready").json())',
        output: "200 503\n{'ready': True, 'model': 'dry-v1'}", note: t("TestClient проверяет маршруты отдельно от сетевой конфигурации.", "TestClient verifies routes separately from network configuration.") },
      lab: ["live_ready.py", t("Запросите /ready у экземпляра с моделью dry-v2. Напечатайте код 200.", "Probe /ready on an instance with model dry-v2. Print status 200."),
        OPS_RELEASE + "# TODO\n", "200", t("В service передайте словарь с version.", "Pass a version dictionary to service.")],
      quiz: [q(t("Когда переключить трафик на новый контейнер?", "When should traffic switch to the new container?"),
        [t("После ready и контрольного запроса", "After readiness and a control request"), t("Сразу после сборки", "Immediately after building the image")], 0,
        t("Корректный запуск процесса ещё не гарантирует, что модель готова к прогнозам.", "A live process can still be unable to serve model predictions."))],
      challenge: [t("Сценарий отказа", "Failure scenario"), t("Проверьте готовность до загрузки модели и после. Напечатайте коды в одной строке.", "Probe readiness before and after the model is available. Print the statuses in one line."),
        "/ready", t("Напечатайте 503 200.", "Print 503 200."), test, [t("Соберите два разных экземпляра приложения.", "Create two application instances."), t("TestClient открывайте отдельно для каждого.", "Open a separate TestClient for each.")],
        "readiness_transition.py", OPS_RELEASE + "# TODO\n", "503 200"],
      local: setup, points: [t("Версия, готовность и проверяемый откат образуют путь выпуска. Дальше измерим состояние после запуска.", "Versioning, readiness, and a tested rollback form the release path. Next, measure what happens after launch.")], libs: ["FastAPI", "Docker", "Uvicorn"],
      docs: [["FastAPI · Containers", "https://fastapi.tiangolo.com/deployment/docker/"], ["Dockerfile overview", "https://docs.docker.com/build/concepts/dockerfile/"]]
    }),
    lesson("drift", q(t("Что означает рост средней толщины с 2 до 4 без новых меток?", "What does a mean thickness shift from 2 to 4 show without labels?"),
      [t("Сдвиг признака, качество ещё неизвестно", "Feature drift, quality still unknown"), t("MAE точно удвоилось", "MAE surely doubled")], 0,
      t("Для ошибки нужны реальные цели. Сдвиг признака лишь повод собрать данные и проверить.", "Error measurement needs real targets. An input shift is a reason to collect them and investigate.")), {
      title: t("MLOps, мониторинг и эксперименты", "MLOps, monitoring, and experiments"), blurb: t("Различаем сбой сервиса, сдвиг данных и падение качества", "Distinguish outages, input drift, and quality regressions"),
      flow: [t("Через неделю сервис жив и отвечает быстро, но на производстве изменились детали. Операционные метрики и качество прогноза могут меняться независимо.",
        "A week later the service is live and fast, but different parts enter production. Operational health and model quality can change independently."),
      t("Сохраняйте доступную статистику: количество запросов, ошибки, задержки, агрегаты признаков, версия модели. При появлении меток оцените MAE по той же единице, что в отчёте. Разница средних 4 − 2 = 2 описывает изменение окна, которое стоит подтвердить на большем числе наблюдений.",
        "Record request counts, errors, latency, aggregate feature statistics, and model version. Once labels arrive, evaluate MAE in the same units as the training report. A mean shift of 4 − 2 = 2 describes this window and needs confirmation with more observations."),
      t("Эксперимент должен хранить конфигурацию, версию данных, разбиение, гиперпараметры, метрики и артефакт. Тогда можно повторить сравнение и понять причину изменения. Старайтесь агрегировать телеметрию, чтобы не хранить полные запросы без необходимости.",
        "Save configuration, data version, split, parameters, metrics, and artifact with the experiment. This allows repeatable comparisons and diagnosis. Aggregate telemetry so raw requests are retained only when needed.")],
      caption: t("Сравните опорное окно со стабильным и сдвинутым. Во всех трёх по три наблюдения.", "Compare the reference, stable, and shifted windows. Each contains three observations."),
      code: { file: "observe.py", source: OPS_MONITOR + 'print(mean(current) - mean(reference))\nprint(percentile95(latencies_ms))',
        output: "2\n31", note: t("Используем ближайший ранг p95: для пяти наблюдений это пятое по порядку значение. Отмечайте размер окна.", "Use the nearest-rank p95: for five observations that is the fifth sorted value. Report the window size.") },
      lab: ["latency.py", t("Рассчитайте p95 для latencies_ms. Напечатайте 31.", "Calculate p95 of latencies_ms. Print 31."),
        OPS_MONITOR + "# TODO\n", "31", t("Примените percentile95 к списку.", "Apply percentile95 to the list.")],
      quiz: [q(t("Какие данные нужны, чтобы установить падение качества регрессии?", "What is needed to confirm a regression quality decline?"),
        [t("Реальные цели для соответствующих прогнозов", "Observed outcomes matched to predictions"), t("Только модельный номер версии", "Only the model version")], 0,
        t("MAE измеряется по парам прогнозов и наблюдаемых значений.", "MAE requires matched predictions and observations."))],
      challenge: [t("Сигнал в журнале", "Log a drift signal"), t("Выведите компактный JSON с версией dry-v1 и сдвигом среднего. Ключи model и drift идут именно в этом порядке.",
        "Emit compact JSON with model version dry-v1 and mean shift. Put model before drift."),
        "reference, current", t('Ожидается {"model":"dry-v1","drift":2}.', 'Expected output is {"model":"dry-v1","drift":2}.'),
        test, [t("Вычислите средние двух списков.", "Calculate both means."), t("Используйте json.dumps с separators=(',', ':').", "Use json.dumps with separators=(',', ':').")],
        "drift_log.py", OPS_MONITOR + "import json\n# TODO\n", '{"model":"dry-v1","drift":2}'],
      points: [t("Отдельно измеряйте доступность, дрейф и качество. Эти измерения войдут в итоговый проект.", "Measure availability, drift, and quality separately. Use these measurements in the capstone.")], libs: ["Python"],
      docs: [["MLflow · Tracking", "https://mlflow.org/docs/latest/ml/tracking/"]]
    }),
    lesson("capstone", q(t("Как сравнить модель с базовым прогнозом?", "How should the model be compared with the baseline?"),
      [t("Обучить обе на train и измерить одну метрику на test", "Fit both on train and use the same test metric"), t("Подобрать базовое среднее на test", "Estimate the baseline mean from test")], 0,
      t("Это сравнение имитирует ответы на ранее неизвестных наблюдениях.", "That comparison simulates predictions on unseen observations.")), {
      title: t("Итоговый AI-проект: сервис прогноза", "AI capstone: a prediction service"), blurb: t("Собираем обучаемую модель, API, оценку и выпуск", "Assemble a trained model, API, evaluation, and release"),
      flow: [t("Мастерской нужен ответ до начала сушки: сколько минут займёт деталь заданной толщины. Реализуйте сервис, который учится на примерах, сохраняет версию и отказывает на некорректном вводе.",
        "A workshop wants an estimate before drying starts. Build a service that trains on examples, preserves its model version, and rejects invalid input."),
      t("Сначала обучите линейную регрессию на четырёх строках TRAIN и сохраните JSON. Для обучения по наименьшим квадратам используйте w = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)² и b = ȳ − wx̄. У учебных строк x̄=2,5, ȳ=6, числитель 10, знаменатель 5, значит w=2 и b=1.",
        "Fit a line on the four TRAIN rows and save JSON. Least squares uses w = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)² and b = ȳ − wx̄. In this example x̄=2.5, ȳ=6, numerator 10, and denominator 5, so w=2 and b=1."),
      t("Отправьте два запроса из TEST. Сравните MAE с постоянным прогнозом, оценённым на TRAIN. Шаблон проверяет правильный /ready, ответ 422 на неверную толщину и обе метрики. Затем запустите приложение в новом процессе, используя сохранённый артефакт.",
        "Call the API for both TEST inputs. Compare MAE with a constant prediction fit on TRAIN. The starter checks readiness, a 422 for invalid thickness, and both metrics. Then serve the application in a new process using the saved artifact."),
      t("Для сдачи приложите команды запуска и короткую карточку модели: назначение, данные и разбиение, метрики, ограничения, мониторинг задержки и дрейфа. Это синтетический сценарий с одним признаком. Для практического выпуска нужны данные реального процесса и проверка разных серий деталей.",
        "Submit launch commands and a short model card: purpose, data and split, metrics, limitations, and latency/drift monitoring. The sample uses one feature and synthetic data. A real release needs measured drying data and checks across different part batches.")],
      caption: t("Сравните прогноз регрессии и константу на одних данных. Маленький TEST полезен для проверки кода, но недостаточен для оценки реального цеха.",
        "Compare regression and the baseline on the same rows. The tiny TEST checks the workflow, while production quality would require more evidence."),
      code: { file: "eval_report.py", source: OPS_EVAL + 'constant = [mean(train_y)] * len(truth)\nprint(mae(truth, constant), mae(truth, line_predictions))',
        output: "10.5 0.5", note: t("Пример показывает контракт оценки. В проекте получите line_predictions из своего API.", "This demonstrates the evaluation contract. Your project obtains line_predictions from its API.") },
      lab: ["baseline_report.py", t("Вычислите MAE базовой модели на двух test-строках. Напечатайте 10.5.", "Compute the baseline MAE on both test rows. Print 10.5."),
        OPS_EVAL + "# TODO\n", "10.5", t("Постоянный прогноз — среднее train_y.", "The constant prediction is the mean of train_y.")],
      quiz: [q(t("Что входит в воспроизводимую сдачу проекта?", "What belongs in a reproducible capstone submission?"),
        [t("Код обучения, артефакт, API, команды и отчёт", "Training code, artifact, API, commands, and report"), t("Один скриншот успешного ответа", "One screenshot of a successful response")], 0,
        t("Комплект позволяет повторить обучение и проверить прогноз в новом процессе.", "The package lets someone retrain the model and verify predictions in a fresh process."))],
      challenge: [t("Сервис времени сушки", "Drying time service"), t("Реализуйте train, build_app и evaluate в скачанном шаблоне. Запустите python app.py и проверьте результат перед выпуском.", "Implement train, build_app, and evaluate in the downloaded starter. Run python app.py and verify its checks before serving."),
        "TRAIN, TEST", t("Пройдите три проверки шаблона и получите CAPSTONE OK. Подготовьте команды запуска и карточку модели.", "Pass the starter checks and obtain CAPSTONE OK. Prepare launch commands and a model card."),
        t("Оценка test проводится на уже обученной модели через HTTP-контракт.", "Evaluate test on the trained model through the HTTP contract."),
        [t("Отделите вычисление коэффициентов от чтения артефакта.", "Separate coefficient fitting from loading the artifact."),
          t("Создайте два маршрута и рассчитайте обе MAE в evaluate.", "Add the two routes and calculate both MAEs in evaluate."),
          t("После проверок используйте uvicorn app:app и повторите два запроса вне TestClient.", "After checks, run uvicorn app:app and make two requests outside TestClient.")],
        "app.py", CAPSTONE_STARTER, "CAPSTONE OK"],
      files: [["Dockerfile", CAPSTONE_DOCKERFILE], ["requirements.txt", CAPSTONE_REQUIREMENTS]],
      local: setup, points: [t("Готовый проект включает обученную модель, воспроизводимый сервис, сравнение с базовым прогнозом и план наблюдения.", "A finished project includes a trained model, reproducible service, baseline comparison, and monitoring plan.")], libs: ["Python", "FastAPI"],
      docs: [["FastAPI · Testing", setup], ["FastAPI · Containers", "https://fastapi.tiangolo.com/deployment/docker/"]]
    })
  ];
}
