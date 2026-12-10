import { mlAdvanced } from "../ml-advanced.js?v=34";
export const M05 = {
  title: "Advanced ML & Data Engineering", phase: 1, ready: true, prereq: [3],
  blurb: "Unsupervised learning, ensembles and feature craft",
  about: "Beyond the first model: finding structure without labels, growing decision forests, boosting weak learners into strong ones — and the feature engineering that often matters more than the algorithm choice.",
  outcomes: ["Cluster data with K-Means and DBSCAN", "Understand trees, forests and gradient boosting", "Engineer features that carry signal", "Tune and select models without fooling yourself", "Know when classical ML is enough"],
  prereqs: ["Train, validation, and test splits", "Held-out model evaluation"],
  tech: ["scikit-learn", "pandas", "NumPy"],
  project: { name: "Customer Segmentation", desc: "Split customers into behavior groups with K-Means and describe each segment in business terms." },
  lessons: mlAdvanced(false)
};
