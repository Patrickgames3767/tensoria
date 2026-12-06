// Text Vector Lab texts (English)
export const LABS_VEC_EN = {
  tool: {
    name: "Text Vector Lab",
    blurb: "Turn documents and a search query into TF or TF-IDF vectors, inspect the cosine similarity matrix and see how close they sit in vector space."
  },
  vec: {
    presets: [
      {
        name: "ML & Science",
        query: "neural network gradient descent training",
        docs: [
          "Neural networks learn weights using gradient descent and backpropagation.",
          "Decision trees and random forests split tabular features by Gini impurity.",
          "Deep learning models train faster on GPUs with mini-batch optimization.",
          "Astronomers observed a distant galaxy cluster through the space telescope.",
          "Fresh espresso and roasted coffee beans pair well with dark chocolate."
        ]
      },
      {
        name: "Space & Physics",
        query: "orbit planet telescope gravity",
        docs: [
          "Planets stay in stable orbits around stars due to gravity.",
          "The infrared telescope captured light from the earliest galaxies.",
          "Quantum particles exhibit wave-like interference in double-slit experiments.",
          "Rocket engines burn liquid oxygen and methane to reach orbital velocity.",
          "Sourdough bread rises slowly during cold overnight fermentation."
        ]
      }
    ],
    corpusPreset: "Corpus preset",
    query: "Query (Q)",
    docs: "Documents (one per line)",
    weighting: "Weighting",
    wOpts: [["tfidf", "TF-IDF"], ["tf", "Bag of Words (TF)"]],
    norm: "L2 normalize vectors",
    stop: "Filter stopwords",
    kDocs: "Documents",
    kVocab: "Vocabulary",
    kBest: "Best match",
    kSim: "Top cosine sim",
    pSim: "Cosine similarity matrix",
    pSimHint: "Q vs D1..Dn — brighter means closer",
    pProj: "2D vector projection (PCA)",
    pProjHint: "direction from origin shows semantic angle",
    pRank: "Ranked matches & top tokens",
    pRankHint: "click a document to inspect its vector",
    tokensOf: (lbl) => `Top weighted tokens for ${lbl}`
  }
};
