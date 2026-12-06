// MODULE 10 — Generative AI & Modern AI Systems (EN) — manifest, content in preparation
export const M10 = {
  title: "Generative AI & Modern AI Systems", phase: 4, ready: false, prereq: [6, 7],
  blurb: "Autoencoders, GANs, diffusion — and LLMs as an engineer's platform",
  about: "Models that create: from compressing images with autoencoders, through the adversarial game of GANs, to the diffusion process behind image generators — and then the engineering side of LLMs: prompting, context, RAG over vector databases.",
  outcomes: ["Understand generation as learned reconstruction", "Explain GANs' adversarial game", "Trace diffusion's noise-to-image process", "Engineer LLM context: prompts, chunks, retrieval", "Build a RAG pipeline that cites its sources"],
  prereqs: ["Neural network training (Module 6)", "Embeddings as vectors (Module 9)"],
  tech: ["PyTorch", "Hugging Face", "vector databases"],
  project: { name: "AI Assistant with RAG", desc: "A question-answering assistant over your own documents: embed, retrieve, generate — and cite." },
  lessons: [
    { title: "Introduction to Generative AI", blurb: "From discrimination to generation" },
    { title: "Autoencoders & GANs", blurb: "Compression and adversarial games" },
    { title: "Diffusion Models", blurb: "Denoising step by step" },
    { title: "LLM Engineering", blurb: "Context windows, prompts, structured output" },
    { title: "RAG & Vector Databases", blurb: "Answers grounded in your data" }
  ]
};
