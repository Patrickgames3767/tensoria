// MODULE 2 — Pandas & Data Analysis (EN) — manifest, content in preparation
export const M02 = {
  title: "Pandas & Data Analysis", phase: 0, ready: false,
  blurb: "Tables: load, clean, transform and explore",
  about: "Real data arrives as tables — messy, incomplete, unsorted. Pandas is the working environment of every data scientist: this module takes you from loading a CSV to a full exploratory analysis you can defend.",
  outcomes: ["Load datasets from CSV files and inspect them", "Select, filter and sort with confidence", "Clean missing values and duplicated rows", "Group and aggregate with groupby", "Run a full exploratory data analysis"],
  prereqs: ["NumPy arrays and masks", "Python dictionaries and lists"],
  tech: ["pandas", "NumPy"],
  project: { name: "Sales Data Analysis", desc: "A complete EDA of a sales table: revenue dynamics, top products, cohort behavior — every claim backed by a number." },
  lessons: [
    { title: "Introduction to Pandas", blurb: "Series, DataFrame, index — the anatomy of a table" },
    { title: "Loading Datasets", blurb: "CSV, JSON, url — read and inspect raw data" },
    { title: "Data Selection", blurb: "loc, iloc, boolean filters and sorting" },
    { title: "Data Cleaning", blurb: "Missing values, duplicates and dtypes" },
    { title: "Data Manipulation", blurb: "groupby, merge, apply — the transformation toolkit" },
    { title: "Exploratory Data Analysis", blurb: "Question → chart → answer, the honest way" }
  ]
};
