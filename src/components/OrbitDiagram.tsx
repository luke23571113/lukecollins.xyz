export default function OrbitDiagram() {
  return (
    <svg className="orbit" viewBox="0 0 360 240" aria-hidden="true">
      <path d="M0 120H360M180 0V240" stroke="#aaa" strokeDasharray="8 5" />
      <path d="M172 120H188M180 112V128" stroke="#fff" />
      <g transform="rotate(-25 180 120)">
        <ellipse cx="180" cy="120" rx="166" ry="68" />
        <ellipse cx="180" cy="120" rx="127" ry="44" strokeDasharray="4 4" opacity=".75" />
        <circle className="satellite" r="3.5" />
        <circle className="satellite" r="3.5" />
      </g>
      <image href="/images/planet.webp" x="186" y="101" width="38" height="38" />
    </svg>
  )
}
