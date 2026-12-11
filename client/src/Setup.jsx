import { useEffect, useRef, useState } from "react";
import Flasher from "./Flasher.jsx";

const MESSAGES = {
  CONNECTING: "WiFi se connect ho raha hai…",
  WIFI_OK: "WiFi connect ho gaya",
  WIFI_FAIL: "WiFi connect nahi hua. Naam aur password check karein.",
  SERVER_OK: "Server se connection ho gaya. Ab Control tab se light chalayein.",
  SERVER_FAIL: "Server se connection nahi hua. Device key aur server address check karein.",
  SCAN_DONE: "Scan poora hua. WiFi naam wale box se chunein.",
};

export default function Setup() {
  const [connected, setConnected] = useState(false);
  const [networks, setNetworks] = useState([]);
  const [log, setLog] = useState([]);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ ssid: "", pass: "", url: window.location.origin, key: "", pin: "5" });
  const port = useRef(null);
  const reader = useRef(null);

  const say = (text) => setLog((l) => [...l.slice(-5), text]);
  const field = (name) => ({ value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });

  async function listen() {
    const decoder = new TextDecoder();
    let buffer = "";
    reader.current = port.current.readable.getReader();
    try {
      for (;;) {
        const { value, done } = await reader.current.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop();
        for (const line of lines.map((l) => l.trim())) {
          if (!line.startsWith("SL:")) continue;
          const [code, ...rest] = line.slice(3).split(" ");
          if (code === "NET") setNetworks((n) => [...new Set([...n, rest.join(" ")])]);
          else if (MESSAGES[code]) say(MESSAGES[code]);
        }
      }
    } catch {
      say("USB connection toot gaya. Page refresh karke dobara connect karein.");
      setConnected(false);
    } finally {
      reader.current.releaseLock();
    }
  }

  async function connect() {
    try {
      port.current = await navigator.serial.requestPort();
      await port.current.open({ baudRate: 115200 });
      await port.current.setSignals({ dataTerminalReady: false, requestToSend: false });
      setConnected(true);
      say("ESP32 USB se jud gaya. 2 second rukkar aage badhein.");
      listen();
    } catch {
      say("USB port nahi khula. Arduino Serial Monitor band karke dobara try karein.");
    }
  }

  async function send(line) {
    const writer = port.current.writable.getWriter();
    await writer.write(new TextEncoder().encode(line + "\n"));
    writer.releaseLock();
  }

  useEffect(() => () => {
    reader.current?.cancel().then(() => port.current?.close()).catch(() => {});
  }, []);

  if (!navigator.serial) {
    return <section className="panel"><p>WiFi setup ke liye laptop ya computer par Chrome ya Edge kholein, aur ESP32 ko USB cable se jodein.</p></section>;
  }

  return (
    <section className="panel">
      <Flasher />
      <details>
      <summary>WiFi settings (sirf pehli baar ya WiFi badalne par)</summary>
      <button className="primary" onClick={connect} disabled={connected}>{connected ? "USB connected" : "ESP32 connect karein"}</button>
      <form onSubmit={(e) => { e.preventDefault(); send(["CFG", form.ssid, form.pass, form.url.replace(/\/+$/, ""), form.key.trim(), form.pin].join("\t")); }}>
        <label>WiFi naam (2.4 GHz)<input list="nets" required {...field("ssid")} /></label>
        <datalist id="nets">{networks.map((n) => <option key={n} value={n} />)}</datalist>
        <button type="button" disabled={!connected} onClick={() => { say("WiFi scan ho raha hai…"); send("SCAN"); }}>WiFi scan karein</button>
        <label>WiFi password<input type={show ? "text" : "password"} {...field("pass")} /></label>
        <label className="check"><input type="checkbox" checked={show} onChange={() => setShow(!show)} />Password dikhayein</label>
        <label>Device key (GoDaddy wali)<input required {...field("key")} /></label>
        <label>Server address<input type="url" required {...field("url")} /></label>
        <label>Relay pin
          <select {...field("pin")}>{[4, 5, 18, 19, 21, 22, 23].map((p) => <option key={p} value={p}>GPIO {p}</option>)}</select>
        </label>
        <button className="primary" disabled={!connected}>Save aur check karein</button>
      </form>
      <ul className="log" aria-live="polite">{log.map((l, i) => <li key={i}>{l}</li>)}</ul>
      </details>
    </section>
  );
}
