import { useEffect, useRef, useState } from 'react'
import Boot from './components/Boot'
import GraphicsPanel from './components/GraphicsPanel'
import Launcher from './components/Launcher'
import ProgramWindow from './components/ProgramWindow'
import Terminal from './components/Terminal'
import WindowBar from './components/WindowBar'
import useDesktop from './hooks/useDesktop'
import { desktopWindows } from './data/windows'
import type { Program } from './utils/commands'
import './styles/workstation.css'
import './styles/revisions.css'

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const version = new URLSearchParams(location.search).get('v')
const revision = version === '1' || version === '2' ? version : '3'

export default function App() {
  const [paused, setPaused] = useState(reducedMotion.matches)
  // reduced motion skips the boot sequence entirely
  const [stage, setStage] = useState<number | null>(reducedMotion.matches ? null : 0)
  const [program, setProgram] = useState<Program>()
  const booting = stage !== null
  const { desktop, visible, areas, preset, open, maximized, focusTerminal, initialView, change } = useDesktop(paused)
  const programTrigger = useRef<HTMLElement | null>(null)

  function openProgram(file: Program) {
    const trigger = document.activeElement
    if (trigger instanceof HTMLElement) {
      const touchInput = trigger.id === 'command' && !window.matchMedia('(pointer: fine)').matches
      programTrigger.current = touchInput ? trigger.closest('.screen') : trigger
      if (touchInput) trigger.blur()
    }
    setProgram(file)
  }

  useEffect(() => {
    if (program || !programTrigger.current) return
    programTrigger.current.focus({ preventScroll: true })
    programTrigger.current = null
  }, [program])

  useEffect(() => {
    if (reducedMotion.matches) return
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
      <main ref={desktop} tabIndex={-1} aria-label="Workstation"
        className={paused ? 'workstation paused' : 'workstation'}
        data-revision={revision} data-preset={preset} data-count={visible.length}
        data-terminal={visible.includes('terminal')} data-maximized={!!maximized || focusTerminal}
        inert={booting} data-booting={booting || undefined}>
        {booting && <Boot reducedMotion={paused} />}
        <Launcher preset={preset} open={open} maximized={maximized} enabled={!booting && !program}
          change={change} openProgram={openProgram} />
        <div className="window-grid" style={{ gridTemplateAreas: areas }}>
          {desktopWindows.map(({ id, title, label }, index) => {
            const hidden = !visible.includes(id)
            const waiting = booting && stage <= index
            const stopped = paused || hidden
            return (
              <section key={id} className={`${id} frame`} aria-label={label}
                data-window={id} data-waiting={waiting} hidden={hidden} style={{ gridArea: id }}>
                <WindowBar title={title} icon={id}
                  maximized={maximized === id}
                  onToggle={() => change({ type: 'toggle', id })} onClose={() => change({ type: 'close', id })}
                  paused={paused} onPlayback={id === visible[0] ? () => setPaused(!paused) : undefined} />
                {id === 'terminal'
                  ? <Terminal revision={revision} paused={stopped} enabled={!booting && !program && !hidden}
                      onTerminalOnly={initialView ? () => change({ type: 'view', key: '1' }) : undefined}
                      openProgram={openProgram} />
                  : <GraphicsPanel id={id} paused={stopped} />}
              </section>
            )
          })}
        </div>
      </main>
      {program && <ProgramWindow program={program} paused={paused} close={() => setProgram(undefined)} />}
    </>
  )
}
