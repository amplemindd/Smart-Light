import { useState } from "react";
import { ESPLoader, Transport } from "esptool-js";

export default function Flasher() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function flash(file) {
    let transport;
    setBusy(true);
    try {
      const port = await navigator.serial.requestPort();
      const res = file || (await fetch("/firmware.bin"));
      const bytes = new Uint8Array(await res.arrayBuffer());
      // A full (merged) file has 0xE9 at 0x1000; an app-only file has it at the start
      const merged = bytes[0x1000] === 0xe9;
      if (!merged && !(file && bytes[0] === 0xe9 && bytes.length > 100000)) throw new Error("This is not a valid ESP32 .bin file.");
      const text = (part) => {
        let out = "";
        for (let i = 0; i < part.length; i += 0x8000) out += String.fromCharCode(...part.subarray(i, i + 0x8000));
        return out;
      };
      // Skip 0x9000-0xE000 so the saved WiFi settings are not erased
      const fileArray = merged
        ? [{ data: text(bytes.subarray(0, 0x9000)), address: 0 }, { data: text(bytes.subarray(0xe000)), address: 0xe000 }]
        : [{ data: text(bytes), address: 0x10000 }];

      setMessage("Connecting to ESP32… If it gets stuck, hold the BOOT button on the board.");
      transport = new Transport(port, true);
      const loader = new ESPLoader({ transport, baudrate: 115200, romBaudrate: 115200 });
      await loader.main();
      if (loader.chip.CHIP_NAME !== "ESP32") throw new Error("This firmware is only for a standard ESP32 board.");
      await loader.writeFlash({
        fileArray,
        flashSize: "keep", flashMode: "keep", flashFreq: "keep",
        eraseAll: false, compress: true,
        reportProgress: (_, done, total) => setMessage(`Uploading code: ${Math.round((done / total) * 100)}%`),
      });
      await transport.setRTS(true);
      await new Promise((r) => setTimeout(r, 100));
      await transport.setRTS(false);
      setMessage("Code uploaded.");
    } catch (e) {
      setMessage("Upload failed: " + e.message);
    } finally {
      await transport?.disconnect().catch(() => {});
      setBusy(false);
    }
  }

  return (
    <>
      <h2>Upload code to ESP32 (USB)</h2>
      <div className="row">
        <button className="primary" onClick={() => flash()} disabled={busy}>Upload website code</button>
        <a href="https://github.com/amplemindd/Smart-Light/edit/main/esp32/smart_light/smart_light.ino" target="_blank" rel="noreferrer">Edit code (GitHub)</a>
      </div>
      <label>Or choose your own .bin file
        <input type="file" accept=".bin" disabled={busy} onChange={(e) => { const f = e.target.files[0]; e.target.value = ""; if (f) flash(f); }} />
      </label>
      <p aria-live="polite">{message}</p>
    </>
  );
}
