import { useState } from "react";
import { ESPLoader, Transport } from "esptool-js";

export default function Flasher() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function flash() {
    let transport;
    setBusy(true);
    try {
      const port = await navigator.serial.requestPort();
      const res = await fetch("/firmware.bin");
      const bytes = new Uint8Array(await res.arrayBuffer());
      // Asli ESP32 image me 0x1000 par 0xE9 hota hai
      if (!res.ok || bytes[0x1000] !== 0xe9) throw new Error("Firmware abhi bana nahi hai. GitHub Actions me hara tick aane ke baad GoDaddy me Update Preview dabayein.");
      let data = "";
      for (let i = 0; i < bytes.length; i += 0x8000) data += String.fromCharCode(...bytes.subarray(i, i + 0x8000));

      setMessage("ESP32 se jud raha hai… atke to board ka BOOT button daba kar rakhein.");
      transport = new Transport(port, true);
      const loader = new ESPLoader({ transport, baudrate: 115200, romBaudrate: 115200 });
      await loader.main();
      if (loader.chip.CHIP_NAME !== "ESP32") throw new Error("Ye firmware sirf normal ESP32 board ke liye hai.");
      await loader.writeFlash({
        fileArray: [{ data, address: 0 }],
        flashSize: "keep", flashMode: "keep", flashFreq: "keep",
        eraseAll: false, compress: true,
        reportProgress: (_, done, total) => setMessage(`Code upload ho raha hai: ${Math.round((done / total) * 100)}%`),
      });
      await transport.setRTS(true);
      await new Promise((r) => setTimeout(r, 100));
      await transport.setRTS(false);
      setMessage("Code upload ho gaya. Ab step 2 karein.");
    } catch (e) {
      setMessage("Upload nahi hua: " + e.message);
    } finally {
      await transport?.disconnect().catch(() => {});
      setBusy(false);
    }
  }

  return (
    <>
      <h2>Step 1: ESP32 me code daalein</h2>
      <button className="primary" onClick={flash} disabled={busy}>Code upload karein</button>
      <p aria-live="polite">{message}</p>
      <h2>Step 2: WiFi set karein</h2>
    </>
  );
}
