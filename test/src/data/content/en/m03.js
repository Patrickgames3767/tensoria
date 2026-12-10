import { cvLessons } from "../cv-lessons.js?v=34";
export const M03 = {
  title: "Computer Vision: First Contact", phase: 0, ready: true, prereq: [0],
  blurb: "Images as arrays: filters, transformations, edges",
  about: "A photo is a matrix of numbers. Before deep nets, you learn what those numbers can do: brightness and contrast arithmetic, geometric transforms, kernels that find edges — the classical CV that every CNN builds on.",
  outcomes: ["Treat an image as a NumPy array", "Apply geometric and color transformations", "Understand filters and convolution windows", "Detect edges with Sobel kernels", "Know what OpenCV gives you and when to use it"],
  prereqs: ["NumPy: arrays, slices, masks", "Matrix intuition from Module 1"],
  tech: ["NumPy", "OpenCV"],
  project: { name: "Contour Mini-studio", desc: "Clean a sample image, trace a contour, and save the annotated result." },
  lessons: cvLessons(false)
};
