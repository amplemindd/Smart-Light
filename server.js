const http = require("http");
const fs = require("fs");
const path = require("path");
const config = require("./config");

const DATA = path.join(__dirname, "data.json");
const DIST = path.join(__dirname, "client", "dist");

let db = { on: false, schedules: [], timer: null, history: [] };
try { db = { ...db, ...JSON.parse(fs.readFileSync(DATA, "utf8")) }; } catch {}
let waiters = [];
function reply(res) {
  lastSeen = Date.now();
  res.writeHead(200, { "Content-Type": "text/plain", "Cache-Control": "no-store" });
  res.end(db.on ? "1" : "0");
}
function save() {
  fs.writeFileSync(DATA, JSON.stringify(db, null, 2));
  waiters.splice(0).forEach((w) => { clearTimeout(w.timeout); reply(w.res); });
}
let lastSeen = 0;
let applied = null;  // ESP32 ne relay ki jo state batayi

function log(text) {
  db.history = [{ t: Date.now(), text }, ...(db.history || [])].slice(0, 40);
}
const word = (v) => (v ? "ON" : "OFF");

const status = () => ({ ...db, applied, lastSeen, online: Date.now() - lastSeen < 15000, now: Date.now() });
const isTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

function send(res, code, body) {
  res.writeHead(code, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (c) => { raw += c; if (raw.length > 10000) req.destroy(); });
    req.on("end", () => { try { resolve(JSON.parse(raw || "{}") || {}); } catch { resolve({}); } });
  });
}

async function api(req, res, url) {
  // ESP32 yahan se har second state leta hai
  if (url === "/api/device") {
    lastSeen = Date.now();
    if (req.headers["x-state"] !== undefined) applied = req.headers["x-state"];
    if (req.headers["x-state"] !== (db.on ? "1" : "0")) return reply(res);
    // State same hai: badlaav tak request rok kar rakho (max 5 sec)
    const w = { res };
    w.timeout = setTimeout(() => { waiters = waiters.filter((x) => x !== w); reply(res); }, 5000);
    waiters.push(w);
    return;
  }
  if (req.headers["x-password"] !== config.PASSWORD) return send(res, 401, { error: "Galat password" });

  const route = req.method + " " + url;
  const body = req.method === "POST" ? await readBody(req) : {};

  if (route === "GET /api/status") return send(res, 200, status());
  if (route === "POST /api/light") {
    db.on = body.on === true;
    db.timer = null;
    const m = Number(body.minutes);
    if (db.on && m >= 1 && m <= 1440) {
      db.timer = { at: Date.now() + m * 60000, on: false };  // auto-off
      log(`Light turned ON from the app, auto-off in ${m} min`);
    } else log(`Light turned ${word(db.on)} from the app`);
  } else if (route === "POST /api/timer") {
    const min = Number(body.minutes);
    if (body.minutes === 0) { db.timer = null; log("Timer cancelled"); }
    else if (min >= 1 && min <= 1440) { db.timer = { at: Date.now() + min * 60000, on: body.on === true }; log(`Timer set: light turns ${word(body.on === true)} in ${min} min`); }
    else return send(res, 400, { error: "Enter 1 to 1440 minutes" });
  } else if (route === "POST /api/schedules") {
    if (!isTime(body.time)) return send(res, 400, { error: "Enter a valid time" });
    db.schedules.push({ id: Date.now(), time: body.time, on: body.on === true });
    log(`Daily schedule added: ${word(body.on === true)} at ${body.time}`);
  } else if (req.method === "DELETE" && url.startsWith("/api/schedules/")) {
    db.schedules = db.schedules.filter((s) => String(s.id) !== url.split("/").pop());
    log("Daily schedule deleted");
  } else if (route === "POST /api/history/clear") {
    db.history = [];
  } else return send(res, 404, { error: "Not found" });

  save();
  send(res, 200, status());
}

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webmanifest": "application/manifest+json" };

http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  if (url.startsWith("/api/")) return api(req, res, url);
  let file = path.join(DIST, url === "/" ? "index.html" : url);
  if (!file.startsWith(DIST + path.sep)) file = path.join(DIST, "index.html");
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found. Pehle 'npm run build' chalayein."); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
}).listen(config.PORT, "0.0.0.0", () => console.log(`Server: http://localhost:${config.PORT}`));

// Timer aur roz ka schedule (India time)
let lastMinute = "";
setInterval(() => {
  if (db.timer && Date.now() >= db.timer.at) {
    db.on = db.timer.on;
    db.timer = null;
    log(`Timer finished: light turned ${word(db.on)}`);
    save();
  }
  const hm = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  if (hm === lastMinute) return;
  lastMinute = hm;
  const due = db.schedules.filter((x) => x.time === hm);
  if (due.length) { db.on = due[due.length - 1].on; log(`Schedule ran: light turned ${word(db.on)} at ${hm}`); save(); }
}, 1000);
