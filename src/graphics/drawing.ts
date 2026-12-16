export type Context = CanvasRenderingContext2D
export type Point = [number, number]
export type Scene = (ctx: Context, width: number, time: number, channel: number) => void

export const blue = '#00baff'
export const mid = '#0079de'
export const dim = '#094981'
export const green = '#53ee98'
export const ice = '#a2ecff'
export const red = '#ff3838'
export const tau = Math.PI * 2

export function path(ctx: Context, points: Point[], color = blue, weight = 1, fill?: string) {
  ctx.beginPath()
  for (const [x, y] of points) ctx.lineTo(x, y)
  if (fill) {
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
  }
  ctx.strokeStyle = color
  ctx.lineWidth = weight
  ctx.stroke()
}

export function ring(ctx: Context, x: number, y: number, radius: number, color = blue, weight = 1) {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, tau)
  ctx.strokeStyle = color
  ctx.lineWidth = weight
  ctx.stroke()
}

// keep a minimum field of view as a tile becomes tall
export function spaceView(ctx: Context, width: number, time: number, minWidth: number) {
  const scale = Math.min(1, width / minWidth)
  const w = width / scale
  const h = 200 / scale
  ctx.scale(scale, scale)
  for (let i = 1; i < w * h / 1200; i++) {
    const depth = (i % 4 + 1) / 4
    const x = (i * 123.47 + 6 * Math.sin(time * .28) * depth) % w
    const y = (i ** 2 * 35.21) % h
    ctx.fillStyle = i % 9 === 0 ? blue : dim
    ctx.fillRect(x, y, 1 + depth, 1 + depth)
  }
  return { w, h }
}

// orthographic projection, skipping the far hemisphere
export function globe(ctx: Context, x: number, y: number, r: number, spin: number,
  pitch: number, tilt: number, divisions = 16, progress = 1, color?: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ring(ctx, 0, 0, r, color ?? blue, 1.6)
  ctx.fillStyle = '#00030a'
  ctx.fill()
  const cp = Math.cos(pitch), sp = Math.sin(pitch)
  const step = tau / divisions
  const samples = Math.max(36, Math.ceil(r))
  ctx.beginPath()
  function segment(lat: number, lon: number, start: boolean) {
    const a = r * Math.cos(lat)
    const px = a * Math.sin(lon)
    const py = r * Math.sin(lat)
    const pz = a * Math.cos(lon)
    const sy = cp * py - sp * pz
    if (start || sp * py + cp * pz < 0) ctx.moveTo(px, sy)
    else ctx.lineTo(px, sy)
  }
  for (let i = 0; i < divisions; i++) {
    const length = Math.min(1, progress * 1.6 - .6 * (i % 4) / 3)
    for (let j = 0; j <= samples * length; j++) {
      const angle = Math.PI * (j / samples - .5)
      segment(angle, i * step + spin, j === 0)
    }
  }
  for (let i = 1; i < divisions / 2; i++) {
    const length = Math.min(1, progress * 2 - i * 2 / divisions)
    for (let j = 0; j <= samples * 2 * length; j++) {
      segment(i * step - Math.PI / 2, j * Math.PI / samples, j === 0)
    }
  }
  ctx.strokeStyle = color ?? '#009cf6'
  ctx.lineWidth = r < 20 ? .95 : 1.1
  ctx.stroke()
  ctx.restore()
}

// advance in small steps independently of frame rate and viewport size
export function simulate<State>(state: State, step: (state: State, dt: number, channel: number) => void,
  draw: (ctx: Context, width: number, time: number, state: State, channel: number) => void): Scene {
  let clock = 0
  const dt = 1 / 60
  return (ctx, width, time, channel) => {
    while (clock + dt <= time) {
      step(state, dt, channel)
      clock += dt
    }
    draw(ctx, width, time, state, channel)
  }
}
