import { useEffect, useRef, useState } from "react";
import Flasher from "./Flasher.jsx";

const MESSAGES = {
  CONNECTING: "Connecting to WiFi…",
  WIFI_OK: "WiFi connected",
  WIFI_FAIL: "Could not connect to WiFi. Check the name and password.",
  SERVER_OK: "Connected to the server. You can now control the light from the Light tab.",
  SERVER_FAIL: "Could not connect to the server. Check the server address.",
  SAVED: "Settings saved on the ESP32. Testing the server…",
  READY: "ESP32 is ready (new firmware).",
  TEST_DONE: "Test finished. Did the relay click 3 times? If not, choose another GPIO pin and test again.",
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
  const waiting = useRef(false);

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
          waiting.current = false;
          if (code === "HTTP") { say(`Server replied with code ${rest[0]}${rest[0] === "200" ? " (OK)" : " (problem: check the server address)"}`); continue; }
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
      // Board USB khulne par reboot hota hai, isliye PING kai baar bhejo
      [1500, 3000, 5000].forEach((ms) => setTimeout(() => { if (port.current) send("PING").catch(() => {}); }, ms));
    } catch (e) {
      say("Could not open the USB port (" + (e.message || e) + "). Close Arduino Serial Monitor and other tabs using the ESP32, then try again.");
    }
  }

  async function send(line) {
    const writer = port.current.writable.getWriter();
    await writer.write(new TextEncoder().encode(line + "\n"));
    writer.releaseLock();
  }

  async function save(e) {
    e.preventDefault();
    if (!port.current || !connected) return say("First press the 'Connect ESP32' button and pick the USB port.");
    if (!form.ssid.trim()) return say("Enter the WiFi name.");
    if (!/^https?:\/\//.test(form.url)) return say("Server address must start with https://");
    say("Sending settings to the ESP32…");
    waiting.current = true;
    try {
      await send("PING");  // chip jaag raha ho to pehle usse jagao
      await send(["CFG", form.ssid, form.pass, form.url.replace(/\/+$/, ""), "", form.pin].join("\t"));
    } catch (err) {
      waiting.current = false;
      return say("Could not send over USB: " + (err.message || err));
    }
    setTimeout(() => {
      if (waiting.current) say("No reply from the ESP32. Upload the website code first (above), press the EN/RESET button on the board, then Connect and try again.");
    }, 40000);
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
      <form noValidate onSubmit={save}>
        <label>WiFi name (2.4 GHz)<input list="nets" {...field("ssid")} /></label>
        <datalist id="nets">{networks.map((n) => <option key={n} value={n} />)}</datalist>
        <button type="button" disabled={!connected} onClick={() => { say("Scanning for WiFi…"); send("SCAN"); }}>Scan WiFi</button>
        <label>WiFi password<input type={show ? "text" : "password"} {...field("pass")} /></label>
        <label className="check"><input type="checkbox" checked={show} onChange={() => setShow(!show)} />Show password</label>
        <label>Server address<input type="url" {...field("url")} /></label>
        <label>Relay pin
          <select {...field("pin")}>{[4, 5, 18, 19, 21, 22, 23].map((p) => <option key={p} value={p}>GPIO {p}</option>)}</select>
        </label>
        <button type="button" onClick={() => { if (!connected) return say("First press 'Connect ESP32'."); say(`Testing GPIO ${form.pin}: the relay should click 3 times…`); send(["TEST", form.pin].join("\t")).catch(() => say("Could not send over USB.")); }}>Test relay on this pin</button>
        <button className="primary" type="submit">Save and test</button>
      </form>
      <ul className="log" aria-live="polite">{log.map((l, i) => <li key={i}>{l}</li>)}</ul>
      </details>
    </section>
  );
}
