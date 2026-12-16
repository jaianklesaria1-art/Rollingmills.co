/* Flowing menu hover for "Upcoming nights" (after React Bits' FlowingMenu, rebuilt in plain JS).
   Hovering a night slides a band in from the edge the pointer came from; inside it the night's name
   and its photo run past as a marquee. The Book / Tickets button stays visible and clickable. */
(() => {
  "use strict";
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SPEED = 70; // px per second

  document.querySelectorAll(".upc-row[data-img]").forEach(row => {
    const name = row.querySelector(".upc-name").textContent.trim();
    const img = row.dataset.img;
    const band = document.createElement("div");
    band.className = "flow-band"; band.setAttribute("aria-hidden", "true");
    const unit = `<span class="flow-t">${name.replace(/[<>&]/g, "")}</span><i class="flow-i" style="background-image:url('${img}')"></i>`;
    band.innerHTML = `<div class="flow-in"><div class="flow-track"><div class="flow-part">${unit.repeat(4)}</div><div class="flow-part">${unit.repeat(4)}</div></div></div>`;
    row.appendChild(band);
    const inner = band.firstElementChild, track = band.querySelector(".flow-track");

    const edge = e => { const r = row.getBoundingClientRect(); return e.clientY - r.top < r.height / 2 ? "top" : "bottom"; };
    const place = (from, animate) => {
      band.style.transition = inner.style.transition = animate ? "" : "none";
      band.style.transform = `translateY(${from === "top" ? "-101%" : "101%"})`;
      inner.style.transform = `translateY(${from === "top" ? "101%" : "-101%"})`;
    };
    place("top", false);
    const setDur = () => { const w = track.firstElementChild.offsetWidth; track.style.animationDuration = Math.max(6, w / SPEED) + "s"; };

    row.addEventListener("mouseenter", e => {
      place(edge(e), false);
      band.offsetHeight; // commit the start position
      setDur();
      band.style.transition = inner.style.transition = reduce ? "none" : "";
      band.style.transform = inner.style.transform = "translateY(0)";
      row.classList.add("flowing");
    });
    row.addEventListener("mouseleave", e => {
      const to = edge(e);
      band.style.transition = inner.style.transition = reduce ? "none" : "";
      band.style.transform = `translateY(${to === "top" ? "-101%" : "101%"})`;
      inner.style.transform = `translateY(${to === "top" ? "101%" : "-101%"})`;
      row.classList.remove("flowing");
    });
  });
})();
