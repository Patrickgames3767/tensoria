// MODULE 9 — NLP & Transformers (EN) — manifest, content in preparation
export const M09 = {
  title: "NLP & Transformers", phase: 3, ready: false, prereq: [5],
  blurb: "From tokens to attention to the architecture behind LLMs",
  about: "Language becomes numbers before any model sees it. This module walks the whole pipeline: tokenization, bag-of-words and embeddings, the RNN idea and its limits, then attention — and the transformer architecture that runs modern AI.",
  outcomes: ["Tokenize and vectorize text", "Understand embeddings as meaning geometry", "Explain attention scores and softmax", "Walk through the transformer block-by-block", "Use pretrained models responsibly"],
  prereqs: ["Matrix multiplication and dot products", "Softmax as a competition", "The training loop from Module 6"],
  tech: ["NumPy", "Hugging Face", "PyTorch"],
  project: { name: "Sentiment Analysis", desc: "From raw reviews to a working text classifier — the full pipeline, tested on your own sentences." },
  lessons: [
    { title: "Introduction to NLP", blurb: "Language as data" },
    { title: "Text Processing", blurb: "Tokenization, normalization, cleaning" },
    { title: "Text Representation", blurb: "Bag of words, TF-IDF, embeddings" },
    { title: "RNN & LSTM", blurb: "Sequence memory and its limits" },
    { title: "Attention Mechanism", blurb: "Queries, keys, values, softmax" },
    { title: "Transformer Architecture", blurb: "Attention is all you need" },
    { title: "Pretrained Models & LLMs", blurb: "Fine-tuning and prompting" }
  ]
};
