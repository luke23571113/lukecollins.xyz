import AppIcon, { type AppIconId } from './AppIcon'
import '../styles/window-bar.css'

type Props = {
  title: string
  icon: AppIconId
  name?: string
  maximized: boolean
  onToggle: () => void
  onClose: () => void
  paused?: boolean
  onPlayback?: () => void
}

export default function WindowBar({ title, icon, name = title, maximized, onToggle, onClose, paused, onPlayback }: Props) {
  const resizeLabel = `${maximized ? 'Restore' : 'Maximize'} ${name}`
  const playbackLabel = `${paused ? 'Play' : 'Pause'} animations (${name})`

  return (
    <header className="window-bar">
      <span className="window-title" onDoubleClick={onToggle} title={`Double-click to ${resizeLabel.toLowerCase()}`}>
        <AppIcon id={icon} />
        {title}
      </span>
      {onPlayback && (
        <button type="button" data-action="playback" onClick={onPlayback} aria-label={playbackLabel} title={playbackLabel}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path fill="currentColor" d={paused ? 'M4 2l10 6-10 6Z' : 'M3 2h4v12H3zM9 2h4v12H9z'} />
          </svg>
        </button>
      )}
      <button type="button" data-action="maximize" onClick={onToggle} aria-label={resizeLabel} title={resizeLabel}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path fill="none" stroke="currentColor" strokeWidth="2"
            d={maximized ? 'M2 6h8v8H2zM6 5V2h8v8h-3' : 'M3 3h10v10H3z'} />
        </svg>
      </button>
      <button type="button" data-action="close" onClick={onClose} aria-label={`Close ${name}`} title={`Close ${name}`}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path fill="none" stroke="currentColor" strokeWidth="2" d="M3 3l10 10M3 13L13 3" />
        </svg>
      </button>
    </header>
  )
}
