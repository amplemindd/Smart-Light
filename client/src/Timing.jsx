import { useState } from "react";

export default function Timing({ data, call }) {
  const [minutes, setMinutes] = useState(15);
  const [time, setTime] = useState("18:30");
  const [on, setOn] = useState(false);
  const left = data.timer ? Math.max(0, Math.ceil((data.timer.at - data.now) / 1000)) : 0;
  const word = (v) => (v ? "chalu" : "band");

  return (
    <div className="grid">
      <div className="row center">
        <button aria-pressed={on} onClick={() => setOn(true)}>Light chalu karni hai</button>
        <button aria-pressed={!on} onClick={() => setOn(false)}>Light band karni hai</button>
      </div>
      <section className="panel">
        <h2>Kuch der baad</h2>
        <div className="row">
          {[5, 15, 30, 60].map((m) => <button key={m} aria-pressed={minutes === m} onClick={() => setMinutes(m)}>{m} min</button>)}
        </div>
        <div className="row">
          <input type="number" min="1" max="1440" aria-label="Minute" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} />
          <button className="primary" onClick={() => call("/api/timer", "POST", { minutes, on })}>Timer lagayein</button>
        </div>
        {data.timer && (
          <div className="row item">
            <span>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")} me light {word(data.timer.on)}</span>
            <button onClick={() => call("/api/timer", "POST", { minutes: 0 })}>Cancel</button>
          </div>
        )}
      </section>
      <section className="panel">
        <h2>Roz tay time par</h2>
        <div className="row">
          <input type="time" aria-label="Time" value={time} onChange={(e) => setTime(e.target.value)} />
          <button className="primary" onClick={() => call("/api/schedules", "POST", { time, on })}>Schedule jodein</button>
        </div>
        {data.schedules.length === 0 && <p>Abhi koi schedule nahi hai.</p>}
        {data.schedules.map((s) => (
          <div className="row item" key={s.id}>
            <span>{s.time} par light {word(s.on)}</span>
            <button onClick={() => call(`/api/schedules/${s.id}`, "DELETE")}>Delete</button>
          </div>
        ))}
      </section>
    </div>
  );
}
