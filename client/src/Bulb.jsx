export default function Bulb({ on }) {
  return (
    <svg className={"bulb-art" + (on ? " on" : "")} viewBox="0 0 200 240" role="img" aria-label={on ? "Bulb is on" : "Bulb is off"}>
      <defs>
        <radialGradient id="halo" cx="50%" cy="42%" r="55%">
          <stop offset="0" stopColor="#ffd978" stopOpacity=".9" />
          <stop offset="1" stopColor="#ff9d3c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="glassOn" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="1" stopColor="#ffb54a" />
        </linearGradient>
        <linearGradient id="glassOff" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a4468" />
          <stop offset="1" stopColor="#222a47" />
        </linearGradient>
      </defs>
      <circle className="halo" cx="100" cy="95" r="98" fill="url(#halo)" />
      <path className="glass" fill={on ? "url(#glassOn)" : "url(#glassOff)"} d="M100 18c-38 0-66 27-66 64 0 22 10 36 22 50 8 9 12 18 12 30v6h64v-6c0-12 4-21 12-30 12-14 22-28 22-50 0-37-28-64-66-64z" />
      <path className="shine" d="M62 60c4-16 18-28 34-32" fill="none" strokeWidth="5" strokeLinecap="round" />
      <path className="filament" d="M84 166v-32l16 14 16-14v32" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect className="base" x="76" y="172" width="48" height="12" rx="4" />
      <rect className="base" x="80" y="188" width="40" height="12" rx="4" />
      <rect className="base" x="88" y="204" width="24" height="10" rx="5" />
    </svg>
  );
}
