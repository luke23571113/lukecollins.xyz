import { type Context } from './drawing'

export type Vertex = [number, number, number]

type Triangle = {
  a: Vertex
  b: Vertex
  c: Vertex
  left: number
  right: number
  top: number
  bottom: number
  dzdx: number
  dzdy: number
}

function side(a: Vertex, b: Vertex, p: Vertex) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
}

// clip the edge against a triangle and its depth plane
function hiddenPart(start: Vertex, end: Vertex, tri: Triangle) {
  const { a, b, c, dzdx, dzdy } = tri
  const depth = (p: Vertex) => a[2] + dzdx * (p[0] - a[0]) + dzdy * (p[1] - a[1]) - p[2] - .01
  let lo = 0, hi = 1
  function clip(u: number, v: number) {
    if (u < 0 && v < 0) return false
    if (u < 0) lo = Math.max(lo, u / (u - v))
    if (v < 0) hi = Math.min(hi, u / (u - v))
    return lo < hi
  }
  if (!clip(depth(start), depth(end)) ||
      !clip(side(a, b, start), side(a, b, end)) ||
      !clip(side(b, c, start), side(b, c, end)) ||
      !clip(side(c, a, start), side(c, a, end))) return
  return { lo, hi }
}

export function wireframe(ctx: Context) {
  const triangles: Triangle[] = []
  const edges: { start: Vertex; end: Vertex; color: string }[] = []
  const hull = new Path2D()

  function triangle(a: Vertex, b: Vertex, c: Vertex) {
    const area = side(a, b, c)
    if (Math.abs(area) < .0001) return
    if (area < 0) return triangle(a, c, b)
    hull.moveTo(a[0], a[1])
    hull.lineTo(b[0], b[1])
    hull.lineTo(c[0], c[1])
    hull.closePath()
    triangles.push({
      a, b, c,
      left: Math.min(a[0], b[0], c[0]), right: Math.max(a[0], b[0], c[0]),
      top: Math.min(a[1], b[1], c[1]), bottom: Math.max(a[1], b[1], c[1]),
      dzdx: ((b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1])) / area,
      dzdy: ((b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])) / area,
    })
  }

  function skin(sections: Vertex[][], color: string) {
    for (let j = 0; j < sections.length; j++) {
      const row = sections[j]
      const prev = sections[j - 1]
      for (let i = 0; i < row.length; i++) {
        const k = (i + 1) % row.length
        edges.push({ start: row[i], end: row[k], color })
        if (prev) {
          edges.push({ start: prev[i], end: row[i], color })
          triangle(prev[i], prev[k], row[k])
          triangle(prev[i], row[k], row[i])
        }
        if (j === 0 || j === sections.length - 1) triangle(row[0], row[i], row[k])
      }
    }
  }

  function draw() {
    ctx.fillStyle = '#001022'
    ctx.fill(hull)
    ctx.lineWidth = .65
    ctx.lineCap = 'round'
    for (const { start, end, color } of edges) {
      const [x, y] = start
      const dx = end[0] - x, dy = end[1] - y
      const left = Math.min(x, end[0]), right = Math.max(x, end[0])
      const top = Math.min(y, end[1]), bottom = Math.max(y, end[1])
      const hidden = []
      for (const tri of triangles) {
        if (right < tri.left || left > tri.right || bottom < tri.top || top > tri.bottom) continue
        const range = hiddenPart(start, end, tri)
        if (range) hidden.push(range)
        if (range?.lo === 0 && range.hi === 1) break
      }
      hidden.sort((a, b) => a.lo - b.lo)
      let cursor = 0
      ctx.beginPath()
      for (const { lo, hi } of hidden) {
        if (lo > cursor) {
          ctx.moveTo(x + cursor * dx, y + cursor * dy)
          ctx.lineTo(x + lo * dx, y + lo * dy)
        }
        cursor = Math.max(cursor, hi)
      }
      if (cursor < 1) {
        ctx.moveTo(x + cursor * dx, y + cursor * dy)
        ctx.lineTo(end[0], end[1])
      }
      ctx.strokeStyle = color
      ctx.stroke()
    }
  }

  return { skin, draw }
}
