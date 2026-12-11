import { useCallback, useEffect, useState } from "react";
import Setup from "./Setup.jsx";

export default function App() {
  const [password, setPassword] = useState(localStorage.getItem("pw") || "");
  const [input, setInput] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [minutes, setMinutes] = useState(10);
  const [time, setTime] = useState("18:30");
  const [action, setAction] = useState("on");
  const [tab, setTab] = useState("control");

  const call = useCallback(async (url, method = "GET", body) => {
    try {
      const res = await fetch(url, {
        method,
        headers: { "x-password": password },
        body: body && JSON.stringify(body),
      });
      const json = await res.json();
      if (res.status === 401) { setData(null); setPassword(""); }
      if (!res.ok) return setError(json.error);
      setData(json);
      setError("");
    } catch {
      setError("Server se connection nahi ho raha");
    }
  }, [password]);

  useEffect(() => {
    if (!password) return;
    localStorage.setItem("pw", password);
    call("/api/status");
    const id = setInterval(() => call("/api/status"), 2000);
    return () => clearInterval(id);
  }, [password, call]);

  if (!password || !data) {
    return (
      <main>
        <h1>Smart Light</h1>
        <form onSubmit={(e) => { e.preventDefault(); setError(""); setPassword(input); }}>
          <input type="password" placeholder="Password" value={input} onChange={(e) => setInput(e.target.value)} />
          <button>Login</button>
        </form>
        <p className="error">{error}</p>
      </main>
    );
  }

  const left = data.timer ? Math.max(0, Math.ceil((data.timer.at - data.now) / 1000)) : 0;

  return (
    <main className={data.on ? "lit" : ""}>
      <h1>Smart Light</h1>
      <p className={data.online ? "status online" : "status"}>{data.online ? "ESP32 online hai" : "ESP32 offline hai"}</p>
      <nav>
        {[["control", "Control"], ["setup", "WiFi setup"]].map(([id, name]) => (
          <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{name}</button>
        ))}
      </nav>
      {tab === "setup" ? <Setup /> : (
      <div className="grid">
      <div className="panel">
      <button className="bulb" onClick={() => call("/api/light", "POST", { on: !data.on })}>
        {data.on ? "ON" : "OFF"}
      </button>
      <p>Light {data.on ? "band" : "chalu"} karne ke liye tap karein</p>
      <p className="error">{error}</p>
      </div>

      <section className="panel">
        <h2>Timer</h2>
        <div className="row">
          <input type="number" min="1" max="1440" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          <span>minute baad</span>
        </div>
        <div className="row">
          <button onClick={() => call("/api/timer", "POST", { minutes: Number(minutes), on: true })}>Chalu karein</button>
          <button onClick={() => call("/api/timer", "POST", { minutes: Number(minutes), on: false })}>Band karein</button>
        </div>
        {data.timer && (
          <div className="row">
            <span>{Math.floor(left / 60)}m {left % 60}s me light {data.timer.on ? "ON" : "OFF"}</span>
            <button onClick={() => call("/api/timer", "POST", { minutes: 0 })}>Cancel</button>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Roz ka schedule</h2>
        <div className="row">
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          <select value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="on">ON</option>
            <option value="off">OFF</option>
          </select>
          <button onClick={() => call("/api/schedules", "POST", { time, on: action === "on" })}>Add</button>
        </div>
        {data.schedules.length === 0 && <p>Abhi koi schedule nahi hai.</p>}
        {data.schedules.map((s) => (
          <div className="row" key={s.id}>
            <span>{s.time} par {s.on ? "ON" : "OFF"}</span>
            <button onClick={() => call(`/api/schedules/${s.id}`, "DELETE")}>Delete</button>
          </div>
        ))}
      </section>
      </div>
      )}
    </main>
  );
}
