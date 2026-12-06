// Motion (ванильный двойник framer-motion, motion.dev) через CDN:
// появление блоков fade-in + сдвиг вверх при скролле
const MOTION_CDNS = [
  "https://cdn.jsdelivr.net/npm/motion@11/+esm",
  "https://fastly.jsdelivr.net/npm/motion@11/+esm",
  "https://gcore.jsdelivr.net/npm/motion@11/+esm"
];
const SHOW_AFTER = 2500; // мс: если Motion ещё не загрузился, контент показывается без анимации
const SEL = ".mod, .rowbtn, .card, .ach li, .levels article, .fig, .sheet, .prose p, .points li";
let motionP = null;
let token = 0;
const stops = [];

function loadMotion() {
  if (motionP) return motionP;
  // зеркала по очереди: недоступный CDN не должен оставлять страницу без анимации
  motionP = MOTION_CDNS.reduce((p, url) => p.catch(() => import(url)), Promise.reject()).catch((e) => { motionP = null; throw e; });
  return motionP;
}

export function reveal(root) {
  const my = ++token;
  stops.splice(0).forEach((s) => { try { s(); } catch (e) {} });
  const els = Array.from(root.querySelectorAll(SEL));
  const clear = (el) => { el.style.opacity = ""; el.style.transform = ""; };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !els.length) { els.forEach(clear); return; }
  // прячем синхронно, до первого кадра, чтобы не было мигания до загрузки Motion
  els.forEach((el) => { el.style.opacity = "0"; el.style.transform = "translateY(14px)"; });
  // страховка: зависший CDN не должен держать контент невидимым
  const guard = setTimeout(() => { if (my === token) els.forEach(clear); }, SHOW_AFTER);
  loadMotion().then((m) => {
    if (my !== token) return;                     // уже случился новый render
    clearTimeout(guard);
    els.forEach(clear);
    let i = 0;
    const stop = m.inView(els, (info) => {
      const el = info instanceof Element ? info : (info && info.target) || null;
      if (!el || el.style.opacity === "") return;  // уже показан или снят с наблюдения
      const d = (i++ % 8) * 0.045;                 // лёгкий stagger внутри партии
      const c = m.animate(el, { opacity: [0, 1], y: [14, 0] }, { duration: 0.5, delay: d, ease: [0.16, 1, 0.3, 1] });
      Promise.resolve(c.finished).then(() => clear(el)).catch(() => clear(el));
    }, { margin: "0px 0px -36px 0px", amount: 0.15 });
    stops.push(stop);
  }).catch(() => els.forEach(clear));              // CDN недоступен — просто показываем
}
