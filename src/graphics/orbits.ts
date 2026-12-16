import { blue, dim, globe, green, ice, mid, path, red, ring, simulate, spaceView, type Context, type Point } from './drawing'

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

function drawOrbit(ctx: Context, width: number, t: number, state: Orbit) {
  const { w, h } = spaceView(ctx, width, t, 260)
  const radius = Math.min(71, w * .22)
  const axis = Math.min(w * .39, 177)
  const height = 32 + 5 * sin(t * .21)
  ctx.translate(w / 2, h / 2)
  ctx.rotate(state.tilt)

  function orbit(start: number, color: string) {
    ctx.beginPath()
    ctx.ellipse(0, 0, axis, height, 0, start, start + PI)
    ctx.strokeStyle = color
    ctx.lineWidth = 1.25
    ctx.stroke()
  }

  function moon() {
    globe(ctx, axis * cos(state.moon), height * sin(state.moon), 15, -.16 * t, -.16, .2, 10, 1, green)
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
  const turn = 2 * Math.asin(1 / eccentricity)
  return { pass, angle: -limit, limit, eccentricity, p, at, route, turn }
}

type Flight = ReturnType<typeof flyby>

export function createGravityAssist() {
  const flight = flyby(0)
  flight.angle += .12
  return simulate(flight, (state, dt) => {
    // conservation of angular momentum
    const radius = state.p / (1 + state.eccentricity * cos(state.angle))
    state.angle += dt * sqrt(430000 * state.p) / (radius * radius)
    if (state.angle > state.limit) Object.assign(state, flyby(state.pass + 1))
  }, drawFlyby)
}

// incoming and outgoing velocity directions in the orbital plane
function turnDiagram(ctx: Context, x: number, y: number, turn: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = blue
  ctx.fillText('TURN', 40, -3)
  ctx.fillStyle = ice
  ctx.fillText((turn * 180 / PI).toFixed(1) + '°', 40, 17)
  ctx.rotate(-PI / 2 + turn / 2)
  path(ctx, [[-29, 0], [0, 0]], green, 1.6)
  ctx.setLineDash([3, 3])
  path(ctx, [[0, 0], [31, 0]], mid, 1.2)
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.arc(0, 0, 18, -turn, 0)
  ctx.strokeStyle = blue
  ctx.stroke()
  ctx.rotate(-turn)
  path(ctx, [[0, 0], [29, 0]], green, 1.6)
  path(ctx, [[22, -3], [29, 0], [22, 3]], green, 1.6)
  ring(ctx, 0, 0, 3, ice, 1.4)
  ctx.restore()
}

function drawFlyby(ctx: Context, width: number, t: number, state: Flight) {
  const { w, h } = spaceView(ctx, width, t, 345)
  const scale = w / 360
  const fontSize = Math.max(14, Math.min(20, 10 * h / ctx.canvas.clientHeight))
  const label = 'Periapsis'
  ctx.font = `${fontSize}px "MesloLGS NF", monospace`
  const labelWidth = ctx.measureText(label).width
  const rightLimit = w - state.route[80][0] * scale - labelWidth - 30
  const center = Math.min(w * .61, rightLimit) + 9 * sin(t * .23)
  const horizon = h / 2 + 4 * sin(t * .17)
  const vanishing = w * .48 + 78 * sin(t * .23)
  for (let i = -16; i <= 16; i++) {
    path(ctx, [[vanishing + i * w * .036, horizon], [vanishing + i * w * .17, h]], dim, .85)
  }
  for (let i = 0; i <= 10; i++) {
    const y = horizon + i * i * 1.15 * (h / 200)
    path(ctx, [[0, y], [w, y]], dim, .8)
  }

  const arc = Math.min(122, h * .325)
  const project = ([x, y]: Point): Point => [center + x * scale, horizon - arc * Math.atan(y / 110)]
  const route = state.route.map(project)
  const position = state.at(state.angle)
  const craft = project(position)
  const [x, y] = craft
  const radius = Math.min(46, 44 * scale)
  const periapsis = route[80][0]
  ctx.save()
  ctx.globalAlpha = Math.min(1, (260 + position[0]) / 36)
  turnDiagram(ctx, w * .1, horizon - 35, state.turn)
  for (const i of [7, 16, 32, 54]) {
    const [gx] = route[i]
    ctx.setLineDash([3, 5])
    path(ctx, [route[i], route[160 - i]], dim)
    ctx.setLineDash([])
    path(ctx, [[gx - 4, horizon], [gx + 4, horizon]], blue)
  }
  ctx.setLineDash([4, 4])
  path(ctx, [[center, horizon], craft], mid, 1.15)
  ctx.setLineDash([])
  path(ctx, [[center + radius, horizon], [periapsis, horizon]], blue, 1.35)
  for (let tick = center + radius + 7; tick < periapsis - 7; tick += 7) {
    path(ctx, [[tick, horizon - 3], [tick, horizon + 3]], blue)
  }

  // anchor the dots at the exit so they stay fixed as the ship advances
  const next = Math.ceil((state.angle / state.limit + 1) * (route.length - 1) / 2)
  ctx.lineCap = 'round'
  path(ctx, [...route.slice(0, next), craft], green, 2)
  ctx.setLineDash([.4, 6])
  path(ctx, [...route.slice(next).reverse(), craft], green, 2.2)
  ctx.setLineDash([])
  for (const i of [16, 144]) {
    const [nx, ny] = route[i]
    ring(ctx, nx, ny, 3.3, green, 1.6)
    ctx.fillStyle = '#00030a'
    ctx.fill()
  }
  ctx.save()
  ctx.translate(periapsis, horizon)
  path(ctx, [[0, -6], [6, 0], [0, 6], [-6, 0]], ice, 1.6, '#001921')
  ctx.fillStyle = ice
  ctx.fillText(label, 13, -5)
  ctx.restore()
  const [px, py] = project(state.at(state.angle - .005))
  ship(ctx, x, y, Math.atan2(y - py, x - px), 8)
  ctx.restore()
  globe(ctx, center, horizon, radius, -.16 * t, .26, -.15, 16)
}
