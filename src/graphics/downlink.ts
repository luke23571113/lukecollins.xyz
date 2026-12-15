import { blue, globe, ice, mid, path, red, ring, stars, tau, type Point, type Scene } from './drawing'

const { cos, sin } = Math

export const downlink: Scene = (ctx, w, t) => {
  stars(ctx, w, t)
  const x = w * .37 + 5 * sin(.52 * t)
  const y = 90 + 5 * cos(.61 * t)
  const targetX = w - 59 + 10 * sin(t * .34)
  const targetY = 222 - Math.sqrt(92 ** 2 - (targetX - w) ** 2)
  const distance = Math.hypot(targetX - x, targetY - y)
  const pitch = .69 + .14 * sin(.58 * t)
  const roll = .72 + .16 * sin(.46 * t)

  globe(ctx, w, 222, 92, .09 * t, -.26, .2, 24)
  ctx.translate(x, y)
  ctx.rotate(Math.atan2(targetY - y, targetX - x))

  // the local z axis runs through the feed and the ground station
  function project(u: number, v: number, z: number): Point {
    return [z * cos(pitch) - u * sin(pitch), v]
  }
  function radial(r: number, a: number, z: number) {
    return project(r * cos(a), r * sin(a), z)
  }

  for (const side of [-1, 1]) {
    function panel(u: number, v: number): Point {
      const a = side * u
      return project(a * cos(roll) - v * sin(roll), a * sin(roll) + v * cos(roll), -24)
    }
    const length = Math.min(102, w * .325)
    path(ctx, [panel(0, -3), panel(39, -3), panel(39, 3), panel(0, 3)], blue, 1.4, '#00112a')
    path(ctx, [panel(37, -15), panel(length, -15), panel(length, 15), panel(37, 15)], blue, 1.55, '#000814')
    for (let i = 1; i < 6; i++) {
      const u = 37 + (length - 37) * i / 6
      path(ctx, [panel(u, -15), panel(u, 15)], mid, 1.2)
    }
    path(ctx, [panel(37, 0), panel(length, 0)], blue)
  }

  function rim(r: number, z: number, count = 48) {
    return Array.from({ length: count + 1 }, (_, i) => radial(r, tau * i / count + roll, z))
  }
  for (const z of [-42, -35, -12, -6]) {
    path(ctx, rim(21, z, 8), blue, 1.25, '#000817')
    for (let i = 0; i < 8; i++) {
      const a = roll + i * tau / 8
      if (cos(a) > 0) continue
      path(ctx, [radial(21, a, z), radial(21, a, 0)], mid)
    }
  }

  // parabolic reflector
  const depth = (r: number) => r * r / 102
  path(ctx, rim(45, depth(45)), blue, 2, '#000510')
  for (const r of [12, 24, 35]) path(ctx, rim(r, depth(r)), mid, 1.15)
  for (let i = 0; i < 12; i++) {
    const a = roll + i * tau / 12
    const rib = Array.from({ length: 16 }, (_, j) => radial(j * 3, a, depth(j * 3)))
    path(ctx, rib, blue, 1)
  }
  const feed = project(0, 0, 52)
  for (let i = 0; i < 3; i++) {
    path(ctx, [radial(40, roll + i * tau / 3, depth(40)), feed], ice, 1.25)
  }
  path(ctx, [project(4, 0, 0), project(4, 0, 52), project(-4, 0, 52), project(-4, 0, 0)], blue, 1, '#003165')
  path(ctx, rim(5, 52, 12), red, 1, red)

  const start = feed[0] + 6
  ctx.setLineDash([3, 5])
  path(ctx, [[start, 0], [distance, 0]], mid, 1.3)
  ctx.setLineDash([])
  for (let i = 0; i < 4; i++) {
    const phase = (t * .52 + i / 4) % 1
    const radius = 9 + phase * 17
    const pos = start + (distance - start) * phase
    ctx.beginPath()
    ctx.ellipse(pos - radius * .58, 0, radius * .58, radius, 0, -1.2, 1.2)
    ctx.strokeStyle = i === 0 ? ice : blue
    ctx.lineWidth = 2.2
    ctx.stroke()
  }
  ring(ctx, distance, 0, 5 + (t * 1.04 % 1) * 8, blue, 1.3)
  ctx.fillStyle = red
  ctx.fillRect(distance - 3, -3, 6, 6)
}
