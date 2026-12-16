/**
 * Rolling Mills Taphouse: table booking -> Rista POS
 * =============================================================================
 * Netlify Function (Node 18+). Path once deployed: /.netlify/functions/book-table
 *
 * The browser sends the booking form here. This function:
 *   1. validates the booking again (never trust the browser),
 *   2. builds a JWT signed HS256 with the Rista SECRET (the secret never reaches the browser),
 *   3. calls POST https://api.ristaapps.com/v1/reservation/book
 *
 * Rista API (checked against https://ristaapps.com/api/documentation/swagger.json, Dec 2026):
 *   Headers: x-api-key = API key, x-api-token = JWT (new token for EVERY request)
 *   JWT payload: { iss: <API key>, iat: <unix seconds>, jti: <unique id, required for POST> }
 *   Body (CreateReservationInput):
 *     branchCode (string)  groupSize (number)  startTime ("YYYY-MM-DDTHH:mm", must be a valid slot)
 *     duration (minutes, multiple of the branch's slot interval)  status ("Confirmed" | "Tentative")
 *     customer { name, phoneNumber, email? }  reference?  notes?
 *   Success: 201 with { reservationNumber, ... }
 *
 * ENVIRONMENT VARIABLES (Netlify > Site configuration > Environment variables):
 *   RISTA_API_KEY      required  PLACEHOLDER, from the client's Rista admin (Access menu)
 *   RISTA_SECRET       required  PLACEHOLDER, the matching secret key
 *   RISTA_BRANCH_CODE  required  PLACEHOLDER, the taphouse branch code
 *   RISTA_DURATION     optional  minutes per booking, default 120
 *   RISTA_STATUS       optional  "Tentative" (default, staff confirm) or "Confirmed"
 *   ALLOWED_ORIGIN     optional  e.g. https://rollingmills.co (locks the function to the site)
 *
 * Rista needs an active "Sales Enterprise" + "API" licence on the client's account.
 * No npm packages needed: the JWT is signed with Node's built-in crypto.
 */

const crypto = require("crypto");

const RISTA_URL = "https://api.ristaapps.com/v1/reservation/book";

const b64url = (input) =>
  Buffer.from(input).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

function signJwt(apiKey, secret) {
  const header = { alg: "HS256", typ: "JWT" };
  const iat = Math.floor(Date.now() / 1000);
  const payload = { iss: apiKey, iat, jti: `rm_${iat}_${crypto.randomBytes(6).toString("hex")}` };
  const data = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64")
    .replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `${data}.${sig}`;
}

function json(status, body, origin) {
  return {
    statusCode: status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...(origin ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {}),
    },
    body: JSON.stringify(body),
  };
}

// Today's date in India (the server may run in another time zone)
function todayIST() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function validate(b) {
  const errors = [];
  const name = String(b.name || "").trim();
  if (name.length < 2 || name.length > 60) errors.push("name");

  const digits = String(b.phone || "").replace(/[\s\-()]/g, "");
  const m = digits.match(/^(?:\+?91|0)?([6-9]\d{9})$/);
  if (!m) errors.push("phone");

  const date = String(b.date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayIST()) errors.push("date");

  const time = String(b.time || "");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) errors.push("time");

  const guests = Number(b.guests);
  if (!Number.isInteger(guests) || guests < 1 || guests > 50) errors.push("guests");

  const notes = String(b.notes || "").trim().slice(0, 300);
  return { errors, clean: { name, phone: m && m[1], date, time, guests, notes } };
}

exports.handler = async (event) => {
  const allowed = process.env.ALLOWED_ORIGIN || "";
  const origin = event.headers.origin || "";
  const corsOrigin = allowed && origin === allowed ? allowed : "";

  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: corsOrigin
        ? { "Access-Control-Allow-Origin": corsOrigin, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type" }
        : {},
      body: "",
    };
  }
  if (event.httpMethod !== "POST") return json(405, { ok: false, error: "method-not-allowed" }, corsOrigin);
  if (allowed && origin && origin !== allowed) return json(403, { ok: false, error: "origin-not-allowed" });

  const { RISTA_API_KEY, RISTA_SECRET, RISTA_BRANCH_CODE } = process.env;
  if (!RISTA_API_KEY || !RISTA_SECRET || !RISTA_BRANCH_CODE) {
    // The site falls back to WhatsApp when it gets this
    return json(503, { ok: false, error: "rista-not-configured" }, corsOrigin);
  }

  let body;
  try { body = JSON.parse(event.body || "{}"); } catch { return json(400, { ok: false, error: "bad-json" }, corsOrigin); }

  const { errors, clean } = validate(body);
  if (errors.length) return json(400, { ok: false, error: "invalid", fields: errors }, corsOrigin);

  const reservation = {
    branchCode: RISTA_BRANCH_CODE,
    groupSize: clean.guests,
    startTime: `${clean.date}T${clean.time}`,
    duration: Number(process.env.RISTA_DURATION || 120),
    status: process.env.RISTA_STATUS === "Confirmed" ? "Confirmed" : "Tentative",
    customer: { name: clean.name, phoneNumber: `+91${clean.phone}` },
    reference: "Website booking",
    notes: clean.notes || undefined,
  };

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    const res = await fetch(RISTA_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": RISTA_API_KEY,
        "x-api-token": signJwt(RISTA_API_KEY, RISTA_SECRET),
      },
      body: JSON.stringify(reservation),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    const data = await res.json().catch(() => ({}));

    if (res.status === 201 || res.ok) {
      return json(200, { ok: true, reservationNumber: data.reservationNumber || "" }, corsOrigin);
    }
    // 400 = invalid (often: time isn't a valid Rista slot), 401 = bad key/token, 403 = licence, 409 = duplicate
    console.error("Rista error", res.status, JSON.stringify(data).slice(0, 500));
    return json(502, { ok: false, error: `rista-${res.status}` }, corsOrigin);
  } catch (err) {
    console.error("Rista request failed", err && err.message);
    return json(504, { ok: false, error: "rista-unreachable" }, corsOrigin);
  }
};
