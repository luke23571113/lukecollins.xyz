import { blue, ice, type Context, type Scene } from './drawing'

const bins = 401
const binsPerKHz = (bins - 1) / 100
const scansPerSecond = 16
const rows = 10 * scansPerSecond
const carriers = [42, 67, 24, 78]
const grid = '#12354a'
const scale = '#74a2b9'
const marker = '#ff8562'

// simulated 100 kHz passband, sampled every 250 Hz
function scan(levels: Float32Array, t: number, channel: number) {
  const { sin, cos } = Math
  const drift = carriers[channel] + 2.3 * sin(t * .54) + .7 * sin(t * 1.2) + .09 * sin(t * 5.1)
  const spacing = 2 + channel * .75
  const burst = sin(3 * t + channel) + .6 * sin(5 * t) > .12

  for (let i = 0; i < bins; i++) {
    levels[i] = -89 + 2 * sin(i * .07 + t) + 10 * (Math.random() + Math.random() - 1)
  }

  function band(center: number, width: number, power: number) {
    const first = Math.max(0, Math.floor(binsPerKHz * (center - 3 * width)))
    const last = Math.min(bins - 1, Math.ceil(binsPerKHz * (center + 3 * width)))
    for (let i = first; i <= last; i++) {
      const offset = (i / binsPerKHz - center) / width
      const level = power - 8 * offset ** 2 + (Math.random() - .5) * 3
      levels[i] = Math.max(levels[i], level)
    }
  }

  band(drift, .34, -17 + 4 * sin(t * 1.7))
  for (const side of [-1, 1]) {
    band(drift + side * spacing, .32, -38 + 5 * cos(t * 2.4))
    band(drift + side * spacing * 2, .28, -61 + 4 * sin(t * 3))
  }
  band(12 + channel * 4, .25, -51 + 3 * sin(t))
  band(82 - channel * 9 + 5 * cos(t * .76), .28, -40 + 8 * cos(t * 1.15) + 5 * sin(t * 8))
  band(28 + 19 * sin(.31 * t + channel), .22, -58 + 8 * sin(t * 3))
  if (burst) {
    const start = [56, 32, 62, 15][channel]
    for (let i = 0; i < 11; i++) band(start + i * .6, .24, -59 + Math.random() * 17)
  }
}

// use the same power scale for every row of the waterfall
const colors = [[0, 2, 8], [4, 28, 57], [0, 85, 152], [0, 186, 255], [161, 239, 255], [255, 185, 84]]
const palette = Array.from({ length: 101 }, (_, i) => {
  const j = Math.min(4, Math.floor(i / 20))
  const rgb = colors[j].map((v, k) => v + (colors[j + 1][k] - v) * (i / 20 - j))
  return Uint8ClampedArray.of(...rgb, 255)
})

export function createMonitor(): Scene {
  const history = document.createElement('canvas')
  history.width = bins
  history.height = rows
  const buffer = history.getContext('2d')!
  const waterfall = buffer.createImageData(bins, rows)
  const levels = new Float32Array(bins)
  const hold = new Float32Array(bins)
  let tuned = -1
  let last = 0
  let peak = 0
  let readout = ''

  function update(now: number, channel: number) {
    if (channel !== tuned || now < last || now - last > rows) {
      tuned = channel
      last = now - rows
      hold.fill(-100)
    }

    // scroll once per batch, including the full history on retune
    const pixels = waterfall.data
    pixels.copyWithin((now - last) * bins * 4, 0)
    while (last < now) {
      scan(levels, ++last / scansPerSecond, channel)
      const offset = (now - last) * bins
      peak = 0
      for (let i = 0; i < bins; i++) {
        if (levels[i] > levels[peak]) peak = i
        hold[i] = Math.max(levels[i], hold[i] - 1.8)
        const color = palette[Math.max(0, Math.min(100, Math.round((100 + levels[i]) * 1.1)))]
        pixels.set(color, (offset + i) * 4)
      }
      if (last % 4 === 0) {
        readout = `${(peak / binsPerKHz).toFixed(2)} kHz   ${levels[peak].toFixed(1)} dBFS`
      }
    }
    buffer.putImageData(waterfall, 0, 0)
  }

  return (ctx, width, time, channel) => {
    const h = ctx.canvas.clientHeight
    if (!h) return
    const now = Math.floor(time * scansPerSecond)
    if (now !== last || channel !== tuned) update(now, channel)
    ctx.scale(200 / h, 200 / h)
    drawMonitor(ctx, width * h / 200, h, channel, levels, hold, peak, history, readout)
  }
}

