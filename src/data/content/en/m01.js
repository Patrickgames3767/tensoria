// MODULE 1 — NumPy & Mathematical Foundations (EN), full content
import { near, isText } from "../../checks.js?v=31";

export const M01 = {
  title: "NumPy & Mathematical Foundations", phase: 0, ready: true,
  blurb: "Arrays, linear algebra and the math behind every model",
  about: "Every model — from linear regression to a transformer — is a chain of operations on arrays of numbers. This module builds that foundation: what an array really is, how to compute with whole arrays instead of loops, and the linear algebra and statistics that machine learning is written in.",
  outcomes: ["Create, index and reshape NumPy arrays of any dimensionality", "Replace Python loops with vectorized operations and broadcasting", "Understand dot products, matrix multiplication and norms geometrically", "Describe data with means, medians, standard deviations and masks"],
  prereqs: ["Python: variables, conditions, loops, functions", "Lists, dictionaries and tuples", "Basic file handling"],
  tech: ["NumPy"],
  project: { name: "Vector Statistics Studio", desc: "Compute a full statistical profile of a dataset — center, spread, outliers and top values — using only vectorized NumPy." },
  lessons: [
    {
      title: "Introduction to NumPy",
      blurb: "Why arrays beat lists, and what a dtype really is",
      theory: {
        lead: "A Python list stores anything and walks elements one by one. NumPy stores numbers of one type and computes the whole array at once. That single idea — replace the loop with one operation over a block of memory — is what makes machine learning possible on real data.",
        paragraphs: [
          "A photograph is a grid of pixel values. A table is a grid of features. A sentence in a language model is a sequence of embedding vectors. All of them are arrays. NumPy gives you one mental model — an ndarray — that covers every one of those cases.",
          "The cost of the speed is discipline: an array has a single dtype. Every cell holds the same kind of number, so NumPy can apply one machine instruction to a thousand cells at once. A list has to check the type of every element; an array never does.",
          "The two attributes you will read most often are shape — the size of each axis — and dtype — what kind of number lives inside. Get in the habit of checking both before any computation: most real bugs in ML code are shape bugs."
        ],
        terms: [["ndarray", "NumPy's n-dimensional array — one block of memory with a shape"], ["dtype", "The data type of the array's elements, e.g. int64 or float64"], ["vectorization", "Applying one operation to a whole array instead of looping"]]
      },
      visual: { fig: "matrix" },
      code: { file: "first_array.py", note: "shape is a tuple of axis sizes, not the element count — that's size. Here the dtype is int64 because we ask for it explicitly; without dtype= NumPy picks the platform's default integer (int64 on most systems, int32 in the browser runtime).", source: "import numpy as np\n\na = np.array([3, 7, 1, 9, 5], dtype=np.int64)\nm = np.array([[1, 2, 3],\n              [4, 5, 6]], dtype=np.int64)\n\nprint(a.shape, a.dtype)\nprint(m.shape, m.dtype)\nprint(float(a.mean()))", output: "(5,) int64\n(2, 3) int64\n5.0" },
      lab: { runnable: true, file: "mean.py", hint: "Arrays have a mean() method. Wrap the result in float() so the output is a single number.", check: near(5), starter: "import numpy as np\n\narr = np.array([3, 7, 1, 9, 5])\n# print the mean value\n" },
      quiz: [
        { q: "How does an ndarray differ from a list in computation?", options: ["It only stores strings", "It computes the whole array in one operation", "It can only have one element"], a: 1, why: "An array applies one vectorized operation to a block of memory — no per-element loop, no per-element type checks." },
        { q: "What is the shape of a 2-row, 3-column matrix?", options: ["(2, 3)", "(3, 2)", "(6,)"], a: 0, why: "shape lists axis sizes in order: rows first, then columns — (2, 3) means 2 rows × 3 columns." },
        { q: "Why does an array need a single dtype?", options: ["To resize easily in a loop", "To store numbers of one type and compute them fast", "To print tables more nicely"], a: 1, why: "One dtype means every cell is the same size and kind — the CPU can process thousands of cells with one instruction." },
        { q: "What does arr.size return?", options: ["The shape tuple", "The total number of elements", "The dtype"], a: 1, why: "size is the total element count (rows × columns × …), while shape is the tuple of per-axis sizes." },
        { q: "A grayscale photo of 256×256 pixels is stored as an array. What is it?", options: ["A 1-D array", "A 2-D array of brightness values", "A list of lists of strings"], a: 1, why: "One brightness number per pixel, laid out in 256 rows and 256 columns — a 2-D array. A color photo would add a channel axis and become 3-D." }
      ],
      challenge: { name: "Array passport", task: "Print the passport of the matrix m: its shape, its dtype name and the number of elements — one per line.", data: "m = np.array([[1, 2, 3], [4, 5, 6]])", req: ["Three lines of output, in the order: shape, dtype name, size"], limits: ["No manual counting — use attributes only"], hints: ["The attributes are m.shape, m.dtype.name and m.size.", "A tuple prints like (2, 3); the dtype name depends on the platform — int64 on most systems, int32 in this browser runtime. Print what your machine says."], diff: 1, runnable: true, file: "passport.py", starter: "import numpy as np\n\nm = np.array([[1, 2, 3],\n              [4, 5, 6]])\n# print shape, dtype name and size, one per line\n", check: (out) => { const ls = out.trim().split("\n"); return ls.length >= 3 && out.includes("(2, 3)") && /int(32|64)/.test(out) && out.includes("6"); } },
      summary: { points: ["An array computes all its numbers at once — the loop disappears into C.", "shape describes the axes, size counts the elements, dtype names the number kind.", "A single dtype is the price of vectorized speed."], formulas: [], libs: ["np.array", "ndarray.shape", "ndarray.size", "ndarray.dtype"], canDo: ["Create arrays from Python lists", "Read shape and dtype of any array"], docs: [["NumPy — the absolute basics", "https://numpy.org/doc/stable/user/absolute_beginners.html"]] }
    },
    {
      title: "Arrays & Dimensions",
      blurb: "Axes, ndim, and reshaping data without copying it",
      theory: {
        lead: "The same six numbers can be a vector, a table or a cube — reshaping only changes how you look at the block, not the block itself. Understanding axes is understanding every tensor you will ever meet in deep learning.",
        paragraphs: [
          "An axis is a direction along which the array is organized. A 1-D array has one axis; a 2-D matrix has two — rows (axis 0) and columns (axis 1). A batch of 100 color photos is a 4-D array: (batch, height, width, channels).",
          "reshape returns a new view whenever the memory allows it: same numbers, new shape. The only rule is the element count must match. The special value -1 means “figure this axis out yourself”.",
          "In deep learning you will reshape constantly: flatten an image into a vector for a fully-connected layer, add a batch axis, or squeeze out a size-1 axis. The data never moves — only the shape does."
        ],
        terms: [["axis", "A numbered direction of the array; axis 0 is the outermost"], ["ndim", "How many axes the array has"], ["view", "A new shape over the same memory, no copy involved"]]
      },
      visual: { sim: "shapes" },
      code: { file: "reshape.py", note: "reshape never reorders the data — row-major order is preserved, only the boundaries change. The -1 axis is computed from the rest.", source: "import numpy as np\n\nflat = np.arange(6)\nprint(flat.shape)\n\na = flat.reshape(2, 3)\nb = flat.reshape(3, 2)\nc = flat.reshape(2, 3, 1)\nprint(a.shape, b.shape, c.shape)\nprint(flat.reshape(-1, 2).shape)", output: "(6,)\n(2, 3) (3, 2) (2, 3, 1)\n(3, 2)" },
      lab: { runnable: true, file: "reshape_lab.py", hint: "np.arange(6) makes the numbers 0..5. reshape them into 2 rows and 3 columns, then print the shape.", check: isText("(2, 3)"), starter: "import numpy as np\n\nflat = np.arange(6)\n# reshape into 2 rows and 3 columns, print the shape\n" },
      quiz: [
        { q: "What does a.shape describe?", options: ["The total number of elements", "The size of each axis, in order", "The memory address"], a: 1, why: "shape is a tuple with one entry per axis — (2, 3) means axis 0 has size 2 and axis 1 has size 3." },
        { q: "How many axes does a batch of 100 color images of 32×32 have?", options: ["3", "4", "100"], a: 1, why: "One axis each for batch, height, width and channels — a 4-D tensor like (100, 32, 32, 3)." },
        { q: "What does reshape(-1, 2) on a 6-element array give?", options: ["An error", "Shape (3, 2) — the -1 axis is inferred", "Shape (-1, 2)"], a: 1, why: "NumPy computes the unknown axis from the element count: 6 numbers in rows of 2 → 3 rows." },
        { q: "Does reshape copy the data?", options: ["Always", "Usually not — it creates a view over the same memory", "Only for small arrays"], a: 1, why: "When the layout allows it, reshape is a free view — the numbers stay in place and only the shape bookkeeping changes." },
        { q: "Why does a fully-connected layer flatten the image first?", options: ["To compress it", "Because the layer's weight matrix expects a vector, not a grid", "To remove the color"], a: 1, why: "A dense layer computes y = W·x — W needs a vector input, so (28, 28) becomes (784,) with reshape(-1)." }
      ],
      challenge: { name: "Back and forth", task: "Take the numbers 0..11 as a flat array. Reshape them into 3 rows and 4 columns, then reshape that matrix back into a flat vector of length 12 — and print the final shape.", data: "flat = np.arange(12)", req: ["The last printed line must be the final shape"], limits: ["Do not create a new array from a list — use reshape"], hints: ["First: flat.reshape(3, 4). Second: reshape(-1) flattens any array.", "A flat vector of 12 elements has shape (12,)."], diff: 1, runnable: true, file: "back_forth.py", starter: "import numpy as np\n\nflat = np.arange(12)\n# reshape to (3, 4), then back to a flat (12,) and print the final shape\n", check: isText("(12,)") },
      summary: { points: ["axes are numbered directions; ndim counts them", "reshape re-labels the same memory into a new shape", "-1 lets NumPy infer one axis automatically"], formulas: [], libs: ["np.arange", "ndarray.reshape", "ndarray.ndim"], canDo: ["Reshape tensors for any layer", "Read and predict shapes before running code"], docs: [["NumPy — basics of arrays", "https://numpy.org/doc/stable/user/basics.html"]] }
    },
    {
      title: "Mathematical Operations",
      blurb: "Vectorized math and the broadcasting rules",
      theory: {
        lead: "On a NumPy array, arithmetic means one instruction applied to every element. Two arrays of the same shape combine elementwise; arrays of different shapes follow the broadcasting rules — stretch dimensions of size 1 instead of copying data.",
        paragraphs: [
          "a * 2 multiplies every element by 2. a + b adds the arrays cell by cell. np.sqrt, np.exp, np.abs — every mathematical function you know is vectorized. The loop you would write in pure Python happens in compiled C.",
          "Broadcasting is how shapes are reconciled: compare axes from the right; a size-1 axis can stretch to any length; missing leading axes are treated as size 1. A (3,) row plus a (2, 1) column becomes a (2, 3) table — the row copies down, the column copies right, without any actual copying in memory.",
          "This is the grammar of model code: prices * 0.15 computes a whole tip column; scores * mask zeroes out filtered elements. When you see a shape error in ML code, you are almost always looking at a broadcasting rule that didn't line up."
        ],
        terms: [["elementwise", "The same operation applied to each aligned pair of elements"], ["broadcasting", "Automatic stretching of size-1 axes to make shapes compatible"], ["ufunc", "A universal function — vectorized math like np.sqrt applied to whole arrays"]]
      },
      visual: { fig: "broadcast" },
      code: { file: "broadcasting.py", note: "The (2,1) column and the (3,) row broadcast to a (2,3) table. NumPy stretched size-1 axes — no loops, no copies.", source: "import numpy as np\n\nprices = np.array([10.0, 20.0, 30.0])\ntips = prices * 0.15\nprint(tips)\n\nmonthly = np.array([[10.0], [20.0]])\ntotal = monthly + prices\nprint(total)", output: "[1.5 3.  4.5]\n[[20. 30. 40.]\n [30. 40. 50.]]" },
      lab: { runnable: true, file: "normalize.py", hint: "The population standard deviation is x.std(). Round the result to 2 decimals with round().", check: isText("2.83"), starter: "import numpy as np\n\nx = np.array([3, 7, 1, 9, 5])\n# print the population standard deviation, rounded to 2 decimals\n" },
      quiz: [
        { q: "What does a + 1 do to an array?", options: ["Adds 1 to every element", "Adds 1 to the first element only", "Appends a 1"], a: 0, why: "The scalar broadcasts against every element — one instruction for the whole array." },
        { q: "A (2, 1) column meets a (3,) row. What is the result shape?", options: ["(2,)", "(2, 3)", "(3, 2)"], a: 1, why: "The row becomes (1, 3); then the size-1 axes stretch — the column grows right, the row grows down, giving (2, 3)." },
        { q: "What is np.exp(a) for an array a?", options: ["e raised to each element", "The exponential of the sum", "A Python loop in disguise"], a: 0, why: "np.exp is a ufunc: one vectorized call raises e to every element — this is exactly the sigmoid formula's core." },
        { q: "Why is vectorized code faster than a for-loop?", options: ["It skips half the numbers", "The loop runs in compiled C over contiguous memory", "It uses less RAM"], a: 1, why: "The Python interpreter never visits the elements — the operation runs as machine code over the whole block." },
        { q: "Which pair can NOT be broadcast together?", options: ["(4, 1) and (1, 3)", "(4, 3) and (3,)", "(4, 3) and (4,)"], a: 2, why: "Axes are compared from the right: (4, 3) and (4,) mismatch 3 vs 4 and neither is 1 — an error. The others have a stretchable size-1 axis." }
      ],
      challenge: { name: "Clip and count", task: "For the array arr, count how many values lie inside the range [2, 8] (inclusive) — with a single boolean mask, then print the count.", data: "arr = np.array([3, 7, 1, 9, 5])", req: ["The output is one integer"], limits: ["No loops and no if — a combined mask only"], hints: ["Two masks: (arr >= 2) and (arr <= 8). Combine them with &.", "The sum of a boolean array counts the True values."], diff: 2, runnable: true, file: "clip_count.py", starter: "import numpy as np\n\narr = np.array([3, 7, 1, 9, 5])\n# count values in [2, 8] with one mask, print the count\n", check: near(3) },
      summary: { points: ["Arithmetic on arrays is elementwise and runs in C", "Broadcasting stretches size-1 axes instead of copying", "Boolean masks combine with & and | — never and/or"], formulas: ["broadcast: (a, 1) with (b,) → (a, b)"], libs: ["np.sqrt", "np.exp", "ndarray.sum", "boolean masks"], canDo: ["Vectorize any formula over a whole array", "Predict result shapes before running"], docs: [["Broadcasting", "https://numpy.org/doc/stable/user/basics.broadcasting.html"]] }
    },
    {
      title: "Linear Algebra",
      blurb: "Dot products, matrix multiplication and norms",
      theory: {
        lead: "A dot product measures how much two vectors agree: multiply matching entries and sum. Matrix multiplication is that agreement computed for every row against every column at once — and it is literally the whole compute budget of a neural network.",
        paragraphs: [
          "Geometrically, u·v = |u||v|cos θ: the dot product is large when vectors point the same way, zero when they are perpendicular, negative when they oppose. A “similarity score” between embeddings is a dot product with normalized vectors — cosine similarity.",
          "A matrix–vector product A·x is a machine that builds a new vector out of x's coordinates — every neural layer is exactly that: y = W·x + b. Two matrices multiply as (rows of A)·(columns of B); the inner dimensions must agree or the product doesn't exist.",
          "The norm |x| is the vector's length. Normalizing by norms turns dot products into cosines and makes comparisons fair across scales. When you later read “attention is Q·Kᵀ”, you already know what that computes: agreement scores between every query and every key."
        ],
        terms: [["dot product", "Σ of elementwise products — measures agreement of two vectors"], ["matmul", "Every output cell is one row's dot product with one column"], ["norm", "The length of a vector: sqrt of the sum of squares"]]
      },
      visual: { fig: "matmul" },
      code: { file: "matmul.py", note: "The @ operator is matrix multiplication. Note the shape rule: (2, 3) @ (3, 2) → (2, 2). The norm is the vector's length.", source: "import numpy as np\n\nu = np.array([1, 2, 3])\nv = np.array([2, 4, 6])\nprint(u @ v)\n\nA = np.array([[2, 1, 0],\n              [0, 3, 1]])\nB = np.array([[1, 2],\n              [0, 1],\n              [4, 0]])\nprint(A @ B)\nprint(np.linalg.norm(u))", output: "28\n[[2 5]\n [4 3]]\n3.7416573867739413" },
      lab: { runnable: true, file: "cosine.py", hint: "cos(u, v) = (u @ v) / (norm(u) * norm(v)). For these vectors the answer is exactly 1.0.", check: isText("1.0"), starter: "import numpy as np\n\nu = np.array([1.0, 2.0, 3.0])\nv = np.array([2.0, 4.0, 6.0])\n# print the cosine similarity, rounded to 1 decimal\n" },
      quiz: [
        { q: "What does the dot product of two perpendicular vectors equal?", options: ["Their sum", "0", "1"], a: 1, why: "Perpendicular means cos 90° = 0, and the dot product is |u||v|cos θ — so it is exactly zero." },
        { q: "Cell [i, j] of A @ B is…", options: ["Row i of A dotted with column j of B", "The sum of all elements", "Column j of A times row i of B"], a: 0, why: "Matmul is a grid of dot products — every output cell pairs one row of A with one column of B." },
        { q: "A neural layer computes…", options: ["y = W·x + b", "y = x + W", "y = W / x"], a: 0, why: "Every dense layer is an affine transform: a matrix–vector product plus a bias vector. Everything else (activations) is built on top." },
        { q: "When can (4, 3) be multiplied by (3, 5)?", options: ["Never", "Always — inner dimensions match: (4, 5) result", "Only after transposing"], a: 1, why: "The rule is (a, n) @ (n, b) → (a, b) — inner dimensions must be equal, here 3 = 3." },
        { q: "What is cosine similarity?", options: ["The dot product of normalized vectors", "The angle sum", "The norm difference"], a: 0, why: "Dividing each vector by its norm makes them length 1 — then the dot product is just the cosine of the angle between them." }
      ],
      challenge: { name: "Closest vector", task: "Among v1 = [1, 0, 0], v2 = [0, 1, 1] and v3 = [1, 1, 1], find the one with the largest cosine similarity to u = [1, 1, 1] — print its name (v1, v2 or v3).", data: "u = [1, 1, 1]; candidates: v1 = [1, 0, 0], v2 = [0, 1, 1], v3 = [1, 1, 1]", req: ["The output is exactly one of the names: v1, v2 or v3", "Compute cosines with NumPy, don't guess"], limits: ["No if-chains over hardcoded answers — compute all three and compare"], hints: ["cos(u, v) = (u @ v) / (np.linalg.norm(u) * np.linalg.norm(v)).", "np.argmax gives the index of the largest value — map it back to the name."], diff: 2, runnable: true, file: "closest.py", starter: "import numpy as np\n\nu = np.array([1.0, 1.0, 1.0])\nvs = {\"v1\": np.array([1.0, 0.0, 0.0]),\n      \"v2\": np.array([0.0, 1.0, 1.0]),\n      \"v3\": np.array([1.0, 1.0, 1.0])}\n# print the name of the vector with the largest cosine similarity to u\n", check: isText("v3") },
      summary: { points: ["A dot product measures agreement between vectors", "Matmul is a grid of dot products: row · column per cell", "Every dense layer is y = W·x + b"], formulas: ["u·v = Σ uᵢvᵢ", "cos(u, v) = u·v / (|u||v|)", "|x| = √(Σ xᵢ²)"], libs: ["@ (matmul)", "np.dot", "np.linalg.norm"], canDo: ["Compute similarity between embeddings", "Verify matmul shapes by hand"], docs: [["NumPy — linear algebra", "https://numpy.org/doc/stable/reference/routines.linalg.html"]] }
    },
    {
      title: "Statistics with NumPy",
      blurb: "Mean, median, spread — and why outliers matter",
      theory: {
        lead: "Before any model touches data, you ask two questions: where is the center, and how far do values scatter? NumPy answers both in one line per question — and the choice between mean and median is your first lesson in robustness.",
        paragraphs: [
          "The mean is the balance point of the values; the median is the middle of the sorted list. One outlier drags the mean but barely moves the median — that's why salary reports use medians. When data has a heavy tail, the median tells the truth.",
          "Spread is the standard deviation: the square root of the average squared distance from the mean. Roughly 95% of a bell-shaped sample lies within two standard deviations. A z-score of (x − mean)/std tells you how unusual a value is — the exact idea behind anomaly detection and normalization.",
          "Percentiles slice the sorted data: the 75th percentile is the value below which 75% of the sample sits. Percentiles survive outliers, and they are the standard vocabulary of latency metrics (“p95 = 200 ms”) and of income statistics."
        ],
        terms: [["mean", "The balance point — sensitive to outliers"], ["median", "The middle of sorted values — robust to outliers"], ["z-score", "(x − mean)/std — how many standard deviations from the center"]]
      },
      visual: { fig: "median" },
      code: { file: "stats.py", note: "The single 8 pulls the mean up to 3.2, but the median stays at 2.0. The percentile shows where the bulk of the data sits despite the tail.", source: "import numpy as np\n\nx = np.array([1, 2, 2, 3, 8])\nprint(np.mean(x), np.median(x))\nprint(round(np.std(x), 2))\nprint(np.percentile(x, 75))", output: "3.2 2.0\n2.48\n3.0" },
      lab: { runnable: true, file: "spread.py", hint: "np.std computes the population standard deviation. Round to two decimals.", check: isText("2.48"), starter: "import numpy as np\n\nx = np.array([1, 2, 2, 3, 8])\n# print the standard deviation, rounded to 2 decimals\n" },
      quiz: [
        { q: "Why is the median often reported next to the mean?", options: ["It is always larger", "It is stable against outliers", "It replaces the histogram"], a: 1, why: "One far-off value can move the mean a lot but shifts the median by at most one position — the median anchors the center." },
        { q: "What does the standard deviation measure?", options: ["The center of the data", "The typical distance from the mean", "The number of outliers"], a: 1, why: "It is the square root of the average squared deviation — a single number for how spread out the sample is." },
        { q: "A z-score of 2.5 means the value is…", options: ["2.5 standard deviations above the mean", "2.5 times the mean", "In the top 2.5%"], a: 0, why: "z = (x − mean)/std counts standard deviations from the center — 2.5 is unusually high in a bell-shaped sample." },
        { q: "What is the 75th percentile of a sorted sample?", options: ["The mean of the top half", "The value 75% of the data lies below", "75% of the maximum"], a: 1, why: "Percentiles are positional cuts through the sorted data — robust to any tail above them." },
        { q: "When should you prefer the median over the mean?", options: ["Always", "When the data has heavy tails or outliers", "When the data is sorted"], a: 1, why: "Heavy tails distort the mean; the median keeps describing the typical value — the standard trick for salaries, latencies, house prices." }
      ],
      challenge: { name: "How unusual is 8?", task: "For the sample x, print the z-score of the value 8, rounded to 2 decimals.", data: "x = np.array([1, 2, 2, 3, 8])", req: ["The output is a single number rounded to 2 decimals"], limits: ["Compute mean and std with NumPy — no hardcoded results"], hints: ["z = (8 - x.mean()) / x.std().", "Wrap in round(..., 2) before printing."], diff: 2, runnable: true, file: "zscore.py", starter: "import numpy as np\n\nx = np.array([1, 2, 2, 3, 8])\n# print the z-score of 8, rounded to 2 decimals\n", check: isText("1.93") },
      summary: { points: ["The median holds the center when outliers attack", "std is the typical distance from the mean", "z-scores and percentiles are the vocabulary of “unusual”"], formulas: ["mean = Σxᵢ/n", "std = √(Σ(xᵢ − mean)²/n)", "z = (x − mean)/std"], libs: ["np.mean", "np.median", "np.std", "np.percentile"], canDo: ["Profile a dataset's center and spread in one line each", "Judge whether a value is an outlier"], docs: [["NumPy — statistics", "https://numpy.org/doc/stable/reference/routines.statistics.html"]] }
    },
    {
      title: "Mathematical Practice",
      blurb: "Masks, conditions and top values — the data-selection toolkit",
      theory: {
        lead: "A mask is a boolean array — a condition computed over the whole data at once. Where the condition is true, the value survives. This one idea replaces most loops you would ever write over data, and it is the grammar of every filter, every WHERE clause and every attention gate.",
        paragraphs: [
          "arr > 4 produces an array of True/False. Indexing with it — arr[arr > 4] — keeps only the elements that passed. Combine conditions with & and |, and you can express any selection as algebra: (arr >= 2) & (arr <= 8) is “between 2 and 8”.",
          "Masks compose with aggregations: the sum of a boolean array counts its Trues; the mean of a mask is a share. “What fraction of days exceeded the target?” is one expression — no loop, no counter.",
          "Order comes from np.argsort: it returns the indices that would sort the array, so arr[order[-2:]] gives the two largest values. Indices, not values — because with the indices you can also fetch the matching names, dates or rows in a real table."
        ],
        terms: [["mask", "A boolean array used to select the elements whose condition is true"], ["argsort", "The indices that would sort the array"], ["aggregation", "A reduction like sum, mean or max over a whole array or axis"]]
      },
      visual: { fig: "mask" },
      code: { file: "masks.py", note: "The mask keeps elements without a loop; the mean-condition finds the above-average values; argsort returns indices, which then fetch the values.", source: "import numpy as np\n\narr = np.array([3, 7, 1, 9, 5])\nmask = arr > 4\nprint(arr[mask])\n\nabove = arr[arr > arr.mean()]\nprint(above, above.size)\n\norder = np.argsort(arr)\nprint(arr[order[-2:]])", output: "[7 9 5]\n[7 9] 2\n[7 9]" },
      lab: { runnable: true, file: "above_mean.py", hint: "The sum of the boolean mask arr > arr.mean() counts the values above average.", check: near(2), starter: "import numpy as np\n\narr = np.array([3, 7, 1, 9, 5])\n# how many values are strictly greater than the mean?\n" },
      quiz: [
        { q: "What does the expression arr > 4 return?", options: ["A single boolean", "A boolean array of the same shape as arr", "A filtered copy of arr"], a: 1, why: "The comparison is vectorized — one True/False per element. The filtering happens only when you index with it." },
        { q: "How do you combine “greater than 2 AND less than 8”?", options: ["(arr > 2) and (arr < 8)", "(arr > 2) & (arr < 8)", "arr > 2 & arr < 8"], a: 1, why: "For arrays, & is the elementwise AND; Python's and doesn't work elementwise, and unparenthesized & binds tighter than comparisons." },
        { q: "What is the sum of a boolean mask?", options: ["A syntax error", "The number of True values", "The number of elements"], a: 1, why: "In arithmetic, True is 1 and False is 0 — so summing counts hits and the mean gives a share." },
        { q: "What does np.argsort return?", options: ["The sorted values", "The indices that would sort the array", "The maximum index"], a: 1, why: "Indices are more useful than values: with them you can fetch the matching rows, names or anything else from the same positions." },
        { q: "arr[arr > arr.mean()] selects…", options: ["The mean itself", "The above-average elements", "Half of the array, rounded down"], a: 1, why: "The mask is computed from the data itself — a self-referential filter, one of the most common idioms in analysis code." }
      ],
      challenge: { name: "Top of the top", task: "Print the sum of the two largest values of arr — using argsort to find them.", data: "arr = np.array([3, 7, 1, 9, 5])", req: ["The output is one number"], limits: ["No sort() of the array itself — use np.argsort", "No hardcoded 16"], hints: ["order = np.argsort(arr) sorts indices ascending; the last two are the largest.", "arr[order[-2:]] gives the top-2 values — then sum them."], diff: 2, runnable: true, file: "top2.py", starter: "import numpy as np\n\narr = np.array([3, 7, 1, 9, 5])\n# print the sum of the two largest values (use np.argsort)\n", check: near(16) },
      summary: { points: ["A mask is a condition computed over the whole array", "Boolean sums count, boolean means give shares", "argsort gives indices — sort anything by anything"], formulas: ["count = mask.sum()", "share = mask.mean()"], libs: ["boolean masks", "np.argsort", "ndarray.sum"], canDo: ["Filter and count data in one expression", "Select top-k values and their indices"], docs: [["NumPy — indexing", "https://numpy.org/doc/stable/user/basics.indexing.html"]] }
    }
  ]
};
