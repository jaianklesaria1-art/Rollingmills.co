/* Hero stickers: drag them around the film (kept inside it); a plain tap or click follows the link. */
(() => {
  const card = document.querySelector(".hero-min .ah-card");
  if (!card) return;
  card.querySelectorAll(".hs>*").forEach(s => {
    let x = 0, y = 0, sx, sy, box, lim, on = false, moved = false;
    s.draggable = false;
    s.addEventListener("pointerdown", e => {
      if (e.button || matchMedia("(min-width:821px)").matches) return;   // desktop: fixed stickers, links only
      box = s.getBoundingClientRect(); lim = card.getBoundingClientRect();
      sx = e.clientX; sy = e.clientY; on = true; moved = false;
      s.setPointerCapture(e.pointerId);
    });
    const at = e => [
      x + Math.max(lim.left - box.left, Math.min(lim.right - box.right, e.clientX - sx)),
      y + Math.max(lim.top - box.top, Math.min(lim.bottom - box.bottom, e.clientY - sy))];
    s.addEventListener("pointermove", e => {
      if (!on) return;
      if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 6) return;
      moved = true; s.classList.add("drag");
      const [a, b] = at(e);
      s.style.setProperty("--x", a + "px"); s.style.setProperty("--y", b + "px");
    });
    const end = e => { if (!on) return; on = false; if (moved) [x, y] = at(e); s.classList.remove("drag"); };
    s.addEventListener("pointerup", end);
    s.addEventListener("pointercancel", end);
    s.addEventListener("click", e => { if (moved) { e.preventDefault(); moved = false; } });
    let w = innerWidth;
    addEventListener("resize", () => { if (innerWidth === w) return; w = innerWidth; x = y = 0; s.style.removeProperty("--x"); s.style.removeProperty("--y"); });
  });
})();
