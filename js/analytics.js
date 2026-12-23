/* Rolling Mills analytics + cookie notice.
   GA4 (G-43W104VY74) and Microsoft Clarity (zxkffos16h) load ONLY after the visitor taps Accept.
   Decline = nothing loads. The choice is remembered for 180 days; any element with
   [data-cookie-settings] reopens the notice.
   Click tracking (GA4 events): book_table, buy_tickets, whatsapp_click, call_click,
   directions_click, menu_click, instagram_click, review_click. */
(function () {
  var GA = "G-43W104VY74", CLARITY = "zxkffos16h";
  var KEY = "rm-consent", DAYS = 180, loaded = false;

  function getChoice() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (v && Date.now() - v.t < DAYS * 864e5) return v.c;
    } catch (e) {}
    return null;
  }
  function setChoice(c) {
    try { localStorage.setItem(KEY, JSON.stringify({ c: c, t: Date.now() })); } catch (e) {}
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { dataLayer.push(arguments); };

  /* team devices: open any page with ?notrack=1 once and this device is never counted
     (?notrack=0 turns it back on). Stored in localStorage, per browser. */
  var NT = "rm-notrack";
  try {
    var q = new URLSearchParams(location.search).get("notrack");
    if (q === "1") localStorage.setItem(NT, "1");
    if (q === "0") localStorage.removeItem(NT);
  } catch (e) {}
  function teamDevice() { try { return localStorage.getItem(NT) === "1"; } catch (e) { return false; } }

  function load() {
    if (loaded || teamDevice()) return; loaded = true;
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA;
    document.head.appendChild(s);
    gtag("js", new Date());
    gtag("config", GA);
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", CLARITY);
  }

  /* ---------- click tracking ---------- */
  function classify(a) {
    var h = a.href || "";
    if (/g\.page\/r\/|writereview/.test(h)) return "review_click";
    if (/district\.in\/events\//.test(h)) return "buy_tickets";
    if (/district\.in\//.test(h)) return "book_table";
    if (/wa\.me\/|whatsapp\.com/.test(h)) return "whatsapp_click";
    if (/^tel:/.test(h)) return "call_click";
    if (/maps\.app\.goo\.gl|google\.[a-z.]+\/maps|maps\.google/.test(h)) return "directions_click";
    if (/instagram\.com/.test(h)) return "instagram_click";
    if (/\/menu\.html/.test(h) && !/\/menu\.html/.test(location.pathname)) return "menu_click";
    return null;
  }
  document.addEventListener("click", function (e) {
    if (!loaded) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var name = classify(a);
    if (!name) return;
    var row = a.closest(".upc-row"), ev = row && row.querySelector(".upc-name");
    gtag("event", name, {
      link_url: a.href,
      link_text: (a.textContent || "").trim().slice(0, 80),
      event_name_label: ev ? ev.textContent.trim() : undefined,
      page_location: location.href,
      transport_type: "beacon"
    });
  }, true);

  /* ---------- cookie notice ---------- */
  var css =
    "#rmCookie{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147482000;max-width:560px;margin:0 auto;" +
    "background:#171111;color:#FBF6EE;border:1px solid rgba(251,246,238,.18);border-radius:18px;padding:16px 18px;" +
    "box-shadow:0 12px 40px rgba(0,0,0,.45);font:400 14px/1.5 Inter,system-ui,sans-serif;display:grid;gap:12px}" +
    "#rmCookie p{margin:0;color:#e9dccb}" +
    "#rmCookie .rc-row{display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end}" +
    "#rmCookie button{font:700 14px/1 Inter,system-ui,sans-serif;border:0;border-radius:999px;padding:12px 20px;min-height:44px;cursor:pointer}" +
    "#rmCookie .rc-yes{background:#D4F06A;color:#171111}" +
    "#rmCookie .rc-no{background:transparent;color:#FBF6EE;box-shadow:inset 0 0 0 2px rgba(251,246,238,.4)}" +
    "#rmCookie button:focus-visible{outline:3px solid #FFB2DF;outline-offset:3px}" +
    "@media (max-width:700px){#rmCookie{bottom:calc(76px + env(safe-area-inset-bottom));left:12px;right:12px}}";

  function show() {
    if (document.getElementById("rmCookie")) return;
    if (!document.getElementById("rmCookieCss")) {
      var st = document.createElement("style"); st.id = "rmCookieCss"; st.textContent = css;
      document.head.appendChild(st);
    }
    var box = document.createElement("div");
    box.id = "rmCookie";
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", "Cookie choice");
    box.innerHTML =
      "<p>We use cookies to see how people use this site (Google Analytics and Microsoft Clarity), so we can make it better. Nothing is tracked unless you accept.</p>" +
      '<div class="rc-row"><button type="button" class="rc-no">Decline</button>' +
      '<button type="button" class="rc-yes">Accept</button></div>';
    document.body.appendChild(box);
    box.querySelector(".rc-yes").onclick = function () { setChoice("granted"); box.remove(); load(); };
    box.querySelector(".rc-no").onclick = function () { setChoice("denied"); window["ga-disable-" + GA] = true; box.remove(); };
  }

  /* wait until the 21+ gate is answered before asking */
  function whenGateGone(fn) {
    if (!document.getElementById("ageGate") && !document.documentElement.classList.contains("ag-lock")) return fn();
    var t = setInterval(function () {
      if (!document.getElementById("ageGate")) { clearInterval(t); fn(); }
    }, 400);
  }

  function init() {
    if (teamDevice()) return;
    var c = getChoice();
    if (c === "granted") load();
    else if (c !== "denied") whenGateGone(show);
    document.addEventListener("click", function (e) {
      var t = e.target.closest && e.target.closest("[data-cookie-settings]");
      if (t) { e.preventDefault(); show(); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
