import { blue, dim, ice, mid, path, red, stars, tau, type Context, type Point } from './drawing'

type Vertex = [number, number, number]
type Face = { points: Point[]; depth: number; color: string; fill: string }
const { sin, cos } = Math

export function drawShip(ctx: Context, w: number, t: number, yaw: number, pitch: number,
  fold: number, thrust: number) {
  stars(ctx, w, t)
  ctx.translate(w / 2, 102)
  const faces: Face[] = []
  const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch)
  function face(vertices: Vertex[], color = blue, fill = '#001022') {
    let depth = 0
    const points = vertices.map(([x, y, z]): Point => {
      const forward = z * cy - x * sy
      const distance = forward * cp - y * sp
      depth += distance
      const zoom = 540 / (540 - distance)
      return [(x * cy + z * sy) * zoom, (y * cp + forward * sp) * zoom]
    })
    faces.push({ points, depth: depth / vertices.length, color, fill })
  }

  // join successive cross sections of the hull
  function skin(sections: Vertex[][], color = blue, fill = '#001022') {
    face(sections[0], color, fill)
    for (let j = 1; j < sections.length; j++) {
      const a = sections[j - 1], b = sections[j]
      for (let i = 0; i < a.length; i++) {
        const k = (i + 1) % a.length
        face([a[i], a[k], b[k], b[i]], color, fill)
      }
    }
    face(sections[sections.length - 1], color, fill)
  }

  function tube(x: number, y: number, sections: number[][], color = blue, fill?: string) {
    skin(sections.map(([z, rx, ry = rx]) =>
      Array.from({ length: 8 }, (_, i): Vertex => {
        const a = (i + .5) * tau / 8
        return [x + rx * cos(a), y + ry * sin(a), z]
      })), color, fill)
  }

  tube(0, 0, [[93, 3, 2], [76, 6, 4], [42, 13, 8], [16, 17, 11],
    [-12, 19, 13], [-35, 16, 11], [-52, 12, 8]])
  tube(0, -8, [[39, 4, 1], [25, 9, 7], [12, 10, 10], [-2, 9, 9], [-12, 7, 5]], ice, '#003967')
  tube(0, 0, [[-52, 10, 7], [-57, 9, 6], [-61, 11, 7]], mid)
  for (const side of [-1, 1]) {
    const angle = fold * Math.PI / 180
    function wing(span: number, front: number, back: number, height: number): Vertex[] {
      const x = side * (12 + span * cos(angle))
      const y = 3 - span * sin(angle)
      return [[x, y, front], [x, y - height, front - 7], [x, y - height, back], [x, y, back - 2]]
    }
    skin([wing(0, 29, -42, 6), wing(22, 13, -48, 5), wing(42, -4, -50, 3),
      wing(66, -23, -56, 2), wing(78, -33, -57, 1)])
    skin([wing(78, -33, -57, 1), wing(82, -36, -58, 1)], red, '#6a1324')

    const x = side * 26
    tube(x, -1, [[19, 4], [11, 8], [6, 8], [-18, 10], [-36, 10], [-44, 8], [-53, 8]])
    tube(x, -1, [[-53, 7], [-56, 8], [-60, 8], [-64, 7]], ice, '#002446')
    tube(x, -1, [[-64, 5], [-66, 5]], red, '#ff4f39')
    if (thrust > 0) {
      const plume = thrust * (.48 + .04 * sin(t * 32 + side))
      tube(x, -1, [[-66, 4], [-66 - plume * .45, 3], [-66 - plume, .1]], '#ff785a', '#ff351955')
    }

    const fin = (offset: number): Vertex[] => [
      [x, -8, -15], [x + offset, -29, -46], [x + offset, -29, -55], [x, -8, -44],
    ]
    skin([fin(side * 8), fin(side * 10)], mid)
  }

  // fit the projected wingtips even when folded or viewed from above
  let scale = Math.min(1.15, w / 246)
  for (const face of faces) {
    for (const [x, y] of face.points) scale = Math.min(scale, w * .46 / Math.abs(x), 87 / Math.abs(y))
  }
  ctx.scale(scale, scale)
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

  ctx.lineJoin = 'round'
  faces.sort((a, b) => a.depth - b.depth)
  for (const { points, color, fill } of faces) {
    path(ctx, [...points, points[0]], color, .58, fill)
  }
}
