// MODULE 8 — Advanced Computer Vision (EN) — manifest, content in preparation
export const M08 = {
  title: "Advanced Computer Vision", phase: 3, ready: false, prereq: [2, 6],
  blurb: "CNNs: convolutions, architectures and transfer learning",
  about: "Convolutions changed everything: networks that look at images the way the visual cortex does. You'll trace the kernel across a feature map, understand pooling and receptive fields, train CNNs in PyTorch, and finish with the transfer learning that powers real vision products.",
  outcomes: ["Explain convolution, stride and padding precisely", "Count parameters and outputs of a CNN layer", "Train image classifiers with augmentation", "Understand object detection and YOLO at the concept level", "Fine-tune pretrained models"],
  prereqs: ["Images as arrays (Module 3)", "PyTorch training loops (Module 7)"],
  tech: ["PyTorch", "torchvision", "OpenCV"],
  project: { name: "Cats vs Dogs Classifier", desc: "A CNN with augmentation that beats the baseline — with errors shown, not hidden." },
  lessons: [
    { title: "Introduction to CNN", blurb: "Why dense layers fail on images" },
    { title: "Convolution", blurb: "Kernels, feature maps, the math" },
    { title: "Pooling & CNN Architecture", blurb: "Hierarchies of features" },
    { title: "CNN Training with PyTorch", blurb: "A full image pipeline" },
    { title: "Data Augmentation", blurb: "Free data from careful distortion" },
    { title: "Object Detection & YOLO", blurb: "Boxes, confidence, IoU" },
    { title: "Transfer Learning & Fine-Tuning", blurb: "Standing on pretrained shoulders" }
  ]
};
