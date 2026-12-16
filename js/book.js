/* Book a table: who's coming -> calendar + time slots -> make it yours -> tear-off ticket.
   RISTA_ON false: tearing the stub opens WhatsApp with the request filled in; the guest presses send.
   RISTA_ON true:  the request goes to Rista through netlify/functions/book-table.js, and WhatsApp is the backup if that fails.
   Switch it on only after RISTA_API_KEY, RISTA_SECRET and RISTA_BRANCH_CODE are set in Netlify. */
(() => {
  "use strict";
  const RISTA_ON = false, BOOK_URL = "/.netlify/functions/book-table", WHATSAPP = "917400488576";
  const $ = id => document.getElementById(id);
  const f = $("bkForm");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const pad = n => String(n).padStart(2, "0");
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  // India time, whatever the phone is set to
  const istNow = () => { const d = new Date(); return new Date(d.getTime() + (d.getTimezoneOffset() + 330) * 60000); };
  const today = istNow(); today.setHours(0, 0, 0, 0);
  const last = new Date(today); last.setDate(last.getDate() + 60);
  const fmtTime = m => { m %= 1440; const h = Math.floor(m / 60), mm = m % 60; return `${(h % 12) || 12}:${pad(mm)} ${h < 12 ? "AM" : "PM"}`; };
  // Open daily 12 PM - 1:30 AM; last booking an hour before close
  const OPEN = 12 * 60, LAST = 24 * 60 + 30;

  /* ---------- guests ---------- */
  const g = f.guests, pints = $("pints"), big = $("bigGroup");
  const setG = n => { n = Math.max(1, Math.min(30, n || 1)); g.value = n; pints.textContent = "🍺".repeat(Math.min(n, 10)) + (n > 10 ? " +" + (n - 10) : ""); big.hidden = n < 10; };
  f.querySelectorAll("[data-g]").forEach(b => b.addEventListener("click", () => setG(+g.value + +b.dataset.g)));
  g.addEventListener("input", () => setG(+g.value)); setG(2);

  /* ---------- calendar + slots ---------- */
  let view = new Date(today.getFullYear(), today.getMonth(), 1), pickedDay = null, pickedTime = null;
  const grid = $("calGrid"), slots = $("slots");
  function drawCal() {
    $("calMonth").textContent = `${LONG[view.getMonth()]} ${view.getFullYear()}`;
    const first = (view.getDay() + 6) % 7, days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    let h = "";
    for (let i = 0; i < first; i++) h += "<span></span>";
    for (let d = 1; d <= days; d++) {
      const dt = new Date(view.getFullYear(), view.getMonth(), d), k = iso(dt);
      const off = dt < today || dt > last;
      h += `<button type="button" class="cal-day${k === pickedDay ? " sel" : ""}${k === iso(today) ? " today" : ""}" data-d="${k}" ${off ? "disabled" : ""} aria-pressed="${k === pickedDay}" aria-label="${dt.toDateString()}">${d}</button>`;
    }
    grid.innerHTML = h;
    document.querySelector('[data-m="-1"]').disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1);
    document.querySelector('[data-m="1"]').disabled = new Date(view.getFullYear(), view.getMonth() + 1, 1) > last;
  }
  function drawSlots() {
    if (!pickedDay) { $("slotsDay").textContent = "Pick a day"; slots.innerHTML = ""; return; }
    const [y, m, d] = pickedDay.split("-").map(Number), dt = new Date(y, m - 1, d);
    $("slotsDay").textContent = `${DOW[dt.getDay()]} ${d} ${MON[m - 1].toUpperCase()}`;
    const n = istNow(), nowMin = pickedDay === iso(today) ? n.getHours() * 60 + n.getMinutes() + 30 : -1;
    let h = "";
    for (let t = OPEN; t <= LAST; t += 30) if (t > nowMin) h += `<button type="button" class="slot${fmtTime(t) === pickedTime ? " sel" : ""}" data-t="${fmtTime(t)}" aria-pressed="${fmtTime(t) === pickedTime}">${fmtTime(t)}</button>`;
    slots.innerHTML = h || '<p class="slots-none">No more tables to book today. Try tomorrow.</p>';
  }
  document.querySelectorAll(".cal-nav").forEach(b => b.addEventListener("click", () => { view = new Date(view.getFullYear(), view.getMonth() + +b.dataset.m, 1); drawCal(); }));
  grid.addEventListener("click", e => { const b = e.target.closest(".cal-day"); if (!b || b.disabled) return; pickedDay = b.dataset.d; pickedTime = null; drawCal(); drawSlots(); });
  slots.addEventListener("click", e => { const b = e.target.closest(".slot"); if (!b) return; pickedTime = b.dataset.t; drawSlots(); });
  // arriving from the quick-book bar: guests, day and time come in the address
  const q = new URLSearchParams(location.search);
  if (q.get("guests")) setG(+q.get("guests"));
  if (q.get("date") && /^\d{4}-\d{2}-\d{2}$/.test(q.get("date"))) {
    const [qy, qm, qd] = q.get("date").split("-").map(Number), qdt = new Date(qy, qm - 1, qd);
    if (qdt >= today && qdt <= last) { pickedDay = q.get("date"); view = new Date(qy, qm - 1, 1); if (q.get("time")) pickedTime = q.get("time"); }
  }
  drawCal(); drawSlots();

  /* ---------- submit ---------- */
  const err = $("bkErr");
  let ticketNo = "";
  f.addEventListener("submit", e => {
    e.preventDefault();
    const errs = [], name = f.name.value.trim(), age = +f.age.value, phone = f.phone.value.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    if (!name) errs.push("Add your name.");
    if (!age) errs.push("Add your age."); else if (age < 21) errs.push("The person booking must be 21 or over.");
    if (!/^[6-9]\d{9}$/.test(phone)) errs.push("Add a 10-digit Indian mobile number.");
    if (!pickedDay) errs.push("Pick a day."); else if (!pickedTime) errs.push("Pick a time.");
    if (errs.length) { err.innerHTML = "<b>Almost there:</b><ul>" + errs.map(x => `<li>${x}</li>`).join("") + "</ul>"; err.hidden = false; err.focus(); return; }
    err.hidden = true;
    ticketNo = "RM-" + String(Math.floor(1000 + Math.random() * 9000));
    f.hidden = true; $("done").hidden = false; $("booked").hidden = true; $("preTear").hidden = false;
    $("doneH").textContent = "Almost booked!";
    buildTicket(name, phone);
    $("done").focus({ preventScroll: true });
    $("done").scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  });

  let ticket = null;
  function buildTicket(name, phone) {
    const box = $("ticket"); box.innerHTML = "";
    const narrow = box.clientWidth < 520, guests = g.value;
    const [y, m, d] = pickedDay.split("-").map(Number), dt = new Date(y, m - 1, d);
    const day = `${DOW[dt.getDay()]} ${d} ${MON[m - 1].toUpperCase()}`;
    const body = `<div class="tk-body">
        <p class="tk-kick">Rolling Mills Taphouse</p>
        <p class="tk-title">Almost booked!</p>
        <dl class="tk-rows">
          <div><dt>Name</dt><dd>${esc(name)}</dd></div>
          <div><dt>Table for</dt><dd>${guests}</dd></div>
          <div><dt>Date</dt><dd>${day}</dd></div>
          <div><dt>Time</dt><dd>${pickedTime}</dd></div>
        </dl>
        <p class="tk-small">21+ only, bring ID · Level 3, Fun Republic, Andheri West</p>
      </div>`;
    const stub = `<div class="tk-stub"><p class="tk-admit">Admit</p><p class="tk-n">${guests}</p>
        <p class="tk-when">${day}<br>${pickedTime}</p><p class="tk-no">${ticketNo}</p>
        <p class="tk-pull" aria-hidden="true">${narrow ? "Pull down to tear ↓" : "Pull to tear →"}</p></div>`;
    const done = () => showBooked(name, phone, guests, day);
    ticket = window.TearTicket ? window.TearTicket(box, Object.assign(
      narrow ? { orientation: "vertical", width: 320, height: 560, stubSize: 190, holes: 14 } : { orientation: "horizontal", width: 640, height: 300, stubSize: 190, holes: 14 },
      { radius: 22, holeSize: 7, notch: 4, rotate: -3, tiltMax: 8, parallax: 8, background: "#141010", color: "#f4ece2", stubBackground: "#D4F06A",
        borderColor: "rgba(212,240,106,.45)", image: "img/graffiti-wall.webp", imageAlt: "", scrim: true, imageRadius: 14, body, stub,
        ariaLabel: `Tear off the stub to send request ${ticketNo}`, onTear: done })) : null;
    if (!ticket) { const b = document.createElement("button"); b.className = "ah-go"; b.textContent = "Send request"; b.onclick = done; box.appendChild(b); }
  }
  $("tearBtn").addEventListener("click", () => ticket ? ticket.tear() : null);
  $("editBtn").addEventListener("click", () => { $("done").hidden = true; f.hidden = false; f.name.focus(); });

  if (RISTA_ON) document.querySelectorAll("[data-rista]").forEach(el => { el.textContent = el.dataset.rista; });

  // Times after midnight belong to the night before, so the real calendar date is one day later
  function realStart() {
    const [y, m, d] = pickedDay.split("-").map(Number), mt = pickedTime.match(/(\d+):(\d+) (AM|PM)/);
    const h = +mt[1] % 12 + (mt[3] === "PM" ? 12 : 0), late = h * 60 + +mt[2] < OPEN;
    return { date: new Date(y, m - 1, d + (late ? 1 : 0)), h, min: +mt[2], late };
  }
  const shortDate = d => `${DOW[d.getDay()][0]}${DOW[d.getDay()].slice(1).toLowerCase()} ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
  function waLink() {
    const s = realStart(), notes = f.notes.value.trim(), [y, m, d] = pickedDay.split("-").map(Number);
    const text = ["Hi Rolling Mills! I'd like to book a table.", "",
      `Name: ${booking.name}`, `Mobile: ${booking.phone}`, `Table for: ${booking.guests}`,
      `Date: ${shortDate(new Date(y, m - 1, d))}`,
      `Time: ${pickedTime}${s.late ? ` (after midnight, so ${shortDate(s.date)})` : ""}`,
      `Seating: ${f.seating.value}`, `Occasion: ${f.occasion.value}`, notes ? `Notes: ${notes}` : null,
      "Age: 21 or over", `Request: ${ticketNo}`].filter(x => x !== null).join("\n");
    return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
  }
  const nicePhone = p => p.replace(/(\d{5})(\d{5})/, "$1 $2");
  function askWhatsApp(open) {
    const link = waLink(), w = open ? window.open(link, "_blank") : null;
    if (w) w.opener = null;
    $("waBtn").href = link; $("waBtn").hidden = false;
    $("doneH").textContent = "Now press send!";
    $("doneSub").textContent = `${w ? "Your request is filled in on WhatsApp." : "Tap Open WhatsApp. Your request is already filled in."} Press send there, and we'll confirm your table on ${nicePhone(booking.phone)}.`;
  }
  async function askRista() {
    const s = realStart();
    $("waBtn").hidden = true;
    $("doneH").textContent = "Sending..."; $("doneSub").textContent = "Sending your request to the taphouse.";
    try {
      const r = await fetch(BOOK_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        name: booking.name, phone: booking.phone, guests: +booking.guests, date: iso(s.date), time: `${pad(s.h)}:${pad(s.min)}`,
        notes: [`Seating: ${f.seating.value}`, `Occasion: ${f.occasion.value}`, f.notes.value.trim(), ticketNo].filter(Boolean).join(" | ") }) });
      if (!(await r.json()).ok) throw new Error("not booked");
      $("doneH").textContent = "Request sent!";
      $("doneSub").textContent = `We'll confirm your table on ${nicePhone(booking.phone)}.`;
    } catch { askWhatsApp(false); }
  }

  let booking = null;
  function showBooked(name, phone, guests, day) {
    booking = { name, phone, guests, day };
    if (RISTA_ON) askRista(); else askWhatsApp(true);
    $("preTear").hidden = true; $("booked").hidden = false;
    $("bookedRows").innerHTML = [["Request", ticketNo], ["Name", esc(name)], ["Table for", guests], ["When", `${day} · ${pickedTime}`],
      ["Seating", esc(f.seating.value)], ["Occasion", esc(f.occasion.value)], f.notes.value.trim() ? ["Notes", esc(f.notes.value.trim())] : null]
      .filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  }

  // a calendar file, built in the browser
  $("icsBtn").addEventListener("click", () => {
    if (!booking) return;
    const s = realStart();
    const start = new Date(Date.UTC(s.date.getFullYear(), s.date.getMonth(), s.date.getDate(), s.h, s.min) - 330 * 60000), end = new Date(start.getTime() + 2 * 3600000);
    const z = t => t.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rolling Mills Taphouse//Bookings//EN", "BEGIN:VEVENT", `UID:${ticketNo}@rollingmills.co`, `DTSTAMP:${z(new Date())}`,
      `DTSTART:${z(start)}`, `DTEND:${z(end)}`, `SUMMARY:Table for ${booking.guests} at Rolling Mills Taphouse`,
      "LOCATION:Level 3\\, Fun Republic\\, Off Veera Desai Rd\\, Andheri West\\, Mumbai 400053", "DESCRIPTION:Request " + ticketNo + " (not confirmed yet). 21+ only\\, bring ID.", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "rolling-mills-table.ics"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
})();
