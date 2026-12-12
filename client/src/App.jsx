import { useCallback, useEffect, useRef, useState } from "react";
import Setup from "./Setup.jsx";
import Timing from "./Timing.jsx";

export default function App() {
  const [password, setPassword] = useState(localStorage.getItem("pw") || "");
  const [input, setInput] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("light");
  const [installer, setInstaller] = useState(null);
  const version = useRef(0);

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
      if (res.status === 401) { setData(null); setPassword(""); }
      if (!res.ok) return setError(json.error);
      if (mine !== version.current) return;  // purana status jawab, naye click ke baad ignore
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
          <button className="primary">Login</button>
        </form>
        <p className="error">{error}</p>
      </main>
    );
  }

  return (
    <main className={data.on ? "lit" : ""}>
      <h1>Smart Light</h1>
      <p className={data.online ? "status online" : "status"}>{data.online ? "ESP32 online hai" : "ESP32 offline hai"}</p>
      <nav>
        {[["light", "Light"], ["timing", "Timing"], ["code", "Code badlein"]].map(([id, name]) => (
          <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{name}</button>
        ))}
      </nav>
      {tab === "code" && <Setup />}
      {tab === "timing" && <Timing data={data} call={call} />}
      {tab === "light" && (
        <button className="bulb" aria-label={`Light is ${data.on ? "ON" : "OFF"}. Press to turn ${data.on ? "OFF" : "ON"}`} onClick={() => { const on = !data.on; setData({ ...data, on }); call("/api/light", "POST", { on }); }}>{data.on ? "ON" : "OFF"}</button>
      )}
      {tab === "light" && data.online && (
        <p aria-live="polite">{data.applied === (data.on ? "1" : "0")
          ? `ESP32 ne confirm kiya: relay ${data.on ? "ON" : "OFF"}`
          : "ESP32 ko command bhej raha hai…"}</p>
      )}
      <p className="error">{error}</p>
      {installer && <button className="primary" onClick={() => { installer.prompt(); setInstaller(null); }}>App install karein</button>}
    </main>
  );
}
