import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'

// use the project's own typescript loader without starting a listener
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const { desktopReducer, getLayout, getPreset, initialDesktop } = await vite.ssrLoadModule('/src/utils/layout.ts')
await vite.close()

const defaults = ['terminal', 'lunar', 'relay', 'flyby', 'radar']
const all = [...defaults, 'signals']
const compact = ['terminal', 'lunar', 'relay']

test('preset boundaries prioritize short landscape', () => {
  assert.equal(getPreset(844, 390), 'short')
  assert.equal(getPreset(560, 520), 'short')
  assert.equal(getPreset(560, 560), 'phone')
  assert.equal(getPreset(561, 600), 'narrow')
  assert.equal(getPreset(820, 680), 'narrow')
  assert.equal(getPreset(1024, 1366), 'narrow')
  assert.equal(getPreset(821, 521), 'wide')
})

test('opening grid and selected reflows', () => {
  assert.deepEqual(initialDesktop, { open: defaults, maximized: null })
  assert.equal(getLayout(defaults, null, 'wide').areas, '"terminal terminal lunar" "terminal terminal relay" "flyby radar radar"')
  assert.equal(getLayout(defaults.slice(1), null, 'wide').areas, '"lunar relay" "flyby radar"')
  assert.equal(getLayout(all.slice(0, 4), null, 'wide').areas, '"terminal lunar" "terminal relay" "flyby flyby"')
  assert.equal(getLayout(all.slice(0, 4), null, 'narrow').areas, '"terminal terminal" "lunar relay" "flyby flyby"')
  assert.equal(getLayout(all, null, 'short').areas, '"terminal lunar" "terminal relay"')
  assert.equal(getLayout(all, null, 'phone').areas, '"terminal terminal" "lunar relay"')
})

test('the optional monitor fits beside radar and view 2 restores the opening layout', () => {
  const expanded = desktopReducer(initialDesktop, { type: 'launch', id: 'signals' })
  assert.deepEqual(expanded.open, all)
  assert.equal(getLayout(expanded.open, null, 'wide').areas, '"terminal terminal lunar" "terminal terminal relay" "flyby radar signals"')
  assert.equal(getLayout(expanded.open, null, 'narrow').areas, '"terminal terminal" "lunar relay" "flyby radar" "signals signals"')
  const instruments = desktopReducer(expanded, { type: 'view', key: '3' })
  assert.equal(getLayout(instruments.open, null, 'wide').areas, '"lunar lunar relay relay flyby flyby" "radar radar radar signals signals signals"')
  assert.deepEqual(desktopReducer(expanded, { type: 'view', key: '2' }), initialDesktop)
})

function checkCoverage({ visible, areas }) {
  if (!visible.length) return assert.equal(areas, 'none')
  const rows = [...areas.matchAll(/"([^"]+)"/g)].map(match => match[1].split(' '))
  assert.deepEqual([...new Set(rows.flat())], visible)
  for (const row of rows) assert.equal(row.length, rows[0].length)
  for (const id of visible) {
    const first = rows.findIndex(row => row.includes(id))
    const last = rows.findLastIndex(row => row.includes(id))
    const left = rows[first].indexOf(id)
    const right = rows[first].lastIndexOf(id)
    for (const row of rows.slice(first, last + 1)) {
      assert.equal(row.indexOf(id), left)
      assert.equal(row.lastIndexOf(id), right)
      assert.ok(row.slice(left, right + 1).every(cell => cell === id))
    }
  }
}

test('all window sets fill each preset and survive maximize, restore and close', () => {
  for (let mask = 0; mask < 2 ** all.length; mask++) {
    const open = all.filter((_, i) => mask & (1 << i))
    const desktop = { open, maximized: null }
    for (const preset of ['wide', 'narrow', 'short', 'phone']) {
      const eligible = ['phone', 'short'].includes(preset) ? compact : all
      const layout = getLayout(open, null, preset)
      assert.deepEqual(layout.visible, eligible.filter(id => open.includes(id)))
      checkCoverage(layout)
      for (const id of layout.visible) {
        const action = { type: 'toggle', id }
        const zoomed = desktopReducer(desktop, action)
        assert.deepEqual(getLayout(open, zoomed.maximized, preset), { visible: [id], areas: '"' + id + '"' })
        assert.deepEqual(desktopReducer(zoomed, action), desktop)
        const closed = desktopReducer(zoomed, { type: 'close', id })
        assert.deepEqual(closed, { open: open.filter(item => item !== id), maximized: null })
        assert.equal(desktopReducer(closed, action), closed)
      }
    }
  }
})

test('rotation clears an excluded maximization without reopening closed tiles', () => {
  const state = { open: ['lunar', 'signals'], maximized: 'signals' }
  const phone = desktopReducer(state, { type: 'resize', preset: 'phone' })
  assert.deepEqual(phone, { open: state.open, maximized: null })
  assert.deepEqual(getLayout(phone.open, phone.maximized, 'phone').visible, ['lunar'])
  assert.deepEqual(getLayout(phone.open, phone.maximized, 'wide').visible, state.open)
})

test('all close orders preserve registry order and end on an empty desktop', () => {
  function visit(state) {
    if (!state.open.length) return 1
    let total = 0
    for (const id of state.open) {
      const next = desktopReducer(state, { type: 'close', id })
      assert.deepEqual(next.open, state.open.filter(item => item !== id))
      total += visit(next)
    }
    return total
  }
  assert.equal(visit(initialDesktop), 120)
  assert.equal(visit({ open: all, maximized: null }), 720)
})

test('the launcher restores a closed window in order and toggles an open window', () => {
  const launch = { type: 'launch', id: 'relay' }
  const restored = desktopReducer({ open: ['lunar', 'signals'], maximized: 'signals' }, launch)
  assert.deepEqual(restored, { open: ['lunar', 'relay', 'signals'], maximized: null })
  const focused = desktopReducer(restored, launch)
  assert.equal(focused.maximized, 'relay')
  assert.deepEqual(desktopReducer(focused, launch), restored)
  assert.deepEqual(desktopReducer({ open: [], maximized: null }, launch).open, ['relay'])
})

test('view keys work from an empty desktop and respect phone visibility', () => {
  const empty = { open: [], maximized: null }
  const view = key => desktopReducer(empty, { type: 'view', key })
  assert.deepEqual(view('1'), { open: ['terminal'], maximized: null })
  assert.deepEqual(view('2'), initialDesktop)
  assert.deepEqual(getLayout(view('2').open, null, 'phone').visible, compact)
  assert.deepEqual(view('3'), { open: all.slice(1), maximized: null })
  assert.deepEqual(getLayout(view('3').open, null, 'phone').visible, ['lunar', 'relay'])
})

test('pressing the same view key restores closed tiles and clears maximization', () => {
  for (const key of ['1', '2', '3']) {
    const action = { type: 'view', key }
    const preset = desktopReducer(initialDesktop, action)
    for (const id of preset.open) {
      const closed = desktopReducer(preset, { type: 'close', id })
      const maximized = desktopReducer(preset, { type: 'toggle', id })
      assert.deepEqual(desktopReducer(closed, action), preset)
      assert.deepEqual(desktopReducer(maximized, action), preset)
    }
  }
})
