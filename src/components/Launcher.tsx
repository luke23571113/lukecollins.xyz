import { useEffect, useEffectEvent } from 'react'
import { desktopWindows, type WindowId } from '../data/windows'
import type { Program } from '../utils/commands'
import { eligible, viewWindows, type DesktopAction, type Preset } from '../utils/layout'
import AppIcon from './AppIcon'
import '../styles/launcher.css'

const views = [
  { key: '1', label: 'Terminal only' },
  { key: '2', label: 'Full desktop' },
  { key: '3', label: 'Instruments only' },
] as const

const programs = [
  { file: 'ship.sh', label: 'Ship viewer' },
  { file: 'jump.sh', label: 'Jump corridor' },
] as const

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
  const active = maximized ? undefined : views.find(({ key }) => {
    const defaults = viewWindows(key)
    return windows.every(({ id }) => open.includes(id) === defaults.includes(id))
  })?.key

  const shortcut = useEffectEvent((event: KeyboardEvent) => {
    const key = event.key
    if (!enabled || (key !== '1' && key !== '2' && key !== '3')) return
    if (event.defaultPrevented || event.isComposing || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return
    const target = event.target
    if (target instanceof Element && target.closest('dialog, textarea, select, input:not(#command), [contenteditable]')) return
    // keep digits in the command being edited
    if (target instanceof HTMLInputElement && target.value) return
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
      <div className="view-keys" role="group" aria-label="Views">
        {views.map(({ key, label }) => (
          <button key={key} aria-label={label} aria-keyshortcuts={key} aria-pressed={active === key}
            data-tip={label} onClick={() => change({ type: 'view', key })}>
            {key}
          </button>
        ))}
      </div>
      <div className="app-dock" role="group" aria-label="Applications">
        <div className="app-keys">
          {windows.map(({ id, title }) => {
            const action = maximized === id ? 'Restore' : open.includes(id) ? 'Maximize' : 'Open'
            const label = `${action} ${title}`
            return (
              <button key={id} data-app={id} data-open={open.includes(id)} aria-label={label + ' window'}
                data-tip={label} onClick={() => change({ type: 'launch', id })}>
                <AppIcon id={id} />
              </button>
            )
          })}
        </div>
        <div className="program-keys">
          {programs.map(({ file, label }) => (
            <button key={file} data-app={file} aria-label={label} data-tip={label}
              onClick={() => openProgram(file)}>
              <AppIcon id={file} />
            </button>
          ))}
        </div>
      </div>
      <button className="commander" aria-label={game} data-tip={game} aria-disabled="true"
        onClick={event => event.currentTarget.focus({ preventScroll: true })}>
        <AppIcon id="commander" />
      </button>
    </nav>
  )
}
