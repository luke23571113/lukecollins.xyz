// the same order drives boot and tile placement
export const desktopWindows = [
  { id: 'terminal', title: 'visitor@luke: ~', label: 'Personal terminal' },
  { id: 'lunar', title: 'lunar orbit', label: 'Green moon and red formation orbiting a blue planet' },
  { id: 'relay', title: 'downlink', label: 'Satellite transmitting to the planet below' },
  {
    id: 'flyby',
    title: 'gravity assist',
    label: 'Gravity assist with a solid green trail, dotted predicted path and a diamond at periapsis, the closest approach to the planet',
  },
  { id: 'signals', title: 'signal monitor', label: 'Signal monitor' },
] as const

export type WindowId = (typeof desktopWindows)[number]['id']
