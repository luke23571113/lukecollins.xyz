import { blue, dim, ice, mid, path, red, ring, tau, type Context, type Point } from './drawing'

const { sin, cos } = Math
const stars = Array.from({ length: 260 }, (_, i) => ({
  angle: i * 2.39996,
  depth: (i * .3541) % 1,
  distance: 3 + (i * 37.37) % 57,
}))

export function drawJump(ctx: Context, w: number, travel: number, boost: number,
  twist: number, aimX: number, aimY: number) {
  const x = w * (.5 + aimX * .24)
  const y = 100 + aimY * 45
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 125)
  glow.addColorStop(0, `rgb(${16 + 155 * boost}, ${102 + 119 * boost}, ${162 + 93 * boost})`)
  glow.addColorStop(.18, `rgb(${2 + 33 * boost}, ${27 + 27 * boost}, ${69 + 78 * boost})`)
  glow.addColorStop(1, '#000')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, 200)

  // look through a corkscrew of moving gates
  function gate(z: number, sector: number, scale = 1): Point {
    const radius = 72 * scale / z
    const bend = (1 - 1 / z) * twist * .008
    const a = sector * tau / 16 + twist * .007 * z + travel * .15
    return [
      x + radius * cos(a) + 29 * bend * sin(z * .7 + travel * .3),
      y + radius * sin(a) + 22 * bend * cos(z * .7 + travel * .3),
    ]
  }
  for (let i = 16; i > 0; i--) {
    const z = i - travel % 1
    if (z <= .05) continue
    ctx.globalAlpha = Math.min(1, (16 - z) / 4)
    for (let k = 0; k < 16; k++) {
      const p = gate(z, k)
      const near = z < 3
      if (z <= 1.05) path(ctx, [gate(.05, k), p], k % 4 ? dim : mid, .55)
      path(ctx, [p, gate(z + 1, k)], k % 4 ? dim : mid, .55)
      path(ctx, [p, gate(z, k + 1)], near ? blue : mid, near ? .85 : .45)
      if (z < 5) {
        const color = (i + Math.floor(travel)) % 4 === 0 && k % 4 === 0 ? red : ice
        path(ctx, [gate(z, k + .12, .95), gate(z, k + .88, .95)], color, 1.15 / Math.max(.6, z))
        path(ctx, [p, gate(z, k, .89)], blue, .7)
      }
    }
  }
  ctx.globalAlpha = 1
  for (const star of stars) {
    const z = 1 - (star.depth + travel * .065) % 1
    const r = star.distance / z
    ctx.globalAlpha = Math.min(1, (1 - z) * 10, z * 12)
    const tail = star.distance / (z + .007 + .32 * boost)
    const dx = cos(star.angle), dy = sin(star.angle)
    path(ctx, [[x + tail * dx, y + tail * dy], [x + r * dx, y + r * dy]],
      star.distance > 40 ? ice : blue, .45 + boost * .4)
  }
  ctx.globalAlpha = 1
  ring(ctx, x, y, 9, ice, .65)
  for (let i = 0; i < 4; i++) {
    const a = i * tau / 4
    path(ctx, [[x + 7 * cos(a), y + 7 * sin(a)], [x + 13 * cos(a), y + 13 * sin(a)]], red, 1.6)
  }
}
