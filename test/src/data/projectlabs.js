// Project Lab workspaces: built-in datasets of the browser projects, the Python preamble, the grading checks
// and the starter files of the projects that run on the student's own machine. No DOM here — the view asks for data.
import { rng, gauss, makeDataset } from "../labs/engine/math.js?v=32";
import { CAPSTONE_STARTER } from "./content/capstone.js?v=34";

export const PJ_XP = 150;                                   // awarded once, when every check of a browser project passes

// ---------- 1 · Sales: a year of orders; some rows come twice and some have no price, so the first task is to clean it ----------
const pjSales = (() => {
  const r = rng(41), cuts = [0.07, 0.15, 0.26, 0.44, 0.62, 0.8, 0.92], rows = [];
  const products = [["Laptop", "Tech", 920], ["Phone", "Tech", 540], ["Monitor", "Tech", 260], ["Keyboard", "Accessories", 70], ["Mouse", "Accessories", 38], ["Headphones", "Audio", 120], ["Speaker", "Audio", 95], ["Webcam", "Accessories", 58]];
  for (let d = 0; d < 365; d++) {
    const day = new Date(Date.UTC(2024, 0, 1 + d)), dow = day.getUTCDay(), mon = day.getUTCMonth();
    const n = 2 + Math.floor(r() * 4) + (dow === 0 || dow === 6 ? 1 : 0) + (mon >= 10 ? 2 : 0);   // more orders on weekends and in Nov–Dec
    for (let k = 0; k < n; k++) {
      const q = r();
      let i = products.length - 1;
      for (let c = 0; c < cuts.length; c++) if (q < cuts[c]) { i = c; break; }
      rows.push({ date: day.toISOString().slice(0, 10), product: products[i][0], category: products[i][1], price: +(products[i][2] * (0.92 + r() * 0.16)).toFixed(2), qty: r() < 0.25 ? 2 : 1,
        customer: "C" + String(101 + Math.floor(r() * 300)).padStart(3, "0"), channel: r() < 0.55 ? "online" : "store" });
    }
  }
  rows.forEach((x, i) => { if (i % 70 === 3) x.price = null; });
  const dirty = rows.concat(rows.filter((_, i) => i % 60 === 0).map((x) => ({ ...x })));
  for (let i = dirty.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [dirty[i], dirty[j]] = [dirty[j], dirty[i]]; }
  const ref = rows.filter((x) => x.price !== null), rev = (x) => x.price * x.qty, byP = {}, byM = {}, orders = {};
  let revenue = 0, weekend = 0;
  ref.forEach((x) => {
    revenue += rev(x);
    byP[x.product] = (byP[x.product] || 0) + rev(x);
    byM[x.date.slice(0, 7)] = (byM[x.date.slice(0, 7)] || 0) + rev(x);
    orders[x.customer] = (orders[x.customer] || 0) + 1;
    if ([0, 6].includes(new Date(x.date + "T00:00:00Z").getUTCDay())) weekend++;
  });
  const best = (o) => Object.keys(o).sort((a, b) => o[b] - o[a])[0];
  return {
    data: { sales: dirty },
    ref: { rows: ref.length, revenue, top: best(byP), month: best(byM), weekend: weekend / ref.length * 100, repeat: Object.values(orders).filter((n) => n >= 2).length }
  };
})();

// ---------- 2 · Image studio: a 64 × 64 grey picture (gradient, a circle, a rectangle) with exact values ----------
const pjImage = (() => {
  const n = 64, img = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0.18 + 0.25 * x / (n - 1);
    if (Math.hypot(x - 20, y - 22) < 11) v = 0.55;
    if (x >= 36 && x <= 56 && y >= 30 && y <= 54) v = 0.82;
    img.push(+v.toFixed(3));
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? 0 : img[y * n + x]);
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const lo = Math.min(...img), hi = Math.max(...img), st = img.map((v) => (v - lo) / (hi - lo)), mu = mean(st);
  const blurAt = (x, y) => { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += at(x + i, y + j); return s / 9; };
  const K = [-1, 0, 1, -2, 0, 2, -1, 0, 1], blur = [];
  let sobel = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    blur.push(blurAt(x, y));
    let g = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) g += K[(j + 1) * 3 + i + 1] * at(x + i, y + j);
    sobel = Math.max(sobel, Math.abs(g));
  }
  return { data: { img }, n, ref: { bright: mean(img.map((v) => Math.min(1, v * 1.4))), stretch: Math.sqrt(mean(st.map((v) => (v - mu) ** 2))), blur: mean(blur), sobel, corner: blurAt(36, 40) } };
})();

