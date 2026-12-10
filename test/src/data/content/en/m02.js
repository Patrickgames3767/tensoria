import { pandasIntro } from "../pandas-intro.js?v=34";
import { pandasLessons } from "../pandas-lessons.js?v=34";

export const M02 = {
  title: "Pandas & Data Analysis", phase: 0, ready: true, prereq: [0],
  blurb: "Tables: load, clean, transform and explore",
  about: "Real data arrives as tables — messy, incomplete, unsorted. Pandas is the working environment of every data scientist: this module takes you from loading a CSV to a full exploratory analysis you can defend.",
  outcomes: ["Load datasets from CSV files and inspect them", "Select, filter and sort with confidence", "Clean missing values and duplicated rows", "Group and aggregate with groupby", "Run a full exploratory data analysis"],
  prereqs: ["NumPy arrays and masks", "Python dictionaries and lists"],
  tech: ["pandas", "Matplotlib"],
  project: { name: "Shop Revenue Analysis", desc: "Clean a sample export, compare its shops in a chart, and explain the limits of your conclusion." },
  lessons: [
    pandasIntro(false),
    ...pandasLessons(false)
  ]
};
