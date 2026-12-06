// MODULE 3 — Computer Vision: First Contact (EN) — manifest, content in preparation
export const M03 = {
  title: "Computer Vision: First Contact", phase: 0, ready: false, prereq: [0],
  blurb: "Images as arrays: filters, transformations, edges",
  about: "A photo is a matrix of numbers. Before deep nets, you learn what those numbers can do: brightness and contrast arithmetic, geometric transforms, kernels that find edges — the classical CV that every CNN builds on.",
  outcomes: ["Treat an image as a NumPy array", "Apply geometric and color transformations", "Understand filters and convolution windows", "Detect edges with Sobel kernels", "Know what OpenCV gives you and when to use it"],
  prereqs: ["NumPy: arrays, slices, masks", "Matrix intuition from Module 1"],
  tech: ["NumPy", "OpenCV (labs run locally)"],
  project: { name: "Image Processing Studio", desc: "A mini-studio of filters over one photo: brightness, blur, edge detection — every filter implemented by hand." },
  lessons: [
    { title: "What is Computer Vision?", blurb: "Pixels, channels and the camera's matrix" },
    { title: "OpenCV Introduction", blurb: "Read, show and save images in code" },
    { title: "Image Processing", blurb: "Brightness, contrast and thresholds as array math" },
    { title: "Image Transformations", blurb: "Crop, resize, rotate, affine maps" },
    { title: "Edge Detection", blurb: "Gradients, Sobel kernels and the Canny idea" }
  ]
};