// ---------- 3 · House prices: 600 flats; the district multiplies the price, so trees beat a straight line ----------
const pjHomes = (() => {
  const r = rng(7), districts = [["Center", 1.42], ["North", 1.12], ["West", 1.05], ["South", 0.94], ["East", 0.88]], rows = [];
  for (let i = 0; i < 600; i++) {
    const d = Math.floor(r() * 5), sqft = Math.round(32 + r() * 130), rooms = Math.max(1, Math.min(5, Math.round(sqft / 32 + (r() - 0.5) * 1.6)));
    const floor = 1 + Math.floor(r() * 24), built = 1960 + Math.floor(r() * 64);
    rows.push({ sqft, rooms, floor, district: districts[d][0], built, price: +((28 + 1.85 * sqft + 3.2 * rooms + 0.5 * floor - 0.22 * (2024 - built)) * districts[d][1] * (1 + gauss(r) * 0.09)).toFixed(1) });
  }
  const mean = rows.reduce((s, x) => s + x.price, 0) / rows.length;
  const mae = rows.reduce((s, x) => s + Math.abs(x.price - mean), 0) / rows.length;
  const rmse = Math.sqrt(rows.reduce((s, x) => s + (x.price - mean) ** 2, 0) / rows.length);
  const cols = ["sqft", "rooms", "floor", "built", ...districts.map((d) => "district_" + d[0])];
  return { data: { homes: rows }, ref: { mae, rmse, cols } };
})();

// ---------- 4 · Customer segmentation: 400 customers drawn from five behavioural groups ----------
const pjCustomers = (() => {
  const r = rng(19), groups = [[24, 22, 78, 40, 110], [29, 118, 72, 30, 95], [46, 84, 42, 18, 90], [55, 38, 18, 6, 65], [38, 62, 55, 24, 40]], rows = [];
  groups.forEach(([age, inc, sp, vi, n]) => {
    for (let k = 0; k < n; k++) rows.push({ age: Math.round(age + gauss(r) * 4), income: +(inc + gauss(r) * inc * 0.16).toFixed(1), spend: Math.max(1, Math.min(100, Math.round(sp + gauss(r) * 7))), visits: Math.max(1, Math.round(vi + gauss(r) * vi * 0.2)) });
  });
  for (let i = rows.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [rows[i], rows[j]] = [rows[j], rows[i]]; }
  return { data: { customers: rows }, n: rows.length };
})();

// ---------- 5 · A network from scratch: two moons, 160 training and 50 held-out points ----------
const pjMoons = (() => {
  const pack = (per, seed) => {
    const d = makeDataset("moons", per, 0.12, seed), X = [], y = [];
    for (let i = 0; i < d.n; i++) { X.push([+d.x[i * 2].toFixed(4), +d.x[i * 2 + 1].toFixed(4)]); y.push(d.y[i]); }
    return { X, y };
  };
  const tr = pack(80, 5), te = pack(25, 6);
  return { data: { X: tr.X, y: tr.y, X_test: te.X, y_test: te.y }, train: tr, test: te };
})();

// ---------- grading ----------
const pjNum = (v) => { const f = parseFloat(String(v).replace(",", ".")); return Number.isFinite(f) ? f : NaN; };
// the rest of the first line that starts with the label: pjLabeled(lines, "Revenue") → "123 456.0"
const pjLabeled = (lines, label) => {
  const re = new RegExp("^\\s*" + label + "\\s*(?:\\([^)]*\\))?\\s*[:=]", "i"), l = lines.find((s) => re.test(s));
  // "Blur at (36, 40): 0.31" → the coordinates are part of the label, not the answer
  return l ? l.replace(re, "").replace(/^\s*\([^)]*\)\s*[:=]/, "").trim() : "";
};
const pjNumbers = (s) => (String(s).match(/-?\d+(?:[.,]\d+)?/g) || []).map((v) => parseFloat(v.replace(",", ".")));
const pjClose = (v, target, tol) => Number.isFinite(v) && Math.abs(v - target) <= tol;

