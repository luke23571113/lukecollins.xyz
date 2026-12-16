import { blue, dim, globe, green, ice, mid, path, red, simulate, stars, type Context, type Point } from './drawing'

const { sin, cos, PI, sqrt, acos } = Math

function ship(ctx: Context, x: number, y: number, heading: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(heading)
  ctx.scale(size, size)
  path(ctx, [[1, 0], [-.75, -.62], [-.42, 0], [-.75, .62]], red, .15, '#fc2828')
  path(ctx, [[-.42, 0], [.82, 0]], '#ffb9a1', .14)
  ctx.restore()
}

type Orbit = { moon: number; fleet: number; tilt: number }

export function createLunarOrbit() {
  return simulate({ moon: .2, fleet: 2.2, tilt: -.22 }, (state, dt) => {
    state.moon += dt * .28
    state.fleet += dt * (.46 + .08 * cos(state.moon - state.fleet))
    state.tilt += dt * .024 * cos(state.moon * .81)
  }, drawOrbit)
}

function drawOrbit(ctx: Context, w: number, t: number, state: Orbit) {
  stars(ctx, w, t)
  const radius = Math.min(71, w * .22)
  const axis = Math.min(w * .39, 177)
  const height = 32 + 5 * sin(t * .21)
  ctx.translate(w / 2, 100)
  ctx.rotate(state.tilt)

  function orbit(start: number, color: string) {
    ctx.beginPath()
    ctx.ellipse(0, 0, axis, height, 0, start, start + PI)
    ctx.strokeStyle = color
    ctx.lineWidth = 1.25
    ctx.stroke()
  }

  function moon() {
    globe(ctx, axis * cos(state.moon), height * sin(state.moon), 12, -.16 * t, -.16, .2, 10)
  }

  function formation() {
    for (let i = -2; i <= 2; i++) {
      const a = state.fleet - Math.abs(i) * .083
      const rx = axis + 6 * i
      const ry = 62 + i * 5 + 3 * sin(t * .53 + i)
      ship(ctx, rx * cos(a), ry * sin(a), Math.atan2(ry * cos(a), -rx * sin(a)), 4.6)
    }
  }

  const moonInFront = sin(state.moon) > 0
  const fleetInFront = sin(state.fleet) > 0
  orbit(PI, '#1fa963')
  if (!moonInFront) moon()
  if (!fleetInFront) formation()
  globe(ctx, 0, 0, radius, t * .14, -.29 + .11 * sin(.21 * t), .3, 20)
  orbit(0, green)
  if (moonInFront) moon()
  if (fleetInFront) formation()
}

// a hyperbolic pass around the planet, with a new approach after each exit
function flyby(pass: number) {
  const closest = 69 + 7 * sin(pass * 2.4)
  const eccentricity = 1.36 + .16 * cos(pass * 1.7)
  const p = closest * (1 + eccentricity)
  const limit = acos(-260 / (p + 260 * eccentricity))
  function at(angle: number): Point {
    const r = p / (1 + eccentricity * cos(angle))
    return [r * cos(angle), r * sin(angle)]
  }
  const route = Array.from({ length: 161 }, (_, i) => at(limit * (i / 80 - 1)))
  const trail: Point[] = []
  return { pass, angle: -limit, limit, eccentricity, p, at, route, trail }
}

type Flight = ReturnType<typeof flyby>

export function createGravityAssist() {
  const flight = flyby(0)
  flight.angle += .12
  return simulate(flight, (state, dt) => {
    // conservation of angular momentum
    const radius = state.p / (1 + state.eccentricity * cos(state.angle))
    state.angle += dt * sqrt(430000 * state.p) / (radius * radius)
    state.trail.push(state.at(state.angle))
    if (state.trail.length > 24) state.trail.shift()
    if (state.angle > state.limit) Object.assign(state, flyby(state.pass + 1))
  }, drawFlyby)
}

function drawFlyby(ctx: Context, w: number, t: number, state: Flight) {
  stars(ctx, w, t)
  const center = w * .61 + 9 * sin(t * .23)
  const horizon = 100 + 4 * sin(t * .17)
  const vanishing = w * .48 + 78 * sin(t * .23)
  for (let i = -16; i <= 16; i++) {
    path(ctx, [[vanishing + i * w * .036, horizon], [vanishing + i * w * .17, 200]], dim, .85)
  }
  for (let i = 0; i <= 10; i++) {
    const y = horizon + i * i * 1.15
    path(ctx, [[0, y], [w, y]], dim, .8)
  }

  const scale = w / 360
  const project = ([x, y]: Point): Point => [center + x * scale, horizon - 60 * Math.atan(y / 120)]
  const route = state.route.map(project)
  const position = state.at(state.angle)
  ctx.globalAlpha = Math.min(1, (260 + position[0]) / 36)
  ctx.setLineDash([3, 5])
  for (const i of [4, 9, 18, 34, 56, 80]) {
    const [x, y] = route[i]
    path(ctx, [[x, y], route[160 - i]], mid)
    path(ctx, [[x - 4, horizon], [x + 4, horizon]], blue)
  }
  path(ctx, route, blue, 1.3)
  ctx.setLineDash([])
  if (state.trail.length > 1) path(ctx, state.trail.map(project), ice, 2)
  const [x, y] = project(position)
  const [px, py] = project(state.at(state.angle - .005))
  ship(ctx, x, y, Math.atan2(y - py, x - px), 7)
  ctx.globalAlpha = 1
  globe(ctx, center, horizon, Math.min(46, 44 * scale), -.16 * t, .26, -.15, 16)
}
