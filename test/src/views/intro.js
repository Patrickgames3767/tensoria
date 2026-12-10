// Интро-экран (hero): вход/выход из приложения, интерактивный нейро-граф на Canvas и scroll-reveal
import { $ } from "../core/dom.js?v=32";
import { render } from "../core/render.js?v=34";

let inside = false;
let heroRaf = 0;

export function isInside() { return inside; }
export function enterApp() {
  if (inside) return;
  inside = true;
  cancelAnimationFrame(heroRaf);
  $("intro").classList.add("leave");
  $("app").classList.add("on");
  $("app").inert = false;
  render();
  setTimeout(() => { $("intro").hidden = true; }, 500);
}
export function exitApp() {
  inside = false;
  $("app").classList.remove("on");
  $("app").inert = true;
  const intro = $("intro");
  intro.hidden = false;
  intro.classList.remove("leave");
  startHeroCanvas();
}

function startHeroCanvas() {
  const hero = document.querySelector("#intro .hero");
  if (!hero) return;
  let cv = document.getElementById("heroNet");
  if (!cv) {
    cv = document.createElement("canvas");
    cv.id = "heroNet";
    cv.className = "hero-net";
    cv.setAttribute("aria-hidden", "true");
    hero.prepend(cv);
  }
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ctx = cv.getContext("2d");
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1;
  const mouse = { x: -9999, y: -9999, active: false };
  const N = 42;
  const nodes = Array.from({ length: N }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.00028,
    vy: (Math.random() - 0.5) * 0.00028,
    r: 1.6 + (i % 3) * 0.8,
    hue: i % 5 === 0 ? "#F59E0B" : "#38BDF8"
  }));
  const pulses = [];

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = hero.clientWidth;
    h = hero.clientHeight;
    cv.width = Math.max(1, Math.floor(w * dpr));
    cv.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  hero.addEventListener("mousemove", (e) => {
    const r = hero.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.active = true;
  });
  hero.addEventListener("mouseleave", () => { mouse.active = false; });

  const drawFrame = () => {
    if (inside) return;
    ctx.clearRect(0, 0, w, h);
    const maxDist = Math.min(190, Math.max(120, w * 0.14));

    if (!reduce) {
      for (const n of nodes) {
        n.x += n.vx; n.y += n.vy;
        if (n.x < 0.02 || n.x > 0.98) n.vx *= -1;
        if (n.y < 0.04 || n.y > 0.96) n.vy *= -1;
      }
      if (pulses.length < 10 && Math.random() < 0.06) {
        const a = Math.floor(Math.random() * N);
        const b = Math.floor(Math.random() * N);
        if (a !== b) pulses.push({ a, b, t: 0, sp: 0.018 + Math.random() * 0.018, col: Math.random() < 0.25 ? "#F59E0B" : "#38BDF8" });
      }
    }

    for (let i = 0; i < N; i++) {
      const ax = nodes[i].x * w, ay = nodes[i].y * h;
      for (let j = i + 1; j < N; j++) {
        const bx = nodes[j].x * w, by = nodes[j].y * h;
        const d = Math.hypot(ax - bx, ay - by);
        if (d > maxDist) continue;
        let alpha = (1 - d / maxDist) * 0.16;
        if (mouse.active) {
          const md = Math.hypot((ax + bx) * 0.5 - mouse.x, (ay + by) * 0.5 - mouse.y);
          if (md < 180) alpha += (1 - md / 180) * 0.22;
        }
        ctx.strokeStyle = `rgba(148, 163, 184, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      }
    }

    for (let k = pulses.length - 1; k >= 0; k--) {
      const p = pulses[k];
      p.t += p.sp;
      if (p.t >= 1) { pulses.splice(k, 1); continue; }
      const ax = nodes[p.a].x * w, ay = nodes[p.a].y * h;
      const bx = nodes[p.b].x * w, by = nodes[p.b].y * h;
      if (Math.hypot(ax - bx, ay - by) > maxDist * 1.45) { pulses.splice(k, 1); continue; }
      const px = ax + (bx - ax) * p.t, py = ay + (by - ay) * p.t;
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
    }

    for (const n of nodes) {
      const x = n.x * w, y = n.y * h;
      let glow = 0;
      if (mouse.active) {
        const md = Math.hypot(x - mouse.x, y - mouse.y);
        if (md < 170) glow = 1 - md / 170;
      }
      ctx.fillStyle = glow > 0.1 ? n.hue : "rgba(228, 228, 231, 0.42)";
      ctx.beginPath(); ctx.arc(x, y, n.r + glow * 1.8, 0, Math.PI * 2); ctx.fill();
    }

    if (!reduce) heroRaf = requestAnimationFrame(drawFrame);
  };

  cancelAnimationFrame(heroRaf);
  drawFrame();
}

function initScrollReveal() {
  const targets = document.querySelectorAll("#intro .strip, #intro .section-head, #intro .hcard, #intro .bcard, #intro .cta, #intro .lfoot-grid");
  if (!targets.length) return;
  document.querySelectorAll("#intro .home-cards .hcard, #intro .band-cards .bcard").forEach((el, i) => {
    el.style.transitionDelay = ((i % 3) * 85) + "ms";
  });
  if (!("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });
  targets.forEach((el) => { el.classList.add("reveal"); io.observe(el); });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => { startHeroCanvas(); initScrollReveal(); });
} else {
  startHeroCanvas();
  initScrollReveal();
}
