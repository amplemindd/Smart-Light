// Deewar ka asli rocker switch
export default function WallSwitch({ on, onToggle }) {
  return (
    <div className={"plate" + (on ? " is-on" : "")}>
      <span className="screw top" aria-hidden="true" />
      <button className="rocker" role="switch" aria-checked={on} aria-label="Light switch" onClick={onToggle}>
        <span className="paddle">
          <span className="led" aria-hidden="true" />
          <span className="mark" aria-hidden="true">{on ? "ON" : "OFF"}</span>
        </span>
      </button>
      <span className="screw bottom" aria-hidden="true" />
    </div>
  );
}
