import OrbitDiagram from './OrbitDiagram'
import '../styles/graphics.css'

export default function GraphicsPanel() {
  return (
    <aside className="instruments" aria-label="Lunar illustrations">
      <figure className="frame" aria-label="Moon in grazing sunlight">
        <div className="scene">
          <img className="moon" src="/images/moon.webp" alt="" />
        </div>
        <figcaption>moon</figcaption>
      </figure>
      <figure className="frame" aria-label="Orbital paths">
        <div className="scene"><OrbitDiagram /></div>
        <figcaption>orbit</figcaption>
      </figure>
      <figure className="frame" aria-label="Lunar crater contour scan">
        <div className="scene terrain">
          <img src="/images/topography.svg" alt="" />
          <span className="scan" />
        </div>
        <figcaption>terrain</figcaption>
      </figure>
    </aside>
  )
}
