/* Home header: live open/closed status, magnetic Book button, floating bar after the hero. */
(function () {
  const home = document.getElementById("nx"), nx = home || document.querySelector(".nx-page");
  if (!nx) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;

  // open now? 12 PM to 1:30 AM, Mumbai time
  function status(el) {
    const p = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(new Date()).split(":");
    const m = +p[0] * 60 + +p[1], open = m >= 720 || m < 90;
    el.classList.toggle("closed", !open);
    el.querySelector("b").textContent = open ? "Open now" : "Closed now";
    el.querySelector("span").textContent = open ? "till 1:30 AM" : "opens 12 PM";
  }

  // home only: a floating copy of the bar, shown once the hero has scrolled away (other pages are sticky already)
  const fl = home && nx.cloneNode(true);
  if (fl) {
    fl.removeAttribute("id");
    fl.classList.add("nx-float");
    fl.setAttribute("aria-hidden", "true");
    fl.querySelectorAll("a").forEach(a => a.tabIndex = -1);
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
    fl.querySelectorAll("a").forEach(a => a.tabIndex = on ? 0 : -1);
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