// every check knows its stage s; t({ lines, text, figs, ref }) → true / false
const PJ_CHECKS = [
  (D) => [
    { s: 0, t: (o) => pjClose(pjNum(pjLabeled(o.lines, "Rows")), D.ref.rows, 0) },
    { s: 1, t: (o) => pjClose(pjNum(pjLabeled(o.lines, "Revenue")), D.ref.revenue, 2) },
    { s: 2, t: (o) => pjLabeled(o.lines, "Top product").startsWith(D.ref.top) },
    { s: 3, t: (o) => pjLabeled(o.lines, "Best month").startsWith(D.ref.month) },
    { s: 3, t: (o) => pjClose(pjNum(pjLabeled(o.lines, "Weekend share")), D.ref.weekend, 0.5) },
    { s: 4, t: (o) => pjClose(pjNum(pjLabeled(o.lines, "Repeat buyers")), D.ref.repeat, 0) },
    { s: 4, t: (o) => o.figs >= 1 }
  ],
  (D) => [
    { s: 0, t: (o) => pjClose(pjNum(pjLabeled(o.lines, "Bright mean")), D.ref.bright, 1e-6) },
    { s: 1, t: (o) => pjClose(pjNum(pjLabeled(o.lines, "Contrast std")), D.ref.stretch, 1e-6) },
    { s: 2, t: (o) => pjClose(pjNum(pjLabeled(o.lines, "Blur mean")), D.ref.blur, 1e-6) },
    { s: 2, t: (o) => pjClose(pjNum(pjLabeled(o.lines, "Blur at")), D.ref.corner, 1e-6) },
    { s: 3, t: (o) => pjClose(pjNum(pjLabeled(o.lines, "Sobel max")), D.ref.sobel, 1e-6) },
    { s: 4, t: (o) => o.figs >= 1 }
  ],
  (D) => [
    { s: 0, t: (o) => !/^Traceback/m.test(o.text) && pjLabeled(o.lines, "Linear MAE") !== "" },
    { s: 1, t: (o) => pjNum(pjLabeled(o.lines, "Linear MAE")) > 0 && pjNum(pjLabeled(o.lines, "Linear MAE")) <= 0.75 * D.ref.mae },
    { s: 1, t: (o) => { const m = pjNum(pjLabeled(o.lines, "Linear MAE")), r = pjNum(pjLabeled(o.lines, "Linear RMSE")); return r >= m * 0.99 && r <= m * 2.2; } },
    { s: 2, t: (o) => pjNum(pjLabeled(o.lines, "Ridge RMSE")) > 0 && pjNum(pjLabeled(o.lines, "Forest RMSE")) > 0 },
    { s: 3, t: (o) => { const v = pjLabeled(o.lines, "Best model").toLowerCase(), best = ["Linear", "Ridge", "Forest"].sort((a, b) => pjNum(pjLabeled(o.lines, a + " RMSE")) - pjNum(pjLabeled(o.lines, b + " RMSE")))[0].toLowerCase(); return v.startsWith(best.slice(0, 3)); } },
    { s: 3, t: (o) => { const v = pjLabeled(o.lines, "Best model").toLowerCase(), name = ["Linear", "Ridge", "Forest"].find((n) => v.startsWith(n.toLowerCase().slice(0, 3))) || "Linear"; return pjNum(pjLabeled(o.lines, name + " RMSE")) <= 0.8 * D.ref.rmse; } },
    { s: 3, t: (o) => { const w = pjLabeled(o.lines, "Top features").split(/[,;]/).map((s) => s.trim().toLowerCase()).filter(Boolean); return w.length === 3 && w.every((x) => D.ref.cols.some((c) => c.toLowerCase() === x)); } },
    { s: 4, t: (o) => o.figs >= 1 }
  ],
  (D) => [
    { s: 0, t: (o) => Math.abs(pjNum(pjLabeled(o.lines, "Scaled mean"))) < 0.01 },
    { s: 1, t: (o) => { const v = pjNumbers(pjLabeled(o.lines, "Inertia")); return v.length === 7 && v.every((x, i) => x > 0 && (!i || x < v[i - 1])); } },
    { s: 2, t: (o) => { const k = pjNum(pjLabeled(o.lines, "k")); return Number.isInteger(k) && k >= 2 && k <= 8; } },
    { s: 2, t: (o) => { const k = pjNum(pjLabeled(o.lines, "k")), v = pjNumbers(pjLabeled(o.lines, "Sizes")); return v.length === k && pjClose(v.reduce((a, b) => a + b, 0), D.n, 0) && Math.max(...v) <= 0.6 * D.n; } },
    { s: 3, t: (o) => o.lines.filter((s) => /^\s*Cluster\s+\d+\s*[:=]/i.test(s)).length === pjNum(pjLabeled(o.lines, "k")) },
    { s: 4, t: (o) => o.figs >= 1 }
  ],
  () => [
    { s: 0, t: (o) => pjNum(pjLabeled(o.lines, "Hidden units")) >= 2 && pjNum(pjLabeled(o.lines, "Hidden units")) <= 32 },
    { s: 3, t: (o) => { const v = o.lines.filter((s) => /^\s*Epoch\s+\d+\s+loss/i.test(s)).map((s) => pjNum(s.replace(/^\s*Epoch\s+\d+\s+loss/i, ""))); return v.length >= 3 && v.every((x) => Number.isFinite(x)); } },
    { s: 3, t: (o) => { const v = o.lines.filter((s) => /^\s*Epoch\s+\d+\s+loss/i.test(s)).map((s) => pjNum(s.replace(/^\s*Epoch\s+\d+\s+loss/i, ""))); return v.length >= 3 && v[v.length - 1] < 0.5 * v[0]; } },
    { s: 4, t: (o) => pjNum(pjLabeled(o.lines, "Accuracy")) >= 0.9 },
    { s: 4, t: (o) => o.figs >= 1 }
  ]
];

