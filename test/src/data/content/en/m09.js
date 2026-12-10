import { languageLessons } from "../language-lessons.js?v=34";
export const M09 = {
  title: "NLP & Transformers", phase: 3, ready: true, prereq: [5, 6],
  blurb: "From tokens to attention to the architecture behind LLMs",
  about: "Language becomes numbers before any model sees it. This module walks the whole pipeline: tokenization, bag-of-words and embeddings, the RNN idea and its limits, then attention — and the transformer architecture that runs modern AI.",
  outcomes: ["Tokenize and vectorize text", "Understand embeddings as meaning geometry", "Explain attention scores and softmax", "Walk through the transformer block-by-block", "Use pretrained models responsibly"],
  prereqs: ["Matrix multiplication and dot products", "Softmax as a competition", "The training loop from Module 6"],
  tech: ["NumPy", "Hugging Face", "PyTorch"],
  project: { name: "Sentiment Analysis", desc: "From raw reviews to a working text classifier — the full pipeline, tested on your own sentences." },
  lessons: languageLessons(false)
};
