const http = require("http");
const fs = require("fs");
const path = require("path");
const config = require("./config");

const DATA = path.join(__dirname, "data.json");
const DIST = path.join(__dirname, "client", "dist");

let db = { on: false, schedules: [], timer: null };
try { db = { ...db, ...JSON.parse(fs.readFileSync(DATA, "utf8")) }; } catch {}
const save = () => fs.writeFileSync(DATA, JSON.stringify(db, null, 2));
let lastSeen = 0;

const status = () => ({ ...db, online: Date.now() - lastSeen < 15000, now: Date.now() });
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
    if (req.headers["x-device-key"] !== config.DEVICE_KEY) return send(res, 401, {});
    lastSeen = Date.now();
    res.writeHead(200, { "Content-Type": "text/plain" });
    return res.end(db.on ? "1" : "0");
  }
  if (req.headers["x-password"] !== config.PASSWORD) return send(res, 401, { error: "Galat password" });

  const route = req.method + " " + url;
  const body = req.method === "POST" ? await readBody(req) : {};

  if (route === "GET /api/status") return send(res, 200, status());
  if (route === "POST /api/light") {
    db.on = body.on === true;
    db.timer = null;
  } else if (route === "POST /api/timer") {
    const min = Number(body.minutes);
    if (body.minutes === 0) db.timer = null;
    else if (min >= 1 && min <= 1440) db.timer = { at: Date.now() + min * 60000, on: body.on === true };
    else return send(res, 400, { error: "1 se 1440 minute daalein" });
  } else if (route === "POST /api/schedules") {
    if (!isTime(body.time)) return send(res, 400, { error: "Time sahi daalein" });
    db.schedules.push({ id: Date.now(), time: body.time, on: body.on === true });
  } else if (req.method === "DELETE" && url.startsWith("/api/schedules/")) {
    db.schedules = db.schedules.filter((s) => String(s.id) !== url.split("/").pop());
  } else return send(res, 404, { error: "Not found" });

  save();
  send(res, 200, status());
}

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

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

// Timer aur daily schedule
let lastMinute = "";
setInterval(() => {
  if (db.timer && Date.now() >= db.timer.at) {
    db.on = db.timer.on;
    db.timer = null;
    save();
  }
  // GoDaddy server ka timezone alag ho sakta hai, isliye India time
  const hm = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  if (hm === lastMinute) return;
  lastMinute = hm;
  const due = db.schedules.filter((s) => s.time === hm);
  if (due.length) { db.on = due[due.length - 1].on; save(); }
}, 1000);
