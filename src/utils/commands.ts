export const commands = [
  { name: 'help', alias: 'ls', description: 'List commands' },
  { name: 'about', description: 'Meet Luke' },
  { name: 'github', description: 'View my code' },
  { name: 'linkedin', description: 'Connect with me' },
  { name: 'clear', description: 'Clear the terminal' },
] as const

export type Command = (typeof commands)[number]['name']

export function parseCommand(input: string): Command | undefined {
  const value = input.trim().toLowerCase()
  return commands.find(cmd =>
    cmd.name === value || ('alias' in cmd && cmd.alias === value)
  )?.name
}
