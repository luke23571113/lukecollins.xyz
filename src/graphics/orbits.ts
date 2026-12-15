import { blue, dim, globe, ice, mid, path, red, stars, type Context, type Point, type Scene } from './drawing'

const { sin, cos, PI } = Math

function ship(ctx: Context, x: number, y: number, heading: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(heading)
  ctx.scale(size, size)
  path(ctx, [[1, 0], [-.75, -.62], [-.42, 0], [-.75, .62]], red, .15, '#fc2828')
  path(ctx, [[-.42, 0], [.82, 0]], '#ffb9a1', .14)
  ctx.restore()
}

export const lunarOrbit: Scene = (ctx, w, t) => {
  stars(ctx, w, t)
  const radius = Math.min(73, w * .23)
  const axis = w * .43
  const angle = t * .28 - .22
  const tilt = -.22 + .07 * sin(t * .3)
  ctx.translate(w / 2, 101)
  ctx.rotate(tilt)

  function orbit(start: number, color: string) {
    ctx.beginPath()
    ctx.ellipse(0, 0, axis, 34, 0, start, start + PI)
    ctx.strokeStyle = color
    ctx.lineWidth = 1.15
    ctx.stroke()
  }

  function moon() {
    globe(ctx, axis * cos(angle), 34 * sin(angle), 12 + 2 * sin(angle), t * .24, -.25, .16, 10)
  }

  function formation() {
    const phase = t * .19 - .78
    for (let i = -2; i <= 2; i++) {
      const a = phase - Math.abs(i) * .11
      const x = (axis - 6 + i * 6) * cos(a)
      const y = (73 + i * 5) * sin(a)
      ship(ctx, x, y, Math.atan2(73 * cos(a), -axis * sin(a)), 4.7 + .6 * sin(a))
    }
  }

  const moonInFront = sin(angle) > 0
  const fleetInFront = sin(t * .19 - .78) > 0
  orbit(PI, mid)
  if (!moonInFront) moon()
  if (!fleetInFront) formation()
  globe(ctx, 0, 0, radius, t * .14, -.29 + .11 * sin(.21 * t), .3, 20)
  orbit(0, blue)
  if (moonInFront) moon()
  if (fleetInFront) formation()
}

export const gravityAssist: Scene = (ctx, w, t) => {
  stars(ctx, w, t)
  const center = w * .66 + 17 * sin(t * .23)
  const horizon = 104 + 6 * sin(t * .17)
  const vanishing = w * .48 + 78 * sin(t * .23)
  for (let i = -16; i <= 16; i++) {
    path(ctx, [[vanishing + i * w * .036, horizon], [vanishing + i * w * .17, 200]], dim, .85)
  }
  for (let i = 0; i <= 10; i++) {
    const y = horizon + i * i * 1.15
    path(ctx, [[0, y], [w, y]], dim, .8)
  }

  // a projected hyperbola with the planet near its focus
  function position(u: number): Point {
    const x = center + 75 - w * .81 * (Math.cosh(u * 1.6) - 1) / 1.58
    const y = 96 - 86 * Math.tanh(1.85 * u) - 8 * u + 4 * cos(t * .23) * u * u
    return [x, y]
  }

  const phase = ((t * .105 + .44) % 1) * 2 - 1
  const course = Array.from({ length: 161 }, (_, i) => position(i / 80 - 1))
  ctx.setLineDash([5, 4])
  for (const u of [-.72, -.32, .18, .67]) {
    const [x, y] = position(u)
    const base = 149 - u * 43
    path(ctx, [[x, y], [x, base]], mid, 1)
    path(ctx, [[x - 4, base], [x + 4, base]], blue)
  }
  path(ctx, course.slice(81), blue, 1.35)
  ctx.setLineDash([])
  path(ctx, course.slice(0, 82), blue, 2)
  globe(ctx, center, 95, 46, -.16 * t, -.31, .18 + .15 * sin(.24 * t))
  const [x, y] = position(phase)
  const [nx, ny] = position(phase + .001)
  path(ctx, Array.from({ length: 14 }, (_, i) => position(phase - i * .006)), ice, 2.3)
  ship(ctx, x, y, Math.atan2(ny - y, nx - x), 7)
}
