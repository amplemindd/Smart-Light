import Icon from "./Icons.jsx";
import { ago } from "./util.js";

export default function Activity({ data, call, now }) {
  const items = data.history || [];
  return (
    <section className="card">
      <div className="card-head">
        <h2>Recent activity</h2>
        {items.length > 0 && <button className="ghost small" onClick={() => call("/api/history/clear", "POST")}><Icon name="trash" size={16} /> Clear</button>}
      </div>
      {items.length === 0 && <p className="muted">Nothing yet. Turn the light on or off and it will show up here.</p>}
      <ol className="timeline">
        {items.map((h) => (
          <li key={h.t + h.text}>
            <span className="dot" aria-hidden="true" />
            <span className="t-text">{h.text}</span>
            <span className="t-time">{ago(now() - h.t)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
