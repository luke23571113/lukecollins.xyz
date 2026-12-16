import { blue, ice, tau, type Context } from './drawing'

// seed once so adjusting thrust never reshuffles the sky
const stars = Array.from({ length: 1050 }, (_, i) => ({
  x: (Math.random() - .5) * 950,
  y: (Math.random() - .5) * 950,
  z: Math.random() * 1000,
  speed: .65 + Math.random() * .7,
  size: .4 + Math.random() * .65,
  color: [blue, '#897bff', ice, '#e0faff', '#4478f3'][i % 5],
}))

export function drawFlight(ctx: Context, w: number, travel: number, yaw: number, pitch: number,
  power: number, warp: number) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch)
  const rush = Math.max(0, (power - 90) / 10)
  const trail = 1 + 4 * (power / 100) ** 2 + 35 * rush + 96 * warp
  const lens = 155 - 57 * warp
  ctx.save()
  ctx.translate(w / 2, 102)
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'

  if (warp > .01) {
    const x = lens * sy / Math.max(.48, -cy * cp)
    const y = lens * cy * sp / Math.max(.48, -cy * cp)
    const haze = ctx.createRadialGradient(x, y, 0, x, y, w * .7)
    haze.addColorStop(0, '#718fff')
    haze.addColorStop(.22, '#243fae')
    haze.addColorStop(.55, '#100939')
    haze.addColorStop(1, '#000')
    ctx.globalAlpha = warp
    ctx.fillStyle = haze
    ctx.fillRect(-w / 2, -102, w, 200)
  }

  // project both ends of each streak in the same frame as the hull
  for (const star of stars) {
    const z = 500 - (star.z + travel * star.speed) % 1000
    const length = trail * star.speed
    const forward = z * cy - star.x * sy
    const depth = 185 - forward * cp + star.y * sp
    const endDepth = depth - length * cy * cp
    if (Math.min(depth, endDepth) < 12) continue
    const x = star.x * cy + z * sy
    const y = star.y * cp + forward * sp
    const x1 = x * lens / depth, y1 = y * lens / depth
    const x2 = (x + length * sy) * lens / endDepth
    const y2 = (y + length * cy * sp) * lens / endDepth
    if (Math.min(x1, x2) > w / 2 || Math.max(x1, x2) < -w / 2 ||
        Math.min(y1, y2) > 100 || Math.max(y1, y2) < -104) continue
    const fade = Math.min(1, (500 - Math.abs(z)) / 85, (Math.min(depth, endDepth) - 12) / 48)
    ctx.globalAlpha = fade * Math.min(1, 155 / depth + .28 * rush + .32 * warp)
    if (rush > 0 && Math.hypot(x2 - x1, y2 - y1) > 4) {
      const streak = ctx.createLinearGradient(x1, y1, x2, y2)
      streak.addColorStop(0, star.color)
      streak.addColorStop(1, star.color + '00')
      ctx.strokeStyle = streak
    } else {
      ctx.strokeStyle = star.color
    }
    ctx.lineWidth = star.size * Math.min(2, .55 + 140 / depth)
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
  ctx.restore()
}

export function engineGlow(ctx: Context, x: number, y: number, power: number, warp: number) {
  const radius = 8 + power * .09 + warp * 10
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius)
  glow.addColorStop(0, '#ffffff')
  glow.addColorStop(.18, warp > .25 ? '#7beaff' : '#ff6333')
  glow.addColorStop(1, warp > .25 ? '#006fff00' : '#ff290000')
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = .12 + power * .007
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, tau)
  ctx.fill()
  ctx.restore()
}
