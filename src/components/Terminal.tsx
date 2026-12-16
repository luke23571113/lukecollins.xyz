import PixelName from './PixelName'
import ProgramWindow from './ProgramWindow'
import Subtitle from './Subtitle'
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { commands, files, parseCommand, type Command, type Program } from '../utils/commands'
import { profile } from '../data/profile'
import { projects } from '../data/projects'
import '../styles/terminal.css'

type Entry = { input: string; command: Command; hint: boolean }

const profileLabels = { github: 'GitHub', linkedin: 'LinkedIn' }
const desktop = window.matchMedia('(min-width: 561px) and (pointer: fine)')

function ExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {label} <span aria-hidden="true">↗</span>
    </a>
  )
}

function Output({ entry, run }: { entry: Entry; run: (name: string) => void }) {
  const { command, hint } = entry
  switch (command.name) {
    case 'run':
      return null
    case 'help': {
      if (command.topic) {
        const topic = commands.find(cmd => cmd.name === command.topic)
        return <p>{topic?.details ?? "No help for that command. Type 'help' to list commands."}</p>
      }
      return (
        <>
          <ul className="command-list">
            {commands.map(cmd => (
              <li key={cmd.name}>
                <button onClick={() => run(cmd.name)}>{cmd.name}</button>
                <span>{cmd.description}</span>
              </li>
            ))}
          </ul>
          <p className="file-hint">Try <button onClick={() => run('help ls')}>help ls</button> for details.</p>
          {hint && <p className="secret-hint">Try to find the hidden file.</p>}
        </>
      )
    }
    case 'ls':
      return (
        <>
          <ul className={command.long ? 'file-list long' : 'file-list'}>
            {files.filter(file => command.all || !file.name.startsWith('.')).map(file => (
              <li key={file.name}>
                {command.long && <span>{file.name === 'resume.pdf' ? '-rw-r--r--' : '-rwxr-xr-x'}  luke {file.size.padStart(4)} </span>}
                {file.name === 'resume.pdf'
                  ? <ExternalLink href={profile.resume} label={file.name} />
                  : <button onClick={() => run(`sh ${file.name}`)}>{file.name}</button>}
              </li>
            ))}
          </ul>
          <p className="file-hint">Type 'sh ship.sh' or tap a file.</p>
        </>
      )
    case 'open':
    case 'sh':
      return <p>Run '{command.name} &lt;file&gt;' or type 'ls' to list files.</p>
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
      return <ExternalLink href={profile.resume} label="Resume (PDF)" />
    case 'github':
    case 'linkedin':
      return <ExternalLink href={profile[command.name]} label={profileLabels[command.name]} />
    case 'error':
      return <p>{command.message}</p>
  }
}

function Prompt({ previous }: { previous?: Entry }) {
  return (
    <span className="prompt" aria-hidden="true">
      luke <strong>::</strong> <span className="directory">~</span>{' '}
      {previous?.command.name === 'error' && <span className="exit-code">127 </span>}
      <span className="chevron">»</span>
    </span>
  )
}

export default function Terminal({ revision, booting, paused }: { revision: string; booting: boolean; paused: boolean }) {
  const [input, setInput] = useState('')
  const [entries, setEntries] = useState<Entry[]>([])
  const [history, setHistory] = useState<string[]>([])
  const [position, setPosition] = useState(0)
  const [program, setProgram] = useState<Program>()
  const draft = useRef('')
  const field = useRef<HTMLInputElement>(null)
  const cursor = useRef<HTMLSpanElement>(null)
  const scrollArea = useRef<HTMLDivElement>(null)

  function syncCursor() {
    const command = field.current
    const block = cursor.current
    if (!command || !block) return
    const index = command.selectionStart ?? command.value.length
    block.hidden = index !== command.selectionEnd
    block.style.left = `calc(${index}ch - ${command.scrollLeft}px)`
    block.textContent = command.value.charAt(index)
  }

  useLayoutEffect(syncCursor, [input])

  useEffect(() => {
    const command = field.current
    if (booting || program || !command) return

    function focusPrompt() {
      command?.focus({ preventScroll: true })
      const area = scrollArea.current
      if (area) area.scrollTop = area.scrollHeight
    }

    function handleClick(event: MouseEvent) {
      const target = event.target
      if (!(target instanceof Element) || event.defaultPrevented) return
      if (target.closest('input, textarea, select, [contenteditable], a, label')) return
      if (window.getSelection()?.toString()) return
      if (target.closest('button') && (!desktop.matches || event.detail === 0)) return
      if (desktop.matches || target.closest('.terminal')) focusPrompt()
    }

    function handleTyping(event: KeyboardEvent) {
      if (!desktop.matches || event.defaultPrevented || event.isComposing) return
      if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return
      const target = event.target
      if (target instanceof Element) {
        if (target.closest('input, textarea, select, [contenteditable]')) return
        if (event.key === ' ' && target.closest('button, a')) return
      }
      // let the browser insert the first character
      focusPrompt()
    }

    if (desktop.matches) focusPrompt()
    document.addEventListener('click', handleClick)
    document.addEventListener('keydown', handleTyping)
    return () => {
      document.removeEventListener('click', handleClick)
      document.removeEventListener('keydown', handleTyping)
    }
  }, [booting, program])

  useEffect(() => {
    const area = scrollArea.current
    if (area) area.scrollTop = area.scrollHeight
  }, [entries])

  function run(value: string) {
    const text = value.trim()
    setInput('')
    if (!text) return

    const command = parseCommand(text)
    if (command.name === 'run') {
      field.current?.blur()
      setProgram(command.file)
    }
    if (command.name === 'resume') {
      window.open(profile.resume, '_blank', 'noopener,noreferrer')
    }
    const hint = command.name === 'help' && !command.topic && !history.some(item => item.toLowerCase() === 'help')
    setEntries(command.name === 'clear' ? [] : [...entries, { input: text, command, hint }])
    setHistory([...history, text])
    setPosition(history.length + 1)
    if (desktop.matches && command.name !== 'run') field.current?.focus()
  }

  function recall(event: ReactKeyboardEvent<HTMLInputElement>) {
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
    <div className="screen" ref={scrollArea}>
      <h1>
        {revision === '3' ? <PixelName paused={paused} /> : (
          <img src={revision === '1' ? '/images/name.svg' : '/images/pixel-name.svg'} alt="Luke Collins" />
        )}
      </h1>
      <Subtitle />
      {entries.length === 0 && <p className="welcome">Welcome aboard.</p>}
      <p>Type '<button onClick={() => run('help')}>help</button>' or tap a command.</p>
      <div className="shortcuts">
        <button onClick={() => run('about')}>about</button>
        <button onClick={() => run('projects')}>projects</button>
        <a href={profile.github} target="_blank" rel="noopener noreferrer">github</a>
        <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">linkedin</a>
      </div>

      <div role="log" aria-label="Command history" aria-live="polite">
        {entries.map((entry, index) => (
          <div className="entry" key={index}>
            <p><Prompt previous={entries[index - 1]} /> {entry.input}</p>
            <Output entry={entry} run={run} />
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
      {program && <ProgramWindow program={program} paused={paused} close={() => setProgram(undefined)} />}
    </div>
  )
}
