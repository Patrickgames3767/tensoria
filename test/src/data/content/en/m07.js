import { torchLessons } from "../torch-lessons.js?v=34";
export const M07 = {
  title: "PyTorch & Deep Learning Engineering", phase: 2, ready: true, prereq: [5],
  blurb: "From NumPy nets to a real deep learning framework",
  about: "Transfer your NumPy backward pass to PyTorch. Explore gradient calculations in the lesson and run the labs in local Python.",
  outcomes: ["Think in tensors and devices", "Understand autograd by having built it yourself", "Write training loops the professional way", "Build datasets and pipelines with DataLoader", "Save, load and evaluate models"],
  prereqs: ["Module 6 complete: forward, backward, training loop in NumPy"],
  tech: ["PyTorch", "torchvision"],
  project: { name: "MNIST Classifier", desc: "Your first real deep network: 784-128-10 over handwritten digits, reaching 95%+ with your own training loop." },
  lessons: torchLessons(false)
};
