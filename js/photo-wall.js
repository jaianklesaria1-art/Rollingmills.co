/* Taphouse moments: a tight wall of photos. Columns drift slowly in alternate directions,
   pause on hover or focus. Over the photos the cursor becomes an Instagram button that follows
   the pointer (as on feastie.ca); any photo opens the brewery's Instagram in a new tab. */
(() => {
  "use strict";
  const root = document.getElementById("pwall"); if (!root) return;
  // [file, caption, height / width]
  const P = [
    ["rm-amb-1", "The Taphouse floor", .75], ["rm-amb-3", "The bar wall", .75], ["rm-amb-2", "Long tables under the lights", .75], ["rm-amb-5", "Graffiti on every wall", .75], ["rm-amb-4", "The bar side", .75], ["rm-amb-6", "Room for the whole crew", .75],
    ["g10", "The Unholy Order wall", .75], ["rm-fnb-2", "Cheers with our tasters", 1.25], ["g06", "The skull mural", 1.33], ["g17", "The main floor", 1.33], ["g02", "Colour on every wall", .75],
    ["g18", "Corner seats", .75], ["g19", "Window mural", 1.33], ["brewhouse-bw", "Our brewhouse, Kandivali", .95], ["g08", "Long tables", .75], ["rm-fnb-1", "A fresh Rolling Mills pint", 1.25],
    ["g11", "The loud corner", 1.33], ["g03", "Booths under the murals", .75], ["rm-fnb-10", "Pizza night", 1.25], ["g15", "Graffiti corner", 1.33], ["brewhouse-wide", "Steel tanks at the brewery", .75],
    ["g04", "The bar side", .75], ["rm-fnb-5", "Burger and a stout", 1.25], ["g20", "Mental Help Desk", 1.33], ["g01", "The red mural", .75], ["g12", "Unstable minds", 1.33],
    ["rm-fnb-8", "The full spread", 1.25], ["g09", "Painted pillar", 1.33], ["g05", "The taphouse floor", .75], ["fermenters", "The fermenters arrive", .75], ["g14", "Green pillar", 1.33],
    ["g07", "Behind the bar", .75], ["rm-fnb-12", "Poured straight from the tap", 1.25], ["g16", "The green mask", 1.33], ["rm-fnb-14", "Cocktail hour", 1.25], ["g13", "Painted ceiling", .75],
    ["rm-fnb-13", "A martini from the bar", 1.25], ["bricks", "Old mill bricks, reused in our walls", .75], ["sq-local", "Local comforts", .89], ["sq-rolls", "Rolls with chutney", .89], ["roof", "The old mill roof comes off", .75]
  ];
  const URL_IG = "https://www.instagram.com/rollingmillsbrewery/";
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8h.01"/></svg>';
  const small = f => `img/wall/${f}.webp`;
  const tile = (i, copy) => { const [f, c, r] = P[i];
    return `<a class="pw-t" href="${URL_IG}" target="_blank" rel="noopener" style="aspect-ratio:1/${r}" ${copy ? 'tabindex="-1" aria-hidden="true"' : `aria-label="${c}: see Rolling Mills on Instagram (opens in a new tab)"`}><img src="${small(f)}" alt="" loading="lazy" decoding="async"><span>${c}</span><i class="pw-ig">${ICON}</i></a>`; };

  let n = 0;
  function build() {
    const want = innerWidth >= 1100 ? 5 : innerWidth >= 700 ? 4 : 3;
    if (want === n) return; n = want;
    const cols = Array.from({ length: n }, () => []), hs = Array(n).fill(0);
    P.forEach((p, i) => { const k = hs.indexOf(Math.min(...hs)); cols[k].push(i); hs[k] += p[2]; });   // shortest column next
    root.innerHTML = `<i class="pw-cur" aria-hidden="true">${ICON}</i>` + cols.map((c, k) => `<div class="pw-col"><div class="pw-run" style="--d:${Math.round(hs[k] * 9)}s;--dir:${k % 2 ? "reverse" : "normal"}">${c.map(i => tile(i)).join("")}${c.map(i => tile(i, true)).join("")}</div></div>`).join("");
  }
  build(); addEventListener("resize", build);
  new IntersectionObserver(es => root.classList.toggle("off", !es[0].isIntersecting)).observe(root);

  // Instagram cursor (mouse only; touch screens get a small badge on each photo)
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let x = 0, y = 0, tx = 0, ty = 0, id = 0;
    const cur = () => root.querySelector(".pw-cur");
    const put = () => { cur().style.translate = `${x}px ${y}px`; };
    const run = () => { x += (tx - x) * .28; y += (ty - y) * .28; put(); id = Math.abs(tx - x) + Math.abs(ty - y) > .3 ? requestAnimationFrame(run) : 0; };
    const aim = e => { const b = root.getBoundingClientRect(); tx = e.clientX - b.left; ty = e.clientY - b.top + root.scrollTop; };
    root.addEventListener("pointerenter", e => { aim(e); x = tx; y = ty; put(); root.classList.add("ig-on"); });
    root.addEventListener("pointermove", e => { aim(e); if (reduce) { x = tx; y = ty; put(); } else if (!id) id = requestAnimationFrame(run); });
    root.addEventListener("pointerleave", () => root.classList.remove("ig-on"));
  }
})();
