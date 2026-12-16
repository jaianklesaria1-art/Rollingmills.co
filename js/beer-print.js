/* Renders the Beer tab like the printed menu, matching the Food tab (food-print.js + css/food-print.css).
   Names, ABV and tasting notes: client's printed beer menu (05-menu/menu-photos 15 + 16). Prices: js/menu-data.js. */
(function () {
  const M = RM_MENU, $ = id => document.getElementById(id);
  const num = n => n == null ? "–" : n.toLocaleString("en-IN");
  // slug: [name on the menu, style, ABV, taste]
  const P = {
    "kura-kura": ["Kura Kura", "Japanese rice lager", 4, "Dry. Crisp. Light"],
    "acid-kura": ["Acid Kura", "Strong Japanese rice lager", 8, "Strong. Dry. Bold"],
    "nonna-not-gonna": ["Nonna Not Gonna", "Italian pilsner", 5.5, "Malty. Bready. Crisp"],
    "czech-pilsner": ["Czech Please", "Czech pilsner", 5.5, "Hoppy. Crisp"],
    "munich-helles": ["Highway to Hell", "Munich helles", 5.5, "Malty. Bready. Crisp"],
    "rauchbier": ["Morning Wood", "Rauchbier", 6.5, "Smokey. Malty"],
    "bock": ["No Brainer", "Marzen", 7, "Malty. Toffee. Toasty"],
    "belgian-wit": ["White Noise", "Belgian wit", 4, "Hazy. Light. Citrus. Subtle spice"],
    "hefeweizen": ["Eisenbeisser", "Hefeweizen", 5.5, "Cloudy. Esters (banana). Phenols (clove)"],
    "dunkelweizen": ["Glory Hole", "Dunkelweizen", 6, "Dark. Toasty. Toffee"],
    "weizenbock": ["Quid Pro Quo", "Weizenbock", 8, "Strong. Malty. Dark dried fruits"],
    "smoked-dunkelweizenbock": ["Character Assassination", "Smoked dunkelweizenbock", 8, "Strong. Smokey. Toasty. Complex"],
    "neipa": ["Lucid Dreams", "NEIPA", 6.5, "Hoppy. Hazy. Juicy. Tropical. Citrus"],
    "double-neipa": ["Wet Dreams", "Double NEIPA", 8, "Strong. Hoppy. Hazy. Juicy. Tropical. Citrus"],
    "west-coast-ipa": ["Fender Bender", "West Coast IPA - I", 6.5, "Hoppy. Piney. Tropical. Dank"],
    "west-coast-ipa-ii": ["Tectonic Collisions", "West Coast IPA - II", 6.5, "Hoppy. Piney. Tropical. Dank"],
    "west-coast-ipa-iii": ["The Slacktivist", "Juicy West Coast IPA", 6.5, "Hoppy. Juicy. Piney. Tropical. Dank"],
    "double-west-coast-ipa": ["Jack on Crack", "Double West Coast IPA", 8, "Strong. Hoppy. Piney. Tropical. Dank"],
    "new-zealand-ipa": ["Hard Out", "New Zealand IPA", 6.5, "Hoppy. Piney. Citrus. Tropical"],
    "belgian-white-ipa": ["Habitual Sins", "Belgian white IPA", 6.5, "Hoppy. Tropical. Spicy"],
    "belgian-blonde": ["Blondie", "Belgian blonde", 5, "Dry. Malty. Subtle spice"],
    "belgian-blonde-strong": ["Blondie With a Temper", "Belgian blonde strong", 8, "Strong. Dry. Spice"],
    "belgian-dubbel": ["Booby Trappe", "Belgian dubbel", 7, "Malty. Toasty. Subtle roast. Complex"],
    "belgian-tripel": ["Ego Tripp", "Belgian tripel", 7, "Strong. Complex spice"],
    "belgian-saison": ["Troll Farm", "Belgian saison", 6, "Dry. Complex. Pepper spice"],
    "stout": ["Absurdist", "Stout", 5.5, "Coffee. Cacao. Burnt sugar"],
    "mango-ale": ["Click Bait", "Mango ale", 5, "Sweet. Fruity. Light"],
    "mango-peach-seltzer": ["Culture Jam", "Mango peach seltzer", 5, "Sweet. Tart. Fruity"],
    "lychee-seltzer": ["Spam", "Lychee seltzer", 5, "Sweet. Tart. Fruity"],
    "hard-lemonade": ["Limona", "Hard lemonade", 5, "Sweet. Sour"],
  };
  // group: page look, heading, small line above it (tasting words from the same menu)
  const SEC = { Lagers: ["paper", "Lagers", "dry, crisp, light"], Wheat: ["red", "Wheat", "hazy, light, citrus"], IPAs: ["black", "IPAs", "hoppy, hazy, juicy"],
    Belgian: ["paper tape", "Belgian", "abbey / monastic ale"], Stouts: ["red", "Stout", "coffee, cacao, burnt sugar"], Fruity: ["black", "Fruity", "sweet, tart, fruity"] };
  const SIZES = [["125 ml", "Small", "125 ml"], ["250 ml", "Regular", "250 ml"], ["500 ml", "Tall", "500 ml"], ["1 L tank", "Tank", "1 L"]];
  const cats = Object.keys(SEC);
  const row = b => { const [name, style, abv, taste] = P[b.slug];
    return `<li><button type="button" class="zb" data-s="${b.slug}" aria-haspopup="dialog"><span class="zcan"><img src="img/cans/sm/${b.slug}.webp" alt="" loading="lazy"></span>
      <span class="zbt"><span class="zn"><b class="nm">${name}</b><i class="br" aria-hidden="true"></i></span><span class="zbs">${style} <em>${abv}% ABV</em></span><span class="zd">${taste}</span></span>
      <span class="zps">${SIZES.map(([k, l]) => `<span><small>${l}</small><b>${num(b.prices[k])}</b></span>`).join("")}</span></button></li>`; };

  $("beernav").innerHTML = cats.map(c => `<a href="#beer-${c}" data-s="${c}">${SEC[c][1]}</a>`).join("");
  $("bsecs").innerHTML = cats.map(c => { const [look, title, tag] = SEC[c], L = look.split(" ");
    return `<section class="fsec l-${L[0]}" id="beer-${c}"><div class="zclip" aria-hidden="true"><i class="zsp"></i>${L[1] ? '<i class="ztape"></i>' : ""}</div>
    <div class="zin"><div class="zh"><em>${tag}</em><h2>${title}</h2></div>
    <div class="zhead" aria-hidden="true">${SIZES.map(([, l, ml]) => `<span>${l}<small>${ml}</small></span>`).join("")}</div>
    <ul class="zbl">${M.beers.filter(b => b.cat === c).map(row).join("")}</ul></div></section>`; }).join("");

  /* section bar follows the page */
  const nav = $("beernav"), links = [...nav.querySelectorAll("a")];
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.classList.toggle("on", "beer-" + a.dataset.s === e.target.id));
    const on = nav.querySelector(".on");
    if (on) nav.scrollTo({ left: on.offsetLeft - nav.clientWidth / 2 + on.offsetWidth / 2, behavior: "smooth" });
  }), { rootMargin: "-40% 0px -55% 0px" });
  document.querySelectorAll("#bsecs .fsec").forEach(s => io.observe(s));
  nav.onclick = e => { const a = e.target.closest("a"); if (!a) return; e.preventDefault(); history.replaceState(null, "", a.getAttribute("href")); $("beer-" + a.dataset.s).scrollIntoView({ behavior: "smooth" }); };

  /* tap a beer: its 3D can */
  const dlg = $("canDlg"); let can = null;
  $("bsecs").addEventListener("click", e => {
    const r = e.target.closest(".zb"); if (!r) return;
    const b = M.beers.find(x => x.slug === r.dataset.s), [name, style, abv, taste] = P[b.slug];
    $("cdName").textContent = name; $("cdStyle").textContent = `${style} · ${abv}% ABV`; $("cdTaste").textContent = taste;
    $("cdPrices").innerHTML = SIZES.map(([k, l, ml]) => `<span><small>${l}<br>${ml}</small><b>${num(b.prices[k])}</b></span>`).join("");
    dlg.showModal();
    rmWhenThree(() => { can = can || RMCan.create($("stageCan"), { dist: 14 }); if (can) can.show(rmCanData(Object.assign({}, b, { name, style, abv }))); });
  });
  $("cdClose").onclick = () => dlg.close();
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
})();
