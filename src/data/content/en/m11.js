// MODULE 11 — Deployment, MLOps & Final Engineering (EN) — manifest, content in preparation
export const M11 = {
  title: "Deployment, MLOps & Final Engineering", phase: 4, ready: false, prereq: [6],
  blurb: "Ship it: APIs, containers, monitoring and responsibility",
  about: "A model in a notebook is a hobby; behind an endpoint it's a product. The final module covers the engineering that makes AI real: serialization, optimization, APIs, containers, monitoring — and the responsible-AI practice that keeps products honest.",
  outcomes: ["Serialize and version models properly", "Optimize inference: quantization, batching", "Wrap a model in a production API", "Deploy with containers and monitor drift", "Write model cards and think about fairness"],
  prereqs: ["Any trained model from this track", "Basic command line comfort"],
  tech: ["FastAPI", "Docker", "ONNX"],
  project: { name: "Deploy Your Own AI Model", desc: "Take one model from this track behind a real HTTPS endpoint — containerized, monitored, answering in real time." },
  lessons: [
    { title: "Saving & Loading Models", blurb: "state_dict, ONNX, versioning" },
    { title: "Model Optimization", blurb: "Quantization, pruning, latency budgets" },
    { title: "Building AI APIs", blurb: "FastAPI endpoints around inference" },
    { title: "Deployment", blurb: "Docker, cloud, HTTPS" },
    { title: "MLOps", blurb: "Pipelines, drift, monitoring" },
    { title: "Responsible AI", blurb: "Model cards, fairness, honest limits" }
  ]
};
