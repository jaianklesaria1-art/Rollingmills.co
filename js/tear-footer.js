/* Pushpin tear footer: plain-JS port of the "Pushpin Tear Footer" React component, filled with Rolling Mills content.
   A red sheet carries the footer chrome; its bottom is ripped away from a pushpin and the name is printed on the
   cream paper underneath. Scroll in: chrome assembles, pin drops, the sheet rips outwards. Click the pin: a new rip.
   Mount: <footer class="tpf" data-tpf></footer> + css/tear-footer.css. No dependencies. */
(function () {
  const root = document.querySelector("[data-tpf]");
  if (!root) return;

  const C = {
    sheet: "#e30027", paper: "#f1e8d8", onSheet: "#ffffff", onPaper: "#e30027", pin: "#d4f06a",
    phone: "074004 88576", tel: "+917400488576",
    ig: "https://www.instagram.com/rollingmillsbrewery/", wa: "https://wa.me/917400488576",
    maps: "https://maps.app.goo.gl/XCfV71GqauUDd4uT6", order: "https://rollingmills.dotpe.in",
  };

  // ---------- tear math (same numbers as the original) ----------
  const RIDGE_N = 84, START = 1.06, FLAPS = 6;
  const clamp01 = v => (Number.isFinite(v) ? (v < 0 ? 0 : v > 1 ? 1 : v) : 0);
  function rng(seed) {
    let a = (Math.floor(seed) || 0) >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const XS = (() => { const r = rng(911), o = []; for (let i = 0; i < RIDGE_N; i++) { const u = i / (RIDGE_N - 1), j = i > 0 && i < RIDGE_N - 1 ? (r() - .5) * (.8 / RIDGE_N) : 0; o.push(-.02 + u * 1.04 + j); } return o; })();
  const ridgeFloor = x => { const d = Math.abs(x - .5); return d < .13 ? .39 : d < .25 ? .43 : .5; };
  function makeTear(seed) {
    const r = rng(seed), ph = [r() * 6.283, r() * 6.283, r() * 6.283], ys = [], rim = [], lag = [];
    for (let i = 0; i < RIDGE_N; i++) {
      const x = XS[i], d = Math.min(1, Math.abs(x - .5) * 2);
      const base = root.clientWidth < 900 ? .545 + .085 * Math.pow(d, 1.35) : .43 + .3 * Math.pow(d, 1.35); // phones: flatter rip, so the name fits on the paper
      const wander = (.022 * Math.sin(x * 7 + ph[0]) + .016 * Math.sin(x * 13 + ph[1]) + .01 * Math.sin(x * 29 + ph[2])) * (.45 + .55 * d);
      const spike = r() < .16 ? 2.3 : 1, jag = (r() - .5) * .022 * spike;
      ys.push(Math.min(.8, Math.max(ridgeFloor(x), base + wander + jag)));
      rim.push(1.2 + r() * 3.6);
      lag.push(Math.min(.48, d * .4 + .04 + .03 * Math.sin(x * 23 + ph[1]) + r() * .012));
    }
    const slots = [.05, .19, .33, .67, .81, .95], up = r() < .5 ? [2, 4] : [1, 3];
    const flaps = slots.map((slot, k) => {
      const x = slot + (r() - .5) * .05, span = 3 + Math.floor(r() * 5);
      const at = Math.max(0, Math.min(RIDGE_N - 1 - span, Math.round(x * (RIDGE_N - 1))));
      const dir = up.includes(k) ? -1 : 1, outer = k === 0 || k === slots.length - 1;
      const len = dir < 0 ? .022 + r() * .022 : outer ? .085 + r() * .04 : .045 + r() * .05;
      return { at, span, len, skew: (r() - .5) * 1.1, dir, jag: [r() - .5, r() - .5, r() - .5, r() - .5] };
    });
    return { ys, rim, lag, flaps };
  }
  function easeTear(t) { const x = clamp01(t); if (x === 0 || x === 1) return x; const c = .9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
  const easeInOut = t => { const x = clamp01(t); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const introYs = (T, t) => T.ys.map((y, i) => START + (y - START) * easeTear((t - T.lag[i]) / .5));
  const morphYs = (from, T, t) => T.ys.map((y, i) => { const a = from[i] ?? y; return a + (y - a) * easeInOut((t - T.lag[i] * .6) / .6); });
  const flapOpen = (T, f, t) => easeTear((t - T.lag[f.at] - .18) / .32);
  function flapPoly(ys, f, W, H, open) {
    const b = Math.min(ys.length - 1, f.at + f.span), top = [];
    for (let k = f.at; k <= b; k++) top.push([XS[k] * W, ys[k] * H]);
    const A = top[0], B = top[top.length - 1], mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
    const L = f.len * H * Math.max(0, open), tip = [mx + f.skew * L, my + f.dir * L];
    const side = (P, Q, j0, j1) => { const dx = Q[0] - P[0], dy = Q[1] - P[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      return [[P[0] + dx / 3 + nx * j0 * .22 * L, P[1] + dy / 3 + ny * j0 * .22 * L], [P[0] + dx * 2 / 3 + nx * j1 * .22 * L, P[1] + dy * 2 / 3 + ny * j1 * .22 * L]]; };
    return [...top, ...side(B, tip, f.jag[0], f.jag[1]), tip, ...side(tip, A, f.jag[2], f.jag[3])];
  }
  const n1 = v => Math.round(v * 10) / 10;
  const polyD = p => p.length ? "M" + p.map(q => n1(q[0]) + " " + n1(q[1])).join("L") + "Z" : "";
  function sheetD(ys, W, H, off) { let d = "M-20 -20L" + (W + 20) + " -20"; for (let i = ys.length - 1; i >= 0; i--) d += "L" + n1(XS[i] * W) + " " + n1(ys[i] * H - (off ? off[i] : 0)); return d + "Z"; }
  function mixHex(a, b, t) {
    const p = h => { const s = h.replace("#", ""); const f = s.length === 3 ? s.split("").map(c => c + c).join("") : s; return [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16) || 0); };
    const x = p(a), y = p(b), k = clamp01(t);
    return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join("");
  }

  // ---------- icons ----------
  const S = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  const ico = (body, filled) => `<svg viewBox="0 0 24 24" class="tpf-ico" aria-hidden="true" ${filled ? 'fill="currentColor"' : S}>${body}</svg>`;
  const I = {
    chevL: ico('<path d="M14.5 5.5 8 12l6.5 6.5"/>'),
    arrow: ico('<path d="M5 12h13M13 6.5 18.5 12 13 17.5"/>'),
    check: ico('<path d="m5.5 12.5 4 4 9-9.5"/>'),
    copy: ico('<path d="M13.5 4.5H7A2.5 2.5 0 0 0 4.5 7v10A2.5 2.5 0 0 0 7 19.5h10a2.5 2.5 0 0 0 2.5-2.5v-6.5"/><circle cx="18.5" cy="5.5" r="2.3"/>'),
    squiggle: ico('<path d="M3.5 15c1.8-3.2 3.6-3.2 5.4 0s3.6 3.2 5.4 0 3.6-3.2 5.4 0"/>'),
    ig: ico('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="3.8"/><circle cx="17.1" cy="6.9" r=".6" fill="currentColor"/>'),
    chat: ico('<path fill-rule="evenodd" d="M12 3C7 3 3.2 6.6 3.2 11.2c0 2.5 1.1 4.6 2.9 6.1v3.4l3.2-1.8c.8.2 1.8.4 2.7.4 5 0 8.8-3.6 8.8-8.1S17 3 12 3zm-4 9.4a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm4 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm4 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6z"/>', true),
    pinDrop: ico('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'),
    bag: ico('<path d="M5.5 8.5h13l-1 11h-11z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>'),
  };
  function seal() {
    let d = "";
    for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 8.6 : 10; d += (i ? "L" : "M") + (12 + Math.cos(a) * r).toFixed(2) + " " + (12 + Math.sin(a) * r).toFixed(2); }
    return `<svg viewBox="0 0 24 24" class="tpf-seal" aria-hidden="true"><path d="${d}Z" fill="currentColor" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="m8.3 12.2 2.5 2.5 5-5.2" fill="none" stroke="var(--tpf-sheet)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  function pinSvg(base, id) {
    const hi = mixHex(base, "#ffffff", .62), lo = mixHex(base, "#000000", .42), deep = mixHex(base, "#000000", .66);
    return `<svg viewBox="0 0 100 200" class="tpf-pin-svg" aria-hidden="true"><defs>
      <linearGradient id="${id}s" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${lo}"/><stop offset=".24" stop-color="${base}"/><stop offset=".4" stop-color="${hi}"/><stop offset=".58" stop-color="${base}"/><stop offset="1" stop-color="${deep}"/></linearGradient>
      <radialGradient id="${id}t" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="${hi}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${lo}"/></radialGradient>
      <linearGradient id="${id}n" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#5b616b"/><stop offset=".4" stop-color="#f4f5f7"/><stop offset=".7" stop-color="#a3a9b2"/><stop offset="1" stop-color="#4a4f57"/></linearGradient>
      <filter id="${id}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.4"/></filter></defs>
      <path d="M48.3 112h3.4l-.7 76-1 4-1-4z" fill="url(#${id}n)"/>
      <ellipse cx="50" cy="191.5" rx="3.2" ry="1.1" fill="#330b0b" opacity=".35"/>
      <path d="M28 103v6.5a22 7 0 0 0 44 0V103z" fill="url(#${id}s)"/>
      <ellipse cx="50" cy="103" rx="22" ry="7" fill="url(#${id}t)"/>
      <path d="M41.5 38c1.6 16 4.6 26 3 36-1.8 10-13 19-14.6 29h40.2c-1.6-10-12.8-19-14.6-29-1.6-10 1.4-20 3-36z" fill="url(#${id}s)"/>
      <path d="M16 22v14a34 13 0 0 0 68 0V22z" fill="url(#${id}s)"/>
      <ellipse cx="50" cy="22" rx="34" ry="13" fill="url(#${id}t)"/>
      <ellipse cx="50" cy="22" rx="33" ry="12.3" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".8"/>
      <ellipse cx="37" cy="17.5" rx="12" ry="4" fill="#fff" opacity=".7" filter="url(#${id}b)"/>
      <path d="M22 38c4 4.5 9.5 6.4 15 7" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none" stroke-linecap="round" filter="url(#${id}b)"/>
      <path d="M45 50c.8 8 1.6 14 .8 22" stroke="#fff" stroke-opacity=".45" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
  }

  // ---------- open now? (12 PM to 1:30 AM, IST) ----------
  function openNow() {
    const p = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(new Date()).split(":");
    const m = +p[0] * 60 + +p[1];
    return m >= 720 || m < 90;
  }

  // ---------- markup ----------
  const u = "tpf" + Math.random().toString(36).slice(2, 7);
  const flapBase = mixHex(C.paper, "#ffffff", .35);
  root.style.setProperty("--tpf-sheet", C.sheet);
  root.style.setProperty("--tpf-paper", C.paper);
  root.style.setProperty("--tpf-on-sheet", C.onSheet);
  root.style.setProperty("--tpf-on-paper", C.onPaper);
  root.style.setProperty("--tpf-rim", mixHex(flapBase, "#ffffff", .6));
  const ext = 'target="_blank" rel="noopener"';
  const flapGrads = Array.from({ length: FLAPS * 2 }, (_, k) => `<linearGradient id="${u}fg${k}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${mixHex(flapBase, "#3a1c1c", .34)}"/><stop offset=".5" stop-color="${mixHex(flapBase, "#3a1c1c", .08)}"/><stop offset="1" stop-color="#ffffff"/></linearGradient>`).join("");
  const flapPaths = Array.from({ length: FLAPS * 2 }, (_, k) => `<path data-flap="${k}" fill="url(#${u}fg${k})"/>`).join("");
  const isOpen = openNow();

  root.innerHTML = `
  <svg class="tpf-stage" aria-hidden="true"><defs>
    <radialGradient id="${u}v" cx=".5" cy=".78" r=".75"><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#38160f" stop-opacity=".08"/></radialGradient>
    <linearGradient id="${u}l" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".13"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#330008" stop-opacity=".14"/></linearGradient>
    <pattern id="${u}g" width="160" height="160" patternUnits="userSpaceOnUse"><image class="tpf-grain" width="160" height="160"/></pattern>
    <filter id="${u}d" x="-5%" y="-5%" width="110%" height="120%"><feDropShadow dx="0" dy="3" stdDeviation="3.5" flood-color="#3a0a0a" flood-opacity=".32"/></filter>
    <filter id="${u}f" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="-2" dy="4" stdDeviation="4" flood-color="#3a0a0a" flood-opacity=".26"/></filter>
    ${flapGrads}<path id="${u}s" class="tpf-sheetpath"/></defs>
    <rect class="tpf-paper" width="100%" height="100%"/>
    <rect width="100%" height="100%" fill="url(#${u}v)" style="mix-blend-mode:multiply"/>
    <rect width="100%" height="100%" fill="url(#${u}g)" opacity=".32"/>
    <g class="tpf-sheet-g" filter="url(#${u}d)"><path class="tpf-rim tpf-rimpath"/><use href="#${u}s" class="tpf-sheet"/></g>
    <use href="#${u}s" fill="url(#${u}l)"/><use href="#${u}s" fill="url(#${u}g)" opacity=".5"/>
    <g filter="url(#${u}f)">${flapPaths}</g>
  </svg>

  <div class="tpf-z tpf-top">
    <div class="tpf-row tpf-h" style="--i:0">
      <button type="button" class="tpf-ib tpf-up" aria-label="Back to top" title="Back to top">${I.chevL}</button>
      <span style="width:.6em"></span>
      <a class="tpf-ib" href="${C.ig}" ${ext} aria-label="Instagram" title="Instagram">${I.ig}</a>
      <a class="tpf-ib" href="${C.wa}" ${ext} aria-label="WhatsApp" title="WhatsApp">${I.chat}</a>
    </div>
    <a class="tpf-logo tpf-h" href="index.html" aria-label="Rolling Mills, home" style="--i:1"><img src="img/logo-white.png" alt=""></a>
    <div class="tpf-h" style="--i:2;position:relative">
      <button type="button" class="tpf-mail" aria-label="Copy phone number ${C.phone}" title="Copy number"><span>${C.phone}</span>${I.copy}</button>
      <span class="tpf-toast" role="status" aria-live="polite"></span>
    </div>
  </div>

  <form class="tpf-z tpf-news tpf-h" style="--i:3" novalidate>
    <label for="${u}e">Gig nights and new beers, once a month</label>
    <div class="tpf-pill" data-sent="false">
      <input id="${u}e" type="email" placeholder="your@email" autocomplete="email">
      <span class="tpf-sent" aria-live="polite"></span>
      <button type="submit" class="tpf-knob" aria-label="Subscribe">${I.arrow}</button>
    </div>
  </form>

  <span class="tpf-z tpf-flank tpf-h" style="--i:4;left:24%">Level 3 · Fun Republic</span>
  <span class="tpf-z tpf-flank tpf-h" style="--i:4;left:76%" title="Local time, Mumbai"><span class="tpf-clock">IST --<i aria-hidden="true">:</i>--</span></span>

  <a class="tpf-z tpf-status tpf-h" style="--i:5" href="https://www.district.in/dining/mumbai/rolling-mills-taphouse-veera-desai-area" target="_blank" rel="noopener"><i class="tpf-live${isOpen ? "" : " off"}" aria-hidden="true"></i><span>${isOpen ? "Open now · till 1:30 AM" : "Opens at 12 PM · book ahead"}</span></a>
  <span class="tpf-z tpf-badge" aria-hidden="true"><span class="tpf-h" style="--i:6;display:block;width:100%;height:100%">${seal()}</span></span>

  <nav class="tpf-z tpf-col tpf-h l" style="--i:6" aria-label="Visit">
    <h3>visit ${I.squiggle}</h3>
    <ul><li><a href="menu.html">Menu</a></li><li><a href="index.html#loud">What's on</a></li><li><a href="index.html#about">About us</a></li><li><a href="journal.html">Journal</a></li></ul>
    <a class="tpf-big" href="https://www.district.in/dining/mumbai/rolling-mills-taphouse-veera-desai-area" target="_blank" rel="noopener">book.</a>
  </nav>
  <nav class="tpf-z tpf-col tpf-h r" style="--i:7" aria-label="Talk to us">
    <h3>talk to us ${I.squiggle}</h3>
    <ul><li><a href="${C.wa}" ${ext}>WhatsApp</a></li><li><a href="${C.ig}" ${ext}>Instagram</a></li><li><a href="${C.order}" ${ext}>Order in</a></li></ul>
    <a class="tpf-big" href="tel:${C.tel}">call.</a>
  </nav>

  <button type="button" class="tpf-pin" data-pin="idle" aria-label="Re-pin: tear a new edge" title="Pull the pin">
    <span class="tpf-shadow" aria-hidden="true"></span>
    <span class="tpf-tilt"><span class="tpf-drop"><span class="tpf-body">${pinSvg(C.pin, u + "p")}</span></span></span>
  </button>

  <div class="tpf-z tpf-brand tpf-ink">
    <div class="tpf-brand-top tpf-p" style="--i:0">
      <span class="tpf-eye">Beer &amp; bass taphouse</span>
      <a class="tpf-bub" href="${C.wa}" ${ext} aria-label="Say hi on WhatsApp"><span class="tpf-dots" aria-hidden="true"><i></i><i></i><i></i></span><b>say hi</b></a>
    </div>
    <a class="tpf-word" href="index.html" aria-label="Rolling Mills"><span>rolling mills.</span></a>
  </div>

  <a class="tpf-z tpf-side tpf-ink tpf-p l" style="--i:1;left:29.5%" href="${C.maps}" ${ext}><span>directions</span>${I.pinDrop}</a>
  <a class="tpf-z tpf-side tpf-ink tpf-p r" style="--i:2;left:71.5%" href="${C.order}" ${ext}><span>order in</span>${I.bag}</a>

  <div class="tpf-z tpf-foot tpf-ink">
    <span class="tpf-p" style="--i:3">© 2026 Rolling Mills Brewery LLP</span>
    <span class="tpf-credit tpf-p" style="--i:4">Drink responsibly</span>
    <a class="tpf-handle tpf-p" style="--i:5" href="${C.ig}" ${ext}>@rollingmillsbrewery</a>
  </div>`;

  // ---------- state + drawing ----------
  const $ = s => root.querySelector(s);
  const svg = $(".tpf-stage"), sheetP = $(".tpf-sheetpath"), rimP = $(".tpf-rimpath"), pin = $(".tpf-pin");
  const flapEls = [...root.querySelectorAll("[data-flap]")];
  const gradEls = Array.from({ length: FLAPS * 2 }, (_, k) => root.querySelector("#" + u + "fg" + k));
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const s = { W: 0, H: 0, seed: 7, tear: makeTear(7), prev: null, from: [], ys: [], mode: "wait", t0: 0, dur: 1, raf: 0, px: -1e4, py: -1e4, lift: new Array(FLAPS).fill(0), busy: false, stage: 0 };
  const later = (fn, ms) => setTimeout(fn, ms);

  function frame(now) {
    s.raf = 0;
    const { W, H, tear } = s;
    if (!W || !H) return;
    let busy = false, ys;
    const open = new Array(FLAPS).fill(1), openOld = new Array(FLAPS).fill(0);
    if (s.mode === "wait") { ys = tear.ys.map(() => START); open.fill(0); }
    else if (s.mode === "intro") { const p = (now - s.t0) / s.dur; ys = introYs(tear, Math.min(1, p)); tear.flaps.forEach((f, k) => open[k] = flapOpen(tear, f, Math.min(1, p))); if (p >= 1) s.mode = "rest"; else busy = true; }
    else if (s.mode === "morph") { const p = (now - s.t0) / s.dur; ys = morphYs(s.from, tear, Math.min(1, p)); open.fill(easeTear((p - .5) / .5)); openOld.fill(1 - easeInOut(p / .35)); if (p >= 1) s.mode = "rest"; else busy = true; }
    else ys = tear.ys;
    s.ys = ys;
    tear.flaps.forEach((f, k) => {
      const b = Math.min(ys.length - 1, f.at + f.span), mx = (XS[f.at] + XS[b]) / 2 * W, my = (ys[f.at] + ys[b]) / 2 * H;
      const target = still ? 0 : clamp01(1 - Math.hypot(s.px - mx, s.py - my) / (.2 * Math.max(W, 520)));
      s.lift[k] += (target - s.lift[k]) * .14;
      if (Math.abs(target - s.lift[k]) > .003) busy = true;
      open[k] *= 1 + .32 * s.lift[k];
    });
    sheetP.setAttribute("d", sheetD(ys, W, H, tear.rim));
    rimP.setAttribute("d", sheetD(ys, W, H));
    const draw = (k, f, o) => {
      const el = flapEls[k], g = gradEls[k];
      if (!f || o < .01) return el.setAttribute("d", "");
      const pts = flapPoly(ys, f, W, H, o), b = Math.min(ys.length - 1, f.at + f.span), tip = pts[f.span + 3];
      el.setAttribute("d", polyD(pts));
      g.setAttribute("x1", (XS[f.at] + XS[b]) / 2 * W); g.setAttribute("y1", (ys[f.at] + ys[b]) / 2 * H);
      g.setAttribute("x2", tip[0]); g.setAttribute("y2", tip[1]);
    };
    for (let k = 0; k < FLAPS; k++) { draw(k, tear.flaps[k], open[k]); draw(FLAPS + k, s.prev && s.prev.flaps[k], openOld[k]); }
    if (busy) s.raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!s.raf) s.raf = requestAnimationFrame(frame); };

  new ResizeObserver(() => {
    s.W = root.clientWidth; s.H = root.clientHeight;
    svg.setAttribute("width", s.W); svg.setAttribute("height", s.H); svg.setAttribute("viewBox", `0 0 ${s.W} ${s.H}`);
    kick();
  }).observe(root);

  // grain tile
  (() => {
    const c = document.createElement("canvas"); c.width = c.height = 160;
    const g = c.getContext("2d"); if (!g) return;
    const img = g.createImageData(160, 160), r = rng(42);
    for (let i = 0; i < img.data.length; i += 4) { const v = r() < .5 ? 0 : 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = Math.floor(r() * 46); }
    g.putImageData(img, 0, 0);
    $(".tpf-grain").setAttribute("href", c.toDataURL());
  })();

  const setStage = n => { s.stage = n; root.classList.toggle("s1", n >= 1); root.classList.toggle("s2", n >= 2); root.classList.toggle("s3", n >= 3); };
  function start() {
    if (s.stage) return;
    if (still) { setStage(3); s.mode = "rest"; kick(); return; }
    setStage(1);
    later(() => setStage(2), 640);
    later(() => { root.classList.add("is-hit"); setStage(3); s.mode = "intro"; s.t0 = performance.now(); s.dur = 1550; kick(); }, 1140);
    later(() => root.classList.remove("is-hit"), 1480);
  }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { start(); io.disconnect(); } }, { threshold: .22 });
    io.observe(root);
  } else start();

  // pointer: flaps lift, pin tilts
  root.addEventListener("pointermove", e => {
    if (still) return;
    const r = root.getBoundingClientRect();
    s.px = e.clientX - r.left; s.py = e.clientY - r.top;
    pin.style.setProperty("--tilt", Math.max(-9, Math.min(9, (s.px / r.width - .5) * 18)).toFixed(2) + "deg");
    kick();
  });
  root.addEventListener("pointerleave", () => { s.px = s.py = -1e4; pin.style.setProperty("--tilt", "0deg"); kick(); });

  // re-pin
  pin.addEventListener("click", () => {
    if (s.busy || s.stage < 3) return;
    const next = s.seed + 1;
    const swap = () => { s.seed = next; s.prev = s.tear; s.from = s.ys.length ? s.ys : s.tear.ys; s.tear = makeTear(next); };
    if (still) { swap(); s.prev = null; s.mode = "rest"; kick(); return; }
    s.busy = true; pin.dataset.pin = "lift";
    later(() => { swap(); s.mode = "morph"; s.t0 = performance.now(); s.dur = 1150; kick(); }, 300);
    later(() => pin.dataset.pin = "stab", 1280);
    later(() => { pin.dataset.pin = "idle"; s.busy = false; }, 1720);
  });

  // chrome actions
  const toast = $(".tpf-toast");
  const flash = msg => { toast.textContent = msg; toast.classList.add("on"); clearTimeout(flash.t); flash.t = later(() => toast.classList.remove("on"), 1600); };
  $(".tpf-up").addEventListener("click", () => window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" }));
  $(".tpf-mail").addEventListener("click", () => {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(C.phone).then(() => flash("number copied"), () => flash(C.phone));
    else flash(C.phone);
  });
  $(".tpf-news").addEventListener("submit", e => {
    e.preventDefault();
    const inp = $(".tpf-pill input"), v = inp.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return flash("check that email");
    // demo only: nothing is sent anywhere yet
    $(".tpf-pill").dataset.sent = "true"; inp.disabled = true; $(".tpf-knob").disabled = true;
    $(".tpf-knob").innerHTML = I.check; $(".tpf-sent").innerHTML = I.check + " you're on the list (demo)";
  });

  // live clock
  const clk = $(".tpf-clock");
  const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Kolkata" });
  const tick = () => { const t = fmt.format(new Date()).split(":"); clk.innerHTML = `IST ${t[0]}<i aria-hidden="true">:</i>${t[1]}`; };
  tick(); setInterval(tick, 10000);
})();
