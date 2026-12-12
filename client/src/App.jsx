import { useCallback, useEffect, useRef, useState } from "react";
import Setup from "./Setup.jsx";
import Timing from "./Timing.jsx";
import Activity from "./Activity.jsx";
import Bulb from "./Bulb.jsx";
import Icon from "./Icons.jsx";
import { ago, clock12, countdown, useClock } from "./util.js";

const TABS = [["home", "Home", "home"], ["timing", "Timing", "clock"], ["activity", "Activity", "list"], ["device", "Device", "chip"]];

export default function App() {
  const [password, setPassword] = useState(localStorage.getItem("pw") || "");
  const [input, setInput] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("home");
  const [installer, setInstaller] = useState(null);
  const version = useRef(0);
  const now = useClock(data);

  useEffect(() => {
    const ready = (e) => { e.preventDefault(); setInstaller(e); };
    window.addEventListener("beforeinstallprompt", ready);
    return () => window.removeEventListener("beforeinstallprompt", ready);
  }, []);

  const call = useCallback(async (url, method = "GET", body) => {
    const mine = method === "GET" ? version.current : ++version.current;
    try {
      const res = await fetch(url, { method, headers: { "x-password": password, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
      const json = await res.json();
      if (res.status === 401) { setData(null); setPassword(""); localStorage.removeItem("pw"); }
      if (!res.ok) return setError(json.error);
      if (mine !== version.current) return;  // purana status jawab, naye click ke baad ignore
      setData(json);
      setError("");
    } catch {
      setError("Cannot reach the server. Check your internet.");
    }
  }, [password]);

  useEffect(() => {
    if (!password) return;
    localStorage.setItem("pw", password);
    call("/api/status");
    const id = setInterval(() => call("/api/status"), 2000);
    return () => clearInterval(id);
  }, [password, call]);

  const logout = () => { localStorage.removeItem("pw"); setData(null); setPassword(""); setInput(""); };

  function toggle(on, minutes) {
    setData((d) => ({ ...d, on, timer: on && minutes ? { at: now() + minutes * 60000, on: false } : null }));
    call("/api/light", "POST", { on, minutes });
  }

  if (!password || !data) {
    return (
      <main className="login">
        <div className="login-card card">
          <div className="logo"><Icon name="bolt" size={28} /></div>
          <h1>Smart Light</h1>
          <p className="muted">Sign in to control your light from anywhere.</p>
          <form onSubmit={(e) => { e.preventDefault(); setError(""); setPassword(input); }}>
            <label>Password
              <input type={showPw ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" value={input} onChange={(e) => setInput(e.target.value)} />
            </label>
            <label className="check"><input type="checkbox" checked={showPw} onChange={() => setShowPw(!showPw)} />Show password</label>
            <button className="primary big">Sign in</button>
          </form>
          <p className="error" role="alert">{error}</p>
        </div>
      </main>
    );
  }

  const confirmed = data.applied === (data.on ? "1" : "0");
  const sync = !data.online
    ? "ESP32 is offline. Your command is saved and will apply when it reconnects."
    : confirmed ? `Relay confirmed ${data.on ? "ON" : "OFF"}` : "Sending command to ESP32…";
  const left = data.timer ? Math.max(0, Math.ceil((data.timer.at - now()) / 1000)) : 0;
  const seen = data.lastSeen ? ago(now() - data.lastSeen) : "never";
  const nextSchedule = [...data.schedules].sort((a, b) => a.time.localeCompare(b.time))[0];

  return (
    <div className={"app" + (data.on ? " lit" : "")}>
      <header className="top">
        <div className="brand"><span className="logo sm"><Icon name="bolt" size={18} /></span><span>Smart Light</span></div>
        <div className="top-right">
          <span className={"chip-status " + (data.online ? "ok" : "bad")} role="status"><Icon name="wifi" size={15} />{data.online ? "Online" : "Offline"}</span>
          <button className="ghost icon" onClick={logout} aria-label="Sign out"><Icon name="out" size={18} /></button>
        </div>
      </header>

      <nav className="tabs" aria-label="Sections">
        {TABS.map(([id, name, icon]) => (
          <button key={id} aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}><Icon name={icon} size={20} /><span>{name}</span></button>
        ))}
      </nav>

      <main className="content">
        {tab === "home" && (
          <div className="home">
            <section className="card hero">
              <Bulb on={data.on} />
              <p className="state" aria-live="polite">{data.on ? "Light is ON" : "Light is OFF"}</p>
              <button className="power" role="switch" aria-checked={data.on} aria-label="Light switch" onClick={() => toggle(!data.on)}>
                <Icon name="power" size={30} />
                <span>{data.on ? "Turn OFF" : "Turn ON"}</span>
              </button>
              <p className={"sync " + (!data.online ? "warn" : confirmed ? "good" : "")} aria-live="polite">{sync}</p>
            </section>

            <div className="side">
              <section className="card">
                <h2><Icon name="bolt" size={18} /> Quick auto-off</h2>
                <p className="muted">Turn the light on now and switch it off automatically.</p>
                <div className="chips">
                  {[15, 30, 60, 120].map((m) => <button key={m} className="chip" onClick={() => toggle(true, m)}>{m < 60 ? `${m} min` : `${m / 60} h`}</button>)}
                </div>
                {data.timer && (
                  <div className="notice">
                    <div><strong className="big-num">{countdown(left)}</strong><span className="muted"> until OFF/ON change</span></div>
                    <button className="ghost small" onClick={() => call("/api/timer", "POST", { minutes: 0 })}>Cancel</button>
                  </div>
                )}
              </section>

              <section className="stats" aria-label="Device summary">
                <div className="stat"><span className="muted">ESP32</span><strong>{data.online ? "Online" : "Offline"}</strong><small>Seen {seen}</small></div>
                <div className="stat"><span className="muted">Relay</span><strong>{data.applied === null ? "Unknown" : data.applied === "1" ? "ON" : "OFF"}</strong><small>{confirmed ? "In sync" : "Updating"}</small></div>
                <div className="stat"><span className="muted">Next schedule</span><strong>{nextSchedule ? clock12(nextSchedule.time) : "None"}</strong><small>{nextSchedule ? (nextSchedule.on ? "Turns ON" : "Turns OFF") : "Add one in Timing"}</small></div>
              </section>
            </div>
          </div>
        )}
        {tab === "timing" && <Timing data={data} call={call} now={now} />}
        {tab === "activity" && <Activity data={data} call={call} now={now} />}
        {tab === "device" && <Setup />}

        <p className="error" role="alert">{error}</p>
        {installer && <button className="primary" onClick={() => { installer.prompt(); setInstaller(null); }}>Install app</button>}
      </main>
    </div>
  );
}
