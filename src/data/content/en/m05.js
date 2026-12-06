// MODULE 5 — Advanced Machine Learning & Data Engineering (EN) — manifest, content in preparation
export const M05 = {
  title: "Advanced ML & Data Engineering", phase: 1, ready: false, prereq: [3],
  blurb: "Unsupervised learning, ensembles and feature craft",
  about: "Beyond the first model: finding structure without labels, growing decision forests, boosting weak learners into strong ones — and the feature engineering that often matters more than the algorithm choice.",
  outcomes: ["Cluster data with K-Means and DBSCAN", "Understand trees, forests and gradient boosting", "Engineer features that carry signal", "Tune and select models without fooling yourself", "Know when classical ML is enough"],
  prereqs: ["Train/test discipline", "Scaling and distances", "The bias/variance tradeoff"],
  tech: ["scikit-learn", "pandas", "NumPy"],
  project: { name: "Customer Segmentation", desc: "Split customers into behavior groups with K-Means and describe each segment in business terms." },
  lessons: [
    { title: "Unsupervised Learning", blurb: "Structure without labels" },
    { title: "K-Means & DBSCAN", blurb: "Centroids, density, choosing k" },
    { title: "Decision Trees & Random Forest", blurb: "Rules, splits and ensembles" },
    { title: "Gradient Boosting", blurb: "Weak learners correcting each other" },
    { title: "Feature Engineering", blurb: "The craft that beats algorithms" },
    { title: "Model Optimization", blurb: "Pipelines, search and honest tuning" }
  ]
};
