/* Home header: live open/closed status, magnetic Book button, floating bar after the hero. */
(function () {
  const home = document.getElementById("nx"), nx = home || document.querySelector(".nx-page");
  if (!nx) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;

  // open now? 12 PM to 1:30 AM, Mumbai time
  function status(el) {
    const p = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(new Date()).split(":");
    const m = +p[0] * 60 + +p[1], nye = Date.now() >= Date.parse("2026-12-31T12:00:00+05:30") && Date.now() < Date.parse("2027-01-01T04:00:00+05:30"), open = nye || m >= 720 || m < 90; // New Year's Eve 2026: open till 4 AM
    el.classList.toggle("closed", !open);
    el.querySelector("b").textContent = open ? "Open now" : "Closed now";
    el.querySelector("span").textContent = open ? (nye ? "till 4 AM" : "till 1:30 AM") : "opens 12 PM";
  }

  // phones: menu button + full-screen menu (native dialog, so focus and Esc just work)
  const onHome = !!home, at = h => (onHome ? "" : "./") + h;
  const mb = document.createElement("button");
  mb.type = "button"; mb.className = "nx-menu"; mb.setAttribute("aria-label", "Open menu"); mb.setAttribute("aria-haspopup", "dialog");
  mb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>';
  nx.appendChild(mb);
  const mm = document.createElement("dialog");
  mm.className = "mm"; mm.setAttribute("aria-label", "Menu");
  mm.innerHTML = `<div class="mm-top"><a href="./" aria-label="Rolling Mills, home"><img src="img/logo-white.png" alt=""></a>
    <button type="button" class="mm-x" aria-label="Close menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <nav class="mm-links" aria-label="Main"><a href="menu.html#beer">Beer</a><a href="menu.html#food">Food</a><a href="${at("#loud")}">Events</a><a href="${at("#about")}">About</a><a href="journal.html">Journal</a></nav>
    <div class="mm-foot"><a href="https://www.district.in/dining/mumbai/rolling-mills-taphouse-veera-desai-area" target="_blank" rel="noopener">Book a table</a><a href="tel:+917400488576">Call us</a><a href="https://maps.app.goo.gl/XCfV71GqauUDd4uT6" target="_blank" rel="noopener">Directions</a></div>`;
  document.body.appendChild(mm);
  document.addEventListener("click", e => {
    if (e.target.closest(".nx-menu")) { mm.showModal(); document.documentElement.classList.add("mm-open"); }
    else if (e.target.closest(".mm a, .mm-x")) mm.close();
  });
  mm.addEventListener("close", () => document.documentElement.classList.remove("mm-open"));
  matchMedia("(min-width:901px)").addEventListener("change", e => { if (e.matches && mm.open) mm.close(); });

  // home only: a floating copy of the bar, shown once the hero has scrolled away (other pages are sticky already)
  const fl = home && nx.cloneNode(true);
  if (fl) {
    fl.removeAttribute("id");
    fl.classList.add("nx-float");
    fl.setAttribute("aria-hidden", "true");
    fl.inert = true;
    fl.querySelector(".nx-status").removeAttribute("id");
    document.body.appendChild(fl);
  }
  const bars = fl ? [nx, fl] : [nx];
  const tick = () => bars.forEach(b => status(b.querySelector(".nx-status")));
  tick(); setInterval(tick, 60000);

  const hero = document.getElementById("top");
  const io = fl && new IntersectionObserver(([e]) => {
    const on = !e.isIntersecting;
    fl.classList.toggle("on", on);
    fl.setAttribute("aria-hidden", on ? "false" : "true");
    fl.inert = !on;
  }, { rootMargin: "-120px 0px 0px 0px" });
  if (io && hero) io.observe(hero);

  // magnetic Book button
  if (fine && !reduce) bars.forEach(b => {
    const btn = b.querySelector(".nx-book");
    btn.addEventListener("pointermove", e => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty("--mx", ((e.clientX - r.left - r.width / 2) * .25).toFixed(1) + "px");
      btn.style.setProperty("--my", ((e.clientY - r.top - r.height / 2) * .35).toFixed(1) + "px");
    });
    btn.addEventListener("pointerleave", () => { btn.style.setProperty("--mx", "0px"); btn.style.setProperty("--my", "0px"); });
  });
})();
