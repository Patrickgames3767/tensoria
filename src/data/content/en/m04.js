// MODULE 4 — Machine Learning Fundamentals (EN) — manifest, content in preparation
export const M04 = {
  title: "Machine Learning Fundamentals", phase: 1, ready: false, prereq: [0, 1],
  blurb: "The first model: features, losses, gradients, validation",
  about: "How does a program learn from examples? This module builds the theory honestly: features and labels, loss functions, gradient descent as a learning rule, and the train/test discipline that keeps metrics honest — then your first scikit-learn models.",
  outcomes: ["Frame any problem as X and y", "Understand how loss + gradients = learning", "Train linear models and kNN with scikit-learn", "Validate honestly with train/test splits", "Read precision, recall and confusion matrices"],
  prereqs: ["NumPy statistics", "Pandas basics", "The derivative as a slope"],
  tech: ["scikit-learn", "NumPy", "pandas"],
  project: { name: "House Price Prediction", desc: "The classic regression: clean features, train, validate and honestly report a model on real housing data." },
  lessons: [
    { title: "Introduction to ML", blurb: "Features, labels, tasks — the vocabulary" },
    { title: "How Machines Learn", blurb: "Loss, gradients and the learning loop" },
    { title: "Linear Regression", blurb: "Fit a line — by hand and by sklearn" },
    { title: "Loss Functions", blurb: "MSE, MAE and what they optimize" },
    { title: "Gradient Descent", blurb: "The learning rule behind every model" },
    { title: "First Model with Scikit-learn", blurb: "The fit/predict/predict workflow" },
    { title: "Classification", blurb: "kNN, decision boundaries, logistic regression" },
    { title: "Model Evaluation", blurb: "Train/test, cross-validation, confusion matrix" }
  ]
};
