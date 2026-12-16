/* Shared by index.html and menu.html: ticker, reveal, wordmark drop, sticker wobble, rolling cans, lazy Three.js. */
(function () {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // colours per beer group (used for 3D can wraps and beer cards)
  window.RM_LOOK = {
    Lagers:  { bg: "#8E0B06", fg: "#FFB2DF", hl: "#FFB2DF", card: "var(--deep)", ink: "var(--pink)" },
    IPAs:    { bg: "#9BC31F", fg: "#3B0A06", hl: "#D4F06A", card: "var(--lime)", ink: "var(--deep)" },
    Wheat:   { bg: "#E6A817", fg: "#2A0C0C", hl: "#FFD54A", card: "var(--yellow)", ink: "var(--deep)" },
    Belgian: { bg: "#3A8FD6", fg: "#FFF6E8", hl: "#BEE3FF", card: "var(--sky)", ink: "var(--deep)" },
    Stouts:  { bg: "#1A1212", fg: "#F4E9D8", hl: "#FF6A1A", card: "var(--ink)", ink: "var(--paper)" },
    Fruity:  { bg: "#FF6A1A", fg: "#FFF1B8", hl: "#FFD54A", card: "var(--orange)", ink: "var(--yellow)" },
  };
  window.rmCanData = b => Object.assign({}, b, window.RM_LOOK[b.cat], b.slug === "kura-kura" ? { img: "img/label-kura-kura.jpg", hl: "#FFB2DF" } : {});

  // ticker
  const tick = document.getElementById("tick");
  if (tick) {
    const items = ["Next up: Bassworks Saturdays · Sat 19 Dec · 9 PM", "30 beers on tap", "Open daily 12 PM – 1:30 AM", "Level 3, Fun Republic"];
    const half = items.map(t => `<span>${t}</span><span><i>✦</i></span>`).join("");
    tick.innerHTML = half + half + half + half;
  }

  // wordmark: letters drop in one by one and squash when they land
  document.querySelectorAll(".mark[data-drop]").forEach(el => {
    if (reduce) return;
    let i = 0;
    el.querySelectorAll("span").forEach(sp => {
      sp.innerHTML = [...sp.textContent].map(ch => ch === " " ? " " : `<i class="ltr" style="--d:${(i++) * 55}ms">${ch}</i>`).join("");
    });
    requestAnimationFrame(() => el.classList.add("go"));
  });

  // scroll reveal
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
  document.querySelectorAll(".rise,.pop").forEach(el => io.observe(el));

  // stickers wobble with scroll speed, tilt toward the cursor on desktop
  if (!reduce) {
    const stks = [...document.querySelectorAll(".stk b")];
    let v = 0, lastY = scrollY, mx = 0;
    addEventListener("scroll", () => { v += (scrollY - lastY) * .06; lastY = scrollY; }, { passive: true });
    if (matchMedia("(pointer:fine)").matches) addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; }, { passive: true });
    (function loop() {
      v *= .9; const w = Math.max(-6, Math.min(6, v));
      stks.forEach((b, i) => b.style.setProperty("--w", `${(i % 2 ? -1 : 1) * w + mx * 4}deg`));
      requestAnimationFrame(loop);
    })();
  }

  // rolling cans along the dotted dividers
  document.querySelectorAll(".div").forEach(d => {
    const c = document.createElement("img"); c.src = "img/kura-kura.webp"; c.alt = ""; c.className = "roller"; d.appendChild(c);
    new IntersectionObserver(es => { if (es[0].isIntersecting) d.classList.add("roll"); }, { threshold: .9 }).observe(d);
  });

  // Three.js is 600 KB: load it after the page is shown, then build the cans
  window.rmWhenThree = function (cb) {
    if (window.THREE) return cb();
    (window.__threeQ = window.__threeQ || []).push(cb);
    if (window.__threeLoading) return; window.__threeLoading = true;
    const go = () => { const s = document.createElement("script"); s.src = "js/three.min.js"; s.onload = () => window.__threeQ.forEach(f => f()); document.head.appendChild(s); };
    "requestIdleCallback" in window ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 600);
  };
})();

/* Site-wide background (Jai): the red GridScan tunnel, fixed behind every dark page.
   Vanilla port of React Bits GridScan from the live site; tilts with the pointer anywhere on the page. */
(() => {
  if (!document.body.classList.contains("dk") || !window.rmWhenThree) return;
  const el = document.createElement("div"); el.className = "site-grid"; el.setAttribute("aria-hidden", "true");
  document.body.prepend(el);
  window.rmWhenThree(() => {
    const s = document.createElement("script"); s.src = "js/grid-scan.js?v=170313";
    s.onload = () => window.GridScan && window.GridScan(el, { host: window, linesColor: "#ff1a3d", scanColor: "#ff2a45", lineThickness: 1.8, gridScale: 0.1,
      scanOpacity: 0.9, bloomIntensity: 1, scanGlow: 0.9, scanDuration: 3.2, scanDelay: 0.8, sensitivity: 0.55 });
    document.head.appendChild(s);
  });
})();
