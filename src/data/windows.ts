// the same order drives boot and tile placement
export const desktopWindows = [
  { id: 'terminal', title: 'terminal', label: 'Personal terminal' },
  { id: 'lunar', title: 'lunar orbit', label: 'Green moon and red formation orbiting a blue planet' },
  { id: 'relay', title: 'downlink', label: 'Satellite transmitting to the planet below' },
  {
    id: 'flyby',
    title: 'gravity assist',
    label: 'Gravity assist with a solid green trail, dotted predicted path and a diamond at periapsis, the closest approach to the planet',
  },
  { id: 'radar', title: 'radar', label: 'Radar scanning for incoming contacts as the ship flies through an asteroid field' },
  { id: 'signals', title: 'signal monitor', label: 'Signal monitor' },
] as const

export type WindowId = (typeof desktopWindows)[number]['id']