// ---------- Python preamble: dark matplotlib style, savefig → a picture in the Charts panel, the dataset itself ----------
const PJ_HEAD = `import json, io, base64
import numpy as np
import pandas as pd
import matplotlib
import matplotlib.pyplot as plt
plt.rcParams.update({"figure.facecolor": "#0C0C0E", "savefig.facecolor": "#0C0C0E", "axes.facecolor": "#0C0C0E", "axes.edgecolor": "#3F3F46",
    "axes.labelcolor": "#A1A1AA", "text.color": "#E4E4E7", "xtick.color": "#71717A", "ytick.color": "#71717A", "axes.grid": True,
    "grid.color": "#1F1F22", "grid.linewidth": 0.8, "axes.spines.top": False, "axes.spines.right": False, "font.size": 10})
if not hasattr(plt, "_pj_orig"):
    plt._pj_orig = (plt.savefig, plt.show)      # the lesson labs get them back after the run
_pj_savefig = plt._pj_orig[0]
def pj_savefig(*args, **kwargs):
    buf = io.BytesIO()
    _pj_savefig(buf, format="png", dpi=96, bbox_inches="tight")
    print("__PJ_FIG__" + base64.b64encode(buf.getvalue()).decode())
    plt.close("all")
plt.savefig = pj_savefig
plt.show = pj_savefig
`;
// runs after the student's code: matplotlib back to the state the lesson labs expect
export const PJ_TAIL = `import matplotlib.pyplot as _p
_p_pj = getattr(_p, "_pj_orig", None)
if _p_pj is not None:
    _p.savefig, _p.show = _p_pj
_p.close("all")
`;
const PJ_BODY = [
  'sales = pd.DataFrame(json.loads(__PJ_DATA__)["sales"])',
  'img = np.array(json.loads(__PJ_DATA__)["img"], dtype=float).reshape(64, 64)',
  'homes = pd.DataFrame(json.loads(__PJ_DATA__)["homes"])',
  'customers = pd.DataFrame(json.loads(__PJ_DATA__)["customers"])',
  `_d = json.loads(__PJ_DATA__)
X, y = np.array(_d["X"]), np.array(_d["y"])
X_test, y_test = np.array(_d["X_test"]), np.array(_d["y_test"])
def plot_boundary(predict, title=""):
    xs = np.linspace(X[:, 0].min() - 0.3, X[:, 0].max() + 0.3, 140)
    ys = np.linspace(X[:, 1].min() - 0.3, X[:, 1].max() + 0.3, 140)
    gx, gy = np.meshgrid(xs, ys)
    p = np.asarray(predict(np.c_[gx.ravel(), gy.ravel()]), dtype=float).ravel().reshape(gx.shape)
    plt.figure(figsize=(5.2, 4.4))
    plt.contourf(gx, gy, p, levels=14, cmap="cividis")
    plt.scatter(X[:, 0], X[:, 1], c=y, cmap="coolwarm", s=14, edgecolors="white", linewidths=0.4)
    if title:
        plt.title(title)
    plt.xlabel("x1")
    plt.ylabel("x2")
    plt.savefig("boundary.png")`
];

