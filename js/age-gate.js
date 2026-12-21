/* Rolling Mills age gate: 21+ (Maharashtra legal age for beer).
   Loaded in <head> so the page never shows before the answer.
   Yes = remembered for 30 days on this device. No = blocked for this browser session.
   The page HTML stays in place, so search engines still read the site. */
(function () {
  var AGE = 21, KEY = "rm-age-ok", NO = "rm-age-no", DAYS = 30;
  var html = document.documentElement;

  function ok() {
    try { var t = +localStorage.getItem(KEY); return t && Date.now() - t < DAYS * 864e5; } catch (e) { return false; }
  }
  if (ok()) return;

  var css =
    "html.ag-lock,html.ag-lock body{overflow:hidden!important}" +
    "html.ag-lock body>*:not(#ageGate){visibility:hidden!important}" +
    "#ageGate{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:24px;" +
    "background:radial-gradient(120% 90% at 50% 0%,#3a0705 0%,#171111 60%);color:#FBF6EE;font-family:Inter,system-ui,sans-serif;visibility:visible}" +
    "#ageGate .ag-card{width:min(440px,100%);text-align:center;display:grid;gap:18px;justify-items:center}" +
    "#ageGate img{width:150px;height:auto}" +
    "#ageGate h1{font-family:'Titan One',Anton,Impact,sans-serif;font-weight:400;font-size:clamp(34px,9vw,54px);line-height:1;text-transform:uppercase;margin:6px 0 0}" +
    "#ageGate p{margin:0;font-size:16px;line-height:1.5;color:#e9dccb;max-width:34ch}" +
    "#ageGate .ag-row{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:6px}" +
    "#ageGate button{font:700 16px/1 Inter,system-ui,sans-serif;border:0;border-radius:999px;padding:16px 26px;cursor:pointer;min-width:150px;min-height:48px}" +
    "#ageGate .ag-yes{background:#D4F06A;color:#171111}" +
    "#ageGate .ag-no{background:transparent;color:#FBF6EE;box-shadow:inset 0 0 0 2px rgba(251,246,238,.45)}" +
    "#ageGate button:focus-visible{outline:3px solid #FFB2DF;outline-offset:3px}" +
    "#ageGate .ag-small{font-size:12px;color:#b9a99a}" +
    "#ageGate .ag-stop{font-family:'Titan One',Anton,Impact,sans-serif;font-size:clamp(28px,7vw,42px);line-height:1.05;text-transform:uppercase;color:#FFB2DF}";

  var st = document.createElement("style");
  st.id = "ageGateCss"; st.textContent = css;
  (document.head || html).appendChild(st);
  html.classList.add("ag-lock");

  var blocked = false;
  try { blocked = sessionStorage.getItem(NO) === "1"; } catch (e) {}

  function stopMedia() {
    document.querySelectorAll("video,audio").forEach(function (m) { try { m.pause(); } catch (e) {} });
  }

  function under(gate) {
    try { sessionStorage.setItem(NO, "1"); } catch (e) {}
    stopMedia();
    gate.querySelector(".ag-card").innerHTML =
      '<img src="img/logo-white.png" alt="Rolling Mills">' +
      '<div class="ag-stop" role="alert">Come back when you\'re ' + AGE + '</div>' +
      "<p>You need to be of legal drinking age to visit the Rolling Mills website.</p>";
  }

  function build() {
    if (document.getElementById("ageGate")) return;
    var gate = document.createElement("div");
    gate.id = "ageGate";
    gate.setAttribute("role", "dialog");
    gate.setAttribute("aria-modal", "true");
    gate.setAttribute("aria-labelledby", "agTitle");
    gate.innerHTML =
      '<div class="ag-card">' +
      '<img src="img/logo-white.png" alt="Rolling Mills">' +
      '<h1 id="agTitle">Are you ' + AGE + ' or over?</h1>' +
      "<p>Rolling Mills is a craft brewery and taphouse. You need to be of legal drinking age (" + AGE + "+) to enter.</p>" +
      '<div class="ag-row"><button type="button" class="ag-yes">Yes, I\'m ' + AGE + '+</button>' +
      '<button type="button" class="ag-no">No</button></div>' +
      '<p class="ag-small">Please drink responsibly.</p>' +
      "</div>";
    document.body.appendChild(gate);

    if (blocked) { under(gate); return; }

    var yes = gate.querySelector(".ag-yes"), no = gate.querySelector(".ag-no");
    yes.addEventListener("click", function () {
      try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
      html.classList.remove("ag-lock");
      gate.remove(); st.remove();
    });
    no.addEventListener("click", function () { under(gate); });
    gate.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || !yes.isConnected) return;
      e.preventDefault();
      (document.activeElement === yes ? no : yes).focus();
    });
    yes.focus();
  }

  if (document.body) build();
  else document.addEventListener("DOMContentLoaded", build);
})();
