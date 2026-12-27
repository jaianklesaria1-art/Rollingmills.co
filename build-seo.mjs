// Writes the beer and food lists into menu.html as plain HTML, so search engines and AI tools can read them
// without running scripts. beer-print.js and food-print.js replace these lists with the designed menu.
// Run after changing js/menu-data.js or js/beer-print.js: node build-seo.mjs
import fs from "fs"; import vm from "vm";
const read = f => fs.readFileSync(new URL(f, import.meta.url), "utf8");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ctx = { window: {} }; vm.runInNewContext(read("js/menu-data.js"), ctx);
const M = ctx.window.RM_MENU;
const P = vm.runInNewContext("(" + read("js/beer-print.js").match(/const P = (\{[\s\S]*?\n  \});/)[1] + ")");
const money = n => "₹" + n.toLocaleString("en-IN");
const cats = [...new Set(M.beers.map(b => b.cat))];
const beers = cats.map(c => `<h2>${c}</h2><ul>` + M.beers.filter(b => b.cat === c).map(b => {
  const [n, style, abv, taste] = P[b.slug], pr = b.prices["250 ml"];
  return `<li>${esc(n)}: ${esc(style)}, ${abv}% ABV. ${esc(taste)}.${pr != null ? ` ${money(pr)} for 250 ml` : ""}</li>`; }).join("") + "</ul>").join("");
const food = M.food.map(s => `<h2>${esc(s.section)}</h2><ul>` + s.items.map(i =>
  `<li>${esc(i.name)}, ${money(i.price)}${i.desc ? `: ${esc(i.desc)}` : ""}</li>`).join("") + "</ul>").join("");
let h = read("menu.html");
const put = (id, body) => { const re = new RegExp(`<div id="${id}">[\\s\\S]*?</div>`); if (!re.test(h)) throw Error(id); h = h.replace(re, () => `<div id="${id}">${body}</div>`); };
put("bsecs", beers); put("fsecs", food);
fs.writeFileSync(new URL("menu.html", import.meta.url), h);
console.log(M.beers.length, "beers,", M.food.reduce((a, s) => a + s.items.length, 0), "dishes");
