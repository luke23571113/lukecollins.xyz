import { useEffect, useEffectEvent } from 'react'
import { desktopWindows, type WindowId } from '../data/windows'
import type { Program } from '../utils/commands'
import { eligible, type DesktopAction, type Preset, type ViewKey } from '../utils/layout'
import '../styles/launcher.css'

const views = [
  { key: '1', label: 'Full desktop' },
  { key: '2', label: 'Terminal only' },
  { key: '3', label: 'Instruments only' },
] as const

const programs = [
  { file: 'ship.sh', label: 'Ship viewer' },
  { file: 'jump.sh', label: 'Jump corridor' },
] as const

const icons = {
  terminal: <><rect x="2" y="4" width="20" height="16" /><path d="m6 9 3 3-3 3m6 0h5" /></>,
  lunar: <><circle cx="12" cy="12" r="7" /><ellipse cx="12" cy="12" rx="11.5" ry="3.2" transform="rotate(-25 12 12)" /><circle cx="19" cy="6" r="1.6" fill="currentColor" /></>,
  relay: <><path d="M3 8a9 9 0 0 0 13 13L3 8ZM9 15l5-5m1-5a4 4 0 0 1 4 4m-4-8a8 8 0 0 1 8 8" /><circle cx="14" cy="10" r="1" /></>,
  flyby: <><circle cx="13" cy="12" r="4" /><path d="M2 21C30 21 25 3 5 3m3-2L4 3l3 4" /></>,
  signals: <path d="M2 5h20M2 19h20M1 13h5l3-6 4 10 3-7 2 3h5" />,
  'ship.sh': <path d="M12 2 4 16v4l8-4 8 4v-4L12 2Zm0 0v14m-3 4v2m6-2v2" />,
  'jump.sh': <><path d="M7 3h10l5 9-5 9H7l-5-9z"/><path d="m8 8 4 4-4 4m5-8 4 4-4 4" /></>,
  commander: <path fill="currentColor" stroke="none" d="m12 1 10 17-10-5-10 5L12 1Zm0 15 9 4-2 2-7-3-7 3-2-2 9-4Z" />,
}

function Icon({ id }: { id: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {icons[id]}
    </svg>
  )
}

type Props = {
  preset: Preset
  open: WindowId[]
  maximized: WindowId | null
  enabled: boolean
  change: (action: DesktopAction) => void
  openProgram: (file: Program) => void
}

const menuStyle = new URLSearchParams(location.search).get('menu')

export default function Launcher({ preset, open, maximized, enabled, change, openProgram }: Props) {
  const windows = desktopWindows.filter(({ id }) => eligible(id, preset))
  const selected = windows.filter(({ id }) => open.includes(id))
  const hasTerminal = open.includes('terminal')
  let active: ViewKey | undefined
  if (!maximized) {
    if (selected.length === windows.length) active = '1'
    else if (hasTerminal && selected.length === 1) active = '2'
    else if (!hasTerminal && selected.length === windows.length - 1) active = '3'
  }

  const shortcut = useEffectEvent((event: KeyboardEvent) => {
    const key = event.key
    if (!enabled || (key !== '1' && key !== '2' && key !== '3')) return
    if (event.defaultPrevented || event.isComposing || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return
    const target = event.target
    if (target instanceof Element && target.closest('dialog, textarea, select, input:not(#command), [contenteditable]')) return
    // the terminal starts focused, so only take shortcuts at an empty prompt
    const prompt = document.querySelector<HTMLInputElement>('.terminal:not([hidden]) #command')
    if (prompt?.value || window.getSelection()?.toString()) return
    event.preventDefault()
    if (!event.repeat) change({ type: 'view', key })
  })

  useEffect(() => {
    window.addEventListener('keydown', shortcut, true)
    return () => window.removeEventListener('keydown', shortcut, true)
  }, [])

  const game = 'Start Minigame\nShip Commander · coming in v2'
  return (
    <nav className="launcher" aria-label="Workstation launcher"
      data-menu={menuStyle === 'outline' || menuStyle === 'retro' ? menuStyle : 'console'}>
      <div className="view-keys">
        {views.map(({ key, label }) => (
          <button key={key} aria-label={label} aria-keyshortcuts={key} aria-pressed={active === key}
            data-tip={label} onClick={() => change({ type: 'view', key })}>
            {key}
          </button>
        ))}
      </div>
      <div className="app-keys">
        {windows.map(({ id, title }) => {
          const name = id === 'terminal' ? 'terminal' : title
          const action = maximized === id ? 'Restore' : open.includes(id) ? 'Maximize' : 'Open'
          const label = `${action} ${name}`
          return (
            <button key={id} data-app={id} data-open={open.includes(id)} aria-label={label + ' window'}
              data-tip={label} onClick={() => change({ type: 'launch', id })}>
              <Icon id={id} />
            </button>
          )
        })}
      </div>
      <div className="program-keys">
        {programs.map(({ file, label }) => (
          <button key={file} data-app={file} aria-label={label} data-tip={label}
            onClick={() => openProgram(file)}>
            <Icon id={file} />
          </button>
        ))}
      </div>
      <button className="commander" aria-label={game} data-tip={game} aria-disabled="true"
        onClick={event => event.currentTarget.focus({ preventScroll: true })}>
        <Icon id="commander" />
      </button>
    </nav>
  )
}
