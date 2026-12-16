export const commands = [
  { name: 'help', description: 'List commands', details: 'Use help <command> for details. Try help ls.' },
  { name: 'about', description: 'Meet Luke', details: 'Read about Luke’s studies and interests.' },
  { name: 'projects', description: 'Browse projects', details: 'List projects with short descriptions and links to explore them.' },
  { name: 'resume', description: 'Open resume (PDF)', details: 'Open the resume in a new tab. You can also type ./resume.pdf.' },
  { name: 'github', description: 'View my code', details: 'Show a link to Luke’s GitHub profile.' },
  { name: 'linkedin', description: 'Connect with me', details: 'Show a link to Luke’s LinkedIn profile.' },
  { name: 'clear', description: 'Clear the terminal', details: 'Clear the screen. Previous commands are still available with the arrow keys.' },
  { name: 'open', description: 'Open a file', details: 'Use open <file> to launch a program or open resume.pdf in a new tab. Try open ship.sh.' },
  { name: 'ls', description: 'List files', details: 'ls [-la] lists files in ~. Use -l for permissions and sizes, -a for hidden files, or -la for both.' },
  { name: 'sh', description: 'Run a file', details: 'Run sh <file> or ./<file>. Try sh ship.sh to inspect a spacecraft or sh jump.sh to steer through a jump corridor.' },
] as const

export const files = [
  { name: 'ship.sh', size: '8K' },
  { name: 'jump.sh', size: '4K' },
  { name: 'resume.pdf', size: '127K' },
  { name: '.secret.sh', size: '0' },
] as const

export type Program = Exclude<(typeof files)[number]['name'], 'resume.pdf'>
type CommandName = (typeof commands)[number]['name']
export type Command =
  | { name: 'help'; topic?: string }
  | { name: 'ls'; all: boolean; long: boolean }
  | { name: 'run'; file: Program }
  | { name: 'error'; message: string }
  | { name: Exclude<CommandName, 'help' | 'ls'> }

export function parseCommand(input: string): Command {
  const value = input.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const [name, ...args] = value.split(/\s+/)
  if (name === 'help' || value.startsWith('help+')) {
    return { name: 'help', topic: value.slice(4).trim().replace(/^\+\s*/, '') }
  }
  if (name === 'ls') {
    for (const arg of args) {
      if (!/^-[al]+$/.test(arg) && arg !== '.' && arg !== '~') {
        return { name: 'error', message: `ls: unknown argument '${arg}'. Try 'help ls'.` }
      }
    }
    return { name: 'ls', all: args.some(arg => arg.includes('a')), long: args.some(arg => arg.includes('l')) }
  }
  if (/^(?:\.\/)?resume(?:\.pdf)?$/.test(value)) return { name: 'resume' }

  const file = value.replace(/^(?:sh|open)\s+/, '').replace(/^\.\//, '')
  const match = files.find(entry => entry.name === file)
  if (name === 'open' && match?.name === 'resume.pdf') return { name: 'resume' }
  if (match && match.name !== 'resume.pdf') return { name: 'run', file: match.name }
  if (name === 'open' && args.length) return { name: 'error', message: "File not found. Type 'ls' to list files." }
  if (name === 'sh' && args.length) return { name: 'error', message: "Can't run that file. Type 'ls' to list files." }
  const cmd = commands.find(cmd => cmd.name === value)
  if (cmd && cmd.name !== 'help' && cmd.name !== 'ls') return { name: cmd.name }
  return { name: 'error', message: "Command not found. Type 'help' to see available commands." }
}
