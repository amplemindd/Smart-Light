import { useEffect, useRef, useState } from "react";
import Flasher from "./Flasher.jsx";

const MESSAGES = {
  CONNECTING: "Connecting to WiFi…",
  WIFI_OK: "WiFi connected",
  WIFI_FAIL: "Could not connect to WiFi. Check the name and password.",
  SERVER_OK: "Connected to the server. You can now control the light from the Light tab.",
  SERVER_FAIL: "Could not connect to the server. Check the server address.",
  SCAN_DONE: "Scan complete. Pick a network from the WiFi name box.",
};

export default function Setup() {
  const [connected, setConnected] = useState(false);
  const [networks, setNetworks] = useState([]);
  const [log, setLog] = useState([]);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ ssid: "", pass: "", url: window.location.origin, pin: "5" });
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
      say("USB connection lost. Refresh the page and connect again.");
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
      say("ESP32 connected over USB. Wait 2 seconds, then continue.");
      listen();
    } catch {
      say("Could not open the USB port. Close Arduino Serial Monitor and try again.");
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
    return <section className="panel"><p>For WiFi setup, open Chrome or Edge on a laptop or computer and connect the ESP32 with a USB cable.</p></section>;
  }

  return (
    <section className="panel">
      <Flasher />
      <details>
      <summary>WiFi settings (only for first-time setup or when changing WiFi)</summary>
      <button className="primary" onClick={connect} disabled={connected}>{connected ? "USB connected" : "Connect ESP32"}</button>
      <form onSubmit={(e) => { e.preventDefault(); send(["CFG", form.ssid, form.pass, form.url.replace(/\/+$/, ""), "", form.pin].join("\t")); }}>
        <label>WiFi name (2.4 GHz)<input list="nets" required {...field("ssid")} /></label>
        <datalist id="nets">{networks.map((n) => <option key={n} value={n} />)}</datalist>
        <button type="button" disabled={!connected} onClick={() => { say("Scanning for WiFi…"); send("SCAN"); }}>Scan WiFi</button>
        <label>WiFi password<input type={show ? "text" : "password"} {...field("pass")} /></label>
        <label className="check"><input type="checkbox" checked={show} onChange={() => setShow(!show)} />Show password</label>
        <label>Server address<input type="url" required {...field("url")} /></label>
        <label>Relay pin
          <select {...field("pin")}>{[4, 5, 18, 19, 21, 22, 23].map((p) => <option key={p} value={p}>GPIO {p}</option>)}</select>
        </label>
        <button className="primary" disabled={!connected}>Save and test</button>
      </form>
      <ul className="log" aria-live="polite">{log.map((l, i) => <li key={i}>{l}</li>)}</ul>
      </details>
    </section>
  );
}
