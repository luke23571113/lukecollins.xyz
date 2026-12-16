import { blue, green, ice, mid, path, red, ring, spaceView, tau, type Context, type Point, type Scene } from './drawing'
import type { Vertex } from './wireframe'

const { sin, cos } = Math

// stagger the rings so each facet joins three different ridges
function rock(seed: number) {
  const vertices: Vertex[] = [[0, -1, 0], [0, 1, 0]]
  const faces: number[][] = []
  for (let i = 0; i < 7; i++) {
    const a = 2 + i * 2
    const b = 2 + (i + 1) % 7 * 2
    faces.push([0, b, a], [a, b, a + 1], [a + 1, b, b + 1], [1, a + 1, b + 1])
    for (let j = 0; j < 2; j++) {
      const angle = (i + j / 2) * tau / 7
      const r = .93 + .17 * sin(seed + a * 5 + j * 3)
      vertices.push([r * cos(angle), j - .5 + .16 * cos(a * 7 + j + seed), r * sin(angle)])
    }
  }

  return (ctx: Context, x: number, y: number, size: number, t: number, ink: number) => {
    const yaw = seed + t * .32 * sin(seed)
    const tilt = seed - t * .2
    const points = vertices.map(([u, v, z]): Point => {
      const depth = u * sin(yaw) + z * cos(yaw)
      return [x + size * (u * cos(yaw) - z * sin(yaw)),
        y + size * .85 * (v * cos(tilt) - depth * sin(tilt))]
    })
    for (const [i, j, k] of faces) {
      const [ax, ay] = points[i], [bx, by] = points[j], [cx, cy] = points[k]
      if ((bx - ax) * (cy - ay) <= (cx - ax) * (by - ay)) continue
      const lit = ay + by + cy < 3 * y
      path(ctx, [points[i], points[j], points[k]], lit ? blue : mid, ink, lit ? '#00172b' : '#000815')
    }
  }
}

function ship(ctx: Context) {
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.scale(side, 1)
    path(ctx, [[3, -5], [23, 9], [23, 14], [3, 10]], ice, 1.6, '#003057')
    path(ctx, [[3, -2], [21, 11], [4, 6]], blue, 1.2)
    path(ctx, [[6, 10], [6, 13], [10, 13], [10, 6]], ice, 1.6, '#001838')
    path(ctx, [[6, 15], [10, 15]], blue, 2)
    ctx.restore()
  }
  path(ctx, [[0, -20], [5, -2], [4, 11], [-4, 11], [-5, -2]], ice, 1.7, '#00254a')
  path(ctx, [[0, -10], [2, 1], [-2, 1]], blue, 1.2, ice)
  path(ctx, [[0, 2], [0, 10]], blue, 1.2)
}

function scope(ctx: Context, radius: number, t: number, ink: number) {
  const sweep = t * 1.52 - .8
  const point = (a: number, r: number): Point => [radius * r * cos(a), 85 * r * sin(a)]
  for (const r of [.25, .5, .75, 1]) {
    ctx.beginPath()
    ctx.ellipse(0, 0, radius * r, 85 * r, 0, 0, tau)
    ctx.strokeStyle = r === 1 ? '#23b875' : '#0d604e'
    ctx.lineWidth = ink * 1.2
    ctx.stroke()
  }
  for (let i = 0; i < 72; i++) {
    const a = tau * i / 72
    if (i % 9 === 0) path(ctx, [[0, 0], point(a, 1)], '#0d604e', ink)
    path(ctx, [point(a, 1.02), point(a, i % 3 ? 1.045 : 1.09)], i % 3 ? '#14795c' : green, ink * 1.25)
  }

  ctx.save()
  ctx.scale(radius, 85)
  const gradient = ctx.createConicGradient(sweep, 0, 0)
  gradient.addColorStop(0, '#00ff8800')
  gradient.addColorStop(.8, '#00ff8800')
  gradient.addColorStop(1, '#00ff8880')
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(0, 0, 1, 0, tau)
  ctx.fill()
  ctx.restore()
  path(ctx, [[0, 0], point(sweep, 1)], green, 2 * ink)

  // contacts close on the ship and fade before the next arrival
  for (let i = 0; i < 5; i++) {
    const age = t / (12 + i * 1.7) + i * .2
    const progress = age % 1
    const angle = i * 2.4 + Math.floor(age) * 1.7 + progress * .24 - .7
    const distance = 1 - .68 * progress
    const [x, y] = point(angle, distance)
    const since = (sweep - angle + tau * 3) % tau
    const echo = Math.exp(-since * 1.8)
    const opacity = Math.min(1, progress * 15, (1 - progress) * 10)
    ctx.globalAlpha = opacity
    for (let j = 1; j <= 3; j++) {
      if (distance + j * .043 > 1) break
      const [u, v] = point(angle - j * .015, distance + j * .043)
      ctx.fillStyle = '#d54242'
      ctx.fillRect(u - ink, v - ink, 2 * ink, 2 * ink)
    }
    ctx.fillStyle = echo > .65 ? '#fff1c8' : red
    const r = 2 + ink
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
    ctx.globalAlpha = opacity * echo
    ring(ctx, x, y, 6 + since * 9, '#ff9175', 1.7 * ink)
  }
  ctx.globalAlpha = 1
  ctx.save()
  const zoom = 1 + (ink - 1) * .24
  ctx.scale(zoom, zoom)
  ship(ctx)
  ctx.restore()
}

export function createRadar(): Scene {
  const rocks = [
    [-.83, -27, 35], [-.61, 60, 18], [-.47, -71, 13], [-.91, 61, 9],
    [.8, 34, 30], [.89, -52, 17], [.57, -62, 21], [.4, 77, 10],
    [-.64, 2, 12], [.61, 23, 10], [.94, 63, 14], [-.92, -73, 8],
  ].map(([x, y, size], i) => ({ x, y, size, draw: rock(2 + i * 5.1) }))

  return (ctx, width, t) => {
    const { w, h } = spaceView(ctx, width, t, 250)
    ctx.translate(w / 2, h / 2)
    const radius = Math.min(w * .33, 251)
    const ink = Math.max(1, Math.min(2, 155 / ctx.canvas.clientHeight))
    scope(ctx, radius, t, ink)
    const scale = Math.min(1.2, w / 550)
    const count = w > 850 ? rocks.length : 8
    for (let i = 0; i < count; i++) {
      const { x, y, size, draw } = rocks[i]
      const u = x * w / 2 + 5 * scale * sin(t * .14 + y)
      const v = y * h / 200 + 4 * cos(t * .19 + size)
      draw(ctx, u, v, size * scale, t, ink)
    }
  }
}
