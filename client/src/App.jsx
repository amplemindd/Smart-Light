import { useCallback, useEffect, useRef, useState } from "react";
import Setup from "./Setup.jsx";
import Timing from "./Timing.jsx";
import Activity from "./Activity.jsx";
import WallSwitch from "./WallSwitch.jsx";
import Icon from "./Icons.jsx";
import { ago, clock12, countdown, greeting, human, useClock } from "./util.js";

const TABS = [["home", "Home", "home"], ["timing", "Timing", "clock"], ["activity", "Activity", "list"], ["device", "Device", "chip"]];
const QUICK = [[30, "30 s"], [60, "1 min"], [300, "5 min"], [900, "15 min"], [3600, "1 h"]];

export default function App() {
  const [password, setPassword] = useState(localStorage.getItem("pw") || "");
  const [input, setInput] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("home");
  const [installer, setInstaller] = useState(null);
  const [toast, setToast] = useState("");
  const version = useRef(0);
  const toastTimer = useRef(0);
  const now = useClock(data);

  const notify = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3500);
  }, []);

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
      if (res.status === 401) { setData(null); setPassword(""); localStorage.removeItem("pw"); setError("Wrong password. Try again."); return false; }
      if (!res.ok) { setError(json.error); return false; }
      if (mine === version.current) { setData(json); setError(""); }  // purana status jawab ignore
      return true;
    } catch {
      setError("Cannot reach the server. Check your internet.");
      return false;
    }
  }, [password]);

  useEffect(() => {
    if (!password) return;
    localStorage.setItem("pw", password);
    call("/api/status");
    const id = setInterval(() => call("/api/status"), 1500);
    return () => clearInterval(id);
  }, [password, call]);

  const lit = !!data?.on;
  useEffect(() => {
    document.documentElement.dataset.lit = lit ? "1" : "0";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", lit ? "#fbefd0" : "#0d1220");
  }, [lit]);

  const logout = () => { localStorage.removeItem("pw"); setData(null); setPassword(""); setInput(""); setError(""); };

  function toggle(on, seconds) {
    navigator.vibrate?.(18);
    setData((d) => ({ ...d, on, timer: on && seconds ? { at: now() + seconds * 1000, on: false, total: seconds } : null }));
    call("/api/light", "POST", { on, seconds });
  }

  if (!password) {
    return (
      <main className="gate">
        <form className="gate-card" onSubmit={(e) => { e.preventDefault(); setError(""); setPassword(input); }}>
          <span className="mark-logo"><Icon name="bolt" size={26} /></span>
          <h1>Smart Light</h1>
          <p className="muted">Enter your password to control the light.</p>
          <label>Password
            <input type={showPw ? "text" : "password"} autoComplete="current-password" value={input} onChange={(e) => setInput(e.target.value)} />
          </label>
          <label className="check"><input type="checkbox" checked={showPw} onChange={() => setShowPw(!showPw)} />Show password</label>
          <button className="btn solid wide big">Sign in</button>
          <p className="error" role="alert">{error}</p>
        </form>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="gate">
        <div className="gate-card" role="status">
          <span className="mark-logo pulse"><Icon name="bolt" size={26} /></span>
          <h1>Connecting…</h1>
          <p className="error" role="alert">{error}</p>
          {error && <button className="btn quiet" onClick={logout}>Sign out</button>}
        </div>
      </main>
    );
  }

  const confirmed = data.applied === (data.on ? "1" : "0");
  const sync = !data.online
    ? "ESP32 is offline. The command is saved and will apply when it reconnects."
    : confirmed ? `Relay confirmed ${data.on ? "on" : "off"}.` : "Sending to ESP32…";
  const left = data.timer ? Math.max(0, Math.ceil((data.timer.at - now()) / 1000)) : 0;
  const seen = data.lastSeen ? ago(now() - data.lastSeen) : "never";
  const next = [...data.schedules].sort((a, b) => a.time.localeCompare(b.time))[0];
  const onFor = data.on && data.onSince ? human(Math.max(0, Math.floor((now() - data.onSince) / 1000))) : "";

  return (
    <div className="app">
      <header className="top">
        <div className="brand"><span className="mark-logo sm"><Icon name="bolt" size={16} /></span>Smart Light</div>
        <div className="top-right">
          <span className={"status " + (data.online ? "ok" : "bad")} role="status"><Icon name="wifi" size={15} />{data.online ? "Online" : "Offline"}</span>
          <button className="btn quiet icon" onClick={logout} aria-label="Sign out"><Icon name="out" size={18} /></button>
        </div>
      </header>

      <main className="content">
        {tab === "home" && (
          <div className="home">
            <section className="stage" aria-label="Light control">
              <p className="hello">{greeting()}</p>
              <h1 className="headline" aria-live="polite">{data.on ? "The light is on." : "The light is off."}</h1>
              <p className={"sync " + (!data.online ? "warn" : confirmed ? "good" : "")} aria-live="polite">{sync}</p>
              <WallSwitch on={data.on} onToggle={() => toggle(!data.on)} />
              {data.timer && (
                <div className="running center" role="timer">
                  <div className="running-top">
                    <span className="big-num">{countdown(left)}</span>
                    <span className="muted">then turns {data.timer.on ? "on" : "off"}</span>
                    <button className="btn quiet" onClick={() => call("/api/timer", "POST", { seconds: 0 })}>Cancel</button>
                  </div>
                  <div className="bar"><span style={{ width: `${data.timer.total ? (left / data.timer.total) * 100 : 0}%` }} /></div>
                </div>
              )}
            </section>

            <div className="side">
              <section className="sheet">
                <h2><Icon name="bolt" size={18} /> Switch on, then auto-off</h2>
                <p className="muted">Turns the light on now and off again after:</p>
                <div className="chips">
                  {QUICK.map(([sec, name]) => <button key={sec} className="chip" onClick={() => toggle(true, sec)}>{name}</button>)}
                </div>
                <button className="btn quiet" onClick={() => setTab("timing")}>Custom time in seconds…</button>
              </section>

              <section className="sheet">
                <h2>Status</h2>
                <dl className="facts">
                  <div><dt>ESP32</dt><dd>{data.online ? "Online" : "Offline"}<small>Seen {seen}</small></dd></div>
                  <div><dt>Relay</dt><dd>{data.applied === null ? "Unknown" : data.applied === "1" ? "On" : "Off"}<small>{confirmed ? "In sync" : "Updating"}</small></dd></div>
                  {onFor && <div><dt>On for</dt><dd>{onFor}</dd></div>}
                  <div><dt>Next schedule</dt><dd>{next ? clock12(next.time) : "None"}<small>{next ? `Turns ${next.on ? "on" : "off"}` : "Add one in Timing"}</small></dd></div>
                </dl>
              </section>
            </div>
          </div>
        )}
        {tab === "timing" && <Timing data={data} call={call} now={now} notify={notify} />}
        {tab === "activity" && <Activity data={data} call={call} now={now} />}
        {tab === "device" && <Setup />}

        <p className="error" role="alert">{error}</p>
        {installer && <button className="btn solid" onClick={() => { installer.prompt(); setInstaller(null); }}>Install app</button>}
      </main>

      <p className={"toast" + (toast ? " show" : "")} role="status" aria-live="polite">{toast}</p>

      <nav className="tabs" aria-label="Sections">
        {TABS.map(([id, name, icon]) => (
          <button key={id} aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}><Icon name={icon} size={20} /><span>{name}</span></button>
        ))}
      </nav>
    </div>
  );
}
