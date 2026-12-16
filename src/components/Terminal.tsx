import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { profile } from '../data/profile'
import { parseCommand, type Program } from '../utils/commands'
import CommandOutput, { type Entry } from './CommandOutput'
import PixelName from './PixelName'
import Subtitle from './Subtitle'
import useTerminalViewport from '../hooks/useTerminalViewport'
import '../styles/terminal.css'

type Props = {
  revision: string
  paused: boolean
  enabled: boolean
  onTerminalOnly?: () => void
  openProgram: (program: Program) => void
}

const desktop = window.matchMedia('(pointer: fine)')
const editable = 'input, textarea, select, [contenteditable], dialog'

function Prompt({ previous }: { previous?: Entry }) {
  return (
    <span className="prompt" aria-hidden="true">
      guest@luke <strong>::</strong> <span className="directory">~</span>{' '}
      {previous?.command.name === 'error' && <span className="exit-code">127 </span>}
      <span className="chevron">»</span>
    </span>
  )
}

export default function Terminal({ revision, paused, enabled, onTerminalOnly, openProgram }: Props) {
  const [input, setInput] = useState('')
  const [entries, setEntries] = useState<Entry[]>([])
  const [history, setHistory] = useState<string[]>([])
  const [position, setPosition] = useState(0)
  const draft = useRef('')
  const started = useRef(false)
  const { screen, field, cursor, syncCursor, followPrompt } = useTerminalViewport(input, position)

  useEffect(() => {
    const command = field.current
    if (!enabled || !command) return

    const focusPrompt = () => command.focus({ preventScroll: true })

    function handleClick(event: MouseEvent) {
      const target = event.target
      if (!(target instanceof Element) || event.defaultPrevented) return
      if (target.closest(editable) || target.closest('a, label, button')) return
      if (window.getSelection()?.toString()) return
      if (desktop.matches) focusPrompt()
      else if (screen.current?.contains(target)) {
        focusPrompt()
        followPrompt()
      }
    }

    // changing focus during keydown can lose the first character
    const insertText = (text: string) => {
      focusPrompt()
      const { selectionStart, selectionEnd, value } = command
      command.setRangeText(text, selectionStart ?? value.length, selectionEnd ?? value.length, 'end')
      setInput(command.value)
      syncCursor()
    }

    function handleTyping(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.key.length !== 1) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target
      if (target instanceof Element && target.closest(editable)) return
      if (event.key === ' ' && target instanceof Element && target.closest('button, a')) return
      event.preventDefault()
      insertText(event.key)
    }

    function handlePaste(event: ClipboardEvent) {
      if (event.defaultPrevented || (event.target instanceof Element && event.target.closest(editable))) return
      const text = event.clipboardData?.getData('text/plain')
      if (!text) return
      event.preventDefault()
      insertText(text)
    }

    if (!started.current && desktop.matches && document.activeElement === document.body) focusPrompt()
    started.current = true
    document.addEventListener('click', handleClick)
    document.addEventListener('keydown', handleTyping)
    document.addEventListener('paste', handlePaste)
    return () => {
      document.removeEventListener('click', handleClick)
      document.removeEventListener('keydown', handleTyping)
      document.removeEventListener('paste', handlePaste)
    }
  }, [enabled])

  function run(value: string) {
    const text = value.trim()
    setInput('')
    if (!text) return

    const command = parseCommand(text)
    if (command.name === 'run') openProgram(command.file)
    if (command.name === 'resume') {
      window.open(profile.resume, '_blank', 'noopener,noreferrer')
    }
    const hint = command.name === 'help' && !command.topic && !history.some(item => item.toLowerCase() === 'help')
    setEntries(command.name === 'clear' ? [] : [...entries, { input: text, command, hint }])
    setHistory([...history, text])
    setPosition(history.length + 1)
    if (desktop.matches && command.name !== 'run') field.current?.focus({ preventScroll: true })
  }

  function recall(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()

    // preserve an unfinished command while browsing history
    if (position === history.length) draft.current = input
    const step = event.key === 'ArrowUp' ? -1 : 1
    const next = Math.min(history.length, Math.max(0, position + step))
    setPosition(next)
    setInput(history[next] ?? draft.current)
  }

  return (
    <div className="screen" ref={screen} tabIndex={0} role="region" aria-label="Terminal transcript">
      <header className="identity">
        <h1>
          {revision === '3' ? <PixelName paused={paused} /> : (
            <img src={revision === '1' ? '/images/name.svg' : '/images/pixel-name.svg'} alt="Luke Collins" />
          )}
        </h1>
        <Subtitle />
        <div className="divider" aria-hidden="true" />
      </header>
      {entries.length === 0 && (
        <p className="welcome">
          Welcome aboard.
          {onTerminalOnly && history.length === 0 && (
            <button className="view-hint" onClick={onTerminalOnly}>
              Press <kbd>1</kbd> for terminal-only view.
            </button>
          )}
        </p>
      )}
      <p className="command-hint">Type '<button onClick={() => run('help')}>help</button>' or tap a command.</p>
      <div className="shortcuts">
        <span>
          <button onClick={() => run('about')}>about</button>
          <button onClick={() => run('projects')}>projects</button>
        </span>
        <span>
          <a href={profile.github} target="_blank" rel="noopener noreferrer">github</a>
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">linkedin</a>
          <a href={profile.resume} target="_blank" rel="noopener noreferrer">resume</a>
        </span>
      </div>

      <div className="divider dashed" aria-hidden="true" />
      <div role="log" aria-label="Command history" aria-live="polite">
        {entries.map((entry, index) => (
          <div className="entry" key={index}>
            <p><Prompt previous={entries[index - 1]} /> {entry.input}</p>
            <CommandOutput entry={entry} run={run} />
          </div>
        ))}
      </div>
      <form onSubmit={event => { event.preventDefault(); run(input) }}>
        <label htmlFor="command"><Prompt previous={entries.at(-1)} /></label>
        <div className="input-area">
          <input
            id="command"
            ref={field}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-label="Terminal command"
            enterKeyHint="go"
            value={input}
            onChange={event => setInput(event.target.value)}
            onSelect={syncCursor}
            onFocus={syncCursor}
            onScroll={syncCursor}
            onKeyDown={recall}
          />
          <span ref={cursor} className="cursor" aria-hidden="true" />
        </div>
      </form>
    </div>
  )
}
