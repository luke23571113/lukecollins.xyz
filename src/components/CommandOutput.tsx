import { profile } from '../data/profile'
import { projects } from '../data/projects'
import { commands, files, type Command } from '../utils/commands'

export type Entry = { input: string; command: Command; hint: boolean }

const profileLabels = { github: 'GitHub', linkedin: 'LinkedIn' }

function ExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {label} <span aria-hidden="true">↗</span>
    </a>
  )
}

export default function CommandOutput({ entry, run }: { entry: Entry; run: (name: string) => void }) {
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
