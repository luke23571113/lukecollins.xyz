import { blue, dim, globe, ice, mid, path, red, tau, type Context } from './drawing'

const clamp = (n: number) => Math.min(1, Math.max(0, n))

export function startup(ctx: Context, seconds: number, reducedMotion: boolean) {
  const t = reducedMotion ? 2 : seconds
  const radius = 98 * (1 - (1 - clamp(t / .55)) ** 3)
  const assembly = clamp((t - .12) / 1.25)
  const orbit = clamp((t - .86) / 1.1)
  const phase = Math.PI + tau * orbit
  ctx.setTransform(2, 0, 0, 2, 480, 330)
  ctx.clearRect(-240, -165, 480, 380)

  // alignment marks
  for (let i = 0; i < 4; i++) {
    path(ctx, [[-167, -108], [-167, -124], [-151, -124]], mid, 1.4)
    path(ctx, [[-186, 0], [-152, 0]], dim)
    path(ctx, [[-167, -5], [-167, 5]], blue)
    ctx.scale(-1, 1)
    if (i === 1) ctx.scale(1, -1)
  }
  ctx.setTransform(2, 0, 0, 2, 480, 330)
  ctx.save()
  ctx.rotate(-.42)
  function arc(start: number, end: number) {
    ctx.beginPath()
    ctx.ellipse(0, 0, 153, 45, 0, start, end)
    ctx.strokeStyle = red
    ctx.lineWidth = 1.7
    ctx.stroke()
  }

  arc(Math.PI, Math.min(phase, tau))
  globe(ctx, 0, 0, radius, .9 * t, -.42 + .13 * t, .24 + .18 * t, 24, assembly)
  if (phase > tau) arc(tau, phase)
  if (orbit > 0 && (phase > tau || Math.abs(153 * Math.cos(phase)) > radius)) {
    ctx.fillStyle = ice
    ctx.fillRect(153 * Math.cos(phase) - 3, 45 * Math.sin(phase) - 3, 6, 6)
  }
  ctx.restore()

  const progress = clamp(seconds / 1.96)
  ctx.fillStyle = ice
  ctx.font = '14px "MesloLGS NF", monospace'
  ctx.fillText(progress < .65 ? 'initializing orbit' : 'establishing link', -132, 160)
  ctx.textAlign = 'right'
  ctx.fillText(Math.floor(progress * 100) + '%', 132, 160)
  ctx.textAlign = 'left'
  for (let i = 0; i < 33; i++) {
    ctx.fillStyle = i < progress * 33 ? blue : dim
    ctx.fillRect(-132 + i * 8, 174, 6, 6)
  }
}
