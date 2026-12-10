// MODULE 6 — Mathematics & Neural Networks from Scratch (EN), full content
import { near, isText } from "../../checks.js?v=32";

export const M06 = {
  title: "Mathematics & Neural Networks from Scratch", phase: 2, ready: true,
  blurb: "Build a neural network with plain NumPy — and understand every number in it",
  about: "The heart of the track. Before PyTorch does the work for you, you build the work yourself: neurons, layers, activations, losses, derivatives, gradient descent and backpropagation — every formula computed by your own hands on real numbers. By the end you train a working network with nothing but NumPy.",
  outcomes: ["Explain what a neuron computes — and why that's enough", "Run a forward pass through layers of any size", "Derive gradients with the chain rule and use them for backpropagation", "Train a full neural network on a non-linear problem, in pure NumPy"],
  prereqs: ["NumPy arrays, shapes and matmul", "Means, standard deviations and masks", "The idea of a loss (any metric to minimize)"],
  tech: ["NumPy"],
  project: { name: "Neural Network from Scratch", desc: "A 2-layer network — forward pass, MSE loss, backpropagation and a training loop — trained on a problem a linear model cannot solve." },
  lessons: [
    {
      title: "What is a Neural Network?",
      blurb: "From one neuron to a stack of simple learners",
      theory: {
        lead: "A neural network is not a brain and not magic — it is a stack of very simple functions. Each one takes numbers in, multiplies by weights, adds a bias and squashes the result. The power is not in any single unit: it is in how depth composes millions of these tiny steps.",
        paragraphs: [
          "In 1958 the perceptron drew a straight line through data: if w·x + b > 0, class A; else class B. It could not solve problems where no straight line separates the classes — famously, XOR. The fix that became deep learning: stack such units in layers, with a non-linear squash between them.",
          "Any stack of linear steps collapses to one linear step — composition of straight lines is a straight line. The non-linear activation between layers is what breaks that collapse and lets the network bend its decision surface around real data.",
          "The plan of this module: first you compute one neuron by hand, then a layer, then a network. Then you learn how the network learns — loss, gradients, backpropagation — and finally you write the training loop yourself. PyTorch afterwards will feel like a convenience, not a mystery."
        ],
        terms: [["neuron", "One unit: weighted sum of inputs plus bias, passed through an activation"], ["layer", "Many neurons computed in parallel — one matrix multiply"], ["activation", "The non-linear squash between layers that makes depth meaningful"]]
      },
      visual: { fig: "layers" },
      code: { file: "neuron.py", note: "w @ x is the dot product — the whole neuron body before activation. ReLU keeps positives, zeroes the rest: this one outputs 0.", source: "import numpy as np\n\nx = np.array([1.5, 2.0])\nw = np.array([0.2, -0.4])\nb = 0.1\n\nz = w @ x + b\na = max(0.0, z)          # ReLU\nprint(round(z, 2), a)", output: "-0.4 0.0" },
      lab: { runnable: true, file: "neuron_out.py", hint: "z = w @ x + b. Then ReLU: max(0.0, z). Print both on one line with round(float(...), 2).", check: (out) => /^-0\.3\s+0(\.0+)?$/.test(String(out).trim().split(/\r?\n/).pop().trim()), starter: "import numpy as np\n\nx = np.array([1.0, 2.0])\nw = np.array([0.5, -0.3])\nb = -0.2\n# print z and its ReLU on one line, both rounded to 2 decimals\n" },
      quiz: [
        { q: "What does a single neuron compute?", options: ["A loop over the dataset", "An activation of a weighted sum plus bias", "A database query"], a: 1, why: "The body is z = w·x + b; the activation (ReLU, sigmoid…) shapes the output. Everything else in deep learning is scale and training." },
        { q: "Why does a network need non-linear activations between layers?", options: ["To run faster", "Without them, any stack of layers collapses into one linear map", "To reduce the parameter count"], a: 1, why: "Composing linear functions gives another linear function — depth would add nothing. The non-linearity is what lets layers build curved decision surfaces." },
        { q: "Which problem could the perceptron NOT solve?", options: ["Spam vs ham", "XOR", "Classifying tall vs short people by height"], a: 1, why: "XOR's four points cannot be separated by a single straight line — the historical failure that motivated multi-layer networks." },
        { q: "A layer of 128 neurons is really…", options: ["128 separate neurons — one matrix multiply computes all of them", "One big neuron with 128 biases", "A loop of 128 steps"], a: 0, why: "Stacking neurons as matrix rows gives W·x + b: one matmul computes the whole layer — this is why GPUs love neural nets." },
        { q: "What is the role of the bias b?", options: ["It scales the inputs", "It shifts the neuron's threshold — the decision boundary moves", "It prevents NaN"], a: 1, why: "Without bias every neuron fires from the origin; b lets each unit slide its activation point along the input axis." }
      ],
      challenge: { name: "Warm neuron", task: "Compute the ReLU output of a neuron with inputs x = [1.0, -2.0], weights w = [0.5, 0.5], bias b = -0.4. Print it as a float.", data: "x = [1.0, -2.0], w = [0.5, 0.5], b = -0.4", req: ["The output is a single float"], limits: ["Compute with NumPy — no hardcoded answer"], hints: ["z = w @ x + b: 0.5 - 1.0 - 0.4.", "ReLU(z) = max(0.0, z). Print it with float()."], diff: 1, runnable: true, file: "warm_neuron.py", starter: "import numpy as np\n\nx = np.array([1.0, -2.0])\nw = np.array([0.5, 0.5])\nb = -0.4\n# print the ReLU output of the neuron\n", check: isText("0.0") },
      summary: { points: ["A neuron is an activation of w·x + b — nothing more", "Non-linearity between layers is what makes depth powerful", "A layer is one matrix multiply"], formulas: ["z = w·x + b", "ReLU(z) = max(0, z)"], libs: ["np.array", "@ (matmul)"], canDo: ["Compute a neuron by hand", "Explain why depth needs activations"], docs: [["Perceptron — Wikipedia", "https://en.wikipedia.org/wiki/Perceptron"]] }
    },
    {
      title: "Neurons, Weights & Biases",
      blurb: "z = w·x + b — and the geometry of the decision",
      theory: {
        lead: "The weighted sum is a vote: each input xᵢ gets a say, and the weight wᵢ decides how loudly it speaks. The bias sets how much the vote must exceed to fire. Geometrically, the weights define a direction in input space and the bias slides the decision boundary along it.",
        paragraphs: [
          "Drag the sliders in the visual: w·x + b is a plane over the inputs, and the activation folds it. Positive weights excite, negative weights inhibit — a neuron is a tiny weighted democracy over its inputs.",
          "The sigmoid squashes any z into (0, 1), which turns the vote into a probability-like score: sigmoid(z) = 1 / (1 + e⁻ᶻ). It is smooth and differentiable everywhere — exactly what gradient-based training needs.",
          "Training a network means finding good values for every w and b. They start random, and each one is nudged many times by data. A 3-2-1 network has 11 parameters — small enough to hold in your head, and in the lab you will move them yourself."
        ],
        terms: [["weight", "How strongly one input influences the neuron"], ["bias", "The neuron's threshold offset, independent of inputs"], ["sigmoid", "The smooth squash 1/(1+e⁻ᶻ) that maps any number into (0, 1)"]]
      },
      visual: { fig: "neuron" },
      code: { file: "weights.py", note: "The neuron's body z = w·x + b gives 0.4 here; the sigmoid maps it to 0.5987 — a probability-like score.", source: "import numpy as np\n\ndef neuron(x, w, b):\n    z = w @ x + b\n    return 1 / (1 + np.exp(-z))   # sigmoid\n\nout = neuron(np.array([1.0, 0.5]),\n             np.array([0.4, -0.2]), 0.1)\nprint(round(float(out), 4))", output: "0.5987" },
      lab: { runnable: true, file: "sigmoid.py", hint: "sigmoid(z) = 1 / (1 + np.exp(-z)). For z = 2.0 the answer is 0.8808.", check: isText("0.88"), starter: "import numpy as np\n\nz = 2.0\n# print the sigmoid of z, rounded to 2 decimals\n" },
      quiz: [
        { q: "What does a negative weight do?", options: ["Removes the input", "Inhibits — counts against the weighted sum", "Makes the neuron slower"], a: 1, why: "The sign of wᵢ decides whether input xᵢ pushes z up or down; magnitude decides how strongly." },
        { q: "What is the role of the bias?", options: ["It shifts the decision threshold", "It normalizes the inputs", "It is the learning rate"], a: 0, why: "b moves the whole weighted sum up or down — sliding where the neuron switches on, without depending on any input." },
        { q: "sigmoid(0) equals…", options: ["0", "0.5", "1"], a: 1, why: "The sigmoid is centered: z = 0 means exactly half — e⁰ = 1, so 1/(1+1) = 0.5. It is the perfect coin-flip score." },
        { q: "Why is sigmoid used instead of a hard step?", options: ["It is faster", "A hard step has zero slope almost everywhere — gradients can't flow", "It bounds the weights"], a: 1, why: "Training moves parameters by slopes. The step function's derivative is 0 everywhere (and infinite at the jump), so learning gets no signal; sigmoid always gives one." },
        { q: "How many parameters does a 3-2-1 network have?", options: ["6 weights", "11 — 6 weights + 3 hidden biases + 1 output bias + … all counted", "3"], a: 1, why: "Every arrow is a weight (3·2 + 2·1 = 8) and every non-input neuron adds a bias (2 + 1 = 3): 11 total." }
      ],
      challenge: { name: "Compute z", task: "For x = [1.0, 0.5], w = [0.4, -0.2], b = 0.1, print the pre-activation value z = w·x + b, rounded to 1 decimal.", data: "x = [1.0, 0.5], w = [0.4, -0.2], b = 0.1", req: ["The output is one number"], limits: ["No hardcoded result — compute with NumPy"], hints: ["z = w @ x + b.", "round(float(z), 1) — think about the signs before you run."], diff: 1, runnable: true, file: "compute_z.py", starter: "import numpy as np\n\nx = np.array([1.0, 0.5])\nw = np.array([0.4, -0.2])\nb = 0.1\n# print z = w @ x + b, rounded to 1 decimal\n", check: isText("0.4") },
      summary: { points: ["Weights vote, biases set the threshold", "sigmoid turns any vote into a (0, 1) score", "Parameters = all weights + all biases"], formulas: ["z = w·x + b", "σ(z) = 1/(1 + e⁻ᶻ)"], libs: ["np.exp", "np.matmul"], canDo: ["Compute and interpret a neuron's output", "Count parameters of any small network"], docs: [["Sigmoid — NumPy", "https://numpy.org/doc/stable/reference/generated/numpy.exp.html"]] }
    },
    {
      title: "Layers & Forward Propagation",
      blurb: "One matrix per layer: the forward pass end to end",
      theory: {
        lead: "A layer is many neurons computed at once — and “at once” is literal: stacking the neurons' weight vectors as matrix rows turns the whole layer into a single multiplication, X·W + b. The forward pass of any deep network is just that, repeated.",
        paragraphs: [
          "Feed a batch X of shape (batch, in) through a layer with in inputs and out neurons: the weight matrix W is (in, out), the bias is a vector of length out, and the result is (batch, out). Each output column is one neuron applied to every sample.",
          "Between layers sits the activation. After h = σ(X·W₁ + b₁), the next layer computes out = σ(h·W₂ + b₂). Matrices carry the signals; the non-linearities let the composition curve.",
          "Try the interactive network: two inputs, two hidden neurons, one output. Drag the weights and watch the output move. There is no hidden state anywhere — every number you see is arithmetic you can reproduce on paper. That's the entire mystery of a forward pass."
        ],
        terms: [["forward pass", "Computing the network's output from the inputs, layer by layer"], ["hidden layer", "Layers between input and output — internal representations"], ["batch", "Several samples stacked as matrix rows, processed together"]]
      },
      visual: { sim: "nn" },
      code: { file: "forward.py", note: "X @ W1 is the whole hidden layer in one multiply; the shapes go (1,2) → (1,2) → (1,1). Every number is reproducible by hand.", source: "import numpy as np\n\ndef sigmoid(t):\n    return 1 / (1 + np.exp(-t))\n\nX = np.array([[1.0, 2.0]])\nW1 = np.array([[0.10, -0.20],\n               [0.30,  0.40]])\nb1 = np.array([[0.0, 0.0]])\nW2 = np.array([[0.5],\n               [-0.5]])\nb2 = np.array([[0.0]])\n\nh = sigmoid(X @ W1 + b1)\nout = sigmoid(h @ W2 + b2)\nprint(np.round(h, 3))\nprint(np.round(out, 3))", output: "[[0.668 0.646]]\n[[0.503]]" },
      lab: { runnable: true, file: "forward_lab.py", hint: "h = sigmoid(X @ W1 + b1), then out = sigmoid(h @ W2 + b2). Print the rounded output — 0.503.", check: isText("0.503"), starter: "import numpy as np\n\ndef sigmoid(t):\n    return 1 / (1 + np.exp(-t))\n\nX = np.array([[1.0, 2.0]])\nW1 = np.array([[0.10, -0.20],\n               [0.30,  0.40]])\nW2 = np.array([[0.5],\n               [-0.5]])\n# run the forward pass and print the output, rounded to 3 decimals\n" },
      quiz: [
        { q: "A layer with 4 inputs and 128 neurons: what is the shape of its weight matrix?", options: ["(128, 4)", "(4, 128)", "(128, 128)"], a: 1, why: "With batch-first layout X·W, W must be (inputs, neurons) = (4, 128) so the multiply produces one column per neuron." },
        { q: "What does one column of the layer's output matrix represent?", options: ["One sample's full layer output", "One neuron applied to every sample in the batch", "The bias"], a: 1, why: "Rows are samples, columns are neurons: column j is neuron j computed over the whole batch. Rows×columns — that's the whole layer." },
        { q: "Why compute a batch instead of one sample at a time?", options: ["It uses less memory", "Matrix libraries and GPUs amortize their cost over many rows", "It changes the math"], a: 1, why: "The arithmetic per sample is identical, but large matrix multiplies use hardware far better — this is why training is batched." },
        { q: "What sits between two layers?", options: ["Nothing", "A non-linear activation", "The loss function"], a: 1, why: "Without activations the two matmuls collapse into one — the activation is what makes the second layer add expressive power." },
        { q: "The output layer for 3-class classification has…", options: ["1 neuron with sigmoid", "3 neurons, one score per class", "No weights"], a: 1, why: "One neuron per class: the largest score wins (usually after a softmax). Binary classification is the only case where a single output neuron is enough." }
      ],
      challenge: { name: "Parameter count", task: "A fully-connected network has layers 784 → 128 → 10, biases everywhere. Print the total number of trainable parameters.", data: "Layers: 784 inputs, 128 hidden, 10 outputs", req: ["The output is one integer"], limits: ["Compute with a formula or NumPy — no manual counting in the print"], hints: ["Weights: 784·128 + 128·10. Biases: 128 + 10.", "Sum both parts: the answer is 101 770."], diff: 2, runnable: true, file: "param_count.py", starter: "# a 784-128-10 fully-connected network\n# print the total number of parameters (weights + biases)\n", check: near(101770) },
      summary: { points: ["A layer is one matmul: X·W + b", "Rows are samples, columns are neurons", "The forward pass is the same step repeated"], formulas: ["h = σ(X·W₁ + b₁)", "out = σ(h·W₂ + b₂)"], libs: ["np.round", "@ (matmul)"], canDo: ["Run and shape-check a multi-layer forward pass", "Count parameters of any architecture"], docs: [["Matrix multiplication — 3Blue1Brown", "https://www.3blue1brown.com/topics/linear-algebra"]] }
    },
    {
      title: "Activation Functions",
      blurb: "ReLU, sigmoid, tanh — the non-linear grammar of depth",
      theory: {
        lead: "Activations are small functions with one job: bend the line. ReLU keeps the positive half and zeroes the rest; sigmoid and tanh squash everything into a bounded range. Choosing them well used to be an art — today there is one default and a few specialists.",
        paragraphs: [
          "ReLU(z) = max(0, z) is cheap (one comparison), non-saturating for positive z, and gives crisp gradients. It powers almost every hidden layer in modern networks. Its failure mode — neurons stuck at 0 forever, “dead ReLU” — is why variants like LeakyReLU and GELU exist.",
          "sigmoid maps everything into (0, 1) — natural for probabilities — but saturates hard: for large |z| its slope is nearly 0, so gradients die. tanh maps to (−1, 1), is zero-centered, and saturates similarly. Both were the hidden-layer default before ReLU won.",
          "The choice matters at the output most: regression ends raw, binary classification ends in sigmoid, multi-class ends in softmax. Inside the network, if you remember one rule: ReLU by default, and don't be afraid to experiment in the challenge."
        ],
        terms: [["ReLU", "max(0, z) — the modern default for hidden layers"], ["saturation", "Flat regions where a function's slope ≈ 0 and gradients die"], ["softmax", "Turns a vector of scores into probabilities that sum to 1"]]
      },
      visual: { fig: "actfn" },
      code: { file: "activations.py", note: "ReLU zeroes the negatives in place; sigmoid and tanh squash smoothly. All three are elementwise — one call for the whole vector.", source: "import numpy as np\n\nz = np.array([-2.0, -1.0, 0.0, 1.0, 2.0])\nrelu = np.maximum(0, z)\nsig = 1 / (1 + np.exp(-z))\ntanh = np.tanh(z)\nprint(relu)\nprint(np.round(sig, 3))\nprint(np.round(tanh, 3))", output: "[0. 0. 0. 1. 2.]\n[0.119 0.269 0.5   0.731 0.881]\n[-0.964 -0.762  0.     0.762  0.964]" },
      lab: { runnable: true, file: "relu_lab.py", hint: "np.maximum(0, z) applies ReLU to the whole vector at once.", check: isText("[0 0 0 1 2]"), starter: "import numpy as np\n\nz = np.array([-2, -1, 0, 1, 2])\n# print the ReLU of z\n" },
      quiz: [
        { q: "Why is ReLU the default for hidden layers?", options: ["It looks nicest", "Cheap to compute and doesn't saturate for positive inputs", "It outputs probabilities"], a: 1, why: "One max() per element, and gradients stay 1 for every active neuron — no vanishing slope like sigmoid's tails." },
        { q: "What is a “dead ReLU”?", options: ["A neuron that always outputs 0", "A ReLU with negative bias", "A bug in NumPy"], a: 0, why: "If a neuron's z never goes positive — bad initialization or a big update — its gradient is 0 and it can never recover; LeakyReLU leaks a small slope to keep it alive." },
        { q: "Which activation fits a 3-class output layer?", options: ["Sigmoid per class", "Softmax over all three", "ReLU"], a: 1, why: "Classes are mutually exclusive: softmax turns the three scores into probabilities summing to 1, so they compete." },
        { q: "Why does sigmoid saturate?", options: ["Its output is negative", "For large |z| the curve is flat — slope ≈ 0, gradients vanish", "It overflows"], a: 1, why: "σ'(z) = σ(z)(1−σ(z)) shrinks to ~0 in both tails, so learning signal dies for confident wrong predictions — exactly when you need it most." },
        { q: "tanh differs from sigmoid by…", options: ["Zero-centered output range (−1, 1)", "Being non-differentiable", "Not being vectorizable"], a: 0, why: "Zero-centered outputs keep the next layer's weighted sums balanced around 0, which historically made tanh train a little better than sigmoid as a hidden activation." }
      ],
      challenge: { name: "Soft step", task: "Compute the sigmoid of z = [-1, 0, 1] and print the result rounded to 2 decimals.", data: "z = np.array([-1.0, 0.0, 1.0])", req: ["The output is one array line"], limits: ["Use the vectorized formula — no loops"], hints: ["1 / (1 + np.exp(-z)).", "np.round(result, 2) prints like [0.27 0.5  0.73]."], diff: 2, runnable: true, file: "soft_step.py", starter: "import numpy as np\n\nz = np.array([-1.0, 0.0, 1.0])\n# print the sigmoid of z, rounded to 2 decimals\n", check: isText("[0.27 0.5  0.73]") },
      summary: { points: ["ReLU: cheap, non-saturating, the hidden-layer default", "sigmoid/tanh: bounded, smooth, saturating — use with care", "Output activations follow the task: raw / sigmoid / softmax"], formulas: ["ReLU(z) = max(0, z)", "σ(z) = 1/(1+e⁻ᶻ)", "tanh(z) = (eᶻ−e⁻ᶻ)/(eᶻ+e⁻ᶻ)"], libs: ["np.maximum", "np.exp", "np.tanh"], canDo: ["Pick activations per layer with a reason", "Apply them vectorized over whole tensors"], docs: [["Activation functions", "https://en.wikipedia.org/wiki/Activation_function"]] }
    },
    {
      title: "Loss Functions",
      blurb: "The number that says how wrong the network is",
      theory: {
        lead: "A network learns only if it can measure its wrongness. That measure is the loss: one number computed from the outputs. Training is nothing but “make this number smaller” — so its shape decides what the network optimizes, and getting it wrong trains the wrong thing.",
        paragraphs: [
          "For regression, mean squared error — the mean of squared differences between prediction and target. Big mistakes cost quadratically more; the gradient is smooth and simple: ∂MSE/∂pred = 2(pred − y)/n, which pushes predictions toward targets at a fair rate.",
          "For classification, the model outputs a probability p of the positive class; the target is y ∈ {0, 1}. Binary cross-entropy −[y·log p + (1−y)·log(1−p)] rewards confident correct answers and punishes confident wrong ones hard: predicting p = 0.01 when y = 1 costs −log(0.01) ≈ 4.6, forty-six times the cost of p = 0.5.",
          "The two curves tell the whole story: MSE is a gentle bowl; cross-entropy is steep exactly where the model is confidently wrong. That steepness is not a flaw — it is the learning signal concentrated where it is needed most."
        ],
        terms: [["loss", "One number measuring total wrongness — the training target"], ["MSE", "Mean squared error — the regression standard"], ["cross-entropy", "The classification loss: −log of the probability given to the truth"]]
      },
      visual: { fig: "losscurves" },
      code: { file: "loss.py", note: "MSE punishes distance quadratically; BCE punishes confident wrong probabilities logarithmically. Both are one line in NumPy.", source: "import numpy as np\n\npred = np.array([2.5, 0.0, 1.5])\ntrue = np.array([3.0, 0.0, 2.0])\nmse = np.mean((pred - true) ** 2)\nprint(round(float(mse), 4))\n\np = np.array([0.9, 0.3])\ny = np.array([1.0, 0.0])\nbce = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))\nprint(round(float(bce), 4))", output: "0.1667\n0.231" },
      lab: { runnable: true, file: "mse_lab.py", hint: "mse = np.mean((pred - true) ** 2). For these arrays the answer rounds to 0.17.", check: isText("0.17"), starter: "import numpy as np\n\npred = np.array([2.5, 0.0, 1.5])\ntrue = np.array([3.0, 0.0, 2.0])\n# print the MSE, rounded to 2 decimals\n" },
      quiz: [
        { q: "What is a loss function for?", options: ["Measuring the model's wrongness so training can reduce it", "Normalizing the inputs", "Splitting the dataset"], a: 0, why: "Training is minimizing a number. The loss defines which wrongness you care about — accuracy of measurement before any improvement." },
        { q: "Why squared error, not plain absolute error?", options: ["Squares are faster", "Squared errors are smooth and differentiable — gradients always exist", "Absolute error can't be computed"], a: 1, why: "The square is smooth at every point; |·| has a kink at 0. Gradient methods want a slope everywhere." },
        { q: "The model says p = 0.01 for a positive example (y = 1). Cross-entropy is…", options: ["Small", "Huge: −log(0.01) ≈ 4.6", "Zero"], a: 1, why: "Confidently wrong is the most punished case — the loss rises to −log(p), which explodes as p → 0. That's the design: it concentrates learning where the model is badly wrong." },
        { q: "Why not use accuracy itself as the loss?", options: ["It is too easy", "It is a step-like count — its gradient is zero almost everywhere", "It isn't a number"], a: 1, why: "Accuracy jumps in whole counts when predictions cross thresholds; between crossings it doesn't respond to weight changes — no learning signal. Cross-entropy is accuracy's smooth stand-in." },
        { q: "MSE fits regression because…", options: ["Targets are numbers and the quadratic penalty is smooth in their distance", "It outputs probabilities", "It can't overflow"], a: 0, why: "Continuous numeric targets need a smooth distance-based penalty — the bowl shape gives exactly the gentle push that regression wants." }
      ],
      challenge: { name: "BCE by hand", task: "A classifier predicts p = 0.9 for an example whose true class is y = 1. Print the binary cross-entropy for this single example, rounded to 3 decimals.", data: "p = 0.9, y = 1", req: ["The output is one number"], limits: ["Compute with np.log — no hardcoded value"], hints: ["For y = 1 the formula collapses to −log(p).", "round(float(-np.log(0.9)), 3) — think about what log(0.9) is (hint: log 1 = 0)."], diff: 2, runnable: true, file: "bce_hand.py", starter: "import numpy as np\n\np, y = 0.9, 1\n# print the binary cross-entropy, rounded to 3 decimals\n", check: isText("0.105") },
      summary: { points: ["The loss is the single number training minimizes", "MSE for regression, cross-entropy for classification", "Cross-entropy punishes confident mistakes hardest"], formulas: ["MSE = mean((pred − y)²)", "BCE = −[y·log p + (1−y)·log(1−p)]"], libs: ["np.log", "np.mean"], canDo: ["Compute MSE and BCE in one line each", "Choose the right loss for a task"], docs: [["Cross-entropy", "https://en.wikipedia.org/wiki/Cross_entropy"]] }
    },
    {
      title: "Calculus for Deep Learning",
      blurb: "Derivatives and partial derivatives — the slope that teaches",
      theory: {
        lead: "A derivative answers one question: if I nudge this input a tiny bit, how does the output respond? Deep learning runs on that question asked millions of times per step — which weight, moved a little, reduces the loss?",
        paragraphs: [
          "The derivative f′(x) is the slope of the tangent at x — the local rate of change. You can even compute it without formulas: (f(x+h) − f(x−h)) / 2h for tiny h. That numerical derivative is how you'll check every gradient you ever derive — it's the ground truth to trust.",
          "A network has millions of parameters, so we need partial derivatives: ∂L/∂w — the change in loss L per small change in one weight w, all else frozen. Written as a vector of all partials, it's the gradient — a compass pointing uphill over the loss landscape.",
          "The chain rule joins steps: if z = w·x and L = f(z), then ∂L/∂w = ∂L/∂z · ∂z/∂w. Errors at the output flow backward through this multiplication of local slopes — the entire mechanism of backpropagation, which you'll build two lessons from now."
        ],
        terms: [["derivative", "Slope of a function at a point — sensitivity to a tiny nudge"], ["partial derivative", "Sensitivity to one variable with the others held fixed"], ["gradient", "The vector of all partials — uphill direction of the loss"]]
      },
      visual: { fig: "deriv" },
      code: { file: "derivative.py", note: "The central difference gives the numerical derivative; for f(x) = x² it matches the analytic 2x exactly to 4 decimals.", source: "import numpy as np\n\ndef f(x):\n    return x ** 2\n\nh = 1e-5\nx = 3.0\nnumeric = (f(x + h) - f(x - h)) / (2 * h)\nprint(round(numeric, 4))\nprint(2 * x)   # the analytic answer", output: "6.0\n6.0" },
      lab: { runnable: true, file: "numeric_grad.py", hint: "Central difference: (f(x+h) − f(x−h)) / (2h) with h = 1e-5. For x² at 3 the slope is 6.", check: isText("6.0"), starter: "import numpy as np\n\ndef f(x):\n    return x ** 2\n\nh = 1e-5\nx = 3.0\n# print the numerical derivative, rounded to 1 decimal\n" },
      quiz: [
        { q: "What does f′(x) measure?", options: ["The value of f at x", "The slope — how f responds to a tiny nudge of x", "The area under f"], a: 1, why: "The derivative is the local rate of change: nudge x by Δ, output moves ≈ f′(x)·Δ. That's exactly how a training step decides which way to move a weight." },
        { q: "What is ∂L/∂w?", options: ["The loss value", "How the loss changes when only w moves slightly", "The weight's gradient step size"], a: 1, why: "A partial derivative freezes everything except one parameter — the loss's sensitivity to that single weight." },
        { q: "The chain rule says ∂L/∂w = …", options: ["∂L/∂z · ∂z/∂w", "∂L + ∂w", "L/z · w"], a: 0, why: "Sensitivities multiply along the path: change in w affects z, which affects L — the product of local slopes is the total slope." },
        { q: "Why compute a numerical derivative?", options: ["It is faster", "To check an analytic derivation — the two must match", "It replaces training"], a: 1, why: "The central-difference formula needs no calculus and can't make algebra mistakes — the standard sanity check (“gradient check”) for hand-derived backprop." },
        { q: "The gradient points…", options: ["Uphill in the loss — training steps the other way", "Always toward the data", "From input to output"], a: 0, why: "The gradient is the steepest-ascent direction; gradient descent subtracts it. Moving against the slope is the whole method." }
      ],
      challenge: { name: "Analytic vs numeric", task: "For f(x) = x³ at x = 2, print the numerical derivative (central difference, h = 1e-4) rounded to 1 decimal.", data: "f(x) = x³, x = 2, h = 1e-4", req: ["The output is one number"], limits: ["No analytic formula in the print — compute the difference quotient"], hints: ["numeric = (f(x+h) − f(x−h)) / (2h).", "The true derivative 3x² = 12 — your numeric value should round to 12.0."], diff: 2, runnable: true, file: "cube_deriv.py", starter: "import numpy as np\n\ndef f(x):\n    return x ** 3\n\nh = 1e-4\nx = 2.0\n# print the numerical derivative, rounded to 1 decimal\n", check: isText("12.0") },
      summary: { points: ["The derivative is sensitivity to a nudge", "Partial derivatives make it per-parameter", "The chain rule multiplies local slopes along a path"], formulas: ["f′(x) ≈ (f(x+h) − f(x−h)) / 2h", "∂L/∂w = ∂L/∂z · ∂z/∂w"], libs: ["numerical gradients", "np.float64"], canDo: ["Compute any derivative numerically", "Trust and verify gradient derivations"], docs: [["Chain rule", "https://en.wikipedia.org/wiki/Chain_rule"]] }
    },
    {
      title: "Gradient Descent",
      blurb: "Roll downhill: the learning rate decides everything",
      theory: {
        lead: "Gradient descent is one line: w ← w − lr·∂L/∂w. Follow the slope downhill, over and over. Everything subtle about it lives in the learning rate: too small and you crawl, too large and you overshoot and bounce out of the valley.",
        paragraphs: [
          "Try the simulator: on f(x) = x⁴ − 3x² + 1 there are two valleys and a hill between them. A small lr slides you into the nearest valley; a big lr rockets across the whole landscape and diverges — the loss explodes instead of shrinking. That failure is not exotic: it's the most common first bug in real training runs.",
          "The same line trains every parameter of every network — from the 11 weights of the toy to a billion-parameter language model. What changes is how the gradient is estimated (batches), how lr is scheduled (decay), and how the process is stabilized (momentum, Adam).",
          "Convergence means the gradient is nearly zero: you're at the flat bottom of a valley. In deep nets the landscape has many valleys — some better than others. Initialization decides which valley you start near; that's why random seeds matter, and why we'll fix a seed in the final lab."
        ],
        terms: [["learning rate", "The step size along the negative gradient — the most important hyperparameter"], ["convergence", "The gradient ≈ 0; parameters stop moving"], ["local minimum", "A valley that is not the lowest point of the whole landscape"]]
      },
      visual: { sim: "gd" },
      code: { file: "gd.py", note: "x = x − lr·2x shrinks x by the factor (1 − 2·lr) each step. From 5.0 with lr = 0.1, thirty steps leave x at 0.0062 — convergence in action.", source: "import numpy as np\n\ndef grad(x):\n    return 2 * x   # f(x) = x ** 2\n\nx = 5.0\nlr = 0.1\nfor step in range(30):\n    x = x - lr * grad(x)\nprint(round(x, 4))", output: "0.0062" },
      lab: { runnable: true, file: "gd_lab.py", hint: "Repeat x = x - 0.1 * 2 * x thirty times — each step multiplies x by 0.8.", check: isText("0.0062"), starter: "import numpy as np\n\nx = 5.0\n# run 30 gradient descent steps on f(x) = x**2 with lr = 0.1,\n# then print x rounded to 4 decimals\n" },
      quiz: [
        { q: "The gradient descent update is…", options: ["w ← w − lr·∂L/∂w", "w ← w + lr·∂L/∂w", "w ← lr·w"], a: 0, why: "Subtract the slope: the gradient points uphill in loss, and we want to go down. lr scales the step." },
        { q: "The learning rate is too high. What happens?", options: ["Training is slow but safe", "Steps overshoot — the loss can grow and diverge", "The gradient becomes negative"], a: 1, why: "Too-large steps jump across the valley, landing higher than you started; repeated overshooting makes the loss explode — watch the simulator to see it." },
        { q: "What does “converged” mean?", options: ["The loss is exactly zero", "The gradient is nearly zero — parameters barely move", "The learning rate decayed to zero"], a: 1, why: "At a flat point the update vanishes. Perfect zero loss almost never happens; flat gradients are the practical stopping sign." },
        { q: "Why does the demo shrink x by a constant factor?", options: ["The lr doubles each step", "For f(x)=x², x − lr·2x = x(1 − 2·lr)", "NumPy optimizes it"], a: 1, why: "The gradient is proportional to x itself, so each step multiplies x by (1 − 2·lr): exponential approach to the minimum." },
        { q: "A non-convex loss means…", options: ["No minimum exists", "Many valleys — the start point decides which one you find", "Gradients point uphill"], a: 1, why: "Non-convex landscapes have multiple local minima. Initialization (and seed) pick your starting valley — one reason training runs differ." }
      ],
      challenge: { name: "Escape the valley", task: "Minimize f(x) = (x − 2)² starting from x = 0. Choose a learning rate and a number of steps so that the final x rounds to a value within 0.05 of 2 — print round(x, 2).", data: "f(x) = (x − 2)², start x = 0", req: ["The output is one number within [1.95, 2.05]"], limits: ["Use the gradient update — no direct assignment x = 2"], hints: ["The gradient is 2(x − 2). Each step: x -= lr * 2 * (x - 2).", "lr = 0.4 shrinks the gap by factor 0.2 per step: 3–4 steps are plenty."], diff: 2, runnable: true, file: "escape.py", starter: "import numpy as np\n\nx = 0.0\n# pick a learning rate, run gradient descent on f(x) = (x - 2)**2,\n# print round(x, 2)\n", check: (out) => { const v = parseFloat(String(out).trim().split("\n").pop()); return !isNaN(v) && Math.abs(v - 2) <= 0.05; } },
      summary: { points: ["One line trains everything: w ← w − lr·∂L/∂w", "lr too high diverges; too low crawls", "Non-convex landscapes make initialization matter"], formulas: ["w ← w − lr·∂L/∂w"], libs: ["plain Python loops", "NumPy scalars"], canDo: ["Run gradient descent by hand", "Diagnose a diverging training run"], docs: [["Gradient descent", "https://en.wikipedia.org/wiki/Gradient_descent"]] }
    },
    {
      title: "Backpropagation",
      blurb: "The chain rule, run backwards through the network",
      theory: {
        lead: "Backpropagation is not a separate algorithm — it is the chain rule applied backwards, layer by layer. The loss's error signal flows from the output through every matrix to every single weight. Nothing else exists in a neural network to learn with.",
        paragraphs: [
          "Forward pass: z = w·x + b, a = σ(z), L = (a − y)². Backward: ∂L/∂a = 2(a − y); multiply by σ′(z) = a(1 − a) to get ∂L/∂z; multiply by x to get ∂L/∂w. Three small multiplications — the error, the activation's slope, the input — and you have the exact gradient for that weight.",
          "For a layer, the same logic runs as matrix products: the output error d_out flows through Wᵀ to become the hidden error d_hidden = (d_out @ Wᵀ) · h(1−h), and the weight gradients are the inputs times the errors: dW = Xᵀ @ d_hidden. Backprop is matmuls, just run right-to-left.",
          "This is why activations must be differentiable and why saturating activations were a problem: a(1−a) ≈ 0 in the sigmoid tails kills the backward signal. Gradient descent then nudges the output layer — nearest to the loss — while deep layers starve. ReLU's constant slope 1 for positives is what set deep networks free."
        ],
        terms: [["backprop", "The chain rule run backwards — error signals from loss to every weight"], ["error signal", "∂L/∂z flowing backwards through a neuron"], ["vanishing gradient", "Backward signals shrinking to ~0 through saturating activations"]]
      },
      visual: { fig: "chain" },
      code: { file: "backprop.py", note: "One neuron, one example: the three factors multiply into dL/dw. The update then moves w the tiny amount 0.5·dL/dw — one learning step, complete.", source: "import numpy as np\n\nx, w, b, y = 2.0, 1.5, 0.0, 1.0\nz = w * x + b\na = 1 / (1 + np.exp(-z))\nloss = (a - y) ** 2\n\ndL_da = 2 * (a - y)\nda_dz = a * (1 - a)\ndz_dw = x\ndL_dw = dL_da * da_dz * dz_dw\nprint(round(float(dL_dw), 5))\nw = w - 0.5 * dL_dw\nprint(round(float(w), 5))", output: "-0.00857\n1.50429" },
      lab: { runnable: true, file: "backprop_lab.py", hint: "z = w·x + b; a = σ(z); dL_dw = 2(a−y) · a(1−a) · x. For these numbers it rounds to −0.00857.", check: isText("-0.00857"), starter: "import numpy as np\n\nx, w, b, y = 2.0, 1.5, 0.0, 1.0\n# forward: z, a = sigmoid(z)\n# backward: dL_dw = 2*(a - y) * a*(1 - a) * x\n# print dL_dw rounded to 5 decimals\n" },
      quiz: [
        { q: "Backpropagation is…", options: ["A new optimization algorithm", "The chain rule applied backwards through the network", "A way to initialize weights"], a: 1, why: "It's bookkeeping for the chain rule: local slopes multiplied along paths from the loss back to each parameter. Gradient descent still does the updating." },
        { q: "In ∂L/∂w = ∂L/∂a · ∂a/∂z · ∂z/∂w, what is ∂z/∂w?", options: ["The input x", "The loss", "The learning rate"], a: 0, why: "Since z = w·x + b, z changes one-for-one with w scaled by x: ∂z/∂w = x. The input literally weights the weight's own gradient." },
        { q: "Why do saturating activations cause “vanishing gradients”?", options: ["They output zeros", "Their slopes σ(1−σ) ≈ 0 in the tails, so backward signals shrink", "They use too much memory"], a: 1, why: "Each saturated layer multiplies the backward signal by ~0 — stack a few and the error reaching early layers is effectively zero: they stop learning." },
        { q: "For a hidden layer, the weight gradient dW equals…", options: ["Xᵀ @ d_hidden", "W @ d_out", "the loss itself"], a: 0, why: "Every weight connects one input to one neuron; its gradient is (that input) × (that neuron's error) — batch-wise, the inputs transposed times the errors." },
        { q: "What does the backward pass compute first?", options: ["∂L/∂w for the first layer", "∂L/∂a at the output, right where the loss is", "The new weights"], a: 1, why: "The chain rule starts from the loss: the output error is the seed, and every earlier gradient is built by multiplying it backwards through the layers." }
      ],
      challenge: { name: "Two-layer gradient", task: "A tiny 2-2-1 sigmoid network: x = [1.0, 0.0], W1 = [[0.5, 0.2], [0.3, 0.1]], W2 = [0.4, 0.6], target y = 1. Run the forward pass, then compute ∂L/∂W1[0,0] with the chain rule — print it rounded to 4 decimals.", data: "x = [1, 0]; W1 = [[0.5, 0.2], [0.3, 0.1]]; W2 = [0.4, 0.6]; y = 1; MSE loss", req: ["The output is one number (≈ -0.0155)"], limits: ["Compute every step — no skipped chain links"], hints: ["Forward: h = σ(x@W1); out = σ(h@W2). Then dL/dout = 2(out−y); dz2 = dL/dout · out(1−out); dh = dz2 · W2 · h(1−h).", "dW1[i,j] = xᵢ · dhⱼ. You need W1[0,0]: x₀ · dh₀. Take it step by step and round only at the end."], diff: 3, runnable: true, file: "chain2.py", starter: "import numpy as np\n\ndef s(t):\n    return 1 / (1 + np.exp(-t))\n\nx = np.array([1.0, 0.0])\nW1 = np.array([[0.5, 0.2], [0.3, 0.1]])\nW2 = np.array([0.4, 0.6])\ny = 1.0\n# forward, then backward: print dL/dW1[0,0] rounded to 4 decimals\n", check: isText("-0.0155") },
      summary: { points: ["Backprop is the chain rule run backwards", "Each weight's gradient = its input × the neuron's error", "Saturation kills backward signals — ReLU revived deep learning"], formulas: ["∂L/∂w = ∂L/∂a · ∂a/∂z · ∂z/∂w", "d_hidden = (d_out @ Wᵀ) · h(1−h)"], libs: ["the chain rule", "matmul backwards"], canDo: ["Derive a gradient through any small network", "Explain why activations must be differentiable"], docs: [["Backpropagation — 3Blue1Brown", "https://www.3blue1brown.com/topics/neural-networks"]] }
    },
    {
      title: "Building Neural Networks with NumPy",
      blurb: "The final assembly: a trained network, zero frameworks",
      theory: {
        lead: "Every piece now exists: forward, loss, gradients, updates. A neural network trainer is just these four steps in a loop — 30 lines of NumPy. Writing it once by hand is what separates “I used PyTorch” from “I understand what PyTorch does for me”.",
        paragraphs: [
          "The loop: forward the batch through the layers; measure the loss; backpropagate the errors; update every weight with gradient descent. One pass over the data is an epoch. Watch the loss fall in the code below — a 2-2-1 network solving XOR, the problem that killed the perceptron.",
          "Two engineering details matter. Fix the random seed so results reproduce — otherwise every run finds a different valley. And compute the backward pass in the exact reverse order of the forward pass: the layers' stored activations (h, out) are exactly the values the gradients need.",
          "When you later write `loss.backward()` in PyTorch, this lesson is what happens inside — autograd builds the same chain products automatically. The framework is speed and convenience, not a different science. You now hold the whole mechanism in your head — that was the point of this module."
        ],
        terms: [["epoch", "One full pass of the training data through the loop"], ["training loop", "forward → loss → backward → update, repeated"], ["autograd", "A framework's automatic backprop — the same chain rule, done for you"]]
      },
      visual: { fig: "trainingloop" },
      code: { file: "net.py", note: "This loop learns XOR using L = ½·Σ(out − y)², so ∂L/∂out = out − y. Mean squared error would scale the gradient by 2/N. Compute both layers’ gradients with the original weights before updating them.", source: "import numpy as np\nnp.random.seed(42)\n\ndef sigmoid(t):\n    return 1 / (1 + np.exp(-t))\n\nX = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=float)\ny = np.array([[0], [1], [1], [0]], dtype=float)\n\nW1 = np.random.randn(2, 4) * 0.5\nb1 = np.zeros((1, 4))\nW2 = np.random.randn(4, 1) * 0.5\nb2 = np.zeros((1, 1))\nlr = 1.5\n\nfor epoch in range(4000):\n    h = sigmoid(X @ W1 + b1)\n    out = sigmoid(h @ W2 + b2)\n    d2 = (out - y) * out * (1 - out)\n    d1 = (d2 @ W2.T) * h * (1 - h)\n    W2 -= lr * h.T @ d2\n    b2 -= lr * d2.sum(axis=0)\n    W1 -= lr * X.T @ d1\n    b1 -= lr * d1.sum(axis=0)\n\nout = sigmoid(sigmoid(X @ W1 + b1) @ W2 + b2)\nprint((out > 0.5).astype(float).ravel())", output: "[0. 1. 1. 0.]" },
      lab: { runnable: true, file: "train_xor.py", hint: "Assemble the pieces from this module: seeded init, forward, backprop, update loop. The network must solve all 4 XOR points.", check: (out) => { const v = parseFloat(String(out).trim().split("\n").pop()); return !isNaN(v) && v >= 0.999; }, starter: "import numpy as np\nnp.random.seed(42)\n\ndef sigmoid(t):\n    return 1 / (1 + np.exp(-t))\n\nX = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=float)\ny = np.array([[0], [1], [1], [0]], dtype=float)\n\n# initialize a 2-4-1 network, train it with backprop,\n# then print the accuracy: float((pred == y).mean())\n" },
      quiz: [
        { q: "What are the four steps of the training loop, in order?", options: ["forward → loss → backward → update", "init → shuffle → split → save", "backward → forward → loss → eval"], a: 0, why: "Predict, measure wrongness, spread the error back, move the weights — then repeat until the loss flattens." },
        { q: "Why fix np.random.seed(42)?", options: ["It makes the network smaller", "Initialization picks the starting valley — the seed makes runs reproducible", "It speeds up matmul"], a: 1, why: "Random weights decide which valley descent lands in. A fixed seed makes your loss curves, checks and demos reproducible — for yourself and for others." },
        { q: "One epoch is…", options: ["One gradient step", "One full pass over the training data", "One backward pass"], a: 1, why: "An epoch sweeps every sample once. Small datasets need thousands of epochs; large ones may need fewer than ten." },
        { q: "Why does the backward pass need the stored h and out?", options: ["For the learning rate", "Gradients reuse the forward activations: h(1−h) needs h, updates need the inputs", "For the loss history"], a: 1, why: "Backprop consumes the forward pass's intermediate values — that's why frameworks store activations during forward and why big models trade memory for speed." },
        { q: "After this module, PyTorch's loss.backward() is…", options: ["A different algorithm", "The same chain rule, automated", "Only for images"], a: 1, why: "Autograd records the forward operations and multiplies the same local slopes backwards. You've now implemented its essence by hand." }
      ],
      challenge: { name: "Eight hidden units", task: "Retrain the XOR network with 8 hidden neurons instead of 4 (same seed, lr, epochs). Print the final accuracy as a float.", data: "XOR, architecture 2-8-1", req: ["Expected accuracy on all four training rows is 1.0"], limits: ["Only change the hidden size — keep the loop intact"], hints: ["With width 8, W1, b1, and W2 have shapes (2, 8), (1, 8), and (8, 1). b2 stays (1, 1).", "The accuracy print stays the same: float((pred == y).mean())."], diff: 3, runnable: true, file: "wider.py", starter: "import numpy as np\nnp.random.seed(42)\n\ndef sigmoid(t):\n    return 1 / (1 + np.exp(-t))\n\nX = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=float)\ny = np.array([[0], [1], [1], [0]], dtype=float)\n\n# the same trainer, but with 8 hidden neurons\n# print the accuracy: float((pred == y).mean())\n", check: (out) => { const v = parseFloat(String(out).trim().split("\n").pop()); return !isNaN(v) && v >= 0.999; } },
      summary: { points: ["A trainer is four steps in a loop — nothing hidden", "Seeds make results reproducible", "Backprop reuses the forward pass's activations"], formulas: ["loop: forward → loss → backward → update"], libs: ["np.random.seed", "np.random.randn", "everything from this module"], canDo: ["Train a neural network from scratch", "Read PyTorch code as a convenience layer over ideas you own"], docs: [["NumPy random", "https://numpy.org/doc/stable/reference/random/index.html"]] }
    }
  ]
};
