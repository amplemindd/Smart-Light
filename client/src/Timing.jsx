import { useState } from "react";
import Icon from "./Icons.jsx";
import { clock12, countdown, human } from "./util.js";

function Stepper({ label, value, max, onChange }) {
  const set = (v) => onChange(Math.min(max, Math.max(0, Number.isFinite(v) ? v : 0)));
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button className="btn quiet" aria-label={`More ${label}`} onClick={() => set(value + 1)}>+</button>
      <input inputMode="numeric" aria-label={label} value={String(value).padStart(2, "0")} onChange={(e) => set(parseInt(e.target.value.replace(/\D/g, ""), 10))} onFocus={(e) => e.target.select()} />
      <button className="btn quiet" aria-label={`Less ${label}`} onClick={() => set(value - 1)}>−</button>
      <span className="muted">{label}</span>
    </div>
  );
}

const PRESETS = [[10, "10 s"], [30, "30 s"], [60, "1 min"], [300, "5 min"], [900, "15 min"], [3600, "1 h"]];

export default function Timing({ data, call, now, notify }) {
  const [hms, setHms] = useState({ h: 0, m: 0, s: 30 });
  const [time, setTime] = useState("18:30:00");
  const [on, setOn] = useState(false);
  const total = hms.h * 3600 + hms.m * 60 + hms.s;
  const left = data.timer ? Math.max(0, Math.ceil((data.timer.at - now()) / 1000)) : 0;
  const word = (v) => (v ? "ON" : "OFF");
  const schedules = [...data.schedules].sort((a, b) => a.time.localeCompare(b.time));
  const preset = (sec) => setHms({ h: Math.floor(sec / 3600), m: Math.floor((sec % 3600) / 60), s: sec % 60 });

  const choice = (
    <div className="seg" role="group" aria-label="Then the light should">
      <button aria-pressed={on} onClick={() => setOn(true)}>Turn on</button>
      <button aria-pressed={!on} onClick={() => setOn(false)}>Turn off</button>
    </div>
  );

  return (
    <div className="two">
      <section className="sheet">
        <div className="sheet-head"><h2><Icon name="clock" size={18} /> Timer</h2></div>
        <p className="muted">Set hours, minutes and seconds. The light changes when the time runs out.</p>
        <div className="dial">
          <Stepper label="hours" value={hms.h} max={23} onChange={(h) => setHms({ ...hms, h })} />
          <span className="colon" aria-hidden="true">:</span>
          <Stepper label="minutes" value={hms.m} max={59} onChange={(m) => setHms({ ...hms, m })} />
          <span className="colon" aria-hidden="true">:</span>
          <Stepper label="seconds" value={hms.s} max={59} onChange={(s) => setHms({ ...hms, s })} />
        </div>
        <div className="chips" role="group" aria-label="Quick durations">
          {PRESETS.map(([sec, name]) => <button key={sec} className="chip" aria-pressed={total === sec} onClick={() => preset(sec)}>{name}</button>)}
        </div>
        {choice}
        <button className="btn solid wide" disabled={total < 1} onClick={async () => { if (await call("/api/timer", "POST", { seconds: total, on })) notify(`Timer set. Light turns ${word(on)} in ${human(total)}.`); }}>Start timer for {human(total) || "0 s"}</button>
        {data.timer && (
          <div className="running" role="timer">
            <div className="running-top">
              <span className="big-num">{countdown(left)}</span>
              <span className="muted">then light turns {word(data.timer.on)}</span>
              <button className="btn quiet" onClick={() => call("/api/timer", "POST", { seconds: 0 })}>Cancel</button>
            </div>
            <div className="bar"><span style={{ width: `${data.timer.total ? (left / data.timer.total) * 100 : 0}%` }} /></div>
          </div>
        )}
      </section>

      <section className="sheet">
        <div className="sheet-head"><h2><Icon name="moon" size={18} /> Daily schedule</h2></div>
        <p className="muted">Runs every day at this India time (IST), down to the second.</p>
        <label className="time-field">Time
          <input type="time" step="1" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
        {choice}
        <button className="btn solid wide" onClick={async () => { if (await call("/api/schedules", "POST", { time, on })) notify(`Schedule added: ${word(on)} at ${clock12(time.length === 5 ? time + ":00" : time)}.`); }}>Add schedule</button>
        {schedules.length === 0 && <p className="muted">No schedules yet.</p>}
        <ul className="rows">
          {schedules.map((s) => (
            <li key={s.id}>
              <span className="big-num grow">{clock12(s.time)}</span>
              <span className={"tag" + (s.on ? " on" : "")}>{word(s.on)}</span>
              <button className="btn quiet icon" aria-label={`Delete schedule ${clock12(s.time)} ${word(s.on)}`} onClick={() => call(`/api/schedules/${s.id}`, "DELETE")}><Icon name="trash" size={16} /></button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
