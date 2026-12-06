// MODULE 7 — PyTorch & Deep Learning Engineering (EN) — manifest, content in preparation
export const M07 = {
  title: "PyTorch & Deep Learning Engineering", phase: 2, ready: false, prereq: [5],
  blurb: "From NumPy nets to a real deep learning framework",
  about: "You already built backprop by hand — now let a framework do the bookkeeping. Tensors, autograd, nn.Module, DataLoader: the working environment of modern deep learning, where your from-scratch understanding becomes leverage. Labs use PyTorch and run on your own machine — the browser part focuses on reading and predicting code.",
  outcomes: ["Think in tensors and devices", "Understand autograd by having built it yourself", "Write training loops the professional way", "Build datasets and pipelines with DataLoader", "Save, load and evaluate models"],
  prereqs: ["Module 6 complete: forward, backward, training loop in NumPy"],
  tech: ["PyTorch", "torchvision"],
  project: { name: "MNIST Classifier", desc: "Your first real deep network: 784-128-10 over handwritten digits, reaching 95%+ with your own training loop." },
  lessons: [
    { title: "Introduction to PyTorch", blurb: "Tensors, devices, the mental model" },
    { title: "Tensor Operations", blurb: "Shapes, broadcasting, GPU thinking" },
    { title: "Autograd", blurb: "The automatic chain rule you built by hand" },
    { title: "Building Neural Networks", blurb: "nn.Module, layers, parameters" },
    { title: "Training Loop", blurb: "optimizer.zero_grad → backward → step" },
    { title: "Dataset & DataLoader", blurb: "Pipelines that feed the loop" },
    { title: "Advanced Training", blurb: "Schedules, regularization, checkpoints" },
    { title: "Model Evaluation & Saving", blurb: "state_dict, metrics, reproducibility" }
  ]
};
