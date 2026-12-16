import { blue, dim, ice, mid, path, red, ring, simulate, tau, type Context, type Point } from './drawing'

const { sin, cos } = Math

function grid(ctx: Context, x: number, y: number, w: number, h: number, cols: number, rows: number) {
  for (let i = 0; i <= cols; i++) {
    const px = x + w * i / cols
    path(ctx, [[px, y], [px, y + h]], dim, .85)
  }
  for (let i = 0; i <= rows; i++) {
    const py = y + h * i / rows
    path(ctx, [[x, py], [x + w, py]], dim, .85)
  }
}

type Signal = { phase: number; frequency: number; samples: number[] }

function sample(signal: Signal, dt: number, channel: number) {
  signal.frequency += (6.6 + channel * 2.6 - signal.frequency) * dt * 5
  signal.phase += signal.frequency * dt
  const a = signal.phase
  signal.samples.push(62 + (22 + 14 * cos(.32 * a)) * sin(a) + 4 * sin(a * 4))
  if (signal.samples.length > 308) signal.samples.shift()
}

export function createMonitor() {
  const signal: Signal = { phase: 0, frequency: 6.6, samples: [] }
  for (let i = 0; i < 308; i++) sample(signal, 1 / 60, 0)
  return simulate(signal, sample, drawMonitor)
}

function scope(ctx: Context, t: number, channel: number, samples: number[]) {
  grid(ctx, 12, 12, 288, 100, 16, 6)
  path(ctx, [[12, 62], [300, 62]], mid)
  for (let i = 12; i <= 300; i += 6) path(ctx, [[i, 59], [i, 65]], blue)
  const trace = (offset: number, gain: number) => Array.from({ length: 289 }, (_, i): Point =>
    [12 + i, 62 + (samples[i + offset] - 62) * gain])
  path(ctx, trace(0, .58), mid, 1.4)
  path(ctx, trace(19, 1), blue, 1.9)
  const scan = Math.round(144 + 142 * sin(.68 * t))
  path(ctx, [[12 + scan, 12], [12 + scan, 112]], red)
  ctx.fillStyle = red
  ctx.fillRect(9 + scan, samples[scan + 19] - 3, 6, 6)

  grid(ctx, 12, 125, 288, 63, 16, 3)
  for (let i = 0; i < 72; i++) {
    const envelope = cos(i * (.08 + .03 * channel) + sin(t) * .48 + 1.5) ** 8
    const h = 3 + 36 * envelope + (10 + 8 * sin(i * 13 + 4 * t)) * Math.abs(cos(i * 2 - t))
    ctx.fillStyle = h > 36 ? blue : mid
    ctx.fillRect(13 + i * 4, 188 - h, 2.6, h)
    ctx.fillStyle = h > 42 ? red : ice
    ctx.fillRect(13 + i * 4, 184 - h, 2.6, 2)
  }
}

function phasePlot(ctx: Context, t: number, channel: number) {
  for (const r of [17, 34, 51]) ring(ctx, 0, 0, r, dim)
  for (let i = 0; i < 60; i++) {
    const inner = i % 15 === 0 ? 0 : i % 5 === 0 ? 48 : 53
    path(ctx, [[0, inner], [0, 56]], i % 5 ? mid : blue, 1.1)
    ctx.rotate(tau / 60)
  }
  const points = Array.from({length: 241}, (_, i): Point => {
    const a = tau * i / 240
    return [39 * sin(3 * a + t), 30 * cos((2 + channel) * a)]
  })
  ctx.rotate(t * .26)
  path(ctx, points, blue, 1.5)
  const [x, y] = points[Math.floor(t * 83) % 240]
  ctx.fillStyle = red
  ctx.fillRect(x - 3, y - 3, 6, 6)
}

function drawMonitor(ctx: Context, w: number, t: number, signal: Signal, channel: number) {
  // stack the instruments below the scope in a tall tile
  const stacked = w < 292
  const panelWidth = stacked ? w : Math.min(w * .46, 270)
  const panelHeight = stacked ? 100 : 200
  ctx.save()
  ctx.scale((stacked ? w : w - panelWidth) / 312, panelHeight / 200)
  scope(ctx, t, channel, signal.samples)
  ctx.restore()

  ctx.translate(w - panelWidth, 200 - panelHeight)
  const sx = panelWidth / 256
  const sy = panelHeight / 200
  const radiusScale = Math.min(sx, sy)
  ctx.save()
  ctx.translate(67 * sx, 68 * sy)
  ctx.scale(radiusScale, radiusScale)
  phasePlot(ctx, t, channel)
  ctx.restore()

  ctx.scale(sx, sy)
  ctx.translate(-304, 0)
  for (let row = 0; row < 3; row++) {
    const y = 12 + row * 39
    grid(ctx, 442, y, 106, 32, 6, 2)
    const trace = Array.from({ length: 107 }, (_, x): Point => {
      const p = x * .12 + t * (2 + row) + channel
      const v = [sin(p) * cos(2 * p), Math.tanh(4 * sin(.78 * p)), cos(p) ** 8 * 2 - 1][row]
      return [442 + x, y + 16 + 10 * v + 2 * sin(7 * p)]
    })
    path(ctx, trace, row === 1 ? ice : blue, 1.3)
  }
  for (let row = 0; row < 5; row++) {
    const level = 11 + 4 * sin(t * 2 + row * 5 + channel) + 2 * cos(t * 6 - row)
    for (let i = 0; i < 19; i++) {
      ctx.fillStyle = i > level ? '#062a49' : i > 14 ? red : blue
      ctx.fillRect(317 + i * 7, 135 + row * 11, 5, 7)
    }
    for (let i = 0; i < 11; i++) {
      const bit = sin(i * 12.7 + row * 7.8 + Math.floor(t * 3) + channel)
      ctx.fillStyle = bit > .94 ? red : bit > .38 ? mid : '#062a49'
      ctx.fillRect(462 + i * 8, 135 + row * 11, 6, 7)
    }
  }
}
