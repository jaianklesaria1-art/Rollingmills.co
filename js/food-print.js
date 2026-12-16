/* Renders the Food tab like the printed menu booklet (data: js/menu-data.js, photos: js/dish-photos.js) */
(function () {
  const M = RM_MENU, D = window.RM_DISH || {}, DS = window.RM_DISH_SECTION || {}, $ = id => document.getElementById(id);
  const AL = { G: "Gluten", D: "Dairy", CH: "Chicken", S: "Seafood", A: "Alcohol", SB: "Soya beans", E: "Egg", M: "Mutton", P: "Pork", N: "Nuts", SE: "Sesame" };
  const mark = v => (v === "v" || v === "b" ? '<span class="mk" role="img" aria-label="Vegetarian" title="Vegetarian"></span>' : "") + (v === "n" || v === "b" ? '<span class="mk n" role="img" aria-label="Non-vegetarian" title="Non-vegetarian"></span>' : "");
  const al = a => a.length ? `<span class="zal">${a.map(k => `<abbr title="${AL[k]}" aria-label="Contains ${AL[k].toLowerCase()}">${k}</abbr>`).join("")}</span>` : "";
  const BLACKLETTER = ["hot flames", "still grilling"], UPPER = ["twirl it", "two hands", "slice of chaos", "high heat"];
  const TAGCOL = { "two hands": "#FF1FA5", "sweet regret": "#A9D017" };
  const stamp = `<svg class="zstamp" viewBox="0 0 160 160" aria-hidden="true"><defs><path id="zst" d="M80 80m-57 0a57 57 0 1 1 114 0a57 57 0 1 1 -114 0"/></defs><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="80" cy="80" r="77"/><circle cx="80" cy="80" r="42"/></g><text><textPath href="#zst" textLength="346">homegrown · homegrown · </textPath></text><path fill="currentColor" d="M54 92V74q2-14 14-14h26q10 0 12 12l2 8v12h-6a7 7 0 0 1-14 0H74a7 7 0 0 1-14 0zM61 66v12h12V66zm17 0v12h14V66z" fill-rule="evenodd"/></svg>`;
  const tag = s => !s.tag || s.tag === "homegrown" ? "" : `<em class="${BLACKLETTER.includes(s.tag) ? "bl" : UPPER.includes(s.tag) ? "up" : ""}"${TAGCOL[s.tag] ? ` style="color:${TAGCOL[s.tag]}"` : ""}>${s.tag}</em>`;
  function dish(it, pics) {
    const f = D[it.name];
    const pic = !pics ? "" : f ? `<span class="zt"><img src="img/dish/${f}.webp" alt="${it.name}" width="600" height="450" loading="lazy"></span>` : '<span class="zt no" aria-hidden="true"><img src="img/logo-white.png" alt="" loading="lazy"></span>';
    return `<li class="zi${pics ? " ph" : ""}">${pic}<div><div class="zn"><h3>${it.name}</h3>${mark(it.v)}<i class="br" aria-hidden="true"></i><span class="pr" aria-label="${it.price} rupees">${it.price.toLocaleString("en-IN")}</span></div>${it.desc ? `<p class="zd">${it.desc}</p>` : ""}${it.add ? `<p class="zd ad">${it.add}</p>` : ""}${al(it.al)}</div></li>`;
  }
  $("secnav").innerHTML = M.food.map(s => `<a href="#food-${s.slug}" data-s="${s.slug}">${s.section}</a>`).join("");
  $("fsecs").innerHTML = M.food.map(s => {
    const look = s.look.split(" "), pics = s.items.some(i => D[i.name]);
    const bar = s.slug === "wings-and-crunch" ? " bar" : s.slug === "house-gelatos-and-desserts" ? " bar y" : "";
    return `<section class="fsec l-${look[0]}" id="food-${s.slug}"><div class="zclip" aria-hidden="true"><i class="zsp"></i>${look[1] ? '<i class="ztape"></i>' : ""}${s.art ? `<i class="zart" style="--m:url(${new URL(`img/menu/art-${s.art}.webp`, document.baseURI)})"></i>` : ""}</div>
    <div class="zin">${s.tag === "homegrown" ? stamp : ""}<div class="zh${bar}">${tag(s)}<h2>${s.section}</h2></div>
    ${DS[s.slug] ? `<img class="zph" src="img/dish/${DS[s.slug]}.webp" alt="${s.section} from our kitchen" width="1200" height="480" loading="lazy">` : ""}
    <ul class="zl">${s.items.map(i => dish(i, pics)).join("")}</ul>${s.note ? `<p class="znote">${s.note}</p>` : ""}</div></section>`;
  }).join("");
  $("zkey").innerHTML = Object.entries(AL).map(([k, v]) => `<li><span class="zal"><abbr title="${v}">${k}</abbr></span>${v}</li>`).join("");

  const nav = $("secnav"), links = [...nav.querySelectorAll("a")];
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.classList.toggle("on", "food-" + a.dataset.s === e.target.id));
    const on = nav.querySelector(".on");
    if (on) nav.scrollTo({ left: on.offsetLeft - nav.clientWidth / 2 + on.offsetWidth / 2, behavior: "smooth" });
  }), { rootMargin: "-40% 0px -55% 0px" });
  document.querySelectorAll(".fsec").forEach(s => io.observe(s));
  nav.onclick = e => { const a = e.target.closest("a"); if (!a) return; e.preventDefault(); history.replaceState(null, "", a.getAttribute("href")); $("food-" + a.dataset.s).scrollIntoView({ behavior: "smooth" }); };
})();
