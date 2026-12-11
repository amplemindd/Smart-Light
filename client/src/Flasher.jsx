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
      // Poori (merged) file me 0x1000 par, sirf app file me shuru me 0xE9 hota hai
      const merged = bytes[0x1000] === 0xe9;
      if (!merged && !(file && bytes[0] === 0xe9 && bytes.length > 100000)) throw new Error("Ye sahi ESP32 .bin file nahi hai.");
      const text = (part) => {
        let out = "";
        for (let i = 0; i < part.length; i += 0x8000) out += String.fromCharCode(...part.subarray(i, i + 0x8000));
        return out;
      };
      // 0x9000-0xE000 chhod dete hain taaki saved WiFi na mite
      const fileArray = merged
        ? [{ data: text(bytes.subarray(0, 0x9000)), address: 0 }, { data: text(bytes.subarray(0xe000)), address: 0xe000 }]
        : [{ data: text(bytes), address: 0x10000 }];

      setMessage("ESP32 se jud raha hai… atke to board ka BOOT button daba kar rakhein.");
      transport = new Transport(port, true);
      const loader = new ESPLoader({ transport, baudrate: 115200, romBaudrate: 115200 });
      await loader.main();
      if (loader.chip.CHIP_NAME !== "ESP32") throw new Error("Ye firmware sirf normal ESP32 board ke liye hai.");
      await loader.writeFlash({
        fileArray,
        flashSize: "keep", flashMode: "keep", flashFreq: "keep",
        eraseAll: false, compress: true,
        reportProgress: (_, done, total) => setMessage(`Code upload ho raha hai: ${Math.round((done / total) * 100)}%`),
      });
      await transport.setRTS(true);
      await new Promise((r) => setTimeout(r, 100));
      await transport.setRTS(false);
      setMessage("Code upload ho gaya.");
    } catch (e) {
      setMessage("Upload nahi hua: " + e.message);
    } finally {
      await transport?.disconnect().catch(() => {});
      setBusy(false);
    }
  }

  return (
    <>
      <h2>ESP32 me code daalein (USB)</h2>
      <div className="row">
        <button className="primary" onClick={() => flash()} disabled={busy}>Website wala code upload karein</button>
        <a href="https://github.com/amplemindd/Smart-Light/edit/main/esp32/smart_light/smart_light.ino" target="_blank" rel="noreferrer">Code badlein (GitHub)</a>
      </div>
      <label>Ya apni .bin file chunein
        <input type="file" accept=".bin" disabled={busy} onChange={(e) => { const f = e.target.files[0]; e.target.value = ""; if (f) flash(f); }} />
      </label>
      <p aria-live="polite">{message}</p>
    </>
  );
}
