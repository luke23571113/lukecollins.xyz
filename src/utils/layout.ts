import { desktopWindows, type WindowId } from '../data/windows'

export type Preset = 'wide' | 'narrow' | 'phone' | 'short'

type Desktop = {
  open: WindowId[]
  maximized: WindowId | null
}

export type ViewKey = '1' | '2' | '3'
export type DesktopAction =
  | { type: 'close' | 'toggle' | 'launch'; id: WindowId }
  | { type: 'view'; key: ViewKey }
  | { type: 'resize'; preset: Preset }

const order = desktopWindows.map(panel => panel.id)

export function viewWindows(key: ViewKey): WindowId[] {
  if (key === '1') return ['terminal']
  if (key === '2') return order.filter(id => id !== 'signals')
  return order.filter(id => id !== 'terminal')
}

export const initialDesktop: Desktop = { open: viewWindows('2'), maximized: null }

export function getPreset(width: number, height: number): Preset {
  if (width > height && height <= 520) return 'short'
  if (width <= 560) return 'phone'
  if (width <= height || width <= 820) return 'narrow'
  return 'wide'
}

export function eligible(id: WindowId, preset: Preset) {
  if (preset === 'phone' || preset === 'short') return id === 'terminal' || id === 'lunar' || id === 'relay'
  return true
}

export function desktopReducer(state: Desktop, action: DesktopAction): Desktop {
  const { open, maximized } = state
  if (action.type === 'view') return { open: viewWindows(action.key), maximized: null }
  if (action.type === 'resize') {
    // a smaller viewport can hide an instrument without closing it
    if (maximized && !eligible(maximized, action.preset)) return { open, maximized: null }
    return state
  }
  if (!open.includes(action.id)) {
    if (action.type !== 'launch') return state
    return { open: order.filter(id => id === action.id || open.includes(id)), maximized: null }
  }
  if (action.type === 'close') {
    return {
      open: open.filter(id => id !== action.id),
      maximized: maximized === action.id ? null : maximized,
    }
  }
  return { open, maximized: maximized === action.id ? null : action.id }
}

function rows(ids: WindowId[], preset: Preset): WindowId[][] {
  const [a, b, c, d, e, f] = ids
  if (!b) return [ids]

  if (preset === 'phone') return [[a, a], [b, c ?? b]]
  if (preset === 'narrow') {
    const result: WindowId[][] = []
    let i = 0
    if (a === 'terminal') {
      result.push([a, a])
      i++
    }
    for (; i < ids.length; i += 2) {
      result.push([ids[i], ids[i + 1] ?? ids[i]])
    }
    return result
  }

  if (f) return [[a, a, b], [a, a, c], [d, e, f]]
  if (e && a !== 'terminal') return [[a, a, b, b, c, c], [d, d, d, e, e, e]]
  if (e) return [[a, a, b], [a, a, c], [d, e, e]]
  if (d && a === 'terminal') return [[a, b], [a, c], [d, d]]
  if (d) return [[a, b], [c, d]]
  if (c) return [[a, b], [a, c]]
  return [[a, b]]
}

export function getLayout(open: WindowId[], maximized: WindowId | null, preset: Preset) {
  const available = order.filter(id => open.includes(id) && eligible(id, preset))
  const visible = maximized && available.includes(maximized) ? [maximized] : available
  const areas = visible.length
    ? rows(visible, preset).map(row => '"' + row.join(' ') + '"').join(' ')
    : 'none'
  return { visible, areas }
}
