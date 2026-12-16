import { blue, dim, ice, mid, path, red, tau, type Context } from './drawing'
import { drawFlight, engineGlow } from './flight'
import { wireframe, type Vertex } from './wireframe'

const { sin, cos } = Math

export function drawShip(ctx: Context, w: number, t: number, yaw: number, pitch: number,
  fold: number, thrust: number, travel: number, warp: number) {
  drawFlight(ctx, w, travel, yaw, pitch, thrust, warp)
  ctx.translate(w / 2, 102)
  const mesh = wireframe(ctx)
  const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch)
  const angle = fold * Math.PI / 180
  // frame the full turning radius, independent of yaw and exhaust length
  const extent = 114 * Math.abs(sp) + (6 + 82 * sin(angle)) * cp
  const scale = Math.min(1.15, w / 266, 91 / extent)
  ctx.scale(scale, scale)

  function project([x, y, z]: Vertex): Vertex {
    const forward = z * cy - x * sy
    const distance = forward * cp - y * sp
    const zoom = 700 / (700 - distance)
    return [(x * cy + z * sy) * zoom, (y * cp + forward * sp) * zoom, distance * zoom]
  }

  function skin(sections: Vertex[][], color = blue) {
    mesh.skin(sections.map(row => row.map(project)), color)
  }

  function tube(x: number, y: number, sections: number[][], color = blue) {
    skin(sections.map(([z, rx, ry = rx]) =>
      Array.from({ length: 8 }, (_, i): Vertex => {
        const a = (i + .5) * tau / 8
        return [x + rx * cos(a), y + ry * sin(a), z]
      })), color)
  }

  tube(0, 0, [[93, 3, 2], [76, 6, 4], [42, 13, 8], [16, 17, 11],
    [-12, 19, 13], [-35, 16, 11], [-52, 12, 8]])
  tube(0, -8, [[39, 4, 1], [25, 9, 7], [12, 10, 10], [-2, 9, 9], [-12, 7, 5]], ice)
  tube(0, 0, [[-52, 10, 7], [-57, 9, 6], [-61, 11, 7]], mid)
  for (const side of [-1, 1]) {
    function wing(span: number, front: number, back: number, height: number): Vertex[] {
      const x = side * (12 + span * cos(angle))
      const y = 3 - span * sin(angle)
      return [[x, y, front], [x, y - height, front - 7], [x, y - height, back], [x, y, back - 2]]
    }
    skin([wing(0, 29, -42, 6), wing(22, 13, -48, 5), wing(42, -4, -50, 3),
      wing(66, -23, -56, 2), wing(78, -33, -57, 1)])
    skin([wing(78, -33, -57, 1), wing(82, -36, -58, 1)], red)

    const x = side * 26
    tube(x, -1, [[19, 4], [11, 8], [6, 8], [-18, 10], [-36, 10], [-44, 8], [-53, 8]])
    tube(x, -1, [[-53, 7], [-56, 8], [-60, 8], [-64, 7]], ice)
    tube(x, -1, [[-64, 5], [-66, 5]], red)
    if (thrust > 0) {
      ctx.save()
      for (let i = 0; i < 28; i++) {
        const age = (travel * (.008 + i * .00007) + i * .618 + side * .2 + 1) % 1
        const radius = 2 + age * (5 + thrust * .08)
        const px = x + radius * cos(i * 2.4)
        const py = -1 + radius * sin(i * 2.4)
        const z = -66 - age * thrust * .86
        const [ax, ay] = project([px, py, z])
        const [bx, by] = project([px, py, z - 2 - 7 * warp])
        ctx.globalAlpha = (1 - age) * thrust / 100
        path(ctx, [[ax, ay], [bx, by]], warp > .25 ? ice : '#ff9255', .95)
      }
      ctx.restore()
      const plume = thrust * (.48 + .04 * sin(t * 32 + side))
      tube(x, -1, [[-66, 4], [-66 - plume * .45, 3], [-66 - plume, .1]], warp > .25 ? ice : '#ff785a')
    }

    const fin = (offset: number): Vertex[] => [
      [x, -8, -15], [x + offset, -29, -46], [x + offset, -29, -55], [x, -8, -44],
    ]
    skin([fin(side * 8), fin(side * 10)], mid)
  }

  ctx.save()
  ctx.globalAlpha = Math.min(1, (100 - thrust) / 10)
  // turntable
  for (const r of [93, 101]) {
    ctx.beginPath()
    ctx.ellipse(0, 46, r, r * .23, 0, 0, tau)
    ctx.strokeStyle = dim
    ctx.lineWidth = .55
    ctx.stroke()
  }
  for (let i = 0; i < 72; i++) {
    const a = i * tau / 72 + yaw
    const r = i % 6 ? 97 : 93
    path(ctx, [[r * cos(a), 46 + r * .23 * sin(a)], [101 * cos(a), 46 + 23.23 * sin(a)]], mid, .65)
  }

  ctx.restore()
  mesh.draw()
  if (cy < 0) {
    for (const side of [-1, 1]) {
      const [x, y] = project([side * 26, -1, -66])
      engineGlow(ctx, x, y, thrust * -cy * cp, warp)
    }
  }
}
