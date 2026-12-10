import { mlBasics } from "../ml-basics.js?v=34";
export const M04 = {
  title: "Machine Learning Fundamentals", phase: 1, ready: true, prereq: [0, 1],
  blurb: "The first model: features, losses, gradients, validation",
  about: "How does a program learn from examples? This module builds the theory honestly: features and labels, loss functions, gradient descent as a learning rule, and the train/test discipline that keeps metrics honest — then your first scikit-learn models.",
  outcomes: ["Choose available features and a target", "Calculate a gradient descent update", "Fit linear regression in scikit-learn", "Evaluate a model on held-out data", "Interpret precision and recall"],
  prereqs: ["NumPy statistics", "Pandas basics"],
  tech: ["scikit-learn", "NumPy", "pandas"],
  project: { name: "Drying Time Prediction", desc: "Fit a regression model and compare it with a constant predictor on held-out observations." },
  lessons: mlBasics(false)
};
