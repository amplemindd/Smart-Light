import { useState } from "react";
import Icon from "./Icons.jsx";
import { clock12, countdown } from "./util.js";

export default function Timing({ data, call, now }) {
  const [minutes, setMinutes] = useState(15);
  const [time, setTime] = useState("18:30");
  const [on, setOn] = useState(false);
  const left = data.timer ? Math.max(0, Math.ceil((data.timer.at - now()) / 1000)) : 0;
  const word = (v) => (v ? "ON" : "OFF");
  const schedules = [...data.schedules].sort((a, b) => a.time.localeCompare(b.time));

  const choice = (
    <div className="seg" role="group" aria-label="What should happen">
      <button aria-pressed={on} onClick={() => setOn(true)}>Turn ON</button>
      <button aria-pressed={!on} onClick={() => setOn(false)}>Turn OFF</button>
    </div>
  );

  return (
    <div className="grid">
      <section className="card">
        <div className="card-head"><h2><Icon name="clock" size={18} /> After a delay</h2></div>
        {choice}
        <div className="chips" role="group" aria-label="Quick minutes">
          {[5, 15, 30, 60, 120].map((m) => <button key={m} className="chip" aria-pressed={minutes === m} onClick={() => setMinutes(m)}>{m < 60 ? `${m} min` : `${m / 60} h`}</button>)}
        </div>
        <div className="row">
          <label className="inline">Minutes
            <input type="number" min="1" max="1440" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} />
          </label>
          <button className="primary grow" onClick={() => call("/api/timer", "POST", { minutes, on })}>Set timer</button>
        </div>
        {data.timer && (
          <div className="notice">
            <div>
              <strong className="big-num">{countdown(left)}</strong>
              <span className="muted"> until the light turns {word(data.timer.on)}</span>
            </div>
            <button className="ghost small" onClick={() => call("/api/timer", "POST", { minutes: 0 })}>Cancel</button>
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-head"><h2><Icon name="moon" size={18} /> Daily schedule</h2></div>
        {choice}
        <div className="row">
          <label className="inline">Time
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
          <button className="primary grow" onClick={() => call("/api/schedules", "POST", { time, on })}>Add schedule</button>
        </div>
        {schedules.length === 0 && <p className="muted">No schedules yet. Times use India time (IST).</p>}
        <ul className="list">
          {schedules.map((s) => (
            <li key={s.id}>
              <span className="big-num">{clock12(s.time)}</span>
              <span className={"pill " + (s.on ? "pill-on" : "")}>{word(s.on)}</span>
              <button className="ghost small" aria-label={`Delete schedule ${clock12(s.time)} ${word(s.on)}`} onClick={() => call(`/api/schedules/${s.id}`, "DELETE")}><Icon name="trash" size={16} /></button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
