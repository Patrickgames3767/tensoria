import { engineeringLessons } from "../engineering-lessons.js?v=34";
export const M11 = {
  title: "Deployment, MLOps & Capstone", phase: 4, ready: true, prereq: [3, 6, 9],
  blurb: "Ship it: APIs, containers, monitoring and responsibility",
  about: "Save a trained model, serve it through FastAPI, verify deployment readiness, and monitor quality after launch.",
  outcomes: ["Serialize and version models", "Measure quantization error and batching trade-offs", "Wrap a model with FastAPI", "Check container readiness", "Write a model card and monitoring plan"],
  prereqs: ["Any trained model from this track", "Basic command line comfort"],
  tech: ["FastAPI", "Docker", "Uvicorn"],
  project: { name: "Drying Time Prediction Service", desc: "Train a model, test its FastAPI interface, and prepare a reproducible release with a model card.", workspace: 12 },
  lessons: engineeringLessons(false)
};