const pjTable = (rows, cols) => `<div class="tbl-wrap"><table class="tbl"><thead><tr>${cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>` +
  rows.slice(0, 6).map((r) => `<tr>${cols.map((c) => `<td class="n">${r[c] === null ? "NaN" : r[c]}</td>`).join("")}</tr>`).join("") + "</tbody></table></div>";
const pjCols = (rows) => Object.keys(rows[0]);

// everything the workspace needs for browser project i: data for Python, reference answers, checks, the preamble and the preview
export function pjData(i) {
  const S = [pjSales, pjImage, pjHomes, pjCustomers, pjMoons][i];
  if (!S) return null;
  const tables = [() => pjTable(S.data.sales, pjCols(S.data.sales)), null, () => pjTable(S.data.homes, pjCols(S.data.homes)), () => pjTable(S.data.customers, pjCols(S.data.customers)), null];
  const sizes = [() => S.data.sales.length, () => 64 * 64, () => S.data.homes.length, () => S.data.customers.length, () => S.data.X.length + " + " + S.data.X_test.length];
  return {
    data: S.data, ref: S.ref, checks: PJ_CHECKS[i](S), prelude: PJ_HEAD + PJ_BODY[i], n: S.n,
    preview: tables[i] ? tables[i]() : "",
    title: ["sales", "img", "homes", "customers", "X, y · X_test, y_test"][i],
    rows: sizes[i](),
    cols: [6, 1, 6, 4, 2][i]
  };
}
// the two canvas previews (image, moons) are drawn by the view after render
export function pjCanvases(i) {
  if (i === 1) return { img: pjImage.data.img, n: pjImage.n };
  if (i === 4) return { train: pjMoons.train, test: pjMoons.test };
  return null;
}

