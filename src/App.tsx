import { useEffect, useState } from 'react'
import GraphicsPanel from './components/GraphicsPanel'
import Terminal from './components/Terminal'
import './styles/revisions.css'

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const version = new URLSearchParams(location.search).get('v')
const revision = version === '1' || version === '2' ? version : '3'

export default function App() {
  const [paused, setPaused] = useState(reducedMotion.matches)

  useEffect(() => {
    const syncMotion = () => setPaused(reducedMotion.matches)
    reducedMotion.addEventListener('change', syncMotion)
    return () => reducedMotion.removeEventListener('change', syncMotion)
  }, [])

  return (
    <main className={paused ? 'workstation paused' : 'workstation'} data-revision={revision}>
      <section className="terminal frame" aria-label="Personal terminal">
        <header className="title-bar">
          <span>visitor@luke: ~</span>
          <button
            className="playback"
            aria-label={paused ? 'Play animations' : 'Pause animations'}
            title={paused ? 'Play animations' : 'Pause animations'}
            onClick={() => setPaused(!paused)}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
              <path d={paused ? 'M4 2L16 9L4 16Z' : 'M4 3H7V15H4ZM11 3H14V15H11Z'} />
            </svg>
          </button>
        </header>
        <Terminal revision={revision} />
      </section>
      <GraphicsPanel paused={paused} />
    </main>
  )
}
