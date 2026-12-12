import Icon from "./Icons.jsx";
import { ago } from "./util.js";

export default function Activity({ data, call, now }) {
  const items = data.history || [];
  return (
    <section className="sheet">
      <div className="sheet-head">
        <h2>Activity</h2>
        {items.length > 0 && <button className="btn quiet" onClick={() => call("/api/history/clear", "POST")}><Icon name="trash" size={16} /> Clear</button>}
      </div>
      {items.length === 0 && <p className="muted">Nothing here yet. Switch the light and every change will be listed.</p>}
      <ol className="log-list">
        {items.map((h) => (
          <li key={h.t + h.text}>
            <span className="log-text">{h.text}</span>
            <time className="muted">{ago(now() - h.t)}</time>
          </li>
        ))}
      </ol>
    </section>
  );
}
