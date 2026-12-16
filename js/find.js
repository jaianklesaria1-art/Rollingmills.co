/* "Come find us" (map card): the quick-book bar.
   The bar sends guests, day and time to book.html, which opens with them already filled in. */
(() => {
  "use strict";
  const sec = document.getElementById("find"); if (!sec) return;
  const pad = n => String(n).padStart(2, "0");
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const ist = () => { const d = new Date(); return new Date(d.getTime() + (d.getTimezoneOffset() + 330) * 60000); };
  const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const fmt = m => { m %= 1440; const h = Math.floor(m / 60); return `${(h % 12) || 12}:${pad(m % 60)} ${h < 12 ? "AM" : "PM"}`; };

  sec.querySelectorAll(".qb").forEach(f => {
    const g = f.guests, d = f.date, t = f.time;
    f.querySelectorAll("[data-q]").forEach(b => b.addEventListener("click", () => { g.value = Math.max(1, Math.min(30, (+g.value || 1) + +b.dataset.q)); }));
    const now = ist(), today = new Date(now); today.setHours(0, 0, 0, 0);
    let opts = "";
    for (let i = 0; i < 14; i++) { const x = new Date(today); x.setDate(x.getDate() + i);
      opts += `<option value="${iso(x)}">${i === 0 ? "Today" : i === 1 ? "Tomorrow" : `${DOW[x.getDay()]} ${x.getDate()} ${MON[x.getMonth()]}`}</option>`; }
    d.innerHTML = opts;
    const fillTimes = () => {
      const nowMin = d.value === iso(today) ? now.getHours() * 60 + now.getMinutes() + 30 : -1, keep = t.value;
      let h = ""; for (let m = 720; m <= 1470; m += 30) if (m > nowMin) h += `<option${fmt(m) === keep ? " selected" : ""}>${fmt(m)}</option>`;
      t.innerHTML = h || "<option value=''>Fully past today</option>";
      if (!keep && [...t.options].some(o => o.value === "8:00 PM")) t.value = "8:00 PM";
    };
    d.addEventListener("change", fillTimes); fillTimes();
    if (!t.value) { d.selectedIndex = 1; fillTimes(); }
  });
})();