// ---------- starter files of the projects that run on the student's machine (the solution stays with the student) ----------
export const PJ_TEMPLATES = {
  12: CAPSTONE_STARTER,
  5: `"""MNIST classifier: a fully connected network 784-128-10 and your own training loop.
Run: python train.py   (needs: pip install torch torchvision)"""
import torch
from torch import nn
from torch.utils.data import DataLoader
from torchvision import datasets, transforms

torch.manual_seed(0)
device = "cuda" if torch.cuda.is_available() else "cpu"

# 1. Data: tensors in [0, 1], flattened to 784 features
transform = transforms.Compose([transforms.ToTensor(), transforms.Lambda(lambda x: x.flatten())])
train_ds = datasets.MNIST("data", train=True, download=True, transform=transform)
test_ds = datasets.MNIST("data", train=False, download=True, transform=transform)
train_dl = DataLoader(train_ds, batch_size=128, shuffle=True)
test_dl = DataLoader(test_ds, batch_size=512)

# 2. Model 784-128-10
model = nn.Sequential(nn.Linear(784, 128), nn.ReLU(), nn.Linear(128, 10)).to(device)

# 3. Loss and optimiser
loss_fn = nn.CrossEntropyLoss()
optimizer = torch.optim.Adam(model.parameters(), lr=1e-3)

def accuracy(loader):
    model.eval()
    correct = 0
    with torch.no_grad():
        for xb, yb in loader:
            correct += (model(xb.to(device)).argmax(dim=1) == yb.to(device)).sum().item()
    return correct / len(loader.dataset)

# 4. Training loop: every epoch — train on the batches, then measure the test accuracy
best = 0.0
for epoch in range(5):
    model.train()
    for xb, yb in train_dl:
        # your code: zero the gradients, forward pass, loss, backward, optimiser step
        pass
    acc = accuracy(test_dl)
    print(f"epoch {epoch + 1}: test accuracy {acc:.4f}")
    # your code: save the checkpoint when acc beats best

# 5. Prove that the checkpoint reproduces the metric
# your code: load the best checkpoint into the model and print accuracy(test_dl) again
`,
  6: `"""Cats vs Dogs: a small CNN with augmentation.
Run: python train.py   (needs: pip install torch torchvision; dataset: Microsoft Cats vs Dogs, folders Cat/ and Dog/)"""
import torch
from torch import nn
from torch.utils.data import DataLoader
from torchvision import datasets, transforms

torch.manual_seed(0)
device = "cuda" if torch.cuda.is_available() else "cpu"
root = "data/PetImages"

# 1. Augmentation only on train; the test set is only resized and normalised
train_tf = transforms.Compose([transforms.RandomResizedCrop(128), transforms.RandomHorizontalFlip(), transforms.ToTensor()])
test_tf = transforms.Compose([transforms.Resize((128, 128)), transforms.ToTensor()])
full = datasets.ImageFolder(root)
# your code: an honest train/test split with a fixed seed; train gets train_tf, test gets test_tf
train_dl = DataLoader([], batch_size=64)
test_dl = DataLoader([], batch_size=64)

# 2. A small CNN: three conv blocks (conv 3x3 -> BatchNorm -> ReLU -> MaxPool) -> Flatten -> Linear
model = nn.Sequential().to(device)           # your code

# 3. Loss, optimiser and the train / evaluation loop
loss_fn = nn.CrossEntropyLoss()
optimizer = torch.optim.Adam(model.parameters(), lr=1e-3)

def run_epoch(loader, train):
    model.train(train)
    total, correct, loss_sum = 0, 0, 0.0
    for xb, yb in loader:
        # your code: forward; backward and step only when train is True
        pass
    return loss_sum / total, correct / total

# 4. Curves: keep train and test loss / accuracy of every epoch, then plot them with and without augmentation
history = []
for epoch in range(10):
    history.append(run_epoch(train_dl, True) + run_epoch(test_dl, False))
    print(epoch + 1, history[-1])

# 5. Report: the confusion matrix and 8 wrong photos with their predicted probabilities
# your code
`,
  7: `"""A tiny YOLO detector for one class of your own photos.
Run: python train.py   (needs: pip install ultralytics; 200 photos labelled in Roboflow, exported as YOLOv8)"""
from ultralytics import YOLO

# 1. The dataset: data.yaml points to the train / val folders and lists the class names
DATA = "data/data.yaml"

# 2. Train a tiny model from scratch — a few epochs first, to see that the pipeline works
model = YOLO("yolov8n.yaml")                 # architecture only, no pretrained weights
model.train(data=DATA, epochs=40, imgsz=416, batch=16, seed=0)

# 3. Predictions with a confidence threshold: draw the boxes and look at them
model = YOLO("runs/detect/train/weights/best.pt")
model.predict("data/val/images", conf=0.25, save=True)

# 4. IoU against your own labels; mAP comes from the validator
metrics = model.val(data=DATA)
print("mAP50:", metrics.box.map50, "mAP50-95:", metrics.box.map)
# your code: mean IoU of the boxes that matched a label

# 5. One failure explained: the photo with a confident wrong box or a missed object
# your code
`,
  8: `"""Sentiment classifier: TF-IDF + logistic regression, honest metrics and a check on your own phrases.
Run: python train.py   (needs: pip install pandas scikit-learn; dataset: SMS Spam Collection from UCI)"""
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.pipeline import make_pipeline

df = pd.read_csv("data/SMSSpamCollection", sep="\\t", names=["label", "text"])

# 1. Clean and tokenise: your own preprocessing (case, punctuation, links) goes into the vectoriser
def clean(text):
    # your code
    return text

# 2. Pipeline: TF-IDF on your tokens -> logistic regression
model = make_pipeline(TfidfVectorizer(preprocessor=clean), LogisticRegression(max_iter=1000))

# 3. Honest split and training
X_train, X_test, y_train, y_test = train_test_split(df["text"], df["label"], test_size=0.2, random_state=42, stratify=df["label"])
model.fit(X_train, y_train)

# 4. Precision / recall on the test set and the confusion matrix
print(classification_report(y_test, model.predict(X_test)))
print(confusion_matrix(y_test, model.predict(X_test)))

# 5. Five of your own phrases: print the label and the probability
for phrase in ["...", "...", "...", "...", "..."]:
    # your code
    pass

# 6. Errors: 5 test messages the model got wrong, with their probabilities
# your code
`,
  9: `"""Fine-tune a small pretrained transformer and beat the from-scratch classifier with 10x less data.
Run: python train.py   (needs: pip install transformers datasets torch scikit-learn; dataset: imdb on Hugging Face)"""
import torch
from datasets import load_dataset
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from torch.utils.data import DataLoader

name = "distilbert-base-uncased"
device = "cuda" if torch.cuda.is_available() else "cpu"

# 1. 2 000 training and 1 000 test reviews — a subset; the tokenizer belongs to the model
ds = load_dataset("imdb")
train = ds["train"].shuffle(seed=42).select(range(2000))
test = ds["test"].shuffle(seed=42).select(range(1000))
tok = AutoTokenizer.from_pretrained(name)

def encode(batch):
    return tok(batch["text"], truncation=True, padding="max_length", max_length=256)

train_dl = DataLoader(train.map(encode, batched=True).with_format("torch"), batch_size=16)
test_dl = DataLoader(test.map(encode, batched=True).with_format("torch"), batch_size=32)
model = AutoModelForSequenceClassification.from_pretrained(name, num_labels=2).to(device)

# 2. Fine-tuning: AdamW with a small learning rate; validation loss after every epoch
optimizer = torch.optim.AdamW(model.parameters(), lr=2e-5)
for epoch in range(2):
    model.train()
    for batch in train_dl:
        # your code: forward -> loss -> backward -> step (labels are in batch["labels"])
        pass
    # your code: validation loss and accuracy on test_dl

# 3. Compare with the TF-IDF baseline on the same 2 000 reviews: print both accuracies
# your code

# 4. Five hard sentences: negation, sarcasm, "not bad" — print label and probability
# your code
`,
  10: `"""An assistant that answers questions from your own documents: retrieve, then generate.
Run: python rag.py   (needs: pip install sentence-transformers openai; the key in OPENAI_API_KEY)"""
import numpy as np
from sentence_transformers import SentenceTransformer
from openai import OpenAI

client = OpenAI()                              # the key is read from OPENAI_API_KEY
embed = SentenceTransformer("all-MiniLM-L6-v2")

# 1. Split the documents into chunks of ~300 words with an overlap; remember the source of every chunk
chunks, sources = [], []                       # your code

# 2. Embed the chunks and keep the vectors (a numpy matrix is enough; a vector DB is optional)
emb = embed.encode(chunks, normalize_embeddings=True)

# 3. Top-k retrieval by cosine similarity
def retrieve(question, k=3):
    # your code: return k tuples (chunk, source, score)
    return []

# 4. Answer from the found context; say "I don't know" when nothing relevant was found
def answer(question):
    hits = retrieve(question)
    # your code: a prompt with the chunks and their sources
    return ""

# 5. Ten questions with a known answer: write down hit@k (was the right chunk found?) and every failure
for q in ["...", "...", "...", "...", "...", "...", "...", "...", "...", "..."]:
    print(answer(q))
`,
  11: `"""Put a model from this track behind an HTTPS endpoint: FastAPI + Docker + /health.
Run: uvicorn app:app --reload   (needs: pip install fastapi uvicorn joblib)"""
import joblib
import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI(title="tensoria-model")

# 1. The model is saved once (joblib.dump) and loaded once at start-up — never inside a request
model = joblib.load("model.joblib")

# 2. Request and response schemas
class Features(BaseModel):
    # your code: the features of your model
    sqft: float
    rooms: int

class Prediction(BaseModel):
    price: float
    ms: float

# 3. /predict: validation -> numpy array -> model -> JSON; a bad request is a 400, not a crash
@app.post("/predict", response_model=Prediction)
def predict(f: Features):
    # your code
    ...

# 4. /health for the orchestrator and a log line for every request
@app.get("/health")
def health():
    return {"status": "ok"}

# 5. Dockerfile next to this file:
#   FROM python:3.12-slim
#   WORKDIR /app
#   COPY requirements.txt .
#   RUN pip install --no-cache-dir -r requirements.txt
#   COPY . .
#   CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
`
};
