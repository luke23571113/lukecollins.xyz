import PixelName from './PixelName'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { commands, parseCommand, type Command } from '../utils/commands'
import { profile } from '../data/profile'
import { projects } from '../data/projects'
import '../styles/terminal.css'

type Entry = { input: string; command: Command | undefined }

const profileLabels = { github: 'GitHub', linkedin: 'LinkedIn' }

function ExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {label} <span aria-hidden="true">↗</span>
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
    case 'projects':
      return (
        <ul className="project-list" aria-label="Projects">
          {projects.map(project => (
            <li key={project.name}>
              <ExternalLink href={project.url} label={project.name} />
              <ul>
                {project.notes.map(note => <li key={note}>{note}</li>)}
              </ul>
            </li>
          ))}
        </ul>
      )
    case 'resume':
      return <ExternalLink href={profile.resume} label="Résumé (PDF)" />
    case 'github':
    case 'linkedin':
      return <ExternalLink href={profile[command]} label={profileLabels[command]} />
    default:
      return <p>Command not found. Type 'help' to see available commands.</p>
  }
}

function Prompt({ previous }: { previous?: Entry }) {
  return (
    <span className="prompt" aria-hidden="true">
      luke <strong>::</strong> <span className="directory">~</span>{' '}
      {previous && !previous.command && <span className="exit-code">127 </span>}
      <span className="chevron">»</span>
    </span>
  )
}

export default function Terminal({ revision, booting }: { revision: string; booting: boolean }) {
  const [input, setInput] = useState('')
  const [entries, setEntries] = useState<Entry[]>([])
  const [history, setHistory] = useState<string[]>([])
  const [position, setPosition] = useState(0)
  const draft = useRef('')
  const field = useRef<HTMLInputElement>(null)
  const scrollArea = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!booting && window.matchMedia('(pointer: fine)').matches) {
      field.current?.focus({ preventScroll: true })
    }
  }, [booting])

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
        {revision === '3' ? <PixelName /> : (
          <img src={revision === '1' ? '/images/name.svg' : '/images/pixel-name.svg'} alt="Luke Collins" />
        )}
      </h1>
      <p className="subtitle">{profile.subtitle}</p>
      {entries.length === 0 && <p className="welcome">Welcome aboard.</p>}
      <p>Type '<button onClick={() => run('help')}>help</button>' or tap a command.</p>
      <div className="shortcuts">
        <button onClick={() => run('about')}>about</button>
        <a href={profile.github} target="_blank" rel="noopener noreferrer">github</a>
        <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">linkedin</a>
      </div>

      <div role="log" aria-label="Command history" aria-live="polite">
        {entries.map((entry, index) => (
          <div className="entry" key={index}>
            <p><Prompt previous={entries[index - 1]} /> {entry.input}</p>
            <Output command={entry.command} run={run} />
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
            onKeyDown={recall}
          />
          {!input && <span className="cursor" />}
        </div>
      </form>
    </div>
  )
}
