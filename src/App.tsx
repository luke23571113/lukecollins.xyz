import { useEffect, useState } from 'react'
import Boot from './components/Boot'
import GraphicsPanel from './components/GraphicsPanel'
import ProgramWindow from './components/ProgramWindow'
import Terminal from './components/Terminal'
import { desktopWindows } from './data/windows'
import type { Program } from './utils/commands'
import './styles/workstation.css'
import './styles/revisions.css'

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const version = new URLSearchParams(location.search).get('v')
const revision = version === '1' || version === '2' ? version : '3'

function PlaybackButton({ paused, toggle }: { paused: boolean; toggle: () => void }) {
  const label = paused ? 'Play animations' : 'Pause animations'
  return (
    <button className="playback" aria-label={label} title={label} onClick={toggle}>
      <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
        <path d={paused ? 'M4 2L16 9L4 16Z' : 'M4 3H7V15H4ZM11 3H14V15H11Z'} />
      </svg>
    </button>
  )
}

export default function App() {
  const [paused, setPaused] = useState(reducedMotion.matches)
  const [stage, setStage] = useState<number | null>(0)
  const [program, setProgram] = useState<Program>()
  const booting = stage !== null

  useEffect(() => {
    const phone = window.matchMedia('(max-width: 560px)').matches
    const times = phone ? [2200, 3120, 3980, 4380, 4700] : [2200, 2860, 3320, 3780, 4240]
    const timers = times.map((delay, index) =>
      window.setTimeout(() => setStage(index + 1), delay)
    )
    timers.push(window.setTimeout(() => setStage(null), 5000))
    return () => timers.forEach(timer => window.clearTimeout(timer))
  }, [])

  useEffect(() => {
    const syncMotion = () => setPaused(reducedMotion.matches)
    reducedMotion.addEventListener('change', syncMotion)
    return () => reducedMotion.removeEventListener('change', syncMotion)
  }, [])

  return (
    <>
      <main className={paused ? 'workstation paused' : 'workstation'} data-revision={revision}
        inert={booting} data-booting={booting || undefined}>
        {booting && <Boot reducedMotion={paused} />}
        {desktopWindows.map(({ id, title, label }, index) => {
          const waiting = booting && stage <= index
          if (id === 'terminal') {
            return (
              <section key={id} className="terminal frame" data-waiting={waiting} aria-label={label}>
                <header className="title-bar">
                  <span>{title}</span>
                  <PlaybackButton paused={paused} toggle={() => setPaused(!paused)} />
                </header>
                <Terminal revision={revision} paused={paused} enabled={!booting && !program} openProgram={setProgram} />
              </section>
            )
          }
          return (
            <figure key={id} className={`frame ${id}`} data-waiting={waiting} aria-label={label}>
              <figcaption>{title}</figcaption>
              <GraphicsPanel id={id} paused={paused} />
            </figure>
          )
        })}
      </main>
      {program && <ProgramWindow program={program} paused={paused} close={() => setProgram(undefined)} />}
    </>
  )
}