function drawMonitor(ctx: Context, w: number, h: number, channel: number,
  levels: Float32Array, hold: Float32Array, peak: number, history: HTMLCanvasElement, readout: string) {
  const font = Math.max(10, Math.min(16, Math.round(w / 54), Math.round(h / 11)))
  const pad = h < 100 ? 4 : Math.round(font * .7)
  const left = pad + font * 2.8
  const right = w - pad - font
  const top = Math.round(font * (h < 100 ? 1.4 : 1.7))
  const bottom = Math.round(h * .55)
  const split = bottom + Math.round(font * (h < 100 ? 1.3 : 1.65))
  const x = (khz: number) => left + (right - left) * khz / 100
  const y = (db: number) => top - db * (bottom - top) / 100

  ctx.font = `${font}px "MesloLGS NF", monospace`
  ctx.textBaseline = 'middle'
  ctx.fillStyle = blue
  ctx.fillText(`CH 0${channel + 1}`, pad, top / 2)
  ctx.textAlign = 'right'
  ctx.fillStyle = ice
  ctx.fillText(readout, w - pad, top / 2, w - 2 * pad - 4 * font)

  const gridStep = (bottom - top) / 5
  const labelInterval = 20 * Math.ceil(1.2 * font / gridStep)
  for (let db = -20; db >= -100; db -= 20) {
    ctx.fillStyle = grid
    ctx.fillRect(left, Math.round(y(db)), right - left, 1)
    ctx.fillStyle = scale
    if ((db + 20) % labelInterval === 0) ctx.fillText(String(db), left - 5, y(db))
  }
  ctx.textAlign = 'center'
  for (let f = 0; f <= 100; f += 2) {
    const px = Math.round(x(f))
    ctx.fillStyle = f % 10 ? scale : grid
    const start = f % 10 ? bottom - 2 : top
    ctx.fillRect(px, start, 1, bottom - start + 1)
    if (f % (w < 350 ? 20 : 10) === 0) {
      ctx.fillStyle = scale
      ctx.fillText(String(f), px, (bottom + split) / 2)
    }
  }

  function trace(data: Float32Array, color: string) {
    ctx.beginPath()
    for (let i = 0; i < bins; i++) ctx.lineTo(x(i / binsPerKHz), y(data[i]))
    ctx.strokeStyle = color
    ctx.stroke()
  }
  ctx.lineWidth = Math.max(1, font * .09)
  trace(hold, '#145886')
  trace(levels, blue)

  const px = x(peak / binsPerKHz)
  ctx.fillStyle = marker
  ctx.fillRect(Math.round(px), top, 1, bottom - top)
  ctx.beginPath()
  ctx.moveTo(px - 4, top)
  ctx.lineTo(px + 4, top)
  ctx.lineTo(px, top + 5)
  ctx.fill()

  const depth = h - split - pad
  if (depth <= 0) return
  ctx.drawImage(history, left, split, right - left, depth)
  if (depth < font) return
  ctx.textAlign = 'right'
  ctx.fillStyle = scale
  if (depth < font * 2.3) {
    ctx.fillText('10s', left - 5, split + depth / 2)
    return
  }
  ctx.fillText('0s', left - 5, split + font / 2)
  if (depth > font * 3) ctx.fillText('-5', left - 5, split + depth / 2)
  ctx.fillText('-10', left - 5, split + depth - font / 2)
}
