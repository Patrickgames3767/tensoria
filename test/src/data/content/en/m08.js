import { visionLessons } from "../vision-lessons.js?v=34";
export const M08 = {
  title: "Advanced Computer Vision", phase: 3, ready: true, prereq: [2, 6],
  blurb: "CNNs: convolutions, architectures and transfer learning",
  about: "Read a feature map cell by cell, train a CNN on synthetic images, compare detection boxes, and replace the head of a pretrained ResNet18.",
  outcomes: ["Explain convolution, stride and padding precisely", "Count parameters and outputs of a CNN layer", "Train image classifiers with augmentation", "Understand object detection and YOLO at the concept level", "Fine-tune pretrained models"],
  prereqs: ["Images as arrays (Module 3)", "PyTorch training loops (Module 7)"],
  tech: ["PyTorch", "torchvision", "OpenCV"],
  project: { name: "Cats vs Dogs Classifier", desc: "A CNN with augmentation that beats the baseline — with errors shown, not hidden." },
  lessons: visionLessons(false)
};
