/* Contact sheet gallery (own build of the "photos streaming out of the centre" idea; React Bits Pro's
   version is paid, so none of its code is used). Photos leave a blank centre that holds the headline,
   grow as they travel, develop from black and white into colour, and fade at the edges.
   Hover slows the stream and catches the photo under the pointer; click (or Enter) opens it. */
(() => {
  "use strict";
  const root = document.getElementById("csheet"); if (!root) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PHOTOS = [
    ["img/g03.webp", "Booths under the murals"], ["img/g02.webp", "The graffiti wall"], ["img/mental-help-desk.webp", "Mental Help Desk"],
    ["img/skull-wall.webp", "The skull mural"], ["img/g15.webp", "Graffiti corner"], ["img/window-mural.webp", "Window mural"],
    ["img/long-tables.webp", "Long tables"], ["img/g05.webp", "The taphouse floor"], ["img/g10.webp", "Under the lights"],
    ["img/g18.webp", "Corner seats"], ["img/g04.webp", "The bar side"], ["img/hq-brewhouse.webp", "Our brewhouse, Kandivali"],
    ["img/hq-kegs-cut.webp", "Kegs at the brewery"], ["img/food/sq-wings.webp", "Wings from the kitchen"], ["img/food/sq-pizzas.webp", "Thin-crust pizza"],
    ["img/food/sq-baos.webp", "Bao buns"], ["img/food/sq-burgers.webp", "Burger and fries"], ["img/food/sq-desserts.webp", "Dessert"]
  ];
  const COUNT = 18, SPEED = 0.07, RUSH = 0.35, BLANK = 0.22, SIZE = 0.2, VAR = 0.25, ASPECT = 0.8, HOVER_SLOW = 0.65;

  let W = 0, H = 0, half = 0;
  const resize = () => { W = root.clientWidth; H = root.clientHeight; half = Math.hypot(W, H) / 2; };
  resize(); new ResizeObserver(resize).observe(root);

  let next = 0;
  const cards = Array.from({ length: COUNT }, (_, i) => {
    const el = document.createElement("button");
    el.type = "button"; el.className = "cs-card";
    root.appendChild(el);
    const c = { el, p: i / COUNT, ang: 0, sz: 1, ph: null, caught: false };
    assign(c, true);
    el.addEventListener("pointerenter", () => { c.caught = true; el.classList.add("caught"); });
    el.addEventListener("pointerleave", () => { c.caught = false; el.classList.remove("caught"); });
    el.addEventListener("click", () => open(c.ph));
    el.addEventListener("focus", () => { c.caught = true; });
    el.addEventListener("blur", () => { c.caught = false; });
    return c;
  });
  function assign(c, first) {
    const golden = 2.39996;
    c.ph = PHOTOS[next++ % PHOTOS.length];
    c.ang = (next * golden + Math.random() * .5) % (Math.PI * 2);
    c.sz = 1 + (Math.random() * 2 - 1) * VAR;
    c.el.style.backgroundImage = `url('${c.ph[0]}')`;
    c.el.setAttribute("aria-label", `Open photo: ${c.ph[1]}`);
    if (!first) c.p = 0;
  }

  let hover = false, speedNow = SPEED, last = performance.now(), visible = true;
  root.addEventListener("pointerenter", () => hover = true);
  root.addEventListener("pointerleave", () => hover = false);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) { last = performance.now(); requestAnimationFrame(tick); } }).observe(root);

  function draw(c) {
    // eased travel: calm in the middle, rushing at the end
    const t = c.p, e = (1 - RUSH) * t + RUSH * t * t * t;
    const r = (BLANK + (1 - BLANK) * e) * half;
    const x = Math.cos(c.ang) * r * (W / Math.max(W, H) * 1.15), y = Math.sin(c.ang) * r * (H / Math.max(W, H) * 1.15);
    const h = Math.min(W, H) * SIZE * c.sz * (0.45 + e * 1.1), w = h * ASPECT;
    const dev = Math.min(1, t / 0.45);                 // develops in the first part of the trip
    const fadeIn = Math.min(1, t / 0.08), fadeOut = Math.max(0, Math.min(1, (1 - t) / 0.18));
    const s = c.el.style;
    s.width = w + "px"; s.height = h + "px";
    s.transform = `translate(${W / 2 + x - w / 2}px, ${H / 2 + y - h / 2}px)${c.caught ? " scale(1.12)" : ""}`;
    s.opacity = Math.min(fadeIn, fadeOut).toFixed(3);
    s.filter = `grayscale(${(1 - dev).toFixed(2)}) contrast(${(1.25 - dev * .25).toFixed(2)}) brightness(${(0.6 + dev * .4).toFixed(2)})`;
    s.zIndex = c.caught ? 50 : Math.round(e * 40);
  }
  function tick(now) {
    if (!visible) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const target = reduce ? 0 : SPEED * (hover ? 1 - HOVER_SLOW : 1);
    speedNow += (target - speedNow) * Math.min(1, dt * 4);
    cards.forEach(c => {
      if (!c.caught && !opened) c.p += speedNow * dt;
      if (c.p >= 1) assign(c, false);
      draw(c);
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // open a photo
  const box = document.getElementById("csOpen"), img = box.querySelector("img"), cap = box.querySelector("figcaption");
  let opened = false, back = null;
  function open(ph) {
    back = document.activeElement; opened = true;
    img.src = ph[0]; img.alt = ph[1]; cap.textContent = ph[1];
    box.hidden = false; requestAnimationFrame(() => box.classList.add("on"));
    box.querySelector(".cs-close").focus();
  }
  function close() {
    box.classList.remove("on"); opened = false;
    setTimeout(() => { box.hidden = true; }, 250);
    if (back) back.focus({ preventScroll: true });
  }
  box.addEventListener("click", e => { if (e.target === box || e.target.closest(".cs-close")) close(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && opened) close(); });
})();

/* click "ping" on empty space in the gallery (the grid itself now runs behind the whole page, see common.js) */
(() => {
  const root = document.getElementById("csheet");
  root.addEventListener("pointerdown", e => {
    if (e.target.closest(".cs-card")) return;
    const r = root.getBoundingClientRect(), p = document.createElement("i");
    p.className = "cs-ping"; p.style.left = (e.clientX - r.left) + "px"; p.style.top = (e.clientY - r.top) + "px";
    root.appendChild(p); setTimeout(() => p.remove(), 900);
  });
})();
