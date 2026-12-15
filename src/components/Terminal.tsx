import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { commands, parseCommand, type Command } from '../utils/commands'
import { profile } from '../data/profile'
import '../styles/terminal.css'

type Entry = { input: string; command: Command | undefined }

const profileLabels = { github: 'GitHub', linkedin: 'LinkedIn' }

function ProfileLink({ name, shortcut = false }: { name: keyof typeof profileLabels; shortcut?: boolean }) {
  return (
    <a href={profile[name]} target="_blank" rel="noopener noreferrer">
      {shortcut ? name : <>{profileLabels[name]} <span aria-hidden="true">↗</span></>}
    </a>
  )
}

function Output({ command, run }: { command?: Command; run: (name: string) => void }) {
  switch (command) {
    case 'help':
      return (
        <ul className="command-list">
          {commands.map(cmd => (
            <li key={cmd.name}>
              <button onClick={() => run(cmd.name)}>
                {cmd.name}{'alias' in cmd && ', ' + cmd.alias}
              </button>
              <span>{cmd.description}</span>
            </li>
          ))}
        </ul>
      )
    case 'about':
      return <p className="bio">{profile.about}</p>
    case 'resume':
      return (
        <a href={profile.resume} target="_blank" rel="noopener noreferrer">
          Résumé (PDF) <span aria-hidden="true">↗</span>
        </a>
      )
    case 'github':
    case 'linkedin':
      return <ProfileLink name={command} />
    default:
      return <p>Command not found. Type 'help' to see available commands.</p>
  }
}

const prompt = <span className="prompt" aria-hidden="true">visitor@luke:~$</span>

export default function Terminal({ revision }: { revision: string }) {
  const [input, setInput] = useState('')
  const [entries, setEntries] = useState<Entry[]>([])
  const [history, setHistory] = useState<string[]>([])
  const [position, setPosition] = useState(0)
  const draft = useRef('')
  const field = useRef<HTMLInputElement>(null)
  const scrollArea = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const area = scrollArea.current
    if (area) area.scrollTop = area.scrollHeight
  }, [entries])

  function run(value: string) {
    const text = value.trim()
    setInput('')
    if (!text) return

    const command = parseCommand(text)
    if (command === 'resume') {
      window.open(profile.resume, '_blank', 'noopener,noreferrer')
    }
    setEntries(command === 'clear' ? [] : [...entries, { input: text, command }])
    setHistory([...history, text])
    setPosition(history.length + 1)
    if (window.matchMedia('(pointer: fine)').matches) field.current?.focus()
  }

  function recall(event: KeyboardEvent<HTMLInputElement>) {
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
    <div className="screen" ref={scrollArea} onClick={event => {
      if (event.target === event.currentTarget && !window.getSelection()?.toString()) {
        field.current?.focus()
      }
    }}>
      <h1>
        {revision === '3' ? 'Luke Collins' : (
          <img src={revision === '1' ? '/images/name.svg' : '/images/pixel-name.svg'} alt="Luke Collins" />
        )}
      </h1>
      <p className="subtitle">{profile.subtitle}</p>
      {entries.length === 0 && <p className="welcome">Welcome aboard.</p>}
      <p>Type '<button onClick={() => run('help')}>help</button>' or tap a command.</p>
      <div className="shortcuts">
        <button onClick={() => run('about')}>about</button>
        <ProfileLink name="github" shortcut />
        <ProfileLink name="linkedin" shortcut />
      </div>

      <div role="log" aria-label="Command history" aria-live="polite">
        {entries.map((entry, index) => (
          <div className="entry" key={index}>
            <p>{prompt} {entry.input}</p>
            <Output command={entry.command} run={run} />
          </div>
        ))}
      </div>
      <form onSubmit={event => { event.preventDefault(); run(input) }}>
        <label htmlFor="command">{prompt}</label>
        <div className="input-area">
          <input
            id="command"
            ref={field}
            autoFocus={window.matchMedia('(pointer: fine)').matches}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-label="Terminal command"
            enterKeyHint="go"
            value={input}
            onChange={event => setInput(event.target.value)}
            onKeyDown={recall}
          />
          {!input && <span className="cursor" />}
        </div>
      </form>
    </div>
  )
}
